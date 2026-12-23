import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { Issue } from "./issue.js";
import { start } from "./start.js";
const examples = [
  [
    "CSV export ignores the selected date range",
    "High",
    "Open",
    "Select last week in Reports and export CSV.",
    "Only last week's entries",
    "All entries since January",
  ],
  [
    "Search loses focus after the first character",
    "Medium",
    "In progress",
    "Open the project list and type a project name.",
    "The whole query appears",
    "Only the first letter appears",
  ],
  [
    "Expired invite opens a blank page",
    "High",
    "Open",
    "Open an invitation that expired yesterday.",
    "An option to request a new invite",
    "The page is blank",
  ],
  [
    "Mobile navigation overlaps the profile menu",
    "Low",
    "Resolved",
    "Open the profile menu at a width of 375px.",
    "The menu fits the screen",
    "Navigation covers the menu",
  ],
  [
    "Upload progress stalls at 99%",
    "Medium",
    "In progress",
    "Upload a PDF larger than 1 MB on a slow connection.",
    "A completion message",
    "The progress bar stays visible",
  ],
  [
    "Calendar skips the last day of the month",
    "Medium",
    "Open",
    "Select a month with 31 days in the calendar.",
    "31 days are visible",
    "Only 30 days appear",
  ],
];
async function seed() {
  for (const [title, priority, status, steps, expected, actual] of examples
    .slice()
    .reverse()) {
    const history = [{ status: "Open", note: "Issue reported" }];
    if (status !== "Open")
      history.push({ status: "In progress", note: "Reproduced in Chrome" });
    if (status === "Resolved")
      history.push({
        status,
        note: "Adjusted the menu width and retested at 375px.",
      });
    await Issue.create({
      title,
      priority,
      status,
      steps,
      expected,
      actual,
      history,
      version: history.length - 1,
    });
  }
}

export async function startDemo(port) {
  const db = await MongoMemoryServer.create({
    binary: { version: process.env.MONGOMS_VERSION || "7.0.24" },
  });

  try {
    const server = await start(db.getUri(), seed, port);
    async function stop() {
      await new Promise((resolve) => server.close(resolve));
      await mongoose.disconnect();
      await db.stop();
    }
    return { server, stop };
  } catch (e) {
    await mongoose.disconnect();
    await db.stop();
    throw e;
  }
}
