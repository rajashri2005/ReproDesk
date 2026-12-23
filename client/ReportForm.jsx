import React from "react";
import { priorities } from "../workflow.js";
export function ReportForm({ save, busy }) {
  function submit(event) {
    event.preventDefault();
    save(Object.fromEntries(new FormData(event.currentTarget)));
  }
  return (
    <form onSubmit={submit}>
      <h2>Report an issue</h2>
      <label>
        Title
        <input
          required
          autoFocus
          name="title"
          minLength={5}
          maxLength={100}
          placeholder="What went wrong?"
        />
      </label>
      <label>
        Priority
        <select name="priority" defaultValue="Medium">
          {priorities.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </label>
      <label>
        Steps to reproduce
        <textarea
          required
          name="steps"
          minLength={10}
          maxLength={1500}
          placeholder="Start with the page you opened, then list each action."
        />
      </label>
      <label>
        Expected result
        <textarea required name="expected" minLength={3} maxLength={500} />
      </label>
      <label>
        Actual result
        <textarea required name="actual" minLength={3} maxLength={500} />
      </label>
      <button disabled={busy} className="primary">
        {busy ? "Saving…" : "Create issue"}
      </button>
    </form>
  );
}
