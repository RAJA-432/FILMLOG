/**
 * Create or update the admin account.
 *
 *   npm --prefix backend run set:admin -- --email you@example.com --password "NewPass123"
 *   npm --prefix backend run set:admin -- --email you@example.com --password "NewPass123" --username yourname
 *
 * - If an admin already exists, it is updated.
 * - If none exists, one is created (a password is required).
 * - Omitting --password keeps the current password.
 */
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import argon2 from "argon2";

// Load backend/.env regardless of the current working directory.
const envPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../.env");
dotenv.config({ path: envPath });

const { prisma } = await import("../config/prisma.js");

function arg(name) {
  const prefix = `--${name}=`;
  const inline = process.argv.find((value) => value.startsWith(prefix));
  if (inline) return inline.slice(prefix.length);

  const index = process.argv.indexOf(`--${name}`);
  return index !== -1 ? process.argv[index + 1] : undefined;
}

const email = arg("email");
const password = arg("password");
const username = arg("username");

if (!email) {
  console.error(
    "Usage: npm --prefix backend run set:admin -- --email <email> [--password <password>] [--username <name>]",
  );
  process.exit(1);
}
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Invalid email address.");
  process.exit(1);
}
if (password !== undefined && password.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}
if (username !== undefined && !/^[a-zA-Z0-9_]{3,30}$/.test(username)) {
  console.error("Username must be 3-30 letters, numbers, or underscores.");
  process.exit(1);
}

async function main() {
  const existingAdmin = await prisma.user.findFirst({
    where: { role: "ADMIN" },
    select: { id: true },
  });
  const byEmail = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  const byUsername = username
    ? await prisma.user.findUnique({ where: { username }, select: { id: true } })
    : null;

  const targetId = existingAdmin?.id ?? byEmail?.id ?? byUsername?.id;

  const data = { email, role: "ADMIN" };
  if (username) data.username = username;
  if (password) {
    data.passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  }

  if (targetId) {
    await prisma.user.update({ where: { id: targetId }, data });
    console.log(`Updated admin: ${username ?? "(existing username)"} <${email}>`);
    return;
  }

  if (!password) {
    console.error("No admin exists yet; provide --password to create one.");
    process.exit(1);
  }

  await prisma.user.create({
    data: {
      username: username ?? "admin",
      email,
      passwordHash: data.passwordHash,
      role: "ADMIN",
    },
  });
  console.log(`Created admin: ${username ?? "admin"} <${email}>`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    if (error?.code === "P2002") {
      console.error("That email or username is already used by another account.");
    } else {
      console.error(error);
    }
    await prisma.$disconnect();
    process.exit(1);
  });
