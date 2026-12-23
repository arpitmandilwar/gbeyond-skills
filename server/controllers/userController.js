import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import { toPublicUser } from "../utils/userResponse.js";
import { validateProfileUpdate } from "../validators/profileValidator.js";

export const getProfile = (req, res) => {
  // req.user is set by requireAuth from the verified token and holds only safe fields.
  return res.status(200).json({ success: true, user: req.user });
};

export const updateProfile = async (req, res) => {
  const { values, errors } = validateProfileUpdate(req.body);

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      success: false,
      message: errors.form || "Please correct the errors and try again.",
      errors,
    });
  }

  // The id comes from the verified JWT, never from the request body or URL.
  const user = await User.findById(req.user.id);
  if (!user) {
    throw new AppError("Your session is not valid. Please log in again.", 401);
  }

  // Fields are assigned one by one. Email, role and password are never touched here.
  user.fullName = values.fullName;
  user.phone = values.phone;
  user.college = values.college;
  user.degree = values.degree;
  user.graduationYear = values.graduationYear;
  if (values.skills !== undefined) user.skills = values.skills;

  await user.save();

  return res.status(200).json({
    success: true,
    message: "Profile updated successfully.",
    user: toPublicUser(user),
  });
};