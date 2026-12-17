# nopCommerce performance tests

This project contains k6 load tests for account registration and an end-to-end shopping journey.

## Structure

- `config/`: application URL and test thresholds.
- `data/`: registration templates, product definitions, and local shopping accounts.
- `services/`: nopCommerce registration, authentication, catalog, and cart interactions.
- `scenarios/`: reusable registration and shopping flows.
- `tests/`: tests grouped by smoke, load, stress, spike, and soak profile.
- `utils/`: correlation, generated data, and CSV/JSON loading helpers.
- `results/`: local k6 output.
- `recordings/`: HAR and k6 Studio recordings.
- `vendor/`: vendored dependencies.
- `archive/`: original scripts and input files retained from the previous layout.

## Run

Run commands from the project root. The default application URL is `http://localhost:5000`.

```powershell
k6 run tests\load\register.test.js
k6 run tests\load\shopping.test.js
```

Set `BASE_URL` to target another nopCommerce instance:

```powershell
$env:BASE_URL = 'http://localhost:5000'
k6 run tests\load\register.test.js
```

The shopping journey reads existing login accounts from the ignored local file
`data/register_accounts.csv`. It must have `email,password` columns. The standalone
shopping test currently uses 5 VUs but validates the first 10 distinct accounts;
each VU uses the same account for all five iterations. The smoke test needs one account. Registration test
templates are loaded from `data/users.csv`; products and category paths are in
`data/products.json`.

The shopping test uses k6 browser support and Chromium. Start the target nopCommerce
instance and ensure its catalog contains the configured product before running it.
Run a single shopping iteration that always adds the product to the cart with:

```powershell
k6 run -e SMOKE=1 tests\load\shopping.test.js
```

The test compares the selected product's cart quantity before and after the add.
Use accounts reserved for the test: simultaneous changes to the same account's cart
can affect this comparison. The normal load profile retains its 50% view-only mix;
the smoke profile always exercises the cart.

## Combined registration and shopping

`tests/load/combined.test.js` runs the existing registration and shopping flows in
one test. Registration starts immediately and follows its 10-second ramp-up,
one-minute hold, and 10-second ramp-down. Shopping starts 30 seconds after the test
starts, with 10 VUs and five iterations per VU, so the workloads overlap.

The combined load test requires 15 distinct shopping accounts in the first 15 CSV
rows. k6 assigns VU IDs across both scenarios, and the shopping flow uses those IDs
to select a stable account. With `SMOKE=1`, both scenarios run one iteration, shopping
still starts after 30 seconds, and the first two accounts must be distinct.

```powershell
k6 run -e SMOKE=1 tests\load\combined.test.js
```

## Final exam 02 (demoqa.com)

These tests target the [demoqa Book Store API](https://demoqa.com/swagger) and need no
local application or data file.

- `tests/load/demoqa-register.test.js`: 5 VUs register accounts, 5 iterations in total.
- `tests/load/demoqa-books.test.js`: up to 10 VUs log in, add a book and discard the
  token, at 5 iterations per second for 30 seconds. `setup()` creates the accounts and
  `teardown()` deletes them. The book is removed in each iteration so it can be added again.

demoqa has no "crocodile" record and no logout API, so adding a book stands in for
creating a record. Run with Docker from the project root (add `-e SMOKE=1` for one iteration):

```bash
docker run --rm -v "$PWD:/work" -w /work grafana/k6 run tests/load/demoqa-register.test.js
docker run --rm -v "$PWD:/work" -w /work grafana/k6 run tests/load/demoqa-books.test.js
```

## HTML reports

k6 can export its web dashboard as an HTML report. Run the commands from the project
root. Reports are written to `results/`, which Git ignores, so they are not committed.
Replace the test file and report name as needed. Set `K6_WEB_DASHBOARD_PERIOD=1s` so
that short runs also produce a report.

### Docker

```bash
docker run --rm -v "$PWD:/work" -w /work \
  -e K6_WEB_DASHBOARD=true \
  -e K6_WEB_DASHBOARD_PERIOD=1s \
  -e K6_WEB_DASHBOARD_EXPORT=results/exam2-books.html \
  grafana/k6 run tests/load/demoqa-books.test.js
```

### Installed k6

Install k6 with `brew install k6` (macOS) or `winget install k6 --source winget` (Windows).

macOS and Linux:

```bash
K6_WEB_DASHBOARD=true \
K6_WEB_DASHBOARD_PERIOD=1s \
K6_WEB_DASHBOARD_EXPORT=results/exam2-books.html \
k6 run tests/load/demoqa-books.test.js
```

Windows PowerShell:

```powershell
$env:K6_WEB_DASHBOARD = 'true'
$env:K6_WEB_DASHBOARD_PERIOD = '1s'
$env:K6_WEB_DASHBOARD_EXPORT = 'results/exam2-books.html'
k6 run tests\load\demoqa-books.test.js
```
