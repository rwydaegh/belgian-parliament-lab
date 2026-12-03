"""Reproduce the BE Confidential benchmark from its pinned, public sources.

The independent calculator reads the upstream JSON and preset definitions in
memory. No third-party code or data is installed or bundled with the Lab.
"""
from collections import defaultdict
from hashlib import sha256
import json
import re
from urllib.request import urlopen


REVISION = "7a9c951a23277d96027971cc3578db06e75537e6"
BASE = f"https://raw.githubusercontent.com/ouaisfieu/be-confidential/{REVISION}/"


def source(path, expected):
    with urlopen(BASE + path, timeout=30) as response:
        payload = response.read()
    if sha256(payload).hexdigest() != expected:
        raise ValueError(f"Unexpected bytes in {path}")
    return payload.decode()


def calculate(records, groups, ids, assumption):
    total = 0
    selections = defaultdict(list)
    for key in ids:
        row = records[key]
        lower, upper = row["min"], row["max"]
        amounts = {"bas": lower, "haut": upper, "central": (lower + upper + 1) // 2}
        value = amounts[assumption]
        total += value
        if row.get("groupe"):
            selections[row["groupe"]].append(value)
    correction = sum(max(0, sum(values) - groups[key]["plafond"])
                     for key, values in selections.items() if len(values) >= 2)
    return total, correction, total - correction


if __name__ == "__main__":
    dataset = json.loads(source("assets/data/mesures.json",
                                "192425fde11865e60eb0b32e8622b8bad38af1c138dc531531a09db4ef4736b8"))
    script = source("assets/js/conclave.js",
                    "c363bb717ad1d0155de56dfe86c6b85df9b2ecdd070220962f3c7645181c8dff")
    records = {row["id"]: row for row in dataset["mesures"]}
    cases = {}
    for key, ids, assumption in re.findall(r"'(\w+)': \{ ids: \[([^\]]+)\], hypo: '(\w+)'", script):
        cases[key] = re.findall(r"'([^']+)'", ids), assumption
    assert set(cases) == {"A", "B", "C", "reel"}
    cases.update({"single": (["R10"], "central"), "pair": (["R10","R8"], "central"),
                  "already-or-temporary": (["D9","X1","X2"], "central")})
    print("case,assumption,gross_million,overlap_million,displayed_net_million")
    for key, (ids, assumption) in cases.items():
        result = calculate(records, dataset["groupes"], ids, assumption)
        print(key, assumption, *result, sep=",")
