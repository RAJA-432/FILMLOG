# Admin account

## Change the admin credentials (current database)

From the repo root:

```powershell
node backend/src/jobs/set_admin.js --email you@example.com --password "NewPass123"
```

Or from the `backend/` directory:

```powershell
node src/jobs/set_admin.js --email you@example.com --password "NewPass123"
```

Optional flags:

- `--username yourname` — change the username too
- omit `--password` to keep the current password

Behaviour:

- If an admin already exists, it is updated.
- If no admin exists, one is created (a password is required).
- Password must be at least 8 characters.
- Username must be 3–30 letters, numbers, or underscores.

Example:

```powershell
node backend/src/jobs/set_admin.js --email owner@example.com --password "S3curePass!" --username owner
```

## Change the defaults for a fresh clone

Edit `ADMIN_USER` in `backend/src/jobs/seed.js`:

```js
const ADMIN_USER = {
  username: "admin",
  email: "admin@example.com",
  password: "admin12345",
};
```

Then `npm run db:seed` creates that account on a fresh database. On an existing
database, use the `set:admin` command above instead.

## Verify the login

```powershell
curl.exe -s -X POST http://localhost:4000/api/v1/auth/login `
  -H "Content-Type: application/json" `
  -d "{\"email\":\"you@example.com\",\"password\":\"NewPass123\"}"
```

A successful response contains `data.accessToken` and `data.user.role: "ADMIN"`.

## Security

- Do not commit real credentials.
- `backend/.env` is gitignored; keep secrets there.
- The admin account can create, edit, and delete movies.
