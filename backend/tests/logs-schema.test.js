import { describe, expect, it } from "vitest";
import { createLogSchema, diaryQuerySchema, updateLogSchema } from "../src/modules/logs/schema.js";

const iso = (date) => date.toISOString().slice(0, 10);
const today = iso(new Date());
const tomorrow = iso(new Date(Date.now() + 86_400_000));

const valid = { movieId: 1, watchedOn: "2024-05-01" };

describe("createLogSchema", () => {
  it("accepts a minimal valid log", () => {
    const parsed = createLogSchema.parse(valid);
    expect(parsed.movieId).toBe(1);
    expect(parsed.rating).toBeUndefined();
  });

  it("accepts today's date", () => {
    expect(() => createLogSchema.parse({ ...valid, watchedOn: today })).not.toThrow();
  });

  it("rejects a future watchedOn", () => {
    expect(() => createLogSchema.parse({ ...valid, watchedOn: tomorrow })).toThrow();
  });

  it("rejects an impossible calendar date", () => {
    expect(() => createLogSchema.parse({ ...valid, watchedOn: "2024-02-31" })).toThrow();
  });

  it("rejects a malformed date", () => {
    expect(() => createLogSchema.parse({ ...valid, watchedOn: "01/05/2024" })).toThrow();
  });

  it.each([0, 11, 4.5, -1, 10.5])("rejects rating %s", (rating) => {
    expect(() => createLogSchema.parse({ ...valid, rating })).toThrow();
  });

  it.each([1, 5, 10, null])("accepts rating %s", (rating) => {
    expect(() => createLogSchema.parse({ ...valid, rating })).not.toThrow();
  });

  it("normalizes an empty review to null", () => {
    const parsed = createLogSchema.parse({ ...valid, reviewText: "   " });
    expect(parsed.reviewText).toBeNull();
  });

  it("trims review text", () => {
    const parsed = createLogSchema.parse({ ...valid, reviewText: "  Great film  " });
    expect(parsed.reviewText).toBe("Great film");
  });

  it("rejects review text over 10000 characters", () => {
    expect(() => createLogSchema.parse({ ...valid, reviewText: "x".repeat(10_001) })).toThrow();
  });

  it("rejects containsSpoilers without review text", () => {
    expect(() => createLogSchema.parse({ ...valid, containsSpoilers: true })).toThrow();
  });

  it("accepts containsSpoilers with review text", () => {
    const parsed = createLogSchema.parse({
      ...valid,
      containsSpoilers: true,
      reviewText: "The twist is...",
    });
    expect(parsed.containsSpoilers).toBe(true);
  });

  it("requires movieId", () => {
    expect(() => createLogSchema.parse({ watchedOn: "2024-05-01" })).toThrow();
  });

  it("rejects a non-positive movieId", () => {
    expect(() => createLogSchema.parse({ ...valid, movieId: 0 })).toThrow();
  });
});

describe("updateLogSchema", () => {
  it("rejects an empty update", () => {
    expect(() => updateLogSchema.parse({})).toThrow();
  });

  it("accepts a single field", () => {
    const parsed = updateLogSchema.parse({ rating: 7 });
    expect(parsed.rating).toBe(7);
  });

  it("rejects containsSpoilers with an explicit null review", () => {
    expect(() => updateLogSchema.parse({ containsSpoilers: true, reviewText: null })).toThrow();
  });

  it("rejects an invalid rating", () => {
    expect(() => updateLogSchema.parse({ rating: 4.5 })).toThrow();
  });
});

describe("diaryQuerySchema", () => {
  it("applies pagination defaults", () => {
    const parsed = diaryQuerySchema.parse({});
    expect(parsed.page).toBe(1);
    expect(parsed.limit).toBe(20);
  });

  it("coerces movieId from the query string", () => {
    const parsed = diaryQuerySchema.parse({ movieId: "7" });
    expect(parsed.movieId).toBe(7);
  });

  it("treats an empty movieId as absent", () => {
    const parsed = diaryQuerySchema.parse({ movieId: "" });
    expect(parsed.movieId).toBeUndefined();
  });
});
