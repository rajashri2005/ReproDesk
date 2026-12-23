import mongoose from "mongoose";
import { app } from "./app.js";
import { once } from "node:events";
export async function start(uri, seed) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  if (seed) await seed();
  const server = app.listen(Number(process.env.PORT || 4100), "127.0.0.1");
  await once(server, "listening");
  console.log("ReproDesk http://127.0.0.1:" + server.address().port);
  return server;
}
