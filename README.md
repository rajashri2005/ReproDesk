# ReproDesk

ReproDesk is a local MERN issue tracker for small software projects. A message like “export is broken” leaves a developer guessing. ReproDesk records the steps, expected result and actual result together, then keeps the reason for each fix or reopening beside the report.

## Run the demo

Use Node.js 22.19 or newer and npm. Run these commands in a terminal.

```sh
git clone https://github.com/rajashri2005/ReproDesk.git
cd ReproDesk
npm ci
npm run demo
```

Open [ReproDesk on port 4100](http://127.0.0.1:4100). No API key, Atlas account or sign-in is required. The first run needs internet access to download a MongoDB binary. The demo starts a real temporary MongoDB process with six fictional issues. Refreshing keeps changes. Stopping the demo discards them.

If port 4100 is busy, choose a free port in PowerShell with `$env:PORT = "4120"` before running `npm run demo`. Open the address printed in the terminal.

## One-minute demonstration

1. Choose **High** priority and type **CSV**. Only the report about date ranges should remain.
2. Open it and compare the reproduction steps with the expected and actual CSV contents.
3. Select **Start work**. Try **Mark resolved** with no explanation. The form requires a fix note.
4. Enter “Applied the selected date range before creating the CSV” and resolve it.
5. Reopen the issue with “The last day is still missing.” Review the activity timeline, close the dialog and reload. The issue is open again.
6. Choose **Report issue** to create another report. The tracker clears old filters so the new issue is visible.

To check concurrent edits, open the same issue in two tabs before changing it. Advance it in the first tab, then try the same action in the second. The second tab offers **Reload issue** instead of replacing the first change.

## Features and design

- Search by title and combine status and priority filters. Dashboard counts describe the full queue.
- Each report starts open. Start work, resolve with a fix note and reopen with a reason. Every transition has a timestamp.
- The list returns summaries. Opening a row loads the full report and history.
- React components handle the list, report form and detail dialog. A small fetch wrapper surfaces API errors. Vite builds the client.
- Node.js and Express serve the JSON API. Zod checks types, allowed fields and lengths. Mongoose stores issues and embedded activity events in MongoDB.
- The shared workflow module supplies status labels and transitions. The server enforces them independently of the UI.

## Architecture

```mermaid
flowchart LR
  UI[React components] --> Fetch[client/api.js]
  Fetch --> API[Express routes]
  API --> Validation[Zod validation]
  Validation --> Model[Mongoose Issue]
  Model --> DB[(MongoDB)]
```

| Method | Path | Expected result |
| --- | --- | --- |
| GET | /api/issues | 200, most recently updated summaries first |
| POST | /api/issues | 201, created report and Location header |
| GET | /api/issues/:id | 200, full report and timeline |
| PATCH | /api/issues/:id | 200, updated report and revision |

A PATCH includes the version displayed to the editor. MongoDB checks that version while updating the status, increasing the version and appending history in one operation. A stale editor receives 409. Invalid input returns 400, an unknown issue returns 404 and a forbidden transition returns 422.

## Persistent development setup

Start a local MongoDB server or supply your own dedicated database URI in an untracked `.env` file using `.env.example` as a guide. The default is `mongodb://127.0.0.1:27017/reprodesk`. Stop the temporary demo first.

- `npm run dev` starts Express on port 4100 and Vite on [port 5178](http://127.0.0.1:5178). Vite proxies API calls to port 4100. If you change the API port, update the Vite proxy.
- `npm run build` followed by `npm start` serves the built UI and API together on port 4100.
- `npm test` uses Node’s test runner, Supertest and a separate temporary MongoDB instance. Tests never connect to your configured database.

## Verification and limitations

[Integration tests](tests/issues.test.js) cover persistence, summary projections, invalid fields, malformed JSON, cross-site submissions, unknown IDs, workflow rules and a race between two editors. [GitHub Actions](../../actions) runs the build and tests from a clean install.

This is a local, single-workspace evaluation app. It has no authentication or per-user permissions. Keep it on loopback and use fictional reports. Search is client-side, the list is unpaginated, and updates in another tab require refresh. There is no delete operation because the activity trail is retained. Demo mode resets all examples on restart.

The 13 automated tests include a [restart check](tests/demo.test.js) that verifies the demo uses a separate database. In a browser, a second tab encountered a conflict after the first started work. **Reload issue** recovered the current version. Reopening a resolved issue preserved its reason after refresh. Searching for CSV with High priority returned one example, and clearing an unmatched search restored all reports.

## AI development experience

Code0 (Frigga CodeZero in VS Code) used OpenRouter's free model for three test-design reviews. Codex assisted with implementation, test writing and documentation. Each recommendation was checked against the actual API and MongoDB results.

| Task | Code0 suggestion | Independent verification and outcome |
| --- | --- | --- |
| Concurrent edits | Run parallel requests and check the counter. | Corrected the expected result to one successful PATCH and one conflict. MongoDB stored version 1 with exactly one new history entry. |
| Reopening an issue | Submit whitespace and reread the report. | Used the actual PATCH route and verified HTTP 422. The entire resolved report stayed unchanged. |
| Demo data | Check IDs, titles and timestamps in addition to count. | Verified six distinct IDs and titles, valid timestamps and a clean restart after adding a seventh issue. |

The [Code0 development log](docs/CODE0.md) explains which suggestions needed correction. Run `npm test` to repeat all 13 checks.
