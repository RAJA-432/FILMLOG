import { describe, expect, it } from "vitest";
import { meta, pagination } from "../src/utils/pagination.js";

describe("pagination", () => {
  it("defaults to page 1, limit 20", () => {
    expect(pagination({})).toEqual({ page: 1, limit: 20, skip: 0 });
  });

  it("computes skip", () => {
    expect(pagination({ page: "3", limit: "10" })).toEqual({
      page: 3,
      limit: 10,
      skip: 20,
    });
  });

  it("rejects page 0", () => {
    expect(() => pagination({ page: "0" })).toThrow();
  });

  it("rejects limit above 100", () => {
    expect(() => pagination({ limit: "101" })).toThrow();
  });

  it("rejects non-numeric page", () => {
    expect(() => pagination({ page: "abc" })).toThrow();
  });
});

describe("meta", () => {
  it("computes total pages", () => {
    expect(meta(2, 20, 45)).toEqual({
      page: 2,
      limit: 20,
      total: 45,
      totalPages: 3,
    });
  });

  it("returns zero pages for an empty result", () => {
    expect(meta(1, 20, 0).totalPages).toBe(0);
  });
});
