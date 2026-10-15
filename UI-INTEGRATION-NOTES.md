# LIBRIS — updated UI package

## UI changes included
- Replaced the Home hero with the Lovable books/tabletop background (`Frontend/public/libris-hero.jpg`).
- Restored the original LIBRIS logo image in the website navbar (`/libris-logo.png`); browser favicon remains configured.
- Replaced the purple-blue “Try something unexpected” banner with a warm cream/rust editorial treatment.
- Unified Home page section accents and retained existing data/API/search/wishlist/book actions.
- Kept the original React Router and Node/Express backend architecture.

## Run on Windows / VS Code
1. Restore your private environment values into `Backend/.env` and `Frontend/.env` (these are intentionally not included).
2. Backend terminal: `cd Backend`, then `npm install`, then `npm run dev`.
3. Frontend terminal: `cd Frontend`, then `npm install`, then `npm run dev`.
4. Open the local URL printed by Vite.

Set `VITE_API_URL=http://localhost:5001` in `Frontend/.env` if that is the port configured for your backend. Ensure MongoDB Atlas allows your current IP and `Backend/.env` has a valid `MONGO_URI`.

The archive excludes `.git`, `node_modules`, `dist`, and private `.env` files. Existing backend/API source is retained.
