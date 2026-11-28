import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "../src/modules/auth/schema.js";

describe("registerSchema", () => {
  it("accepts a valid registration and lowercases the email", () => {
    const parsed = registerSchema.parse({
      username: "filmfan",
      email: "  Fan@Example.COM ",
      password: "supersecret",
    });
    expect(parsed.email).toBe("fan@example.com");
    expect(parsed.username).toBe("filmfan");
  });

  it("rejects short usernames", () => {
    expect(() =>
      registerSchema.parse({ username: "ab", email: "a@b.co", password: "supersecret" }),
    ).toThrow();
  });

  it("rejects invalid username characters", () => {
    expect(() =>
      registerSchema.parse({ username: "bad name", email: "a@b.co", password: "supersecret" }),
    ).toThrow();
  });

  it("rejects reserved usernames case-insensitively", () => {
    expect(() =>
      registerSchema.parse({ username: "AdMiN", email: "a@b.co", password: "supersecret" }),
    ).toThrow();
  });

  it("rejects passwords under 8 characters", () => {
    expect(() =>
      registerSchema.parse({ username: "filmfan", email: "a@b.co", password: "short" }),
    ).toThrow();
  });

  it("rejects invalid emails", () => {
    expect(() =>
      registerSchema.parse({ username: "filmfan", email: "not-an-email", password: "supersecret" }),
    ).toThrow();
  });
});

describe("loginSchema", () => {
  it("accepts credentials", () => {
    const parsed = loginSchema.parse({ email: "A@B.CO", password: "x" });
    expect(parsed.email).toBe("a@b.co");
  });

  it("requires a non-empty password", () => {
    expect(() => loginSchema.parse({ email: "a@b.co", password: "" })).toThrow();
  });
});
