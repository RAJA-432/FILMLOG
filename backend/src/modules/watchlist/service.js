import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import { notFound } from "../../utils/errors.js";
import { meta } from "../../utils/pagination.js";

const movieCardSelect = {
  id: true,
  slug: true,
  title: true,
  releaseYear: true,
  posterUrl: true,
};

export async function listWatchlist(userId, query) {
  const { page, limit } = query;
  const skip = (page - 1) * limit;

  const [items, total] = await prisma.$transaction([
    prisma.watchlist.findMany({
      where: { userId },
      orderBy: [{ createdAt: "desc" }, { movieId: "desc" }],
      skip,
      take: limit,
      select: { createdAt: true, movie: { select: movieCardSelect } },
    }),
    prisma.watchlist.count({ where: { userId } }),
  ]);

  return { items, meta: meta(page, limit, total) };
}

/**
 * Adding is idempotent: it never creates an activity and never duplicates a row.
 * Returns `created: false` when the movie was already on the watchlist.
 */
export async function addToWatchlist(userId, movieId) {
  const movie = await prisma.movie.findUnique({
    where: { id: movieId },
    select: { id: true },
  });
  if (!movie) throw notFound("Movie");

  try {
    await prisma.watchlist.create({ data: { userId, movieId } });
    return { created: true };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { created: false };
    }
    throw error;
  }
}

export async function removeFromWatchlist(userId, movieId) {
  await prisma.watchlist.deleteMany({ where: { userId, movieId } });
}
