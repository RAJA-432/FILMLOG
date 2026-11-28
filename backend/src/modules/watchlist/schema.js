import { z } from "zod";

const emptyToUndefined = (value) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

export const addWatchlistSchema = z.object({
  movieId: z.number({ required_error: "movieId is required" }).int().positive(),
});

export const movieIdParamSchema = z.object({
  movieId: z.coerce.number().int().positive(),
});

export const watchlistQuerySchema = z.object({
  page: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).default(1)),
  limit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(100).default(20)),
});
