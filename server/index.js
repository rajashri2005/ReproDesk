import "dotenv/config";
import mongoose from "mongoose";
import { start } from "./start.js";
try {
  await start(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/reprodesk");
} catch {
  console.error(
    "Start MongoDB, check the port and MONGODB_URI, or use npm run demo.",
  );
  await mongoose.disconnect();
  process.exitCode = 1;
}
