import { prisma } from "../../config/prisma.js";
import { badRequest, notFound } from "../../utils/errors.js";

const movieCardSelect = {
  id: true,
  slug: true,
  title: true,
  releaseYear: true,
  posterUrl: true,
};

export async function getProfile(username, viewerId) {
  const user = await prisma.user.findUnique({
    where: { username },
    select: { id: true, username: true, bio: true, avatarUrl: true, createdAt: true },
  });
  if (!user) throw notFound("User");

  const [logs, followers, following, favorites, recentLogs] = await prisma.$transaction([
    prisma.log.count({ where: { userId: user.id } }),
    prisma.follow.count({ where: { followingId: user.id } }),
    prisma.follow.count({ where: { followerId: user.id } }),
    prisma.favorite.findMany({
      where: { userId: user.id },
      orderBy: { position: "asc" },
      select: { position: true, movie: { select: movieCardSelect } },
    }),
    prisma.log.findMany({
      where: { userId: user.id },
      orderBy: [{ watchedOn: "desc" }, { id: "desc" }],
      take: 5,
      select: {
        id: true,
        userId: true,
        watchedOn: true,
        rating: true,
        reviewText: true,
        containsSpoilers: true,
        movie: { select: movieCardSelect },
      },
    }),
  ]);

  let isFollowing = false;
  if (viewerId !== undefined) {
    const relation = await prisma.follow.findUnique({
      where: { followerId_followingId: { followerId: viewerId, followingId: user.id } },
      select: { followerId: true },
    });
    isFollowing = Boolean(relation);
  }

  return {
    ...user,
    isSelf: viewerId === user.id,
    isFollowing,
    counts: {
      logs,
      followers,
      following,
      favorites: favorites.length,
    },
    favorites,
    recentLogs: recentLogs.map((log) => {
      const hidden = log.containsSpoilers && log.userId !== viewerId;
      return {
        id: log.id,
        watchedOn: log.watchedOn.toISOString().slice(0, 10),
        rating: log.rating === null ? null : Number(log.rating),
        reviewText: hidden ? null : log.reviewText,
        containsSpoilers: log.containsSpoilers,
        movie: log.movie,
      };
    }),
  };
}

export async function updateMe(userId, input) {
  const data = {};
  if (input.bio !== undefined) data.bio = input.bio;
  if (input.avatarUrl !== undefined) data.avatarUrl = input.avatarUrl;

  return prisma.user.update({
    where: { id: userId },
    data,
    select: { id: true, username: true, bio: true, avatarUrl: true, createdAt: true },
  });
}

export async function getFavorites(userId) {
  return prisma.favorite.findMany({
    where: { userId },
    orderBy: { position: "asc" },
    select: { position: true, movie: { select: movieCardSelect } },
  });
}

export async function replaceFavorites(userId, movieIds) {
  const unique = [...new Set(movieIds)];
  if (unique.length > 4) throw badRequest("At most 4 favorites are allowed");

  if (unique.length > 0) {
    const found = await prisma.movie.count({ where: { id: { in: unique } } });
    if (found !== unique.length) throw badRequest("One or more movies do not exist");
  }

  await prisma.$transaction(async (tx) => {
    await tx.favorite.deleteMany({ where: { userId } });
    if (unique.length > 0) {
      await tx.favorite.createMany({
        data: unique.map((movieId, index) => ({ userId, movieId, position: index + 1 })),
      });
    }
  });

  return getFavorites(userId);
}
