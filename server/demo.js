import { startDemo } from "./demo-server.js";
const { stop } = await startDemo();
process.once("SIGINT", stop);
process.once("SIGTERM", stop);
