import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { validateRegistration } from "../validators/registerValidator.js";
import { BCRYPT_SALT_ROUNDS, EMAIL_PATTERN } from "../utils/userRules.js";
import { signAuthToken } from "../utils/token.js";
import { clearAuthCookie, setAuthCookie } from "../utils/authCookie.js";
import { toPublicUser } from "../utils/userResponse.js";

// Compared against when no account matches the email, so an unknown email takes about
// as long to reject as a wrong password does.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_SALT_ROUNDS);
const INVALID_CREDENTIALS = "Invalid email or password.";

export const register = async (req, res) => {
  const { values, errors } = validateRegistration(req.body);

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      success: false,
      message: "Please correct the errors and try again.",
      errors,
    });
  }

  const emailTaken = await User.exists({ email: values.email });
  if (emailTaken) {
    return res.status(409).json({
      success: false,
      message: "An account with this email already exists.",
      errors: { email: "An account with this email already exists." },
    });
  }

  // Fields are listed one by one. confirmPassword is never stored and the role is fixed
  // here, so nothing in the request can choose it. The password is hashed by the model.
  const user = await User.create({
    fullName: values.fullName,
    email: values.email,
    phone: values.phone,
    college: values.college,
    degree: values.degree,
    graduationYear: values.graduationYear,
    password: values.password,
    role: "student",
  });

  return res.status(201).json({
    success: true,
    message: "Student registered successfully",
    user: toPublicUser(user),
  });
};

export const login = async (req, res) => {
  // Non-string values (for example an object sent to try a NoSQL injection) become "".
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  const errors = {};
  if (!email) errors.email = "Email address is required.";
  if (!password) errors.password = "Password is required.";

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required.",
      errors,
    });
  }

  // The password hash is excluded from queries by default, so it is requested explicitly here.
  const user = EMAIL_PATTERN.test(email)
    ? await User.findOne({ email }).select("+password")
    : null;

  // The comparison always runs, so response time does not reveal whether the email exists.
  const passwordMatches = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);

  if (!user || !passwordMatches) {
    // The same message for an unknown email and a wrong password.
    return res.status(401).json({ success: false, message: INVALID_CREDENTIALS });
  }

  // Said only after the password is right, so it does not reveal which emails exist.
  if (user.isActive === false) {
    return res.status(403).json({
      success: false,
      message: "This account has been deactivated. Please contact support.",
    });
  }

  // The token goes only in the HTTP-only cookie, never in the response body.
  setAuthCookie(res, signAuthToken(user._id));

  return res.status(200).json({
    success: true,
    message: "Login successful",
    user: toPublicUser(user),
  });
};

export const logout = (req, res) => {
  clearAuthCookie(res);
  return res.status(200).json({ success: true, message: "Logged out successfully" });
};

export const me = (req, res) => {
  // req.user is set by requireAuth and holds only safe fields.
  return res.status(200).json({ success: true, user: req.user });
};