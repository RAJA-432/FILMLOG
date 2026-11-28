import { z } from "zod";
import { usernameSchema } from "../auth/schema.js";

const emptyToUndefined = (value) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

export const usernameParamSchema = z.object({
  username: usernameSchema,
});

export const followListQuerySchema = z.object({
  page: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).default(1)),
  limit: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(100).default(20)),
});
