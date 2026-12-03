# Le Conclave: a fixed Arizona cabinet replay

Ouaisfieu’s *Le Conclave* asks whether Belgium’s five governing parties can reach a budget bargain over three nights. On 3 December 2026 we ran two cases in the public English game. Its HTML, catalogue, event definitions and engine matched revision `5ae528c69a6f3cbd92507d5308e0237d7a9ff303` byte for byte. [Play the game](https://ouaisfieu.github.io/conclave/en/jeu.html) · [Pinned repository](https://github.com/ouaisfieu/conclave/tree/5ae528c69a6f3cbd92507d5308e0237d7a9ff303)

## Reproduce the comparison

On night one, choose the standard VAT rise (`b1`), company-car tax change (`b2`), capital-gains tax (`a1`) and one healthcare option listed below, in that order. On night two add the long-term sickness measure (`d1`). Close night three without another choice. Continue past each event. This paired test holds the coalition and the other four cards fixed. It does not search for a maximum. [Card values and designs](https://github.com/ouaisfieu/conclave/blob/5ae528c69a6f3cbd92507d5308e0237d7a9ff303/assets/data/mesures.js)

| Healthcare option | Game total by 2029 | Game-classified structural share | Final MR gauge | Game verdict |
|---|---:|---:|---:|---|
| 1.5% growth norm, `c1` | €10.196bn | 100% | 53/100 | Structural pact |
| 2% growth norm, `c2` | €8.496bn | 100% | 47/100 | Incremental compromise |

Changing the health card reduces the game total by €1.7bn. It also changes the first simulated overnight event. The government’s five support gauges all stay above the exit threshold in both runs. The VAT card describes MR as opposing the rate rise, but the engine implements a finite penalty that other choices can offset. This is a material modelling decision when comparing bargaining flexibility. The runs give no evidence that MR would vote for this package. The Lab’s €2.892bn historical Arizona ceiling uses a different menu, baseline and support test. Subtracting these totals would confound political and fiscal assumptions. [Game engine](https://github.com/ouaisfieu/conclave/blob/5ae528c69a6f3cbd92507d5308e0237d7a9ff303/assets/js/conclave.js) · [Game events](https://github.com/ouaisfieu/conclave/blob/5ae528c69a6f3cbd92507d5308e0237d7a9ff303/assets/data/i18n.js)

## What the engine counts

The catalogue has 27 cards. Seven carry the game’s institutional-costing label and 20 carry its indicative label. Three cards are classified as one-off. The game adds the chosen card amounts and reports the share classified as structural. It blocks two pairs of mutually exclusive designs, covering the health norm and indexation. There is no general shared-tax-base adjustment or subsequent Chamber budget vote. Players receive four, three and two choices on successive nights, with unused choices carried over. Party scores below 22 trigger an exit. A final social score below 12 also causes a breakdown. The pact requires at least €10bn and a structural share of at least 66.7% in the code. The €7.7bn lower threshold uses the game’s July 2026 reference. [Game method](https://ouaisfieu.github.io/conclave/en/methode.html) · [Decision logic](https://github.com/ouaisfieu/conclave/blob/5ae528c69a6f3cbd92507d5308e0237d7a9ff303/assets/js/conclave.js)

Two checks limit the fiscal interpretation.

- The sickness card credits €796m and describes returning 100,000 people to work. The same figure is the historical 2029 direct impulse for N-VA 403, carried into row 31 of the June 2026 FPB workbook. That design includes employer contributions, benefit reductions and 25,000 reintegration pathways each year. It assumes 30% of participants return to work in 2029. Its €796m cannot be attributed entirely to 100,000 successful returns. [Original FPB fiche, pp. 23–24](https://www.dc2024.be/uploaded/downloads/NVA.pdf#page=23) · [FPB June workbook](https://www.plan.be/sites/default/files/documents/DATA_BUDGET2027_13320.xlsx)
- The capital-gains card contributes an indicative €1.2bn in both runs. Belgium enacted a financial capital-gains tax in April 2026. A current package would need to specify a change to that law and estimate the additional receipts. The historic €3.253bn direct impulse for Open Vld’s 1.5% health norm also belongs to the pre-election projection. The agreed annual health norms now vary by year. The game’s €3.2bn card value cannot automatically be booked against that newer path. [Capital-gains legislation](https://www.lachambre.be/FLWB/html/56/F/56K1244.html) · [FPB health-costing fiche](https://www.dc2024.be/uploaded/downloads/OPENVLD.pdf#page=19) · [FPB June 2026 review, §2.2.1.2](https://www.plan.be/sites/default/files/documents/REP_BUDGET2027_13320_NL.pdf)

## Credit and use

Ouaisfieu created the game. We used its published interface and inputs to produce these comparison results. The Lab’s original solver predates this benchmark. The upstream licence covers source code under MIT and editorial content under CC BY 4.0. It identifies third-party numerical sources separately. This audit publishes independently written observations, the reproduction sequence and measured outputs. The Lab distributes none of the game engine or catalogue. [Ouaisfieu’s licence notice](https://github.com/ouaisfieu/conclave/blob/5ae528c69a6f3cbd92507d5308e0237d7a9ff303/LICENSE) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
