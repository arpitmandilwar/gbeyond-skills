import mongoose from "mongoose";
import config from "./env.js";
import { describeDbError, redact } from "../utils/dbErrors.js";

const STATES = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

// Live connection state reported by Mongoose, used by the health endpoint.
export const getDbStatus = () => STATES[mongoose.connection.readyState] ?? "unknown";

let listenersRegistered = false;
// Set when we close the connection ourselves (script finished or server shutting down),
// so that a deliberate disconnect is not reported as a lost connection.
let closingOnPurpose = false;

// Logs connection loss and recovery after the first successful connection.
// Mongoose reconnects on its own.
function registerDbListeners() {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on("disconnected", () => {
    if (closingOnPurpose) return;
    console.warn("MongoDB connection lost. Mongoose will keep trying to reconnect.");
  });
  mongoose.connection.on("reconnected", () => {
    console.log("MongoDB connection restored.");
  });
  mongoose.connection.on("error", (error) => {
    console.error("MongoDB connection error:", redact(error.message));
  });
}

export async function connectDB() {
  const uri = config.mongodbUri;

  if (!uri || uri === "your_mongodb_connection_string") {
    throw new Error("MONGODB_URI is not set. Add your MongoDB Atlas connection string to server/.env.");
  }

  registerDbListeners();

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  } catch (error) {
    throw new Error(describeDbError(error), { cause: error });
  }

  console.log(`MongoDB connected (database: ${mongoose.connection.name}).`);
}

export async function disconnectDB() {
  closingOnPurpose = true;
  await mongoose.disconnect();
}