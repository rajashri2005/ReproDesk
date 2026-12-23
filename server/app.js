import express from "express";
import helmet from "helmet";
import { fileURLToPath } from "node:url";
import { ZodError } from "zod";
import { Issue, fields, change } from "./issue.js";
import { nextStatus } from "../workflow.js";
export const app = express();
app.use(
  helmet({
    strictTransportSecurity: false,
    contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
  }),
);
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.get("Sec-Fetch-Site") === "cross-site")
    return res
      .status(403)
      .json({ error: "Use the local app to access issues." });
  if (["PATCH", "POST"].includes(req.method) && !req.is("application/json"))
    return res.status(415).json({ error: "Send JSON." });
  next();
});
app.use(express.json({ limit: "24kb" }));
app.get("/api/issues", async (req, res) => {
  res.json(
    await Issue.find()
      .sort({ updatedAt: -1 })
      .select("-history -steps -expected -actual")
      .lean(),
  );
});
app.post("/api/issues", async (req, res) => {
  const input = fields.parse(req.body);
  const issue = await Issue.create({
    ...input,
    history: [{ status: "Open", note: "Issue reported" }],
  });
  res
    .status(201)
    .location("/api/issues/" + issue.id)
    .json(issue);
});
app.param("id", (req, res, next, id) =>
  /^[a-f0-9]{24}$/i.test(id)
    ? next()
    : res.status(400).json({ error: "Invalid issue ID." }),
);
app.get("/api/issues/:id", async (req, res) => {
  const issue = await Issue.findById(req.params.id).lean();
  if (!issue) return res.status(404).json({ error: "Issue not found." });
  res.json(issue);
});
app.patch("/api/issues/:id", async (req, res) => {
  const { version, status, note } = change.parse(req.body);
  const current = await Issue.findById(req.params.id)
    .select("version status")
    .lean();
  if (!current) return res.status(404).json({ error: "Issue not found." });
  const conflict = () =>
    res
      .status(409)
      .json({
        error: "Another tab changed this issue. Reload it before continuing.",
      });
  if (current.version !== version) return conflict();
  if (nextStatus[current.status] !== status)
    return res.status(422).json({ error: "Invalid status transition." });
  if (status !== "In progress" && note.length < 5)
    return res
      .status(422)
      .json({
        error:
          "Explain the fix or why you reopened this issue (5 characters minimum).",
      });
  // Only one editor can advance a given revision. Record the event in the same write.
  const updated = await Issue.findOneAndUpdate(
    { _id: current._id, version },
    {
      $set: { status },
      $inc: { version: 1 },
      $push: { history: { status, note, at: new Date() } },
    },
    { returnDocument: "after", runValidators: true },
  );
  if (!updated) return conflict();
  res.json(updated);
});
app.use("/api", (req, res) =>
  res.status(404).json({ error: "Unknown endpoint." }),
);
app.use(express.static(fileURLToPath(new URL("../dist", import.meta.url))));
app.use((err, req, res, next) => {
  if (err instanceof ZodError)
    return res
      .status(400)
      .json({
        error: err.issues
          .map((i) => i.path.join(".") + " " + i.message)
          .join(". "),
      });
  if (err.type === "entity.parse.failed")
    return res.status(400).json({ error: "Invalid JSON." });
  if (err.status === 413)
    return res.status(413).json({ error: "Report too large." });
  console.error("Request failed", err.name);
  res
    .status(500)
    .json({ error: "Unable to process this request. Please retry." });
});
