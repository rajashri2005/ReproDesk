import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import { app } from "../server/app.js";
import { Issue } from "../server/issue.js";
let db;
const api = request(app),
  path = "/api/issues";
const report = {
  title: "Export loses filters",
  steps: "Filter by month and export.",
  expected: "Filtered CSV",
  actual: "All rows",
  priority: "High",
};
const create = async () => (await api.post(path).send(report).expect(201)).body;
before(async () => {
  db = await MongoMemoryServer.create();
  await mongoose.connect(db.getUri());
});
after(async () => {
  await mongoose.disconnect();
  await db?.stop();
});
beforeEach(() => Issue.deleteMany({}).exec());
test("list summaries omit details, full reports persist", async () => {
  const issue = await create();
  const list = (await api.get(path).expect(200)).body;
  assert.equal(list.length, 1);
  assert.equal(list[0].steps, undefined);
  assert.equal(
    (await api.get(path + "/" + issue._id)).body.actual,
    report.actual,
  );
});
test("invalid fields and client-supplied statuses cannot create records", async () => {
  for (const p of [
    { title: "     " },
    { priority: "Urgent" },
    { status: "Resolved" },
    { steps: 123 },
  ])
    await api
      .post(path)
      .send({ ...report, ...p })
      .expect(400);
  assert.equal(await Issue.countDocuments(), 0);
});
test("missing and malformed IDs are distinct", async () => {
  await api.get(path + "/bad").expect(400);
  await api.get(path + "/" + new mongoose.Types.ObjectId()).expect(404);
});
test("status changes require evidence and retain an ordered timeline", async () => {
  const url = path + "/" + (await create())._id;
  const update = (version, status, note) =>
    api.patch(url).send({ version, status, note });
  await update(0, "Resolved", "Skip triage").expect(422);
  await update(0, "In progress").expect(200);
  await update(1, "Resolved", "  ").expect(422);
  await update(1, "Resolved", "Fixed export query").expect(200);
  const result = await update(2, "Open", "Still fails in Firefox").expect(200);
  assert.deepEqual(
    result.body.history.map((e) => e.status),
    ["Open", "In progress", "Resolved", "Open"],
  );
});
test("concurrent tabs advance a revision exactly once", async () => {
  const issue = await create();
  const replies = await Promise.all(
    [1, 2].map(() =>
      api
        .patch(path + "/" + issue._id)
        .send({ version: 0, status: "In progress" }),
    ),
  );
  assert.deepEqual(replies.map((r) => r.status).sort(), [200, 409]);
  const saved = await Issue.findById(issue._id);
  assert.equal(saved.version, 1);
  assert.equal(saved.status, "In progress");
  assert.deepEqual(saved.history.map((entry) => entry.status), ["Open", "In progress"]);
});
test("malformed JSON and cross-site submissions are rejected", async () => {
  await api.post(path).type("json").send("{").expect(400);
  await api
    .post(path)
    .set("Sec-Fetch-Site", "cross-site")
    .send(report)
    .expect(403);
});
test("invalid updates leave the current version and history unchanged", async () => {
  const issue = await create();
  const url = path + "/" + issue._id;
  for (const patch of [
    { status: "In progress" },
    { version: -1, status: "In progress" },
    { version: 0, status: "In progress", note: "a".repeat(401) },
    { version: 0, status: "Resolved", history: [] },
  ]) {
    await api.patch(url).send(patch).expect(400);
  }
  const saved = await Issue.findById(issue._id);
  assert.equal(saved.version, 0);
  assert.equal(saved.history.length, 1);
});
test("only JSON reports within the request limit are accepted", async () => {
  await api.post(path).type("text").send("hello").expect(415);
  await api
    .post(path)
    .send({ ...report, steps: "x".repeat(25000) })
    .expect(413);
  assert.equal(await Issue.countDocuments(), 0);
});
test("a creation response links to the saved resource and omits caching", async () => {
  const result = await api
    .post(path)
    .send(report)
    .expect(201)
    .expect("Cache-Control", "no-store");
  assert.equal(result.headers.location, path + "/" + result.body._id);
  const detail = await api.get(result.headers.location).expect(200);
  assert.deepEqual(detail.body, result.body);
});
test("report validation trims input before enforcing field limits", async () => {
  const saved = await api
    .post(path)
    .send({ ...report, title: "  Valid  ", steps: "a".repeat(1500) })
    .expect(201);
  assert.equal(saved.body.title, "Valid");
  for (const extra of [
    { title: "  four  " },
    { title: "a".repeat(101) },
    { steps: "a".repeat(1501) },
    { actual: "   " },
  ])
    await api
      .post(path)
      .send({ ...report, ...extra })
      .expect(400);
  assert.equal(await Issue.countDocuments(), 1);
});
test("400 characters are accepted and blank resolution notes cannot advance a report", async () => {
  const url = path + "/" + (await create())._id;
  const note = "a".repeat(400);
  await api
    .patch(url)
    .send({ status: "In progress", version: 0, note })
    .expect(200);
  await api
    .patch(url)
    .send({ status: "Resolved", version: 1, note: "     " })
    .expect(422);
  const result = await api.get(url).expect(200);
  assert.equal(result.body.history[1].note, note);
  assert.equal(result.body.version, 1);
  assert.equal(result.body.status, "In progress");
});

test("whitespace cannot reopen a resolved report or change its audit trail", async () => {
  const url = path + "/" + (await create())._id;
  const update = (version, status, note) =>
    api.patch(url).send({ version, status, note });
  await update(0, "In progress", "Reproduced locally").expect(200);
  await update(1, "Resolved", "Fixed the date filter").expect(200);
  const before = (await api.get(url).expect(200)).body;
  assert.equal(before.status, "Resolved");
  await update(2, "Open", "    \t   ").expect(422);
  const after = (await api.get(url).expect(200)).body;
  assert.deepEqual(after, before);
});
