import jwt from "jsonwebtoken";
import config from "../config/env.js";

export const AUTH_COOKIE_NAME = "gbeyond_token";

// The same options are used to set and to clear the cookie, so clearing always matches.
const baseOptions = {
  httpOnly: true, // JavaScript in the browser cannot read this cookie
  secure: config.isProduction, // HTTPS only in production
  sameSite: config.cookieSameSite,
  path: "/",
};

export function setAuthCookie(res, token) {
  // The cookie lives exactly as long as the token.
  const { exp } = jwt.decode(token);
  const maxAge = exp * 1000 - Date.now();
  res.cookie(AUTH_COOKIE_NAME, token, { ...baseOptions, maxAge });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, baseOptions);
}