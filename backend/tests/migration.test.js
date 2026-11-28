import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));
const migration = readFileSync(
  join(here, "..", "prisma", "migrations", "20261127000000_init", "migration.sql"),
  "utf8",
);

describe("init migration", () => {
  it("rejects out-of-range and off-step ratings", () => {
    expect(migration).toContain("chk_logs_rating");
    expect(migration).toContain("MOD(`rating` * 10, 5) = 0");
  });

  it("limits favorites to four positions", () => {
    expect(migration).toContain("chk_fav_position");
    expect(migration).toContain("BETWEEN 1 AND 4");
  });

  it("omits the self-follow CHECK that MySQL 8.0 rejects on cascading FKs", () => {
    // MySQL error 3823: a column used in a cascading FK cannot appear in a
    // CHECK constraint. Enforced in the service layer instead.
    expect(migration).not.toContain("chk_follows_self");
  });

  it("declares the ngram fulltext index for search", () => {
    expect(migration).toContain("ft_movies_title");
    expect(migration).toContain("WITH PARSER ngram");
  });

  it("declares foreign keys for every child table", () => {
    for (const table of [
      "refresh_tokens",
      "movie_genres",
      "movie_cast",
      "movie_crew",
      "logs",
      "watchlists",
      "favorites",
      "follows",
      "lists",
      "list_items",
      "activities",
    ]) {
      expect(migration).toContain(`ALTER TABLE \`${table}\` ADD CONSTRAINT`);
    }
  });
});
