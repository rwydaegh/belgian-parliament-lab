# Belgian Parliament Lab

[Open the live experiment](https://robinwydaeghe.com/belgian-parliament-lab/)

The Lab opens with the current Belgian federal budget negotiations. Choose €10bn or €13bn to examine the two benchmarks used in public discussion. The available evidence does not establish a package with a verified incremental yield at either target.

## Current negotiations

Five parties returned to the table on 3 December 2026. Their meeting on the prime minister’s revised proposal ended without agreement. Vooruit’s return is evidence of willingness to negotiate. Its public demands still leave open which version of index protection and which tax base it would accept. A commitment to protect future indexation, a cash allowance and restoration of the wage base have different beneficiaries and future costs. [VRT’s meeting report](https://www.vrt.be/vrtnws/nl/liveblog/vergadering-tussen-regeringspartijen-moeilijk-verlopen-cdv-~1796023339820/)

The contemporary scenarios draw on recorded votes, implemented measures and dated statements. The [political research](research/political-judgment.md) sets out 20 alternatives in ten domains and five ways to organise a bargain. One AI analyst inferred conditional trade-offs from public documents through 2 December. The [news update](data/negotiations.json) covers the subsequent meeting. A voting record on one bill establishes support for that bill alone. Open questions include final budget approval, who bears the risk if an offset falls short, and which implementing authorities must agree.

The research file gives arithmetic examples with assumed tax bases, headcounts and payment schedules. These illustrate the size and timing of a particular cash flow. They cannot establish net savings against current law or a probability of passage.

## Historical DC2024 experiment

A separate view uses Belgium’s 150 Chamber seats from 9 June 2024 and the Federal Planning Bureau’s February 2024 projection. It uses direct annual 2029 effects in millions of 2024 euros, subject to each source fiche’s conventions. Both selectable historical thresholds use that same price basis. [Fiscal baseline and overlap notes](data/baseline.md)

Under the named, hypothetical compromises and the ordinary voting rule, **one fixed bloc reaches €2.892bn and shifting majorities reach €5.781bn**. At the adverse inputs their respective ceilings are €2.237bn and €3.970bn. There are 49 and 96 feasible selections respectively, counting the empty selection once. The five governing election lists reach the same €2.892bn fixed ceiling, with 48 selections.

The €2.889bn difference comes from one design. Under the assumed support for Vooruit’s capital-gains proposal, it can pass separately from the other measures. Its assumed supporters hold 78 seats. Withdrawing any one of the six assumed partner parties makes both ceilings €2.892bn. At strict documented support, none of the designs has a demonstrated majority. If every list accepted every design, both voting rules could reach €19.150bn. That arithmetic control shows how strongly the result depends on the specified support sets.

The [complete sensitivity table](data/sensitivity.csv) covers the alternative voting rules, menu ceiling, final-vote gate, interaction discount and omission of each issue. The [June 2026 options workbook extract](data/options-2026.json) keeps missing yields visible. Neither the workbook nor the historical experiment establishes extra savings available under current law.

## Benchmarking and asymmetric flexibility

The original Lab was developed independently. We subsequently replayed three public projects by Ouaisfieu. The [public comparison and credits](https://robinwydaeghe.com/belgian-parliament-lab/methods.html) explain each licence and fiscal baseline. We use upstream material for verification. The deployed Lab uses its own vote model and package arithmetic.

| Upstream project | Reproduction and fiscal audit |
| --- | --- |
| Le Conclave | [Two fixed-Arizona plays that change one healthcare card](research/benchmark-conclave.md) |
| Fumée blanche | [Beam search, 60-seed fiscal outcomes and overlapping designs](research/benchmark-sims.md) |
| BE Confidential | [Four presets, three cap checks and implementation details](research/benchmark-overlap.md) |

The [flexibility experiment](https://robinwydaeghe.com/belgian-parliament-lab/flex.html) compares the Arizona parties, any fixed bloc and shifting majorities under different incentives to concede. It uses seven historical designs and 71 nonempty compatible selections. Ten lists have assigned policy scores. VB and DéFI remain unscored and the ordinary threshold stays at 76. The main Lab retains all twelve lists. Independent flexibility controls and the separate supply decision can change which arrangement reaches the larger total. [Evidence, model and limits](research/flexibility-experiment.md)

To reproduce the published flexibility results without changing the research file, run `python3 research/flexibility_model.py | cmp - research/flexibility-experiment.json` from the repository root. The benchmark notes give pinned source revisions and reproduction instructions for each external simulator.

## Run locally

Serve the repository root with any static file server. For example, run `python3 -m http.server 8000 --bind 127.0.0.1` and open `http://127.0.0.1:8000/`. All calculations run in the browser. The site has no backend, user account, analytics or paid API.

## Reproduce the numbers

Use Node.js 22 or later. No npm dependencies are required.

```sh
node --test tests/*.test.mjs
node scripts/sensitivity.mjs
```

For each of the two targets the sensitivity script reports package counts, counts reaching the target at lower, central and upper fiscal inputs, and the maximum at each set of inputs. It varies support assumptions, the vote threshold and exclusion of Vlaams Belang. Its final rows omit each issue in turn. All monetary output is in millions of 2024 euros.

To regenerate the June 2026 workbook extract, run `python3 scripts/extract_options_2026.py`. The extractor checks the workbook checksum.

To regenerate [the programme archive](data/measures.json), run `python3 scripts/extract_dc2024.py --refresh`. The extractor uses the Python standard library and Poppler’s `pdftotext`. It keeps source downloads in the locally ignored `.research/` directory. The [archive notes](data/evidence-notes.md) describe the classification and missing entries. Raw measure titles retain the language used by each party.

## Reproduce the vote comparison

The input tables are [seats](data/parties.json), [costed alternatives and assumed acceptance](data/options.json), and [the historical proposal archive](data/measures.json). The [model](model.mjs) enumerates all 4,096 subsets of the twelve elected lists. The ordinary rule assumes full attendance, a yes or no vote by every member and 76 yes votes. The [institutional notes](data/institutions.md) explain the optional language-group stress test, the cordon sanitaire and confidence.

For each package, the model checks which lists would support each selected design. A fixed bloc must have a winning intersection across all measures. Under shifting majorities, each measure needs a winning bloc of its own. The governing-list comparison fixes the bloc to the five lists behind the 2025 coalition. They won 82 seats under the 2024 list allocation. Later caucus memberships and individual votes can differ.

Because a fixed bloc can always vote together under the shifting rule, the set of feasible packages can only grow or stay the same. The empirical question is how much it grows for this menu and the selected assumptions. Package counts weight each compatible combination once. They are sensitive to how finely the menu is divided and do not give probabilities of passage.

At most one option can be selected on an axis. Explicit conflicts exclude specified combinations across axes. The visitor can vary accepted designs, fiscal inputs, an interaction allowance, and support for the final package. A range is a sensitivity assumption. Political bargaining, feedback, changes in behaviour and the survival of the executive need separate evidence. See [the party-statement notes](data/party-statements.md) and [Chamber sources](data/parliament.md).

## Hosting

The repository is a buildless GitHub Pages project. Publish only the public source and data files. Research downloads and browser QA files are ignored. The interface uses relative asset URLs to work at a project subpath.
