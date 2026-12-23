import mongoose from "mongoose";
import { z } from "zod";
import { statuses, priorities } from "../workflow.js";
export const fields = z.strictObject({
  title: z.string().trim().min(5).max(100),
  steps: z.string().trim().min(10).max(1500),
  expected: z.string().trim().min(3).max(500),
  actual: z.string().trim().min(3).max(500),
  priority: z.enum(priorities),
});
export const change = z.strictObject({
  version: z.number().int().nonnegative(),
  status: z.enum(statuses),
  note: z.string().trim().max(400).default(""),
});
const schema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    steps: String,
    expected: String,
    actual: String,
    priority: { type: String, enum: priorities, required: true },
    status: { type: String, enum: statuses, default: "Open" },
    version: { type: Number, default: 0 },
    history: [
      { status: String, note: String, at: { type: Date, default: Date.now } },
    ],
  },
  { timestamps: true, versionKey: false },
);
schema.index({ updatedAt: -1 });
export const Issue = mongoose.model("Issue", schema);
