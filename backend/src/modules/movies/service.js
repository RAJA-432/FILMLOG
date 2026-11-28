import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import { badRequest, notFound } from "../../utils/errors.js";
import { meta } from "../../utils/pagination.js";

const ORDER_SQL = {
  rating: Prisma.sql`m.avg_rating DESC, m.id DESC`,
  popularity: Prisma.sql`m.rating_count DESC, m.id DESC`,
  year: Prisma.sql`m.release_year DESC, m.id DESC`,
  title: Prisma.sql`m.title ASC, m.id ASC`,
};

const ORDER_PRISMA = {
  rating: [{ avgRating: "desc" }, { id: "desc" }],
  popularity: [{ ratingCount: "desc" }, { id: "desc" }],
  year: [{ releaseYear: "desc" }, { id: "desc" }],
  title: [{ title: "asc" }, { id: "asc" }],
};

const cardInclude = {
  genres: { select: { genre: { select: { slug: true, name: true } } } },
};

function toCard(movie) {
  return {
    id: movie.id,
    slug: movie.slug,
    title: movie.title,
    releaseYear: movie.releaseYear,
    posterUrl: movie.posterUrl,
    avgRating: Number(movie.avgRating),
    ratingCount: movie.ratingCount,
    genres: movie.genres.map((g) => ({ slug: g.genre.slug, name: g.genre.name })),
  };
}

async function resolveGenreId(slug) {
  if (!slug) return undefined;
  const genre = await prisma.genre.findUnique({ where: { slug }, select: { id: true } });
  if (!genre) throw badRequest(`Unknown genre: ${slug}`);
  return genre.id;
}

async function hydrate(ids) {
  if (ids.length === 0) return [];
  const movies = await prisma.movie.findMany({
    where: { id: { in: ids } },
    include: cardInclude,
  });
  const byId = new Map(movies.map((m) => [m.id, toCard(m)]));
  return ids.map((id) => byId.get(id)).filter((m) => m !== undefined);
}

export async function listMovies(query) {
  const { page, limit, search, genre, year, sort } = query;
  const skip = (page - 1) * limit;
  const genreId = await resolveGenreId(genre);

  if (search) {
    // The ngram fulltext parser can miss short terms (it only indexes
    // overlapping n-grams), so fall back to a substring match as well.
    // This keeps `?search=bat` matching "Batman Begins" while still using
    // the FULLTEXT index for longer queries.
    const like = `%${search.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    const conditions = [
      Prisma.sql`(
        MATCH(m.title, m.original_title) AGAINST (${search} IN BOOLEAN MODE)
        OR m.title LIKE ${like}
        OR m.original_title LIKE ${like}
      )`,
    ];
    if (genreId !== undefined) {
      conditions.push(
        Prisma.sql`EXISTS (SELECT 1 FROM movie_genres mg WHERE mg.movie_id = m.id AND mg.genre_id = ${genreId})`,
      );
    }
    if (year !== undefined) {
      conditions.push(Prisma.sql`m.release_year = ${year}`);
    }
    const whereSql = Prisma.join(conditions, " AND ");

    const idRows = await prisma.$queryRaw`
      SELECT m.id FROM movies m
      WHERE ${whereSql}
      ORDER BY ${ORDER_SQL[sort]}
      LIMIT ${limit} OFFSET ${skip}`;

    const countRows = await prisma.$queryRaw`
      SELECT COUNT(*) AS total FROM movies m
      WHERE ${whereSql}`;

    const total = Number(countRows[0]?.total ?? 0);
    const items = await hydrate(idRows.map((r) => r.id));
    return { items, meta: meta(page, limit, total) };
  }

  const where = {
    ...(year !== undefined ? { releaseYear: year } : {}),
    ...(genreId !== undefined ? { genres: { some: { genreId } } } : {}),
  };

  const [movies, total] = await prisma.$transaction([
    prisma.movie.findMany({
      where,
      orderBy: ORDER_PRISMA[sort],
      skip,
      take: limit,
      include: cardInclude,
    }),
    prisma.movie.count({ where }),
  ]);

  return { items: movies.map(toCard), meta: meta(page, limit, total) };
}

export async function getMovie(idOrSlug, viewerId) {
  const numeric = /^\d+$/.test(idOrSlug) ? Number(idOrSlug) : undefined;
  const movie = await prisma.movie.findFirst({
    where: numeric !== undefined ? { id: numeric } : { slug: idOrSlug },
    include: {
      genres: cardInclude.genres,
      cast: {
        orderBy: [{ billingOrder: "asc" }, { id: "asc" }],
        take: 20,
        include: { person: { select: { id: true, name: true, photoUrl: true } } },
      },
      crew: {
        orderBy: [{ job: "asc" }, { creditOrder: "asc" }, { id: "asc" }],
        include: { person: { select: { id: true, name: true, photoUrl: true } } },
      },
    },
  });

  if (!movie) throw notFound("Movie");

  let viewer;
  if (viewerId !== undefined) {
    const [logCount, latest] = await prisma.$transaction([
      prisma.log.count({ where: { userId: viewerId, movieId: movie.id } }),
      prisma.log.findFirst({
        where: { userId: viewerId, movieId: movie.id },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: { rating: true },
      }),
    ]);
    viewer = {
      logCount,
      latestRating:
        latest?.rating === null || latest?.rating === undefined ? null : Number(latest.rating),
    };
  }

  return {
    ...toCard(movie),
    tmdbId: movie.tmdbId,
    originalTitle: movie.originalTitle,
    runtime: movie.runtime,
    overview: movie.overview,
    tagline: movie.tagline,
    backdropUrl: movie.backdropUrl,
    cast: movie.cast.map((c) => ({
      id: c.person.id,
      name: c.person.name,
      character: c.characterName,
      photoUrl: c.person.photoUrl,
    })),
    crew: movie.crew.map((c) => ({
      id: c.person.id,
      name: c.person.name,
      job: c.job,
      photoUrl: c.person.photoUrl,
    })),
    ...(viewer ? { viewer } : {}),
  };
}

export async function listMovieLogs(idOrSlug, page, limit, viewerId) {
  const numeric = /^\d+$/.test(idOrSlug) ? Number(idOrSlug) : undefined;
  const movie = await prisma.movie.findFirst({
    where: numeric !== undefined ? { id: numeric } : { slug: idOrSlug },
    select: { id: true },
  });
  if (!movie) throw notFound("Movie");

  const where = {
    movieId: movie.id,
    reviewText: { not: null },
  };
  const skip = (page - 1) * limit;

  const [logs, total] = await prisma.$transaction([
    prisma.log.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip,
      take: limit,
      include: { user: { select: { id: true, username: true, avatarUrl: true } } },
    }),
    prisma.log.count({ where }),
  ]);

  const items = logs.map((log) => {
    const isAuthor = viewerId !== undefined && viewerId === log.userId;
    const hidden = log.containsSpoilers && !isAuthor;
    return {
      id: log.id,
      rating: log.rating === null ? null : Number(log.rating),
      reviewText: hidden ? null : log.reviewText,
      containsSpoilers: log.containsSpoilers,
      watchedOn: log.watchedOn,
      createdAt: log.createdAt,
      user: log.user,
    };
  });

  return { items, meta: meta(page, limit, total) };
}

function slugify(input) {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 240);
}

function buildSlug(title, year, tmdbId) {
  const base = slugify(title) || "movie";
  return `${base}${year ? `-${year}` : ""}-${tmdbId}`;
}

async function attachGenres(tx, movieId, genreSlugs) {
  for (const slug of genreSlugs) {
    const genre = await tx.genre.upsert({
      where: { slug },
      update: {},
      create: { slug, name: slug },
    });
    await tx.movieGenre.create({ data: { movieId, genreId: genre.id } });
  }
}

export async function createMovie(input) {
  const slug = input.slug ?? buildSlug(input.title, input.releaseYear, input.tmdbId);

  const movie = await prisma.$transaction(async (tx) => {
    const created = await tx.movie.create({
      data: {
        tmdbId: input.tmdbId,
        slug,
        title: input.title,
        originalTitle: input.originalTitle ?? null,
        releaseYear: input.releaseYear ?? null,
        runtime: input.runtime ?? null,
        overview: input.overview ?? null,
        tagline: input.tagline ?? null,
        posterUrl: input.posterUrl ?? null,
        backdropUrl: input.backdropUrl ?? null,
      },
    });
    if (input.genreSlugs?.length) {
      await attachGenres(tx, created.id, input.genreSlugs);
    }
    return created;
  });

  return getMovie(String(movie.id));
}

export async function updateMovie(idOrSlug, input) {
  const numeric = /^\d+$/.test(idOrSlug) ? Number(idOrSlug) : undefined;
  const existing = await prisma.movie.findFirst({
    where: numeric !== undefined ? { id: numeric } : { slug: idOrSlug },
    select: { id: true },
  });
  if (!existing) throw notFound("Movie");

  const data = {};
  for (const key of [
    "slug",
    "title",
    "originalTitle",
    "releaseYear",
    "runtime",
    "overview",
    "tagline",
    "posterUrl",
    "backdropUrl",
  ]) {
    if (input[key] !== undefined) data[key] = input[key];
  }

  await prisma.$transaction(async (tx) => {
    if (Object.keys(data).length > 0) {
      await tx.movie.update({ where: { id: existing.id }, data });
    }
    if (input.genreSlugs !== undefined) {
      await tx.movieGenre.deleteMany({ where: { movieId: existing.id } });
      if (input.genreSlugs.length > 0) {
        await attachGenres(tx, existing.id, input.genreSlugs);
      }
    }
  });

  return getMovie(String(existing.id));
}

export async function deleteMovie(idOrSlug) {
  const numeric = /^\d+$/.test(idOrSlug) ? Number(idOrSlug) : undefined;
  const existing = await prisma.movie.findFirst({
    where: numeric !== undefined ? { id: numeric } : { slug: idOrSlug },
    select: { id: true },
  });
  if (!existing) throw notFound("Movie");

  // Logs, watchlist, favorites, list items and activities cascade from the FK.
  await prisma.movie.delete({ where: { id: existing.id } });
}
