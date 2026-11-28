# Architecture

FilmLog is a small full-stack application: an Express REST API backed by MySQL,
and a React single-page client. It runs locally without Docker or a hosting
provider.

## Stack

| Layer    | Technology                                                     |
| -------- | -------------------------------------------------------------- |
| API      | Node.js 22, Express 4, plain JavaScript (ESM)                  |
| Database | MySQL 8 with Prisma ORM                                        |
| Auth     | argon2id passwords, JWT access tokens, rotating refresh tokens |
| Client   | React 18, React Router, Vite, Tailwind CSS                     |

## Layout

```
backend/
  prisma/            schema, migrations, seed
  src/
    config/          environment, logger, Prisma client
    middleware/      auth, validation, error handling
    modules/         auth, movies, logs, watchlist, users, follows, stats
    jobs/            TMDB importer, seed, password reset
    utils/           tokens, pagination, errors, activities
  tests/             Vitest unit tests
frontend/
  src/
    api/             axios client and endpoint helpers
    components/      shared UI
    pages/           route components
scripts/             developer tooling
docs/                this documentation
```

Each backend module follows the same shape: `router.js` wires routes,
`controller.js` parses input and shapes responses, `service.js` holds business
logic and database access, and `schema.js` defines Zod validation.

## Request lifecycle

1. Express applies security headers, CORS, JSON parsing and rate limiting.
2. The route's middleware validates the body/query and, where required, resolves
   the authenticated user from the bearer token.
3. The controller calls the service.
4. The service performs the database work, usually inside a transaction when more
   than one row changes.
5. Errors are thrown as `AppError` instances and rendered by the central error
   handler as `{ "error": { "code", "message" } }`.

## Data model

The core entities are `User`, `Movie`, `Log`, `Watchlist`, `Favorite`, `Follow`
and `Activity`. Movies are shared and read-only for regular users; everything
else is owned by a user and cascades on delete. The legacy `List`/`ListItem`
tables remain in the database but are no longer exposed by the API.

`Log` stores the rating and review together. A movie's `avg_rating` and
`rating_count` are recomputed from logs whenever a log is created, updated or
deleted.

## Authentication

- Passwords are hashed with argon2id.
- Access tokens are JWTs valid for 15 minutes and sent as `Authorization: Bearer`.
- Refresh tokens are opaque 32-byte values, stored hashed, and delivered in an
  HttpOnly cookie scoped to `/api/v1/auth`.
- Refreshing rotates the token; reuse of a rotated token revokes the user's
  active tokens.

## Activity rules

Activities are created when a log is created or a user is followed. Watchlist
and favourite changes never produce activities. Unfollowing explicitly removes
the corresponding follow activity.

## Search

Movie search uses a MySQL FULLTEXT index with the ngram parser. Because the
parser can miss short or partial terms, the query combines `MATCH ... AGAINST`
with a `LIKE` substring fallback so inputs such as `bat` still match
"Batman Begins".

## Configuration

All runtime configuration is read from `backend/.env` and validated at startup
with Zod. See `.env.example` for the full list.
