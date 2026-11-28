import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import { recordActivity } from "../../utils/activities.js";
import { badRequest, notFound } from "../../utils/errors.js";
import { meta } from "../../utils/pagination.js";

const userCardSelect = { id: true, username: true, avatarUrl: true };

async function userByUsername(username) {
  const user = await prisma.user.findUnique({
    where: { username },
    select: { id: true },
  });
  if (!user) throw notFound("User");
  return user;
}

/**
 * Follow a user. The self-follow guard lives here (service layer), not in the
 * DB, because a CHECK constraint cannot reference another row's id cleanly.
 * Following is idempotent: a duplicate follow creates no extra activity.
 */
export async function follow(followerId, username) {
  const target = await userByUsername(username);
  if (target.id === followerId) throw badRequest("You cannot follow yourself");

  await prisma.$transaction(async (tx) => {
    try {
      await tx.follow.create({ data: { followerId, followingId: target.id } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return; // already following
      }
      throw error;
    }
    await recordActivity(tx, {
      actorId: followerId,
      type: "USER_FOLLOWED",
      targetUserId: target.id,
    });
  });

  return { following: true };
}

/**
 * Unfollow a user. Removes the follow row and explicitly deletes the
 * USER_FOLLOWED activity it announced. No-op when not following.
 */
export async function unfollow(followerId, username) {
  const target = await userByUsername(username);

  await prisma.$transaction(async (tx) => {
    const deleted = await tx.follow.deleteMany({
      where: { followerId, followingId: target.id },
    });
    if (deleted.count > 0) {
      await tx.activity.deleteMany({
        where: {
          actorId: followerId,
          type: "USER_FOLLOWED",
          targetUserId: target.id,
        },
      });
    }
  });
}

export async function listFollowers(username, query) {
  const target = await userByUsername(username);
  const { page, limit } = query;
  const skip = (page - 1) * limit;

  const [rows, total] = await prisma.$transaction([
    prisma.follow.findMany({
      where: { followingId: target.id },
      orderBy: [{ createdAt: "desc" }, { followerId: "desc" }],
      skip,
      take: limit,
      select: { createdAt: true, follower: { select: userCardSelect } },
    }),
    prisma.follow.count({ where: { followingId: target.id } }),
  ]);

  return {
    items: rows.map((row) => ({ ...row.follower, followedAt: row.createdAt })),
    meta: meta(page, limit, total),
  };
}

export async function listFollowing(username, query) {
  const target = await userByUsername(username);
  const { page, limit } = query;
  const skip = (page - 1) * limit;

  const [rows, total] = await prisma.$transaction([
    prisma.follow.findMany({
      where: { followerId: target.id },
      orderBy: [{ createdAt: "desc" }, { followingId: "desc" }],
      skip,
      take: limit,
      select: { createdAt: true, following: { select: userCardSelect } },
    }),
    prisma.follow.count({ where: { followerId: target.id } }),
  ]);

  return {
    items: rows.map((row) => ({ ...row.following, followedAt: row.createdAt })),
    meta: meta(page, limit, total),
  };
}
