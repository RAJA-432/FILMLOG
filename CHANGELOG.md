# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-11-28

### Added

- Email/password authentication with argon2id hashing, short-lived access tokens
  and rotating refresh tokens stored in an HttpOnly cookie.
- Read-only movie catalog with search, genre/year filters, sorting and pagination.
- Movie detail pages with cast, crew and viewer state.
- Logs (1–10 rating + review) with spoiler handling and aggregate rating recomputation.
- Diary, watchlist and up to four favourites per user.
- Follows and followers/following.
- Admin-only statistics (1–5 star view).
- Admin role with catalog management endpoints and an `/admin` page.
- Star ratings and a dark-mode toggle.
- Seed script with sample movies and demo/admin accounts.

### Removed

- Activity feed and custom lists (kept the database tables for now).

[0.1.0]: https://github.com/example/filmlog/releases/tag/v0.1.0
