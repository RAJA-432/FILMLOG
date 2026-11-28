import { describe, expect, it } from "vitest";
import { followListQuerySchema, usernameParamSchema } from "../src/modules/follows/schema.js";

describe("follow schemas", () => {
  it("validates usernames", () => {
    expect(usernameParamSchema.parse({ username: "alice_1" }).username).toBe("alice_1");
    expect(() => usernameParamSchema.parse({ username: "a" })).toThrow();
  });

  it("defaults pagination for follow lists", () => {
    expect(followListQuerySchema.parse({})).toEqual({ page: 1, limit: 20 });
  });

  it("coerces page and limit from the query string", () => {
    expect(followListQuerySchema.parse({ page: "2", limit: "50" })).toEqual({ page: 2, limit: 50 });
  });

  it("rejects an oversized page limit", () => {
    expect(() => followListQuerySchema.parse({ limit: "101" })).toThrow();
  });
});
