import { test } from "node:test";
import assert from "node:assert/strict";
import { startDemo } from "../server/demo-server.js";

test("demo ignores the configured database and discards edits after restart", async () => {
  const original = process.env.MONGODB_URI;
  process.env.MONGODB_URI = "mongodb://127.0.0.1:1/unused";
  try {
    for (const first of [true, false]) {
      const { server, stop } = await startDemo(0);
      try {
        const url = "http://127.0.0.1:" + server.address().port + "/api/issues";
        const res = await fetch(url);
        assert.equal(res.status, 200);
        const issues = await res.json();
        assert.equal(issues.length, 6);
        assert.equal(new Set(issues.map((issue) => issue._id)).size, 6);
        assert.equal(new Set(issues.map((issue) => issue.title.trim())).size, 6);
        for (const issue of issues) {
          assert.match(issue._id, /^[a-f0-9]{24}$/i);
          assert.ok(issue.title.trim());
          assert.ok(Date.parse(issue.createdAt) <= Date.now());
        }
        if (first) {
          const saved = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: "Temporary issue",
              steps: "Start the demo server",
              expected: "Six issues",
              actual: "Seven issues",
              priority: "Low",
            }),
          });
          assert.equal(saved.status, 201);
          await saved.json();
          assert.equal((await (await fetch(url)).json()).length, 7);
        }
      } finally {
        await stop();
      }
    }
  } finally {
    if (original === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = original;
  }
});
