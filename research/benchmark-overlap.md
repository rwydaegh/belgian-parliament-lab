# BE Confidential’s overlap calculator

On 3 December 2026 we checked the public calculator against the GitHub version at commit `7a9c951a23277d96027971cc3578db06e75537e6`. The JavaScript and JSON served by GitHub Pages matched the pinned files byte for byte. The calculator evaluates a user’s selection and displays political objections. It does not enumerate Chamber majorities or test a separate budget vote. [Live calculator](https://ouaisfieu.github.io/be-confidential/data/conclave/index.html) · [Calculation and presets](https://github.com/ouaisfieu/be-confidential/blob/7a9c951a23277d96027971cc3578db06e75537e6/assets/js/conclave.js) · [Inputs](https://github.com/ouaisfieu/be-confidential/blob/7a9c951a23277d96027971cc3578db06e75537e6/assets/data/mesures.json)

## Four selections in the published interface

Figures are billions of euros. The calculator sums the selected card values, then subtracts the part of each eligible group above its cap. Political objections generate warnings and leave the arithmetic intact.

| Upstream preset | Fiscal input | Gross | Overlap deduction | After caps |
| --- | --- | ---: | ---: | ---: |
| A, spending measures | Upper | 13.300 | 1.200 | 12.100 |
| B, mixed package | Lower | 8.740 | 0 | 8.740 |
| C, broader base by 2031 | Midpoint | 25.115 | 1.000 | 24.115 |
| Three measures retained after September vetoes | Midpoint | 2.740 | 0 | 2.740 |

A’s deduction comprises €0.5bn for health and €0.7bn for public personnel. B includes both staffing cuts and improved VAT collection. The interface flags the delivery conflict and assigns no deduction. C includes regional contributions and uses a later horizon than the Lab’s 2029 experiment. The September veto selection fixes three cards by hand. Its €2.740bn cannot validate or invalidate the Lab’s €2.892bn maximum for the five governing lists under the historical compromise assumptions. The two calculations use different measures, dates and acceptance rules. [Upstream source](https://github.com/ouaisfieu/be-confidential/blob/7a9c951a23277d96027971cc3578db06e75537e6/assets/js/conclave.js#L223-L227) · [Lab’s fiscal basis](../data/baseline.md)

## What the overlap deduction measures

- The page describes thirty measures. The fetched data contain 28 records and five named fiscal groups. A card can belong to one group. Only four groups contain two or more cards. The tax-expenditure review cannot trigger its own cap or capture its overlap with compensation niches assigned elsewhere.
- The cap starts with the second card in a group. At the central input, the personal-income aggregation card R10 alone gives €8.400bn. Adding capital-gains card R8 gives €11.750bn gross and €8.000bn after the cap. A positive card lowers the displayed total by €0.400bn. That drop follows from when the cap activates. It supplies no empirical estimate of interactions between the two laws.
- Metadata describe annual 2029 amounts, while the presets and individual cards mix horizons, government levels and flows. At the midpoint D9, X1 and X2 together return €5.560bn, even though the records flag an already agreed temporary measure, employment feedback and one-off receipts. The warning system leaves the amounts in the displayed total. It therefore takes a further fiscal reconciliation to establish an incremental recurring saving.
- The dataset draws on the June FPB options inventory, earlier DC2024 fiches and other sources. It supplies editorial ranges and group caps. The official workbook gives 39 older fiscal impulses among 263 options. In particular, health growth rates and the capital-gains tax have changed since the 2024 baseline. Transplanting these caps into another portfolio would require a common tax or spending base, year, government perimeter and enacted-policy reconciliation. [BE Confidential inputs](https://github.com/ouaisfieu/be-confidential/blob/7a9c951a23277d96027971cc3578db06e75537e6/assets/data/mesures.json) · [FPB publication and workbook](https://www.plan.be/nl/publicaties/meer-dan-250-maatregelen-om-de-begrotingstoestand) · [Lab baseline audit](../data/baseline.md)

## Credit and reproduction

Claude & Yan, BE Confidential, publish their data and editorial material under CC BY-SA 4.0. Their source code is MIT, copyright 2026 Yan & Claude. Our benchmark reads the pinned upstream materials to reproduce the figures in this note. The public Lab distributes its own calculator and analysis. We did not copy BE Confidential’s code, card text, dataset or cap parameters into the Lab model. The useful methodological example is the ability to see which shared base caused each deduction. [Repository licence](https://github.com/ouaisfieu/be-confidential/blob/7a9c951a23277d96027971cc3578db06e75537e6/LICENSE) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

Run `python3 scripts/benchmark-overlap.py` from the Lab root. The script checks the hashes of both upstream files, reads their preset membership and prints the four published cases and three diagnostic selections. It uses Python’s standard library. We also checked every net output against the CSV export from the live simulator in Chromium. All seven matched. The source data stay upstream. [Reproduction script](../scripts/benchmark-overlap.py)

This benchmark note is available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The comparisons, calculations and descriptions of implementation limits were added by the Belgian Parliament Lab.
