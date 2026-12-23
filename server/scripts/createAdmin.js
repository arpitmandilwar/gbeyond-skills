import readline from "node:readline";
import { connectDB, disconnectDB } from "../config/db.js";
import User from "../models/User.js";
import { EMAIL_PATTERN, NAME_PATTERN, PASSWORD_MAX_LENGTH } from "../utils/userRules.js";

// Controlled, one-time way to create the first admin. It only runs when you start it yourself,
// in a terminal, and there is no web endpoint for it. The password is typed hidden and is
// never stored in a file, an environment variable or the command history.

const ADMIN_PASSWORD_MIN_LENGTH = 12;

function ask(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer);
    });
    // After the prompt is printed, stop echoing what is typed.
    if (hidden) rl._writeToOutput = () => {};
  });
}

const confirm = async (question) => (await ask(`${question} (yes/no): `)).trim().toLowerCase() === "yes";

function checkPassword(password) {
  if (password.length < ADMIN_PASSWORD_MIN_LENGTH) return `Use at least ${ADMIN_PASSWORD_MIN_LENGTH} characters.`;
  if (password.length > PASSWORD_MAX_LENGTH) return `Use at most ${PASSWORD_MAX_LENGTH} characters.`;
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return "Include at least one letter and one number.";
  return "";
}

async function main() {
  if (!process.stdin.isTTY) {
    console.error("Run this script in an interactive terminal.");
    process.exitCode = 1;
    return;
  }

  await connectDB();

  const adminCount = await User.countDocuments({ role: "admin" });
  if (adminCount > 0) {
    console.log(`${adminCount} admin account(s) already exist.`);
    if (!(await confirm("Create or promote another admin?"))) return;
  }

  const email = (await ask("Admin email address: ")).trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    console.error("That is not a valid email address.");
    process.exitCode = 1;
    return;
  }

  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role === "admin") {
      console.log("That account is already an admin. Nothing to do.");
      return;
    }
    console.log(`An account with this email already exists (role: ${existing.role}).`);
    if (!(await confirm("Promote it to admin? Its password stays unchanged"))) return;
    existing.role = "admin";
    await existing.save();
    console.log("Done. The account is now an admin. Log out and log in again to use it.");
    return;
  }

  const fullName = (await ask("Full name: ")).trim().replace(/\s+/g, " ");
  if (fullName.length < 2 || fullName.length > 100 || !NAME_PATTERN.test(fullName)) {
    console.error("Enter a valid full name (letters only).");
    process.exitCode = 1;
    return;
  }

  const password = await ask(`Password (min ${ADMIN_PASSWORD_MIN_LENGTH} characters, hidden): `, { hidden: true });
  const problem = checkPassword(password);
  if (problem) {
    console.error(`Password rejected. ${problem}`);
    process.exitCode = 1;
    return;
  }
  const repeated = await ask("Repeat the password: ", { hidden: true });
  if (repeated !== password) {
    console.error("The passwords do not match.");
    process.exitCode = 1;
    return;
  }

  // The password is hashed by the User model before it is saved.
  await User.create({ fullName, email, password, role: "admin" });
  console.log(`Admin account created for ${email}.`);
}

try {
  await main();
} catch (error) {
  console.error("Could not create the admin account.");
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}