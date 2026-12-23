import React from "react";
import { nextStatus } from "../workflow.js";
const actions = {
  Open: "Start work",
  "In progress": "Mark resolved",
  Resolved: "Reopen issue",
};
export function IssueDetail({ issue, save, busy }) {
  const target = nextStatus[issue.status];
  function submit(event) {
    event.preventDefault();
    save({
      status: target,
      version: issue.version,
      note: event.currentTarget.elements.note.value,
    });
  }
  return (
    <>
      <small>
        {issue.priority} priority · {issue.status}
      </small>
      <h2>{issue.title}</h2>
      <h3>Steps to reproduce</h3>
      <p>{issue.steps}</p>
      <h3>Expected</h3>
      <p>{issue.expected}</p>
      <h3>Actual</h3>
      <p>{issue.actual}</p>
      <form onSubmit={submit} key={issue.version}>
        <label>
          {target === "Resolved"
            ? "What fixed it?"
            : target === "Open"
              ? "Why reopen it?"
              : "Work note (optional)"}
          <textarea
            name="note"
            maxLength={400}
            required={target !== "In progress"}
            minLength={target === "In progress" ? 0 : 5}
          />
        </label>
        <button className="primary" disabled={busy}>
          {busy ? "Saving…" : actions[issue.status]}
        </button>
      </form>
      <h3>Activity</h3>
      {issue.history
        .slice()
        .reverse()
        .map((event) => (
          <article key={event._id}>
            <b>{event.status}</b> · {new Date(event.at).toLocaleString()}
            <p>{event.note}</p>
          </article>
        ))}
    </>
  );
}
