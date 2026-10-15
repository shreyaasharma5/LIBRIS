# LIBRIS — Cleaned Integration Build

This folder keeps the existing React Router + Express/MongoDB application and applies targeted fixes without replacing the backend architecture.

## Changes included

- Fixed recommendation profile enrichment: `enrichBehavioralProfile` now passes the correct score-map adapter to `addBookSignals`. This addresses the `Cannot read properties of undefined (reading 'get'/'set')` runtime error seen in recommendationService.js.
- Added a reusable `BookCover` component with provider thumbnail → provider identifier → ISBN cover fallback. If all cover sources fail, it renders a designed LIBRIS cover containing the book title and author; failed URLs are not retried repeatedly.
- Books with missing or invalid cover URLs are no longer removed from catalogue/search results by the cover validation helper.
- Google Books access metadata is handled conservatively: full text, preview, and catalogue/info links are separated. Open Library links are kept as information links when a full-text reading option is not indicated.
- Explore defaults to showing catalogue results; the “Show verified readable resources only” filter is strict rather than treating missing availability fields as readable.
- Home/Explore external result actions now fall back to preview or official information pages when a full-read URL is unavailable.
- Restored the warm editorial Home hero asset, cream/rust styling for search and discovery surfaces, and retained the original navbar logo assets.
- Existing routes, backend API, auth, reader, wishlist, profile, admin and learning paths remain in the original architecture.

## Run locally

1. Copy `Backend/.env.example` to `Backend/.env` and fill in your own MongoDB URI, JWT secret, and optional API keys.
2. Copy `Frontend/.env.example` to `Frontend/.env`.
3. In one terminal:
   - `cd Backend`
   - `npm install`
   - `npm run dev`
4. In another terminal:
   - `cd Frontend`
   - `npm install`
   - `npm run dev`
5. Open the Local URL printed by Vite (commonly `http://localhost:5173`).

Do not share `.env` files or commit secrets. `node_modules`, build output, `.git`, and private `.env` files are intentionally omitted from this ZIP.

## Validation performed

- All 58 backend JavaScript files passed `node --check`.
- All 26 frontend JSX files passed TypeScript transpilation syntax checks.
- A full dependency-installed Vite production build was not run in this packaging environment.
