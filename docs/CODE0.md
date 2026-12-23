# Code0 development log

Three read-only reviews ran in the CodeZero VS Code extension with OpenRouter set to Auto (free). The prompts described ReproDesk's behavior. Codex assisted with applying the suggestions and running the checks. The model did not run the tests.

## 1. Two tabs start work at once

**Question** — How should two concurrent requests with the same version update one issue?

Code0 suggested an atomic increment and parallel requests. Its counter example expected both writes to accumulate. That would break the single transition rule. The [Express handler](../server/app.js) already matches both ID and version and updates status, version and history together.

The [race test](../tests/issues.test.js) sends two PATCH requests for version 0. It now checks the saved version and ordered history as well as the responses. One request returned 200 and the other 409. The saved version was 1 and the only statuses were Open and In progress.

## 2. Reject an empty reopening reason

**Question** — What should be checked after a reopening request with only whitespace?

Code0 proposed a follow-up read and checking timestamps. It assumed a POST endpoint, a 400 response and an open starting state. ReproDesk uses PATCH on a resolved issue. Its workflow returns 422 for an insufficient reason.

The [new regression test](../tests/issues.test.js) resolves a report, reads it, submits spaces and a tab, then reads it again. The 422 response and full document comparison passed, including the original fix note, history, version and update time.

## 3. Detect malformed demo records

**Question** — How could the seed data be wrong even with exactly six issues?

Code0 suggested checking nonblank titles, distinct ObjectIds and creation times. The [demo test](../tests/demo.test.js) now checks the 24-digit hexadecimal ID format, uniqueness, titles and timestamps on both starts. It also checks distinct titles because a copied example can have a fresh ID. This is a rule for the six fixtures only.

Both starts passed. The temporary seventh record disappeared after restart. These checks verify structure and uniqueness, but cannot detect every possible wording change.

## Reproduce the results

Run `npm ci`, then `npm test` and `npm run build`. All 13 automated tests passed locally. The tests use temporary MongoDB instances. The browser walkthrough in the README is a separate manual check.
