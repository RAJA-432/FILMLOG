import { prisma } from "../../config/prisma.js";
import { recordActivity } from "../../utils/activities.js";
import { badRequest, forbidden, notFound } from "../../utils/errors.js";
import { meta } from "../../utils/pagination.js";

const logInclude = {
  movie: {
    select: {
      id: true,
      slug: true,
      title: true,
      releaseYear: true,
      posterUrl: true,
    },
  },
};

function toDto(log, viewerId) {
  const hidden = log.containsSpoilers && log.userId !== viewerId;
  return {
    id: log.id,
    userId: log.userId,
    movieId: log.movieId,
    watchedOn: log.watchedOn.toISOString().slice(0, 10),
    rating: log.rating === null ? null : Number(log.rating),
    reviewText: hidden ? null : log.reviewText,
    containsSpoilers: log.containsSpoilers,
    rewatch: log.rewatch,
    createdAt: log.createdAt,
    updatedAt: log.updatedAt,
    movie: log.movie,
  };
}

function watchedOnDate(value) {
  return new Date(`${value}T00:00:00.000Z`);
}

/**
 * Recompute the affected movie's aggregate rating inside the caller's
 * transaction. Only non-null ratings count toward the average and count.
 */
async function recomputeMovieRating(tx, movieId) {
  await tx.$executeRaw`
    UPDATE movies m SET
      avg_rating = COALESCE(
        (SELECT ROUND(AVG(l.rating), 2) FROM logs l
         WHERE l.movie_id = ${movieId} AND l.rating IS NOT NULL), 0.00),
      rating_count = (
        SELECT COUNT(*) FROM logs l
        WHERE l.movie_id = ${movieId} AND l.rating IS NOT NULL)
    WHERE m.id = ${movieId}`;
}

function assertSpoilerRule(reviewText, containsSpoilers) {
  if (containsSpoilers && reviewText === null) {
    throw badRequest("containsSpoilers requires reviewText");
  }
}

export async function createLog(userId, input) {
  const movie = await prisma.movie.findUnique({
    where: { id: input.movieId },
    select: { id: true },
  });
  if (!movie) throw notFound("Movie");

  const reviewText = input.reviewText ?? null;
  const containsSpoilers = input.containsSpoilers ?? false;
  assertSpoilerRule(reviewText, containsSpoilers);

  const log = await prisma.$transaction(async (tx) => {
    const created = await tx.log.create({
      data: {
        userId,
        movieId: input.movieId,
        watchedOn: watchedOnDate(input.watchedOn),
        rating: input.rating ?? null,
        reviewText,
        containsSpoilers,
        rewatch: input.rewatch ?? false,
      },
      include: logInclude,
    });
    await recomputeMovieRating(tx, input.movieId);
    await recordActivity(tx, { actorId: userId, type: "LOG_CREATED", logId: created.id });
    return created;
  });

  return toDto(log, userId);
}

export async function updateLog(userId, logId, input) {
  const existing = await prisma.log.findUnique({ where: { id: logId } });
  if (!existing) throw notFound("Log");
  if (existing.userId !== userId) throw forbidden("You can only edit your own logs");

  const reviewText = input.reviewText === undefined ? existing.reviewText : input.reviewText;
  const containsSpoilers =
    input.containsSpoilers === undefined ? existing.containsSpoilers : input.containsSpoilers;
  assertSpoilerRule(reviewText, containsSpoilers);

  const data = {};
  if (input.watchedOn !== undefined) data.watchedOn = watchedOnDate(input.watchedOn);
  if (input.rating !== undefined) data.rating = input.rating;
  if (input.reviewText !== undefined) data.reviewText = input.reviewText;
  if (input.containsSpoilers !== undefined) data.containsSpoilers = input.containsSpoilers;
  if (input.rewatch !== undefined) data.rewatch = input.rewatch;

  const log = await prisma.$transaction(async (tx) => {
    const updated = await tx.log.update({
      where: { id: logId },
      data,
      include: logInclude,
    });
    // A log update never changes its movie, so recompute that same movie.
    await recomputeMovieRating(tx, existing.movieId);
    return updated;
  });

  return toDto(log, userId);
}

export async function deleteLog(userId, logId) {
  const existing = await prisma.log.findUnique({
    where: { id: logId },
    select: { userId: true, movieId: true },
  });
  if (!existing) throw notFound("Log");
  if (existing.userId !== userId) throw forbidden("You can only delete your own logs");

  await prisma.$transaction(async (tx) => {
    // The linked activity row is removed by the log FK cascade.
    await tx.log.delete({ where: { id: logId } });
    await recomputeMovieRating(tx, existing.movieId);
  });
}

export async function getLog(logId, viewerId) {
  const log = await prisma.log.findUnique({ where: { id: logId }, include: logInclude });
  if (!log) throw notFound("Log");
  return toDto(log, viewerId);
}

export async function listMyLogs(userId, query) {
  const { movieId, page, limit } = query;
  const where = {
    userId,
    ...(movieId !== undefined ? { movieId } : {}),
  };
  const skip = (page - 1) * limit;

  const [logs, total] = await prisma.$transaction([
    prisma.log.findMany({
      where,
      orderBy: [{ watchedOn: "desc" }, { id: "desc" }],
      skip,
      take: limit,
      include: logInclude,
    }),
    prisma.log.count({ where }),
  ]);

  return { items: logs.map((log) => toDto(log, userId)), meta: meta(page, limit, total) };
}
