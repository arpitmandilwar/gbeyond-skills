import config from "./config/env.js";
import app from "./app.js";
import { connectDB, disconnectDB } from "./config/db.js";
import User from "./models/User.js";

async function start() {
  try {
    await connectDB();
    // Make sure the unique email index exists before any registration can happen.
    await User.init();
  } catch (error) {
    console.error("Could not start the server because the database setup failed.");
    console.error(error.message);
    process.exit(1);
  }

  const server = app.listen(config.port, () => {
    console.log(`GBeyond Skills API running in ${config.nodeEnv} mode on port ${config.port}`);
  });

  server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      console.error(`Port ${config.port} is already in use. Stop the other process or change PORT in .env.`);
    } else {
      console.error("Server failed to start:", error.message);
    }
    process.exit(1);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received. Shutting down.`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

start();