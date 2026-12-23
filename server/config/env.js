import "dotenv/config";

const nodeEnv = process.env.NODE_ENV || "development";
const isProduction = nodeEnv === "production";

if (isProduction && !process.env.CLIENT_URL) {
  throw new Error("CLIENT_URL must be set when NODE_ENV is production.");
}

const clientOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Browsers reject a wildcard origin when credentials are enabled, so refuse it up front.
if (clientOrigins.includes("*")) {
  throw new Error("CLIENT_URL cannot be * because CORS credentials are enabled.");
}

const jwtSecret = (process.env.JWT_SECRET || "").trim();
if (jwtSecret.length < 32 || jwtSecret.startsWith("replace_with")) {
  throw new Error(
    "JWT_SECRET must be set in server/.env to a random string of at least 32 characters. See server/.env.example."
  );
}

const jwtExpiresIn = (process.env.JWT_EXPIRES_IN || "7d").trim();
if (!/^\d+[smhd]$/.test(jwtExpiresIn)) {
  throw new Error('JWT_EXPIRES_IN must be a number followed by s, m, h or d, for example "30m", "12h" or "7d".');
}

const cookieSameSite = (process.env.COOKIE_SAMESITE || "lax").trim().toLowerCase();
if (!["lax", "strict", "none"].includes(cookieSameSite)) {
  throw new Error("COOKIE_SAMESITE must be lax, strict or none.");
}
// SameSite=None only works on secure (HTTPS) cookies, and cookies are only secure in production.
if (cookieSameSite === "none" && !isProduction) {
  throw new Error("COOKIE_SAMESITE=none needs HTTPS, so it can only be used when NODE_ENV=production.");
}

const config = Object.freeze({
  nodeEnv,
  isProduction,
  port: Number(process.env.PORT) || 5000,
  clientOrigins,
  mongodbUri: (process.env.MONGODB_URI || "").trim(),
  jwtSecret,
  jwtExpiresIn,
  cookieSameSite,
});

export default config;