import { z } from "zod";

const RESERVED = new Set([
  "admin",
  "administrator",
  "filmlog",
  "root",
  "support",
  "system",
  "tmdb",
]);

export const usernameSchema = z
  .string()
  .regex(/^[a-zA-Z0-9_]{3,30}$/, "Username must be 3-30 letters, numbers, or underscores")
  .refine((v) => !RESERVED.has(v.toLowerCase()), "Username is reserved");

export const emailSchema = z.string().trim().toLowerCase().email().max(255);

export const passwordSchema = z.string().min(8, "Password must be at least 8 characters").max(200);

export const registerSchema = z.object({
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1),
});
