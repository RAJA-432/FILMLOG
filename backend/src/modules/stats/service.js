import { prisma } from "../../config/prisma.js";

export async function getMyStats(userId) {
  const [
    totalLogs,
    ratedLogs,
    avg,
    ratings,
    watchlistCount,
    favoritesCount,
    followers,
    following,
    topRated,
  ] = await prisma.$transaction([
    prisma.log.count({ where: { userId } }),
    prisma.log.count({ where: { userId, rating: { not: null } } }),
    prisma.log.aggregate({ where: { userId, rating: { not: null } }, _avg: { rating: true } }),
    prisma.log.findMany({ where: { userId, rating: { not: null } }, select: { rating: true } }),
    prisma.watchlist.count({ where: { userId } }),
    prisma.favorite.count({ where: { userId } }),
    prisma.follow.count({ where: { followingId: userId } }),
    prisma.follow.count({ where: { followerId: userId } }),
    prisma.log.findMany({
      where: { userId, rating: { not: null } },
      orderBy: [{ rating: "desc" }, { id: "desc" }],
      take: 5,
      select: { rating: true, movie: { select: { id: true, slug: true, title: true } } },
    }),
  ]);

  const ratingDistribution = {};
  for (let value = 1; value <= 10; value += 1) {
    ratingDistribution[value] = 0;
  }
  for (const row of ratings) {
    const value = Number(row.rating);
    if (value >= 1 && value <= 10) {
      ratingDistribution[value] += 1;
    }
  }

  return {
    totalLogs,
    ratedLogs,
    averageRating: avg._avg.rating === null ? null : Number(avg._avg.rating),
    ratingDistribution,
    watchlistCount,
    favoritesCount,
    followers,
    following,
    topRated: topRated.map((row) => ({ rating: Number(row.rating), movie: row.movie })),
  };
}
