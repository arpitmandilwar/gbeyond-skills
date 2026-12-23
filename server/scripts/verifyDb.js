import mongoose from "mongoose";
import { connectDB, disconnectDB } from "../config/db.js";

try {
  await connectDB();

  const started = Date.now();
  await mongoose.connection.db.admin().ping();

  console.log(`Ping succeeded in ${Date.now() - started} ms.`);
  console.log("MongoDB Atlas is reachable and your credentials work.");
} catch (error) {
  console.error("Database verification failed.");
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}