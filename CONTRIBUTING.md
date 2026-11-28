# Contributing

Thanks for taking a look at FilmLog. This is a small, self-contained project, so
the workflow is intentionally lightweight.

## Getting started

```bash
npm run install:all
# copy backend/.env.example to backend/.env and fill in the values
npm run db:deploy
npm run db:seed
npm run dev
```

See the [README](README.md) for prerequisites and environment variables.

## Project layout

```
backend/    Express API, Prisma schema and migrations, tests
frontend/   Vite + React + Tailwind client
scripts/    Developer tooling (dev runner)
docs/       Architecture and API reference
```

## Making changes

1. Create a branch from `main`.
2. Keep changes focused; one concern per pull request.
3. Add or update tests for behaviour changes.
4. Run the checks below before opening a pull request.

```bash
npm run lint
npm test
npm run build
npm run format:check
```

## Code style

- Plain JavaScript (ES modules). No TypeScript, no build step for the backend.
- Formatting is handled by Prettier; run `npm run format` to apply it.
- Prefer small, named functions and explicit error handling.
- Keep comments for _why_, not _what_.

## Commit messages

Use short, imperative subjects, optionally with a conventional prefix:

```
feat: add list reordering
fix: return 404 for missing movies
docs: document the stats endpoint
```

## Database changes

Schema changes go through Prisma migrations:

```bash
npm --prefix backend exec prisma migrate dev --name <change>
```

Commit the generated migration together with the schema change.
