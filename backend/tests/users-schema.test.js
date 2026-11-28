import { describe, expect, it } from "vitest";
import { favoritesSchema, updateMeSchema } from "../src/modules/users/schema.js";
import { addWatchlistSchema, watchlistQuerySchema } from "../src/modules/watchlist/schema.js";

describe("updateMeSchema", () => {
  it("rejects an empty update", () => {
    expect(() => updateMeSchema.parse({})).toThrow();
  });

  it("trims and accepts a bio", () => {
    const parsed = updateMeSchema.parse({ bio: "  Film lover  " });
    expect(parsed.bio).toBe("Film lover");
  });

  it("turns a blank bio into null", () => {
    const parsed = updateMeSchema.parse({ bio: "   " });
    expect(parsed.bio).toBeNull();
  });

  it("accepts a valid avatar URL", () => {
    const parsed = updateMeSchema.parse({ avatarUrl: "https://example.com/a.png" });
    expect(parsed.avatarUrl).toBe("https://example.com/a.png");
  });

  it("rejects a non-URL avatar", () => {
    expect(() => updateMeSchema.parse({ avatarUrl: "not a url" })).toThrow();
  });

  it("rejects a bio over 2000 characters", () => {
    expect(() => updateMeSchema.parse({ bio: "x".repeat(2001) })).toThrow();
  });
});

describe("favoritesSchema", () => {
  it("deduplicates ids while preserving order", () => {
    const parsed = favoritesSchema.parse({ movieIds: [3, 1, 3, 2] });
    expect(parsed.movieIds).toEqual([3, 1, 2]);
  });

  it("accepts up to 4 unique ids", () => {
    expect(() => favoritesSchema.parse({ movieIds: [1, 2, 3, 4] })).not.toThrow();
  });

  it("rejects more than 4 unique ids", () => {
    expect(() => favoritesSchema.parse({ movieIds: [1, 2, 3, 4, 5] })).toThrow();
  });

  it("allows an empty list (clears favorites)", () => {
    const parsed = favoritesSchema.parse({ movieIds: [] });
    expect(parsed.movieIds).toEqual([]);
  });

  it("rejects non-positive ids", () => {
    expect(() => favoritesSchema.parse({ movieIds: [0] })).toThrow();
  });
});

describe("watchlist schemas", () => {
  it("requires a positive movieId", () => {
    expect(() => addWatchlistSchema.parse({})).toThrow();
    expect(() => addWatchlistSchema.parse({ movieId: 0 })).toThrow();
    expect(addWatchlistSchema.parse({ movieId: 7 }).movieId).toBe(7);
  });

  it("applies pagination defaults", () => {
    const parsed = watchlistQuerySchema.parse({});
    expect(parsed.page).toBe(1);
    expect(parsed.limit).toBe(20);
  });
});
