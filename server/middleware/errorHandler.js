import config from "../config/env.js";

// Express recognises error middleware by its four parameters, so `next` must stay.
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || "Something went wrong.";
  let fieldErrors;
  // True for errors whose own text can contain submitted values (such as a password).
  let containsSubmittedData = false;

  if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON in the request body.";
  } else if (err.type === "entity.too.large") {
    statusCode = 413;
    message = "The request body is too large.";
  } else if (err.code === 11000) {
    // MongoDB duplicate key (for example a second account with the same email)
    statusCode = 409;
    const field = Object.keys(err.keyPattern ?? {})[0];
    message = field === "email" ? "An account with this email already exists." : "This record already exists.";
    if (field === "email") fieldErrors = { email: message };
    containsSubmittedData = true;
  } else if (err.name === "ValidationError" && err.errors) {
    // Mongoose validation failure. The route validator normally catches these first.
    statusCode = 400;
    message = "Some fields are invalid.";
    fieldErrors = Object.fromEntries(Object.keys(err.errors).map((path) => [path, "Invalid value."]));
    containsSubmittedData = true;
  }

  const isServerError = statusCode >= 500;

  if (isServerError) {
    console.error(err);
    if (config.isProduction) {
      message = "Something went wrong on the server.";
    }
  }

  const body = { success: false, message };
  if (fieldErrors) body.errors = fieldErrors;

  // Diagnostic details are only sent in development, and never for errors that may hold user data.
  if (!config.isProduction && !containsSubmittedData) {
    body.details = { name: err.name, stack: err.stack };
  }

  res.status(statusCode).json(body);
};