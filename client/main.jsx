import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Bug,
  Plus,
  Search,
  X,
  RefreshCw,
  CircleDot,
  Clock3,
  CheckCircle2,
  Layers,
  ChevronRight,
} from "lucide-react";
import { statuses, priorities } from "../workflow.js";
import { request } from "./api.js";
import { IssueDetail } from "./IssueDetail.jsx";
import { ReportForm } from "./ReportForm.jsx";
import "./style.css";
const filters = ["All issues", ...statuses],
  icons = [Layers, CircleDot, Clock3, CheckCircle2];
function App() {
  const [items, setItems] = useState([]),
    [query, setQuery] = useState(""),
    [status, setStatus] = useState(filters[0]),
    [priority, setPriority] = useState("All priorities");
  const [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [formError, setFormError] = useState(""),
    [active, setActive] = useState(null);
  const dialog = useRef(null),
    generation = useRef(0);
  async function refresh() {
    const current = ++generation.current;
    setLoading(true);
    setError("");
    try {
      const list = await request();
      if (current === generation.current) setItems(list);
    } catch (e) {
      if (current === generation.current) setError(e.message);
    } finally {
      if (current === generation.current) setLoading(false);
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  function clear() {
    setQuery("");
    setPriority("All priorities");
    setStatus(filters[0]);
  }
  function open(issue) {
    setFormError("");
    setActive(issue);
    if (!dialog.current.open) dialog.current.showModal();
    if (!issue) dialog.current.querySelector("input")?.focus();
  }
  async function detail(id) {
    setBusy(true);
    setError("");
    setFormError("");
    try {
      open(await request("/" + id));
    } catch (e) {
      if (dialog.current.open) setFormError(e.message);
      else setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function save(data) {
    setBusy(true);
    setFormError("");
    try {
      const updated = await request(
        active ? "/" + active._id : "",
        active ? "PATCH" : "POST",
        data,
      );
      if (!active) clear();
      setActive(updated);
      await refresh();
      dialog.current.scrollTop = 0;
    } catch (e) {
      setFormError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const matches = items.filter(
    (i) =>
      (status === filters[0] || i.status === status) &&
      (priority === "All priorities" || priority === i.priority) &&
      i.title.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <header>
        <div>
          <strong>
            <Bug size={23} />
            ReproDesk
          </strong>
          <span>Engineering workspace</span>
        </div>
      </header>
      <main>
        <section>
          <div>
            <small>WORKSPACE / TRIAGE</small>
            <h1>Issue tracker</h1>
          </div>
          <button
            className="primary"
            onClick={() => open(null)}
            disabled={busy}
          >
            <Plus size={18} /> Report issue
          </button>
        </section>
        <nav aria-label="Filter by status">
          {filters.map((f, i) => {
            const Icon = icons[i];
            return (
              <button
                key={f}
                aria-pressed={f === status}
                onClick={() => setStatus(f)}
              >
                <Icon size={19} />
                {f}
                <b>{items.filter((x) => !i || x.status === f).length}</b>
              </button>
            );
          })}
        </nav>
        <div className="panel">
          <div className="tools">
            <div className="search">
              <Search size={18} />
              <input
                aria-label="Search issues"
                type="search"
                placeholder="Search issues by title"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <select
              aria-label="Filter by priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              {["All priorities", ...priorities].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <button
              title="Refresh issues"
              aria-label="Refresh issues"
              disabled={loading}
              onClick={refresh}
            >
              <RefreshCw size={17} />
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          <div className="row head">
            <span>Issue</span>
            <span>Priority</span>
            <span>Status</span>
            <span>Updated</span>
          </div>
          {matches.map((i) => (
            <button
              key={i._id}
              className="row"
              disabled={busy}
              onClick={() => detail(i._id)}
            >
              <span>{i.title}</span>
              <span className={i.priority}>● &nbsp;{i.priority}</span>
              <span className={"badge s" + statuses.indexOf(i.status)}>
                {i.status}
              </span>
              <time dateTime={i.updatedAt}>
                {new Date(i.updatedAt).toLocaleString("en-GB", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </time>
              <ChevronRight size={17} />
            </button>
          ))}
          {!matches.length && !error && (
            <div className="empty">
              {loading ? (
                "Loading issues…"
              ) : items.length ? (
                <>
                  <p>No issues match these filters.</p>
                  <button onClick={clear}>Clear filters</button>
                </>
              ) : (
                "No issues yet. Report your first bug above."
              )}
            </div>
          )}
          <footer>
            {matches.length} of {items.length} issues · Recently updated first
          </footer>
        </div>
      </main>
      <dialog
        ref={dialog}
        aria-label="Issue"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => {
          dialog.current.querySelector("form")?.reset();
          setActive(null);
          setFormError("");
        }}
      >
        <button
          className="close"
          disabled={busy}
          aria-label="Close"
          onClick={() => dialog.current.close()}
        >
          <X size={19} />
        </button>
        {active ? (
          <IssueDetail issue={active} save={save} busy={busy} />
        ) : (
          <ReportForm save={save} busy={busy} />
        )}
        {formError && (
          <div role="alert">
            {formError}
            {active && (
              <button type="button" onClick={() => detail(active._id)}>
                Reload issue
              </button>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
