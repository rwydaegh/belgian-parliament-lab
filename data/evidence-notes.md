# Party proposals and direct budget impulses

The Federal Planning Bureau (FPB) published 342 priority submissions for the 2024 election. Of these, 301 have five annual direct budget figures and 41 have a qualitative fiche only. Parties selected their priorities. A missing submission tells us nothing about how a party would vote. Some estimates retain a party's spending envelope. The individual PDF explains what the FPB could check. [Official release](https://www.plan.be/en/publications/results-2024-costing-are-now-available) · [Results and individual fiches](https://www.dc2024.be/results/results_nl.html) · [Official workbooks and PDFs](https://www.dc2024.be/aboutus/download_nl.html)

## Read the data

Each row of [measures.json](measures.json) has a party, its own three-digit measure ID, the published title in the submitting party's language, a main topic, a signed annual series, a source link and a policy-level tag. The ID is unique within a party. Each link opens the original party dossier at the page that describes the proposal. The dossier provides the design, proposed start date, FPB method and exclusions.

The five entries in `annual` are individual years from 2025 to 2029, in millions of euros. A positive entry improves the public balance. A negative entry worsens it. Under the exercise's general convention, the values use 2024 prices and the 2024 sociodemographic situation. The fiches explain measure-specific exceptions. The underlying economic projection was published in February 2024. [FPB start note, section 3](https://www.plan.be/sites/default/files/documents/oth_dc2024_12965_nl.pdf#page=13) · [FPB reference projection](https://www.plan.be/nl/publicaties/economische-vooruitzichten-2024-2029-versie-van)

Each impulse precedes economy-wide feedback and interactions with the other measures. Some fiches already model behavioural responses when estimating the direct base, such as the timing of taxable capital gains. Some give a gross expenditure reduction and leave benefit substitution to the economy-wide model. Adding all party proposals would mix competing laws and fiscal perimeters. Summing years would change an annual effect into a cumulative value. None of the rows by itself measures an incremental gain over the 2026 budget. [FPB methodology](https://www.plan.be/en/our-themes/costing-election-programmes)

A null annual series denotes the 41 measures without a published direct series. Twenty other measures have five genuine published zero entries. Zero can represent a transfer within government, budget neutrality, effects outside the period, or a mechanism whose impact appears elsewhere. For example, DéFI's higher federal reimbursement for local welfare centres changes the distribution of spending across governments. [DéFI 601](https://www.dc2024.be/uploaded/downloads/DEFI.pdf#page=15)

## Coverage and editorial classification

There are 132 possible cells across the twelve parties and eleven topics. There is at least one DC2024 submission in 94 cells and at least one annual series in 92. Records have a single primary topic for browsing. A measure combining several instruments appears once. For example, N-VA 701 budgets 70% for defence, 20% for energy and 10% for digital investment, so it appears under defence. Its full figure cannot be attributed to defence alone. The “other” topic includes regional transport, energy, education, housing and social spending. [N-VA dossier](https://www.dc2024.be/uploaded/downloads/NVA.pdf#page=34)

The `level` label is an editorial screening aid. “Federal” includes federal social security. “Mixed” covers proposals spanning levels of government or shifting expenditure between them. “Subnational” covers regional, community and local measures. “Unresolved” means this ledger does not establish one level. A federal instrument can still affect regional or local balances. The label alone cannot establish that the full impulse accrues to the federal treasury. Resolve the perimeter from the linked fiche before using any figure in a package.

## Reproduce

Run `python3 scripts/extract_dc2024.py --refresh` from the project root. This uses the Python standard library and Poppler's `pdftotext`. It reads the official HTML and the twelve linked official party PDFs. Downloads stay in the ignored local cache `.research/`. The script makes the axis and policy-level classifications explicit. The original HTML snapshot used for the ledger had SHA-256 `10196f99fd896e7b226991e94b32cdb527f46aa60ed6204744caf318f5d1e989`.
