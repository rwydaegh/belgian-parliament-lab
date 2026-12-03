# Belgian Parliament Lab

[Open the live experiment](https://robinwydaeghe.com/belgian-parliament-lab/)

A browser-based political science experiment with Belgium’s 150 Chamber seats from 9 June 2024. Can more packages reach an annual €10 billion improvement if the majority can change from one measure to the next?

The fiscal experiment replays a selection of federal party proposals against the Federal Planning Bureau’s February 2024 projection. It uses their direct 2029 effects in millions of 2024 euros, subject to the source fiche conventions. The €10 billion threshold uses the same units. The exercise does not estimate an additional €10 billion available to the federal government today. See the [current budget and overlap notes](data/baseline.md).

## Results on the published inputs

Under the named, hypothetical compromises and the ordinary voting rule, **one fixed bloc reaches €2.892bn and shifting majorities reach €5.781bn**. At the adverse inputs their respective ceilings are €2.237bn and €3.970bn. There are 49 and 96 feasible selections respectively, counting the empty selection once. The five governing election lists reach the same €2.892bn fixed ceiling, with 48 selections.

The €2.889bn difference comes from one design. Under the assumed support for Vooruit’s capital-gains proposal, it can pass separately from the other measures. Its assumed supporters hold 78 seats. Withdrawing any one of the six assumed partner parties makes both ceilings €2.892bn. At strict documented support, none of the designs has a demonstrated majority. If every list accepted every design, both voting rules could reach €19.150bn. That arithmetic control shows how strongly the result depends on the specified support sets.

The [complete sensitivity table](data/sensitivity.csv) covers the alternative voting rules, menu ceiling, final-vote gate, interaction discount and omission of each issue. The [June 2026 options workbook extract](data/options-2026.json) keeps missing yields visible. Neither the workbook nor the historical experiment establishes extra savings available under current law.

## Run locally

Serve the repository root with any static file server. For example, run `python3 -m http.server 8000 --bind 127.0.0.1` and open `http://127.0.0.1:8000/`. All calculations run in the browser. The site has no backend, user account, analytics or paid API.

## Reproduce the numbers

Use Node.js 22 or later. No npm dependencies are required.

```sh
node --test tests/*.test.mjs
node scripts/sensitivity.mjs
```

The sensitivity script reports package counts, counts reaching the target at lower, central and upper fiscal inputs, and the maximum at each set of inputs. It varies support assumptions, the vote threshold and exclusion of Vlaams Belang. Its final rows omit each issue in turn. All monetary output is in millions of 2024 euros.

To regenerate the June 2026 workbook extract, run `python3 scripts/extract_options_2026.py`. The extractor checks the workbook checksum.

To regenerate [the programme archive](data/measures.json), run `python3 scripts/extract_dc2024.py --refresh`. The extractor uses the Python standard library and Poppler’s `pdftotext`. It keeps source downloads in the locally ignored `.research/` directory. The [archive notes](data/evidence-notes.md) describe the classification and missing entries. Raw measure titles retain the language used by each party.

## Reproduce the vote comparison

The input tables are [seats](data/parties.json), [costed alternatives and assumed acceptance](data/options.json), and [the historical proposal archive](data/measures.json). The [model](model.mjs) enumerates all 4,096 subsets of the twelve elected lists. The ordinary rule assumes full attendance, a yes or no vote by every member and 76 yes votes. The [institutional notes](data/institutions.md) explain the optional language-group stress test, the cordon sanitaire and confidence.

For each package, the model checks which lists would support each selected design. A fixed bloc must have a winning intersection across all measures. Under shifting majorities, each measure needs a winning bloc of its own. The governing-list comparison fixes the bloc to the five lists behind the 2025 coalition. They won 82 seats under the 2024 list allocation. Later caucus memberships and individual votes can differ.

Because a fixed bloc can always vote together under the shifting rule, the set of feasible packages can only grow or stay the same. The empirical question is how much it grows for this menu and the selected assumptions. Package counts weight each compatible combination once. They are sensitive to how finely the menu is divided and do not give probabilities of passage.

At most one option can be selected on an axis. Explicit conflicts exclude specified combinations across axes. The visitor can vary accepted designs, fiscal inputs, an interaction allowance, and support for the final package. A range is a sensitivity assumption. Political bargaining, feedback, changes in behaviour and the survival of the executive need separate evidence. See [the party-statement notes](data/party-statements.md) and [Chamber sources](data/parliament.md).

## Hosting

The repository is a buildless GitHub Pages project. Publish only the public source and data files. Research downloads and browser QA files are ignored. The interface uses relative asset URLs to work at a project subpath.
