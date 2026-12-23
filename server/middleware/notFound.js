import AppError from "../utils/AppError.js";

// Runs when no route matched. Passes a 404 to the error handler so the response format is consistent.
export const notFound = (req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};