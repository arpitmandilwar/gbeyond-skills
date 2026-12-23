import jwt from "jsonwebtoken";
import config from "../config/env.js";

const ALGORITHM = "HS256";

export const signAuthToken = (userId) =>
  jwt.sign({ sub: userId.toString() }, config.jwtSecret, {
    algorithm: ALGORITHM,
    expiresIn: config.jwtExpiresIn,
  });

// Throws if the token is invalid or expired. Only HS256 is accepted.
export const verifyAuthToken = (token) =>
  jwt.verify(token, config.jwtSecret, { algorithms: [ALGORITHM] });