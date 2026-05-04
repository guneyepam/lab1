const app = require("./app");
const { connectDb } = require("./config/db");
const { env, ensureRequiredEnv } = require("./config/env");

async function start() {
  ensureRequiredEnv();
  await connectDb();

  app.listen(env.port, () => {
    console.log(`Server running on http://localhost:${env.port}`);
  });
}

start().catch((error) => {
  console.error("Startup failed:", error);
  process.exit(1);
});
