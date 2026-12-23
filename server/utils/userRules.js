export const DEGREES = ["B.Tech", "BCA", "MCA", "BBA", "B.Com", "BA", "B.Sc", "Other"];

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MOBILE_PATTERN = /^[6-9]\d{9}$/;
export const NAME_PATTERN = /^[\p{L}][\p{L}\s.'-]*$/u;

// Skills: short labels such as "React", "Node.js", "C++", "UI/UX".
export const MAX_SKILLS = 20;
export const MAX_SKILL_LENGTH = 40;
export const SKILL_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N}\s+#.\-/&()]*$/u;

export const PASSWORD_MIN_LENGTH = 8;
// bcrypt ignores everything after 72 bytes, so longer passwords are rejected instead of silently cut.
export const PASSWORD_MAX_LENGTH = 72;
export const BCRYPT_SALT_ROUNDS = 12;

// Same range as the registration form: last 10 years to 6 years ahead.
export function getGraduationYearRange() {
  const currentYear = new Date().getFullYear();
  return { min: currentYear - 10, max: currentYear + 6 };
}