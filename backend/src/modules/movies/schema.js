import { z } from "zod";

const emptyToUndefined = (v) => (typeof v === "string" && v.trim() === "" ? undefined : v);

export const sortKeys = ["rating", "popularity", "year", "title"];

export const listMoviesQuery = z.object({
  search: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(2, "Search needs at least 2 characters").max(200).optional(),
  ),
  genre: z.preprocess(emptyToUndefined, z.string().trim().min(1).max(100).optional()),
  year: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1870).max(2100).optional()),
  sort: z.preprocess(emptyToUndefined, z.enum(sortKeys).default("popularity")),
  page: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).default(1)),
  limit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(100).default(20)),
});

export const idOrSlugParam = z.object({
  idOrSlug: z.string().trim().min(1).max(300),
});

const movieFields = {
  title: z.string().trim().min(1, "title is required").max(300),
  originalTitle: z.string().trim().max(300).nullable().optional(),
  releaseYear: z.number().int().min(1870).max(2100).nullable().optional(),
  runtime: z.number().int().min(1).max(1000).nullable().optional(),
  overview: z.string().max(20_000).nullable().optional(),
  tagline: z.string().max(500).nullable().optional(),
  posterUrl: z.string().url("posterUrl must be a valid URL").max(500).nullable().optional(),
  backdropUrl: z.string().url("backdropUrl must be a valid URL").max(500).nullable().optional(),
  genreSlugs: z.array(z.string().trim().min(1).max(100)).optional(),
};

export const createMovieSchema = z.object({
  tmdbId: z.number({ required_error: "tmdbId is required" }).int().positive(),
  slug: z.string().trim().min(1).max(300).optional(),
  ...movieFields,
});

export const updateMovieSchema = z
  .object({
    slug: z.string().trim().min(1).max(300).optional(),
    ...movieFields,
    title: movieFields.title.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: "No fields to update" });
