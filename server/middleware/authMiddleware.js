import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import { AUTH_COOKIE_NAME, clearAuthCookie } from "../utils/authCookie.js";
import { verifyAuthToken } from "../utils/token.js";
import { toPublicUser } from "../utils/userResponse.js";

const OBJECT_ID = /^[a-f0-9]{24}$/i;

const rejectSession = (res, next, message) => {
  clearAuthCookie(res); // a bad or expired cookie is removed from the browser
  return next(new AppError(message, 401));
};

export const requireAuth = async (req, res, next) => {
  const token = req.cookies?.[AUTH_COOKIE_NAME];

  if (typeof token !== "string" || !token) {
    return next(new AppError("Authentication required. Please log in.", 401));
  }

  let payload;
  try {
    payload = verifyAuthToken(token);
  } catch (error) {
    return rejectSession(
      res,
      next,
      error.name === "TokenExpiredError"
        ? "Your session has expired. Please log in again."
        : "Your session is not valid. Please log in again."
    );
  }

  if (typeof payload.sub !== "string" || !OBJECT_ID.test(payload.sub)) {
    return rejectSession(res, next, "Your session is not valid. Please log in again.");
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    return rejectSession(res, next, "Your session is not valid. Please log in again.");
  }

  // A deactivated account is signed out and refused, even if its cookie is still valid.
  if (user.isActive === false) {
    clearAuthCookie(res);
    return next(new AppError("Your account has been deactivated. Please contact support.", 403));
  }

  // Only safe fields are attached. The password hash is never loaded.
  req.user = toPublicUser(user);
  next();
};

// Use after requireAuth.
export const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) return next(new AppError("Authentication required. Please log in.", 401));
    if (!roles.includes(req.user.role)) {
      return next(new AppError("You do not have permission to do this.", 403));
    }
    next();
  };