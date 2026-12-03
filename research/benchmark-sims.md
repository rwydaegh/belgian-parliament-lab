# Fumée blanche and the five-party Arizona coalition

Ouaisfieu’s *Fumée blanche* asks how much of a five-party budget announcement survives the game’s fiscal checks. Each party starts with 70 cohesion points. Reactions, political red lines and bilateral concessions move those scores. A party at zero breaks the coalition. The ordinary €10bn game allows three actions per night for six nights. Cohesion measures a game state. Converting it to Chamber seats or final-budget votes would require new political evidence. [Game](https://ouaisfieu.github.io/sims/conclave/) · [Method](https://ouaisfieu.github.io/sims/conclave/methodologie.html) · [Pinned engine](https://github.com/ouaisfieu/sims/blob/90057e57364c87034d753115b39c99b1c71bc278/assets/js/moteur.js)

## Replayed Arizona cases

Figures in €bn, rounded to the nearest €m. “Expected” is the search program’s modeled result after discounts. The final column is the upper middle of 60 seeded game-engine outcomes following the publisher’s validation protocol. Neither is an observed receipt. The replay applies the chosen actions directly, without dealing hands. It checks the fiscal calculation and does not establish that every sequence can be played from every deal.

| Published case | Announced | Expected | Median replay |
| --- | ---: | ---: | ---: |
| Fewest actions found, €10bn target | 10.291 | 1.358 | 2.611 |
| Reference, €10bn target | 12.974 | 9.807 | 8.939 |
| No designated red line, €10bn target | 12.700 | 7.865 | 8.276 |
| No designated red line, €23bn target | 27.000 | 7.131 | 7.257 |

The reference case has a minimum cohesion score of 88. Its 60 replay values range from €4.010bn to €11.558bn. Their spread comes from the game’s cancellation mechanism. The five-party Lab case instead requires one common set of assumed supporters for every selected design. It reaches €2.892bn in the **historical** replay. Menus, political conditions, price conventions, time adjustments and fiscal perimeters differ. Subtracting these results would give no estimate of the effect of changing institutions. [Upstream combinations](https://github.com/ouaisfieu/sims/blob/90057e57364c87034d753115b39c99b1c71bc278/assets/data/combinaisons.json) · [Lab results](../data/sensitivity.csv)

## Three checks that change the interpretation

1. **Baseline and sign.** All 39 FPB-labeled base amounts match the 2029 figures in the June workbook, down to the euro-million. The workbook is the same file used in the Lab. The game adds 15 editorial amounts, two accounting devices and 20 method cards. It applies its own timing factors even to election-era amounts that already have a year. For Groen’s 2.5% health growth rule it assigns **−€1.244bn**. The official 2024 fiche gives **+€1.244bn** against the faster-growing reference path. That option is in the Lab’s maximum five-party package. The three other measures in that package lack an exact party/measure match in the game’s 39 carry-forwards. Repricing the whole package today requires a fresh costing. [Official Groen fiche, p. 26](https://www.dc2024.be/uploaded/downloads/GROEN.pdf#page=26) · [Official June workbook](https://www.plan.be/sites/default/files/documents/DATA_BUDGET2027_13320.xlsx)
2. **Alternatives and cash sales.** The game discounts later cards in a shared family by 50% on the realization side while counting their announced amounts in full. Its €27bn case counts three €2.022bn versions of capital-gains taxation of the same broad base (Les Engagés 103, PS 103, Vooruit 105). Keeping one version yields €22.956bn announced. Removing two equity-sale cards worth another €5bn on the game’s horizon leaves €17.956bn. That subtotal still includes a deferral and potential transfers. It offers no estimate of recurring savings. In the €12.700bn case the same one-design rule removes €2.022bn, leaving €10.678bn announced. Partial overlap can warrant a cap. Mutually exclusive designs warrant exclusion. [Card data](https://github.com/ouaisfieu/sims/blob/90057e57364c87034d753115b39c99b1c71bc278/assets/data/jeu.json) · [FPB row index](../data/options-2026.json)
3. **Search coverage.** The landing page calls the search exhaustive. The published program uses a beam search, keeping only a bounded set of candidates at each step. It also encodes 76 card IDs in two 32-bit masks. Indices 64–75 share bits with 32–43. For example, cards BFP-034 and BFP-247 share a bit. The published cases are reproducible examples. They establish neither global optima nor counts of every feasible package. [Search program](https://github.com/ouaisfieu/sims/blob/90057e57364c87034d753115b39c99b1c71bc278/tools/solveur.mjs)

## Matched Arizona sensitivity

Keep the Lab’s historical menu, support sets and five governing election lists. Substitute only Fumée blanche’s sign for Groen 401, holding its magnitude fixed. The same four-design package moves from €2.892bn to €0.404bn. If the five parties may drop designs, the maximum becomes €1.648bn with just unemployment, public administration and the digital tax. This diagnostic separates rescoring a specific agreement from finding a different one. The published Lab calculations retain the sign verified against the FPB fiche.

## Credit and reproduction

**Ouaisfieu · sims — [ouaisfieu.github.io/sims](https://ouaisfieu.github.io/sims/).** The figures above summarize selected benchmark outputs, with labels translated into English and three sensitivity calculations added by the Lab. The upstream data and editorial material are [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The executable code and templates are MIT. The FPB workbook retains its own terms. We used the original engine in an isolated checkout for verification. The deployed Lab contains its own engine. [Upstream licence](https://github.com/ouaisfieu/sims/blob/90057e57364c87034d753115b39c99b1c71bc278/LICENSE)

The live method page, card data, recipes and engine matched the pinned files byte for byte. Running the upstream search again reproduced every published combination and summary, with only the generation date changing.

From the Lab root, run the following in a fresh benchmark checkout with Git and Node 22 or later. The independent wrapper checks the pinned revision, checks all 39 workbook rows and replays all eight recipes on seeds 1–60.

```sh
git clone https://github.com/ouaisfieu/sims.git .research/bench-sims/upstream
git -C .research/bench-sims/upstream checkout --detach 90057e57364c87034d753115b39c99b1c71bc278
node scripts/benchmark-sims.mjs .research/bench-sims/upstream
```
