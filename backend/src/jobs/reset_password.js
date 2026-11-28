import "dotenv/config";
import argon2 from "argon2";
import { prisma } from "../config/prisma.js";

const PASSWORD = "supersecret";

async function main() {
  const user = await prisma.user.findFirst({ where: { username: "testuser" } });
  if (!user) throw new Error("user not found");

  user.passwordHash = await argon2.hash(PASSWORD, { type: argon2.argon2id });
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: user.passwordHash } });
  console.log("Password reset for testuser ->", PASSWORD);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
