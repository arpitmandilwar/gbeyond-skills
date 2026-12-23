// Removes "username:password@" from anything that looks like a MongoDB connection string.
export const redact = (text) =>
  String(text ?? "").replace(/(mongodb(?:\+srv)?:\/\/)[^@\s/]+@/gi, "$1<hidden>@");

// Turns a raw MongoDB/Mongoose error into a message that says what to fix.
// The connection string and credentials are never included.
export function describeDbError(error) {
  const message = error?.message ?? "";
  const lower = message.toLowerCase();
  let problem;

  if (
    error?.name === "MongoParseError" ||
    /invalid scheme|invalid connection string|invalid mongodb uri|uri malformed|must be escaped/i.test(message)
  ) {
    problem =
      "MONGODB_URI is not a valid MongoDB connection string. It must start with mongodb+srv:// or mongodb://. " +
      "If your password contains special characters such as @ : / or #, URL-encode them.";
  } else if (
    error?.code === 18 ||
    error?.codeName === "AuthenticationFailed" ||
    lower.includes("bad auth") ||
    lower.includes("authentication failed")
  ) {
    problem =
      "Authentication failed. Check the database username and password in MONGODB_URI. " +
      "This is the Database Access user, not your Atlas account login.";
  } else if (lower.includes("enotfound") || lower.includes("querysrv") || lower.includes("getaddrinfo")) {
    problem =
      "The cluster address could not be found. Check the host name in MONGODB_URI and your internet connection.";
  } else if (
    error?.name === "MongooseServerSelectionError" ||
    error?.name === "MongoServerSelectionError" ||
    lower.includes("whitelist") ||
    lower.includes("could not connect to any servers") ||
    lower.includes("timed out") ||
    lower.includes("etimedout") ||
    lower.includes("econnrefused")
  ) {
    problem =
      "Could not reach the MongoDB Atlas cluster (timed out). The most common cause is that your current IP address " +
      "is not allowed: open Atlas > Network Access and add it. Also check your internet connection and that the cluster is not paused.";
  } else {
    problem = "Could not connect to MongoDB.";
  }

  return `${problem}\nDetails: ${redact(message)}`;
}