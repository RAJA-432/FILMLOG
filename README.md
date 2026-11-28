# FilmLog

Movie tracking and review app. Plain JavaScript (Node.js ESM) + Express REST API + MySQL, with a Vite + React + Tailwind frontend.

No Docker, no hosting. Runs locally against a native MySQL 8 install. The repo on GitHub is the distribution. There is no TypeScript and no backend build step.

## Features

- Email/password authentication with rotating refresh tokens.
- Movie catalog with search, genre/year filters, sorting and pagination.
- Ratings (**1–10**) and reviews with spoiler handling.
- Diary, watchlist and up to four favourites.
- Follows and followers/following.
- **Admin-only** statistics (rendered as a 1–5 star view).
- Admin catalog management at `/admin`.
- Star ratings and a **dark-mode** toggle.

## Prerequisites

- Node.js 22+
- MySQL 8.0.46+ (8.x) running locally on `127.0.0.1:3306`
- (Optional) a TMDB API key for the full catalog importer — **not required**, `npm run db:seed` ships sample data

## Quick start

```bash
# 1. install backend + frontend dependencies
npm run install:all

# 2. create the database (once)
mysql -uroot -p -e "CREATE DATABASE filmlog CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;"

# 3. configure env
#    copy backend/.env.example -> backend/.env and set DATABASE_URL + JWT secrets
#    copy frontend/.env.example  -> frontend/.env (optional; defaults work)

# 4. apply migrations + seed sample movies
npm run db:deploy      # or: npm run db:migrate  (development)
npm run db:seed

# 5. run backend + frontend together
npm run dev
```

- API: http://localhost:4000/health
- App: http://localhost:5173

## Run separately

The API and the UI are independent processes:

```bash
npm run dev:backend    # API on http://localhost:4000 (needs MySQL)
npm run dev:frontend   # UI on http://localhost:5173 (needs the API for data)
```

Use `npm run dev` to run both together. See [docs/RUNNING.md](docs/RUNNING.md)
for the full breakdown.

## Demo login

`npm run db:seed` also creates two accounts:

| Role  | Email               | Password      |
| ----- | ------------------- | ------------- |
| User  | `test@example.com`  | `supersecret` |
| Admin | `admin@example.com` | `admin12345`  |

Register your own account at `/register` if you prefer.

To change the admin credentials, see [docs/ADMIN.md](docs/ADMIN.md) or run:

```bash
node backend/src/jobs/set_admin.js --email you@example.com --password "NewPass123"
```

### Admin catalog management

Admins can create, update, and delete movies (regular users get `403`):

```
POST   /api/v1/movies            { tmdbId, title, releaseYear?, runtime?, overview?, tagline?, posterUrl?, backdropUrl?, genreSlugs? }
PATCH  /api/v1/movies/:idOrSlug  { title?, releaseYear?, ... , genreSlugs? }
DELETE /api/v1/movies/:idOrSlug
```

Send the admin's access token as `Authorization: Bearer <token>`.

## Environment

`backend/.env`:

| Key                      | Notes                                                                                           |
| ------------------------ | ----------------------------------------------------------------------------------------------- |
| `DATABASE_URL`           | e.g. `mysql://root:PASSWORD@127.0.0.1:3306/filmlog` (URL-encode special chars)                  |
| `PORT`                   | defaults to `4000`                                                                              |
| `CORS_ORIGIN`            | allowed frontend origin(s), comma-separated, e.g. `http://localhost:5173,http://localhost:5174` |
| `JWT_ACCESS_SECRET`      | 32+ random characters                                                                           |
| `JWT_REFRESH_SECRET`     | a different 32+ random string                                                                   |
| `ACCESS_TOKEN_TTL`       | defaults to `15m`                                                                               |
| `REFRESH_TOKEN_TTL_DAYS` | defaults to `30`                                                                                |
| `COOKIE_SECURE`          | `false` locally, `true` behind HTTPS                                                            |
| `TMDB_API_KEY`           | optional, only for `npm run import`                                                             |

`frontend/.env` (optional): `VITE_API_URL` — defaults to `http://localhost:4000/api/v1`.

Verify the ngram parser used by movie search:

```sql
SHOW VARIABLES LIKE 'ngram_token_size';   -- expect 2
```

## Scripts

| Command                                        | Description                                         |
| ---------------------------------------------- | --------------------------------------------------- |
| `npm run dev`                                  | Run backend + frontend together (Ctrl+C stops both) |
| `npm run dev:backend` / `npm run dev:frontend` | Run one side                                        |
| `npm run build`                                | Production build of the frontend                    |
| `npm test` / `npm run lint`                    | Backend tests / lint                                |
| `npm run db:migrate` / `npm run db:deploy`     | Apply Prisma migrations (dev / deploy)              |
| `npm run db:seed`                              | Insert the 3 sample movies (no TMDB key needed)     |
| `npm run import -- --pages 20`                 | Import a full catalog from TMDB                     |

## Tests

```bash
npm test
npm run lint
```

## Reset

```bash
npm --prefix backend exec prisma migrate reset
npm run db:seed
```

## Notes

- MySQL is assumed to be running as a service. On a machine without service rights, start it manually, e.g.
  `mysqld --datadir=<path> --port=3306`.
- Movie search uses a hybrid FULLTEXT + `LIKE` query so short terms (e.g. `bat`) work with the ngram parser.

## Attribution

Movie metadata and images are provided by TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.
