import { z } from "zod";
import { usernameSchema } from "../auth/schema.js";

const emptyToUndefined = (value) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

export const updateMeSchema = z
  .object({
    bio: z.preprocess((value) => {
      if (typeof value !== "string") return value;
      const trimmed = value.trim();
      return trimmed === "" ? null : trimmed;
    }, z.string().max(2_000, "bio must be 2000 characters or fewer").nullable().optional()),
    avatarUrl: z.preprocess(
      emptyToUndefined,
      z.string().url("avatarUrl must be a valid URL").max(500).nullable().optional(),
    ),
  })
  .refine((value) => Object.keys(value).length > 0, { message: "No fields to update" });

export const favoritesSchema = z.object({
  movieIds: z
    .array(z.number().int().positive())
    .transform((ids) => [...new Set(ids)])
    .refine((ids) => ids.length <= 4, "At most 4 favorites are allowed"),
});

export const usernameParamSchema = z.object({
  username: usernameSchema,
});
