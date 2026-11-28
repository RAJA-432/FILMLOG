import { describe, expect, it } from "vitest";
import { createMovieSchema, updateMovieSchema } from "../src/modules/movies/schema.js";

describe("createMovieSchema", () => {
  it("accepts a minimal movie", () => {
    const parsed = createMovieSchema.parse({ tmdbId: 999, title: "New Movie" });
    expect(parsed.tmdbId).toBe(999);
    expect(parsed.title).toBe("New Movie");
  });

  it("requires tmdbId and title", () => {
    expect(() => createMovieSchema.parse({ title: "No id" })).toThrow();
    expect(() => createMovieSchema.parse({ tmdbId: 1 })).toThrow();
  });

  it("rejects a non-positive tmdbId", () => {
    expect(() => createMovieSchema.parse({ tmdbId: 0, title: "x" })).toThrow();
  });

  it("rejects an invalid poster URL", () => {
    expect(() =>
      createMovieSchema.parse({ tmdbId: 1, title: "x", posterUrl: "not-a-url" }),
    ).toThrow();
  });

  it("accepts genre slugs", () => {
    const parsed = createMovieSchema.parse({
      tmdbId: 1,
      title: "x",
      genreSlugs: ["action", "drama"],
    });
    expect(parsed.genreSlugs).toEqual(["action", "drama"]);
  });
});

describe("updateMovieSchema", () => {
  it("accepts a single field", () => {
    expect(updateMovieSchema.parse({ runtime: 120 }).runtime).toBe(120);
  });

  it("rejects an empty update", () => {
    expect(() => updateMovieSchema.parse({})).toThrow();
  });

  it("rejects an out-of-range release year", () => {
    expect(() => updateMovieSchema.parse({ releaseYear: 1500 })).toThrow();
  });
});
