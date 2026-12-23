# Code0 development log

The review used the Git Tree and file comparisons in Frigga CodeZero 2.3.7 in VS Code. OpenRouter was disconnected. Codex assisted with implementation and tests. The results below come from running the application and checking its responses separately from the extension.

## 1. When does a title count as valid?

The Git Tree view of commit e9b6bc1 led to the [issue schema](../server/issue.js). Its diff showed that whitespace is trimmed. This suggested testing the stored value as well as the HTTP response.

The [API tests](../tests/issues.test.js) submitted a padded five-letter title and 1,500 characters of steps. The saved title was `Valid`. Four letters after trimming, a 101-character title, 1,501 characters of steps and whitespace-only actual results were rejected without creating extra records.

## 2. Can the demo change a configured database?

The server/demo.js comparison in e012110 showed the move from a startup flag and dynamic import to a shared startup function. That made the boundary between persistent and demo connections easier to identify.

The [demo lifecycle](../server/demo-server.js) now exposes startup and shutdown for an [integration test](../tests/demo.test.js). With the configured URI pointing to an unused address, the first instance accepted a seventh report. A second instance started with the original six.

## 3. What happens when a dialog is reopened?

The client/main.jsx comparison in e012110 highlighted focus and cleanup when the dialog closes. In the browser, the title received focus and closing an unfinished report cleared the draft on reopening.

A related manual check opened one report in two tabs. Starting work in the first prevented a stale update in the second. **Reload issue** showed the current state. A blank resolution was blocked, and resolving with a note then reopening with a reason preserved the activity.

## 4. Is the maximum note length inclusive?

The tests/issues.test.js diff in 8b62626 showed coverage for rejecting a 401-character note. The accepted boundary still needed a check.

The added test saved exactly 400 characters, then attempted a whitespace-only resolution. The API returned HTTP 422. Reading the issue again confirmed that version 1, the In progress status and the previous note were intact.

Run `npm test` to repeat the database and API checks. The browser checks above were manual.
