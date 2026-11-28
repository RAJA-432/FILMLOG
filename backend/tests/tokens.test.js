import { describe, expect, it } from "vitest";
import {
  hashPassword,
  hashRefreshToken,
  newRefreshToken,
  signAccessToken,
  verifyAccessToken,
  verifyPassword,
} from "../src/utils/tokens.js";

describe("password hashing", () => {
  it("verifies the correct password", async () => {
    const hash = await hashPassword("correct horse battery staple");
    expect(hash).not.toContain("correct horse");
    await expect(verifyPassword(hash, "correct horse battery staple")).resolves.toBe(true);
  });

  it("rejects the wrong password", async () => {
    const hash = await hashPassword("correct horse battery staple");
    await expect(verifyPassword(hash, "wrong password")).resolves.toBe(false);
  });
});

describe("access tokens", () => {
  it("round-trips a user id", () => {
    const token = signAccessToken(42);
    const payload = verifyAccessToken(token);
    expect(payload.sub).toBe("42");
    expect(payload.typ).toBe("access");
  });

  it("rejects a tampered token", () => {
    const token = signAccessToken(42);
    expect(() => verifyAccessToken(`${token}x`)).toThrow();
  });
});

describe("refresh tokens", () => {
  it("generates distinct tokens", () => {
    const a = newRefreshToken();
    const b = newRefreshToken();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(40);
  });

  it("hashes deterministically", () => {
    const token = newRefreshToken();
    expect(hashRefreshToken(token)).toBe(hashRefreshToken(token));
    expect(hashRefreshToken(token)).not.toBe(token);
    expect(hashRefreshToken(token)).toHaveLength(64);
  });
});
