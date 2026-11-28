import { z } from "zod";

const emptyToUndefined = (value) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const today = () => new Date().toISOString().slice(0, 10);

const watchedOnSchema = z
  .string({ required_error: "watchedOn is required" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "watchedOn must use YYYY-MM-DD")
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }, "watchedOn must be a real calendar date")
  .refine((value) => value <= today(), "watchedOn cannot be in the future");

const ratingSchema = z
  .number({ invalid_type_error: "rating must be a number" })
  .int("rating must be a whole number")
  .min(1, "rating must be between 1 and 10")
  .max(10, "rating must be between 1 and 10")
  .nullable()
  .optional();

const reviewTextSchema = z.preprocess((value) => {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}, z.string().max(10_000, "reviewText must be 10000 characters or fewer").nullable().optional());

const commonFields = {
  rating: ratingSchema,
  reviewText: reviewTextSchema,
  containsSpoilers: z
    .boolean({ invalid_type_error: "containsSpoilers must be a boolean" })
    .optional(),
  rewatch: z.boolean({ invalid_type_error: "rewatch must be a boolean" }).optional(),
};

export const createLogSchema = z
  .object({
    movieId: z.number({ required_error: "movieId is required" }).int().positive(),
    watchedOn: watchedOnSchema,
    ...commonFields,
  })
  .superRefine((value, ctx) => {
    if (value.containsSpoilers && (value.reviewText ?? null) === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["containsSpoilers"],
        message: "containsSpoilers requires reviewText",
      });
    }
  });

export const updateLogSchema = z
  .object({
    watchedOn: watchedOnSchema.optional(),
    ...commonFields,
  })
  .superRefine((value, ctx) => {
    if (value.containsSpoilers === true && value.reviewText === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["containsSpoilers"],
        message: "containsSpoilers requires reviewText",
      });
    }
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "No fields to update",
  });

export const logIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const diaryQuerySchema = z.object({
  movieId: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
  page: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).default(1)),
  limit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(100).default(20)),
});
