import AppError from "../utils/AppError.js";

// Friendly, safe API errors. Nothing here ever sends a stack trace, a database message, a file path,
// a query or a token to the browser: those are only written to the server log.
//
// Wire it up in app.js (see the Day 28 notes):
//   app.use("/api", databaseGuard(() => mongoose.connection.readyState === 1));
//   ...all your routes...
//   app.use("/api", apiNotFound);
//   app.use(errorHandler);

const DB_ERROR_NAMES = new Set([
  "MongoNetworkError",
  "MongoNetworkTimeoutError",
  "MongoServerSelectionError",
  "MongooseServerSelectionError",
  "MongoNotConnectedError",
  "MongoTopologyClosedError",
]);

const isDatabaseDown = (err) =>
  DB_ERROR_NAMES.has(err?.name) || /buffering timed out|topology was destroyed|ECONNREFUSED|ENOTFOUND.*mongodb/i.test(String(err?.message ?? ""));

const fail = (res, status, message, extra = {}) => res.status(status).json({ success: false, message, ...extra });

// While the database is down (or still connecting), answer at once with a clear 503 instead of letting
// every request hang until Mongoose gives up. Health checks are left alone so they can report the state.
export const databaseGuard = (isConnected) => (req, res, next) => {
  if (/\/health\/?$/i.test(req.path) || isConnected()) return next();
  res.set("Retry-After", "5");
  return fail(res, 503, "The service is temporarily unavailable. Please try again in a moment.", { code: "SERVICE_UNAVAILABLE" });
};

// Any /api address that no route handled.
export const apiNotFound = (req, res) => fail(res, 404, "We could not find what you asked for.", { code: "NOT_FOUND" });

// Keeps field messages short and plain for the browser.
const fieldErrors = (err) =>
  Object.fromEntries(
    Object.entries(err.errors ?? {})
      .slice(0, 20)
      .map(([field, detail]) => [field, String(detail?.message ?? "Invalid value.").slice(0, 200)])
  );

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  // Our own errors carry a message that is written for people.
  if (err instanceof AppError) {
    const status = Number(err.statusCode) >= 400 && Number(err.statusCode) < 600 ? Number(err.statusCode) : 500;
    if (status < 500) return fail(res, status, err.message);
  }

  let status = 500;
  let message = "Something went wrong on our side. Please try again.";
  let extra = {};

  if (err?.type === "entity.parse.failed") {
    status = 400;
    message = "The request could not be read. Please check what you sent and try again.";
  } else if (err?.type === "entity.too.large") {
    status = 413;
    message = "The request is too large.";
  } else if (err?.name === "ValidationError" && err.errors) {
    status = 400;
    message = "Some details are not valid. Please check the form and try again.";
    extra = { errors: fieldErrors(err) };
  } else if (err?.name === "CastError") {
    status = 400;
    message = "One of the values you sent is not valid.";
  } else if (err?.code === 11000) {
    status = 409;
    message = "This already exists. Please use a different value.";
  } else if (err?.name === "TokenExpiredError" || err?.name === "JsonWebTokenError" || err?.name === "NotBeforeError") {
    status = 401;
    message = "Your session has expired. Please log in again.";
    extra = { code: "SESSION_EXPIRED" };
  } else if (isDatabaseDown(err)) {
    status = 503;
    message = "The service is temporarily unavailable. Please try again in a moment.";
    extra = { code: "SERVICE_UNAVAILABLE" };
    res.set("Retry-After", "5");
  }

  // Full detail stays on the server. The stack is logged only outside production, and never the request body.
  const where = `${req.method} ${String(req.originalUrl ?? req.url ?? "").split("?")[0]}`;
  if (status >= 500) {
    console.error(`[${status}] ${where}: ${err?.name ?? "Error"}: ${err?.message ?? err}`);
    if (process.env.NODE_ENV !== "production" && err?.stack) console.error(err.stack);
  }
  return fail(res, status, message, extra);
}