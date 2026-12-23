import config from "../config/env.js";
import { getDbStatus } from "../config/db.js";

export const getHealth = (req, res) => {
  const database = getDbStatus();
  const databaseConnected = database === "connected";

  // The API is up, but the overall result is only "success" when the database is reachable too.
  res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    application: "GBeyond Skills",
    status: "API is running",
    database,
    environment: config.nodeEnv,
    timestamp: new Date().toISOString(),
  });
};