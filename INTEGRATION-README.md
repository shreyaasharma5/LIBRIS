# LIBRIS — integrated UI starter

This folder is based on the existing LIBRIS application and keeps its Express/MongoDB backend, React Router routes, authentication, book access checks, wishlist, reader, admin and other original page logic.

## What changed
- Applied the Lovable editorial theme tokens and typography in `Frontend/src/index.css`.
- Replaced the shared navbar with a responsive editorial-style Libris header while preserving the existing React Router destinations, profile link, and logout behavior.
- Added the Lovable hero asset at `Frontend/src/assets/libris/hero.jpg`.
- Kept the original frontend/backend source and API architecture. No TanStack Router was introduced into the original app.

## Setup
1. Copy your existing local environment values into `Backend/.env` and `Frontend/.env` from your own secure backup. `.env` secrets are intentionally not included in this archive.
2. In `Backend`, run `npm install`, then start the backend using your existing project instructions.
3. In `Frontend`, run `npm install`, then `npm run dev`.

The original frontend uses `VITE_API_URL` and falls back to `http://localhost:5001`. Keep your local API URL configured as needed.

Note: The redesign source supplied by Lovable is retained separately in the source archive; its TanStack Router and browser-local mock reading store were not wired into the original production routes because that would bypass the existing LIBRIS API/backend behavior.
