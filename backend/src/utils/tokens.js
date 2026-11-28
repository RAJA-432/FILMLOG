import crypto from "node:crypto";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const hashPassword = (password) => argon2.hash(password, { type: argon2.argon2id });

export const verifyPassword = (hash, password) => argon2.verify(hash, password);

export const signAccessToken = (userId) =>
  jwt.sign({ sub: String(userId), typ: "access" }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.ACCESS_TOKEN_TTL,
  });

export const verifyAccessToken = (token) => {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET);
  if (payload.typ !== "access" || typeof payload.sub !== "string") {
    throw new Error("Invalid token type");
  }
  return { sub: payload.sub, typ: "access" };
};

export const newRefreshToken = () => crypto.randomBytes(32).toString("base64url");

export const hashRefreshToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

export const refreshExpiryDate = () =>
  new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
