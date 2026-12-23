export const toPublicUser = (user) => ({
  id: user._id.toString(),
  fullName: user.fullName,
  email: user.email,
  phone: user.phone,
  college: user.college,
  degree: user.degree,
  graduationYear: user.graduationYear,
  skills: Array.from(user.skills ?? []),
  role: user.role,
  createdAt: user.createdAt,
});