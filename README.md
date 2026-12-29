# Laras · Payment reconciliation

An Indonesian-language browser demo that matches incoming transfers to invoices. A reviewer can see **why** an item was flagged, compare candidates, record a decision and export the results. All built-in examples are generated locally.

![Laras dashboard with 510 synthetic transfers, 481 automatic matches and 29 items for review](docs/dashboard.png)

*Demo snapshot.* Of 510 synthetic transfers, 29 need a closer look. The dashboard groups them by reason so a reviewer can choose where to start.

<details>
<summary><strong>See how Laras handles a missing invoice ID</strong></summary>

The payer label `MATRIX NOV` almost matches `MATRIX NOVA`. The model ranks INV-33 first, but the receiving account differs from the invoice instructions. The reviewer can record a decision or request more evidence.

![Invoice candidates and account mismatch in the Laras review panel](docs/review.png)

</details>

## System architecture

![Laras reads input in the browser, finds invoice candidates, checks rules and presents flagged payments for human review](docs/architecture.svg)

A unique invoice ID takes priority. When the reference is missing, a local logistic regression model ranks candidates. Comparing accounts separately keeps misdirected payments visible.

## Run

Use Node.js 20+ and npm. From this directory:

    npm ci --ignore-scripts
    npm test
    npm run build

Open **dist/Laras.html** in a desktop browser. On macOS, run `open dist/Laras.html`. Internet is needed to install dependencies. The built file works offline. The root HTML file is a build template.

## Three cases to try

In **Transaksi**, search by payer and open a row.

| Payer | What to look for |
| --- | --- |
| ECHO | INV-11 is present, but the receiving account differs from the invoice. |
| MATRIX NOV | A shortened name without an invoice ID. Compare the model's top candidates against INV-33. |
| UNKNOWN | Equal amounts do not prove identity. Request evidence instead of guessing. |

Use **Riwayat review** to inspect decisions. The untouched fixture contains 510 transfers, 481 rule-based matches and 29 exceptions. These counts measure demo routing, not real-world accuracy.

## Architecture

- **engine.js** generates deterministic fixtures, indexes invoices by ID and amount, and checks dates, duplicate references, amounts and account codes.
- **Candidate ranking** uses normalized Levenshtein similarity, amount equality, reference match and date proximity. JavaScript trains logistic regression locally on 2,400 synthetic feature pairs for 26 passes. A unique reference takes priority. Without one, the model ranks eligible invoices and only proposes a sufficiently distinct result for human review.
- **app.js** renders the queue and SVG charts. **flow.js** implements decisions and SheetJS workbook handling. **build.cjs** bundles the UI, Lucide icons and SheetJS locally with their license notices.

## Workbook contract

Use the import dialog to download a sample workbook. Use trusted synthetic XLSX files only (up to 3 MB and 2,000 records per sheet).

| Sheet | Required headers |
| --- | --- |
| Mutasi | id, date, clock, payer, amount, actual, memo |
| Invoice | id, date, name, amount, expected, product |

Use unique IDs per sheet, text dates YYYY-MM-DD, text times HH:MM, positive integer amounts in IDR and account aliases A/B.

## Boundaries

One transfer per invoice. Split payments, settlements and refunds require separate handling. No bank connection, ledger posting or funds movement. Generated scores are not calibrated probabilities. Demo review notes may persist in localStorage. Imported data stays in the active session unless exported. Use fictional notes only. Never commit workbooks, reports, personal identifiers or credentials. Generated files are excluded from version control.
