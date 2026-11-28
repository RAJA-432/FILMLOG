import { prisma } from "../../config/prisma.js";
import { env } from "../../config/env.js";
import { conflict, unauthenticated } from "../../utils/errors.js";
import {
  hashPassword,
  hashRefreshToken,
  newRefreshToken,
  refreshExpiryDate,
  signAccessToken,
  verifyPassword,
} from "../../utils/tokens.js";

export function toPublicUser(user) {
  return {
    id: user.id,
    username: user.username,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt,
  };
}

export function toPrivateUser(user) {
  return { ...toPublicUser(user), email: user.email, role: user.role };
}

async function issueTokens(db, userId) {
  const accessToken = signAccessToken(userId);
  const refreshToken = newRefreshToken();
  await db.refreshToken.create({
    data: {
      userId,
      tokenHash: hashRefreshToken(refreshToken),
      expiresAt: refreshExpiryDate(),
    },
  });
  return { accessToken, refreshToken };
}

export async function register(input) {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: input.email }, { username: input.username }] },
    select: { id: true },
  });
  if (existing) throw conflict("Email or username already in use");

  const passwordHash = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: {
      username: input.username,
      email: input.email,
      passwordHash,
    },
  });

  const tokens = await issueTokens(prisma, user.id);
  return { user: toPrivateUser(user), ...tokens };
}

export async function login(input) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const ok = user ? await verifyPassword(user.passwordHash, input.password) : false;
  if (!user || !ok) throw unauthenticated("Invalid email or password");

  const tokens = await issueTokens(prisma, user.id);
  return { user: toPrivateUser(user), ...tokens };
}

export async function rotateRefreshToken(rawToken) {
  const tokenHash = hashRefreshToken(rawToken);
  const row = await prisma.refreshToken.findUnique({ where: { tokenHash } });
  if (!row) throw unauthenticated("Invalid refresh token");

  if (row.revokedAt) {
    // Reuse of a rotated token: revoke every active token for this user.
    await prisma.refreshToken.updateMany({
      where: { userId: row.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    throw unauthenticated("Refresh token reuse detected");
  }

  if (row.expiresAt.getTime() <= Date.now()) {
    throw unauthenticated("Refresh token expired");
  }

  return prisma.$transaction(async (tx) => {
    await tx.refreshToken.update({
      where: { id: row.id },
      data: { revokedAt: new Date() },
    });
    const tokens = await issueTokens(tx, row.userId);
    await tx.refreshToken.deleteMany({
      where: { userId: row.userId, expiresAt: { lt: new Date(Date.now() - 30 * 86400_000) } },
    });
    return tokens;
  });
}

export async function logout(rawToken) {
  if (!rawToken) return;
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashRefreshToken(rawToken), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function getMe(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw unauthenticated("User no longer exists");
  return toPrivateUser(user);
}

export const authConfig = {
  refreshTtlDays: env.REFRESH_TOKEN_TTL_DAYS,
};
