# API Reference

Base URL: `http://localhost:4000/api/v1`

Authenticated endpoints expect an access token:

```
Authorization: Bearer <accessToken>
```

Errors use a consistent shape:

```json
{ "error": { "code": "NOT_FOUND", "message": "Movie not found" } }
```

Paginated responses include a `meta` object:

```json
{ "data": [], "meta": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 } }
```

## Health

| Method | Path      | Description      |
| ------ | --------- | ---------------- |
| GET    | `/health` | Service liveness |

## Auth

| Method | Path             | Auth | Description                     |
| ------ | ---------------- | ---- | ------------------------------- |
| POST   | `/auth/register` | –    | Create an account               |
| POST   | `/auth/login`    | –    | Log in, returns an access token |
| POST   | `/auth/refresh`  | –    | Rotate the refresh cookie       |
| POST   | `/auth/logout`   | –    | Revoke the refresh token        |
| GET    | `/auth/me`       | Yes  | Current user                    |

## Movies

| Method | Path                     | Auth  | Description                                                      |
| ------ | ------------------------ | ----- | ---------------------------------------------------------------- |
| GET    | `/movies`                | –     | List/search (`search`, `genre`, `year`, `sort`, `page`, `limit`) |
| GET    | `/movies/:idOrSlug`      | Opt.  | Movie detail                                                     |
| GET    | `/movies/:idOrSlug/logs` | Opt.  | Reviews for a movie                                              |
| POST   | `/movies`                | Admin | Create a movie                                                   |
| PATCH  | `/movies/:idOrSlug`      | Admin | Update a movie                                                   |
| DELETE | `/movies/:idOrSlug`      | Admin | Delete a movie                                                   |

## Logs

Ratings are whole numbers from 1 to 10.

| Method | Path        | Auth | Description              |
| ------ | ----------- | ---- | ------------------------ |
| GET    | `/logs/me`  | Yes  | The current user's diary |
| POST   | `/logs`     | Yes  | Create a log             |
| GET    | `/logs/:id` | Opt. | A single log             |
| PATCH  | `/logs/:id` | Yes  | Update your log          |
| DELETE | `/logs/:id` | Yes  | Delete your log          |

## Watchlist

| Method | Path                  | Auth | Description        |
| ------ | --------------------- | ---- | ------------------ |
| GET    | `/watchlist`          | Yes  | List the watchlist |
| POST   | `/watchlist`          | Yes  | Add a movie        |
| DELETE | `/watchlist/:movieId` | Yes  | Remove a movie     |

## Users and follows

| Method | Path                         | Auth | Description                |
| ------ | ---------------------------- | ---- | -------------------------- |
| GET    | `/users/:username`           | Opt. | Public profile             |
| PATCH  | `/users/me`                  | Yes  | Update bio/avatar          |
| PUT    | `/users/me/favorites`        | Yes  | Replace favourites (max 4) |
| POST   | `/users/:username/follow`    | Yes  | Follow a user              |
| DELETE | `/users/:username/follow`    | Yes  | Unfollow a user            |
| GET    | `/users/:username/followers` | Opt. | Followers                  |
| GET    | `/users/:username/following` | Opt. | Following                  |

## Statistics

Admin only.

| Method | Path        | Auth  | Description                                                                                   |
| ------ | ----------- | ----- | --------------------------------------------------------------------------------------------- |
| GET    | `/stats/me` | Admin | Totals, average rating, 1–10 distribution and top-rated movies (the client renders 1–5 stars) |
