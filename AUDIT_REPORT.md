# LIBRIS archive audit (Windows-ready copy)

## Confirmed login blockers in the supplied archive
1. `Backend/.env` configured `PORT=5001`, but `Frontend/.env` configured `VITE_API_URL=http://localhost:5000`. The browser therefore sent login requests to the wrong port.
2. `Backend/.env` had `JWT_SECRET=replace_with_a_long_random_secret`. `jwt.sign()` cannot create a token with that placeholder secret; successful password verification would still fail when generating the login token.
3. `Backend/index.js` started listening even when the MongoDB connection failed because `connectDB()` swallowed connection errors. That could leave an API process running while authentication could not query users.
4. The login form itself calls `/api/auth/login`, and the backend route is mounted at `/api/auth`; the route paths match. Email normalization and bcrypt password comparison are present. The frontend's generic “Unable to connect” message hid the port mismatch.

## What was changed in this cleaned copy
- Frontend API defaults to `http://localhost:5001` and strips a trailing slash from configured base URLs.
- Both `.env.example` files agree on port 5001.
- Backend startup now fails clearly if `MONGO_URI` or `JWT_SECRET` is missing/left as the example placeholder.
- Backend awaits MongoDB connection before opening the API port and exits on DB failure.
- Added a small `/api/health` endpoint to verify the API independently from authentication.
- Rewrote Windows setup instructions with exact commands and required secrets.
- Removed local `.env` files, `.git`, all `node_modules`, build/cache directories, macOS metadata, and the root orphan `package-lock.json`.

## What is not asserted
This archive cannot verify that a particular email/password exists in the live MongoDB database because that depends on the credentials and database you configure locally. Login requires an existing account with a password; a Google-only account may need Google sign-in.

## Files to create locally
Copy `Backend/.env.example` to `Backend/.env` and `Frontend/.env.example` to `Frontend/.env`, then fill in the required values as documented in `WINDOWS_SETUP.md`. Never replace `.env` with the example without filling in the required values.
