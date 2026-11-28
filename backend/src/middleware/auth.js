import { prisma } from "../config/prisma.js";
import { forbidden, unauthenticated } from "../utils/errors.js";
import { verifyAccessToken } from "../utils/tokens.js";

function bearerToken(req) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return undefined;
  return header.slice("Bearer ".length);
}

export function requireAuth(req, _res, next) {
  const token = bearerToken(req);
  if (!token) {
    next(unauthenticated());
    return;
  }
  try {
    const payload = verifyAccessToken(token);
    req.userId = Number(payload.sub);
    next();
  } catch {
    next(unauthenticated("Invalid or expired access token"));
  }
}

export function optionalAuth(req, _res, next) {
  const token = bearerToken(req);
  if (!token) {
    next();
    return;
  }
  try {
    const payload = verifyAccessToken(token);
    req.userId = Number(payload.sub);
  } catch {
    // Ignore invalid tokens on optional routes.
  }
  next();
}

/**
 * Requires an authenticated user whose role is ADMIN. The role is read from
 * the database (not the token) so revoking admin access takes effect at once.
 */
export async function requireAdmin(req, _res, next) {
  if (!req.userId) {
    next(unauthenticated());
    return;
  }
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { role: true },
    });
    if (!user || user.role !== "ADMIN") {
      next(forbidden("Admin access required"));
      return;
    }
    next();
  } catch (error) {
    next(error);
  }
}
