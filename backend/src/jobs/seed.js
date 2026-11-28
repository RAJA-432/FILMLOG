/**
 * Seeds a small, self-contained catalog so the app is usable on a fresh clone
 * without a TMDB API key.
 *
 *   npm run seed
 *
 * Idempotent: movies are upserted by tmdb_id and their genre links are
 * replaced. Existing ratings (avg_rating / rating_count) are left untouched.
 */
import "dotenv/config";
import argon2 from "argon2";
import { prisma } from "../config/prisma.js";

const DEMO_USER = {
  username: "testuser",
  email: "test@example.com",
  password: "supersecret",
};

const ADMIN_USER = {
  username: "admin",
  email: "admin@example.com",
  password: "admin12345",
};

const GENRES = [
  { name: "Action", slug: "action" },
  { name: "Sci-Fi", slug: "sci-fi" },
  { name: "Drama", slug: "drama" },
];

const MOVIES = [
  {
    tmdbId: 603,
    slug: "the-matrix-1999-603",
    title: "The Matrix",
    originalTitle: "The Matrix",
    releaseYear: 1999,
    runtime: 136,
    overview: "A hacker learns the truth about his reality.",
    tagline: "Free your mind.",
    genres: ["action", "sci-fi"],
  },
  {
    tmdbId: 272,
    slug: "batman-begins-2005-272",
    title: "Batman Begins",
    originalTitle: "Batman Begins",
    releaseYear: 2005,
    runtime: 140,
    overview: "Bruce Wayne becomes Batman.",
    tagline: "Evil fears the knight.",
    genres: ["action", "sci-fi"],
  },
  {
    tmdbId: 155,
    slug: "the-dark-knight-2008-155",
    title: "The Dark Knight",
    originalTitle: "The Dark Knight",
    releaseYear: 2008,
    runtime: 152,
    overview: "Batman faces the Joker.",
    tagline: "Why so serious?",
    genres: ["action", "sci-fi"],
  },
];

async function main() {
  for (const genre of GENRES) {
    await prisma.genre.upsert({
      where: { slug: genre.slug },
      update: { name: genre.name },
      create: genre,
    });
  }

  const genres = await prisma.genre.findMany({ select: { id: true, slug: true } });
  const genreIdBySlug = new Map(genres.map((g) => [g.slug, g.id]));

  for (const movie of MOVIES) {
    const fields = {
      slug: movie.slug,
      title: movie.title,
      originalTitle: movie.originalTitle,
      releaseYear: movie.releaseYear,
      runtime: movie.runtime,
      overview: movie.overview,
      tagline: movie.tagline,
    };

    const saved = await prisma.movie.upsert({
      where: { tmdbId: movie.tmdbId },
      update: fields,
      create: { tmdbId: movie.tmdbId, ...fields },
    });

    await prisma.movieGenre.deleteMany({ where: { movieId: saved.id } });
    await prisma.movieGenre.createMany({
      data: movie.genres.map((slug) => ({
        movieId: saved.id,
        genreId: genreIdBySlug.get(slug),
      })),
    });
  }

  console.log(`Seeded ${MOVIES.length} movies and ${GENRES.length} genres.`);

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: DEMO_USER.email }, { username: DEMO_USER.username }] },
    select: { id: true, username: true },
  });

  if (existing) {
    console.log(`Demo user already exists: ${existing.username} / ${DEMO_USER.password}`);
  } else {
    await prisma.user.create({
      data: {
        username: DEMO_USER.username,
        email: DEMO_USER.email,
        passwordHash: await argon2.hash(DEMO_USER.password, { type: argon2.argon2id }),
      },
    });
    console.log(`Created demo user: ${DEMO_USER.username} / ${DEMO_USER.password}`);
  }

  const existingAdmin = await prisma.user.findFirst({
    where: { OR: [{ email: ADMIN_USER.email }, { username: ADMIN_USER.username }] },
    select: { id: true, username: true },
  });

  if (existingAdmin) {
    await prisma.user.update({
      where: { id: existingAdmin.id },
      data: { role: "ADMIN" },
    });
    console.log(`Admin user already exists: ${existingAdmin.username} / ${ADMIN_USER.password}`);
  } else {
    await prisma.user.create({
      data: {
        username: ADMIN_USER.username,
        email: ADMIN_USER.email,
        passwordHash: await argon2.hash(ADMIN_USER.password, { type: argon2.argon2id }),
        role: "ADMIN",
      },
    });
    console.log(`Created admin user: ${ADMIN_USER.username} / ${ADMIN_USER.password}`);
  }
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
