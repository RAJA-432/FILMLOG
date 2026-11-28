/**
 * Imports movies from TMDB into the local catalog.
 *
 * Usage:
 *   npm run import:tmdb -- --pages 20
 *
 * Idempotent: every movie is upserted by tmdb_id, and its genres, cast, and
 * crew rows are replaced. Running twice produces the same row counts.
 */
import "dotenv/config";
import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";

const TMDB_BASE = "https://api.themoviedb.org/3";
const IMAGE_BASE = "https://image.tmdb.org/t/p/w500";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function tmdbGet(path) {
  if (!env.TMDB_API_KEY) {
    throw new Error("TMDB_API_KEY is not set in backend/.env");
  }
  const url = new URL(`${TMDB_BASE}${path}`);
  url.searchParams.set("api_key", env.TMDB_API_KEY);
  url.searchParams.set("language", "en-US");

  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(url);
    if (res.ok) return await res.json();
    if (res.status === 429 || res.status >= 500) {
      const retryAfter = Number(res.headers.get("retry-after") ?? "0");
      const wait = retryAfter > 0 ? retryAfter * 1000 : attempt * 1000;
      console.warn(`TMDB ${res.status} for ${path}; retrying in ${wait}ms (${attempt}/4)`);
      await sleep(wait);
      continue;
    }
    throw new Error(`TMDB ${res.status} ${res.statusText} for ${path}`);
  }
  throw new Error(`TMDB request failed after retries: ${path}`);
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

function movieSlug(title, year, tmdbId) {
  const base = slugify(title) || "movie";
  return `${base}${year ? `-${year}` : ""}-${tmdbId}`;
}

function parseYear(releaseDate) {
  if (!releaseDate) return null;
  const year = Number(releaseDate.slice(0, 4));
  return Number.isFinite(year) && year > 1870 ? year : null;
}

const KEPT_JOBS = new Set([
  "Director",
  "Writer",
  "Screenplay",
  "Producer",
  "Composer",
  "Original Music Composer",
  "Director of Photography",
  "Editor",
]);

async function upsertMovie(details) {
  const year = parseYear(details.release_date);
  const slug = movieSlug(details.title, year, details.id);

  await prisma.$transaction(async (tx) => {
    const movie = await tx.movie.upsert({
      where: { tmdbId: details.id },
      create: {
        tmdbId: details.id,
        slug,
        title: details.title,
        originalTitle: details.original_title,
        releaseYear: year,
        runtime: details.runtime,
        overview: details.overview,
        tagline: details.tagline,
        posterUrl: details.poster_path ? `${IMAGE_BASE}${details.poster_path}` : null,
        backdropUrl: details.backdrop_path ? `${IMAGE_BASE}${details.backdrop_path}` : null,
      },
      update: {
        slug,
        title: details.title,
        originalTitle: details.original_title,
        releaseYear: year,
        runtime: details.runtime,
        overview: details.overview,
        tagline: details.tagline,
        posterUrl: details.poster_path ? `${IMAGE_BASE}${details.poster_path}` : null,
        backdropUrl: details.backdrop_path ? `${IMAGE_BASE}${details.backdrop_path}` : null,
      },
      select: { id: true },
    });

    await tx.movieGenre.deleteMany({ where: { movieId: movie.id } });
    for (const genre of details.genres ?? []) {
      const genreSlug = slugify(genre.name);
      const row = await tx.genre.upsert({
        where: { slug: genreSlug },
        create: { name: genre.name, slug: genreSlug },
        update: { name: genre.name },
        select: { id: true },
      });
      await tx.movieGenre.create({
        data: { movieId: movie.id, genreId: row.id },
      });
    }

    await tx.movieCast.deleteMany({ where: { movieId: movie.id } });
    await tx.movieCrew.deleteMany({ where: { movieId: movie.id } });

    const cast = (details.credits?.cast ?? []).slice(0, 20);
    for (const member of cast) {
      const person = await tx.person.upsert({
        where: { tmdbId: member.id },
        create: {
          tmdbId: member.id,
          name: member.name,
          photoUrl: member.profile_path ? `${IMAGE_BASE}${member.profile_path}` : null,
        },
        update: {
          name: member.name,
          photoUrl: member.profile_path ? `${IMAGE_BASE}${member.profile_path}` : null,
        },
        select: { id: true },
      });
      await tx.movieCast.create({
        data: {
          movieId: movie.id,
          personId: person.id,
          characterName: (member.character ?? "").slice(0, 255),
          billingOrder: member.order ?? 0,
        },
      });
    }

    const crew = (details.credits?.crew ?? []).filter((c) => KEPT_JOBS.has(c.job));
    const seen = new Set();
    for (const member of crew) {
      const job = member.job.toUpperCase().replace(/\s+/g, "_");
      const key = `${member.id}:${job}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const person = await tx.person.upsert({
        where: { tmdbId: member.id },
        create: {
          tmdbId: member.id,
          name: member.name,
          photoUrl: member.profile_path ? `${IMAGE_BASE}${member.profile_path}` : null,
        },
        update: {
          name: member.name,
          photoUrl: member.profile_path ? `${IMAGE_BASE}${member.profile_path}` : null,
        },
        select: { id: true },
      });
      await tx.movieCrew.create({
        data: { movieId: movie.id, personId: person.id, job, creditOrder: 0 },
      });
    }
  });
}

function parsePages(argv) {
  const idx = argv.indexOf("--pages");
  const raw = idx >= 0 ? argv[idx + 1] : undefined;
  const pages = Number(raw ?? "10");
  if (!Number.isInteger(pages) || pages < 1 || pages > 500) {
    throw new Error("--pages must be an integer between 1 and 500");
  }
  return pages;
}

async function main() {
  const pages = parsePages(process.argv.slice(2));
  let imported = 0;
  let failed = 0;

  for (let page = 1; page <= pages; page++) {
    const list = await tmdbGet(`/movie/popular?page=${page}`);
    console.log(`page ${page}/${pages}: ${list.results.length} movies`);

    for (const item of list.results) {
      try {
        const details = await tmdbGet(`/movie/${item.id}?append_to_response=credits`);
        await upsertMovie(details);
        imported++;
      } catch (err) {
        failed++;
        console.error(`failed movie ${item.id}:`, err instanceof Error ? err.message : err);
      }
      await sleep(40);
    }
  }

  console.log(`imported ${imported}, failed ${failed}`);
  if (imported === 0) process.exitCode = 1;
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
