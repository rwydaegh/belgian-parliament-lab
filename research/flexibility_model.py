"""Rebuild flexibility-experiment.json on stdout. Python standard library only."""
import itertools
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PARTIES = "NVA MR LE VOORUIT CDV PS PTB GROEN ECOLO VLD".split()
AZ = PARTIES[:5]
SEATS = {p["code"]: p["seats"] for p in json.loads((ROOT / "data/parties.json").read_text())}
OPTIONS = {o["id"]: o for o in json.loads((ROOT / "data/options.json").read_text())}
ARCHIVE = {(o["party"], o["id"]): o for o in json.loads((ROOT / "data/measures.json").read_text())}
# Signed salience points in PARTIES order. This is a declared elicitation.
ROWS = {
    "PS-102": [-5,-6,-2,3,-3,4,3,3,3,-6],
    "VOORUIT-105": [-3,-4,-1,4,-2,3,2,2,2,-4],
    "GROEN-401": [1,-1,-1,-2,-1,-3,-4,4,1,-2],
    "MR-201": [3,4,1,-4,1,-5,-6,-4,-4,-2],
    "VLD-201": [2,2,1,-2,1,-3,-4,-2,-2,4],
    "NVA-101": [4,3,1,2,3,1,-1,4,1,2],
    "VOORUIT-803": [-2,-3,-2,4,-2,1,1,3,3,-3],
}
# (failure cost for fixed, failure cost for shifting, credit for outside bill,
# exit payoff, separate cost of endorsing supply for a shifting majority,
# political veto on the PS base for N-VA and MR)
SCENARIOS = {
    "reference": (1.5,.75,.35,.75,1,True),
    "same_incentives": (1,1,1,.75,0,True),
    "credible_linkage": (1.5,1.5,.85,.25,.25,True),
    "continuity_supply": (1.5,1.5,.85,.25,.25,True),
    "optimistic_both": (1.5,1.5,.85,.25,.25,False),
    "low_failure_fixed": (.5,.75,.35,.75,1,True),
    "better_outside": (1.5,.75,.35,1.5,1,True),
    "protected_claimants": (1.5,1.5,.85,.25,.25,True),
    "easy_exit": (.5,.25,.15,1.5,2,True),
    "wealth_negotiable": (1.5,.75,.35,.75,1,False),
    "no_supply_premium": (1.5,.75,.35,.75,0,True),
    "no_external_credit": (1.5,.75,0,.75,1,True),
}
SCENARIOS = {k: v + (.5 if k == "continuity_supply" else 1, k == "protected_claimants") for k,v in SCENARIOS.items()}
GRID = [0,.25,.5,.75,1,1.25,1.5,2]
MODES = ["arizona","any_fixed","shifting"]


def packages():
    for n in range(1,len(ROWS)+1):
        for ids in itertools.combinations(ROWS,n):
            axes = [OPTIONS[i]["axis"] for i in ids]
            if len(set(axes)) == n and not any(set(ids) & set(OPTIONS[i]["conflicts"]) for i in ids):
                yield ids


def threshold(cost, gain, failure, outside):
    return (cost + max(0, outside - gain)) / (gain + failure)


def majority(needs):
    seats = 0
    for value, party in sorted((v,p) for p,v in needs.items()):
        seats += SEATS[party]
        if seats >= 76:
            return value
    return float("inf")


def evaluate(ids, scenario, mode):
    fixed, shifting, link, exit_value, supply_fee, veto, supply_share, protections = scenario
    pooled, supply = {}, {}
    issues = {i:{} for i in ids}
    for k,p in enumerate(PARTIES):
        gains = sum(max(0,ROWS[i][k]) for i in ids)
        losses = sum(max(0,-ROWS[i][k]) for i in ids)
        vetoed = set()
        if veto and p in ("MR","NVA"):
            vetoed.add("PS-102")
        if protections and p in ("LE","PS","PTB"):
            vetoed.add("MR-201")
        blocked = bool(vetoed.intersection(ids))
        if protections and p == "VOORUIT" and "PS-102" not in ids:
            blocked = True  # Full supply requires a wealth-stock contribution.
        pooled[p] = float("inf") if blocked else threshold(losses,gains,fixed,exit_value)
        supply[p] = float("inf") if blocked else threshold(losses*supply_share+supply_fee,gains,shifting,exit_value)
        for i in ids:
            own = ROWS[i][k]
            credited = max(0,own) + link*(gains-max(0,own))
            issues[i][p] = (float("inf") if i in vetoed else
                             threshold(max(0,-own),credited,shifting,exit_value))
    if mode == "shifting":
        first = max(majority(v) for v in issues.values())
        final = majority(supply)
    else:
        first = max(pooled[p] for p in AZ) if mode=="arizona" else majority(pooled)
        # Fixed partners pledge both clauses and supply in the same bargain.
        final = first
        supply = {p:v for p,v in pooled.items() if mode!="arizona" or p in AZ}
        issues = {i:supply for i in ids}
    return max(first,final), first, issues, supply


def witness(ids, f, scenario, mode):
    need, first, issues, supply = evaluate(ids,scenario,mode)
    def votes(v):
        yes = [p for p,t in v.items() if t<=f+1e-10]
        return dict(parties=yes,seats=sum(SEATS[p] for p in yes))
    return dict(measures=ids, minimum_flex=round(need,6), bill_floor=round(first,6),
                issue_votes={i:votes(v) for i,v in issues.items()}, supply=votes(supply),
                million={s:sum(OPTIONS[i][s] for i in ids) for s in ("low","million","high")})


def calculate():
    menu = list(packages())
    results = {}
    for key,scenario in SCENARIOS.items():
        modes = {}
        for mode in MODES:
            scored = [(evaluate(ids,scenario,mode)[:2],ids) for ids in menu]
            frontiers = {}
            for score in ["million","low"]:
                frontier = []
                for f in GRID:
                    feasible = [ids for (need,_),ids in scored if need<=f+1e-10]
                    def amount(ids):
                        return sum(OPTIONS[i][score] for i in ids)
                    best = max([()]+feasible,key=amount)
                    bill_only = max([0]+[amount(ids) for (_,need),ids in scored if need<=f+1e-10])
                    frontier.append(dict(f=f, total=amount(best), gap=max(0,10000-amount(best)),
                                         bills_only=bill_only, best=best))
                frontiers[score] = frontier
            # Every exact change of the central fiscal ceiling through f=2.
            breaks = []
            record = 0
            for need in sorted({a for (a,_),_ids in scored if a<=2}):
                best = max((ids for (a,_),ids in scored if a==need),
                           key=lambda ids:sum(OPTIONS[i]["million"] for i in ids))
                total = sum(OPTIONS[i]["million"] for i in best)
                if total>record:
                    breaks.append(witness(best,need,scenario,mode))
                    record=total
            modes[mode]=dict(grid=frontiers,changes=breaks)
        results[key]=modes
    matrix = {}
    for key,modes in results.items():
        matrix[key]={m:[[a["total"]-b["total"] for b in modes["shifting"]["grid"]["million"]]
                        for a in modes[m]["grid"]["million"]] for m in MODES[:2]}
    options={}
    for i,values in ROWS.items():
        o=OPTIONS[i]
        assert ARCHIVE[o["party"],o["measure"]]["annual"][-1]==o["million"]
        options[i]={k:o[k] for k in ("title","detail","low","million","high","source","rationale")}
        options[i]["points"]=dict(zip(PARTIES,values))
    deals = {}
    common = ("PS-102","GROEN-401","MR-201")
    for mode,key in [("arizona","wealth_negotiable"),("shifting","continuity_supply")]:
        floor = evaluate(common,SCENARIOS[key],mode)[0]
        deals[mode] = dict(scenario=key, **witness(common,floor,SCENARIOS[key],mode))
    briefs = json.loads((ROOT / "research/political-judgment.json").read_text())
    current = {p["name"]:p for p in briefs["illustrative_packages"]}
    negotiations = json.loads((ROOT / "data/negotiations.json").read_text())
    return dict(evidence_cutoff="2026-12-03 13:31 Europe/Brussels",
                reported_meeting=next(x for x in negotiations if x["eventDate"]=="2026-12-03"),
                current_law_verified_package=None,
                current_illustrations=current, historical_target_deals=deals, unit="EUR million, 2024 prices, direct annual 2029 DC2024 impulse",
                eligible_seats={p:SEATS[p] for p in PARTIES}, arizona=AZ,options=options,
                candidate_packages=len(menu),grid=GRID,
                scenario_fields=["fixed_failure","shifting_failure","external_gain_credit",
                                 "outside_option","shifting_supply_cost","wealth_veto_MR_NVA","loss_share_on_shifting_supply","claimant_and_wealth_conditions"],
                scenarios=SCENARIOS,results=results,
                fixed_minus_shifting_rows_fixed_columns_shifting=matrix)


if __name__=="__main__":
    print(json.dumps(calculate(),indent=2,allow_nan=False))
