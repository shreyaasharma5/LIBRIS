# LIBRIS — Intelligent Library & Book Discovery

LIBRIS is an existing full-stack application for book discovery, access verification, personalized recommendations, AI-assisted reading, learning paths, reading progress, and physical library workflows.

This cleaned package preserves the original architecture and working business logic rather than replacing it with the separate Lovable UI prototype.

## Architecture

- `Frontend/`: React 19 + Vite + React Router + Tailwind CSS
- `Backend/`: Node.js + Express + MongoDB/Mongoose
- AI: Gemini-backed natural-language search and Smart Reading where configured
- Book sources: Gutenberg/Gutendex plus platform metadata/search integrations in the existing backend
- Authentication: JWT and Google sign-in support

## Quick start

Requirements: Node.js 22 LTS or a compatible current Node release, npm, a reachable MongoDB instance, and optional Gemini/Google OAuth credentials for the corresponding integrations.

### 1. Configure the backend

```bash
cd Backend
cp .env.example .env
```

On Windows PowerShell, run `Copy-Item .env.example .env` instead. Edit `Backend/.env` and set a valid `MONGO_URI` and a long private `JWT_SECRET`. Configure `GOOGLE_CLIENT_ID` for Google sign-in. `GEMINI_API_KEY` is needed for Gemini-powered features.

### 2. Configure the frontend

In another terminal:

```bash
cd Frontend
cp .env.example .env
npm install
npm run dev
```

Set `VITE_API_URL=http://localhost:5001` in `Frontend/.env` and restart Vite after changing it.

### 3. Start the backend

In a separate terminal:

```bash
cd Backend
npm install
npm run dev
```

The API uses port `5001` by default. Check `http://localhost:5001/api/health` for the health endpoint. The frontend Vite URL is usually `http://localhost:5173`.

### 4. Validation

Backend syntax and focused feature test:

```bash
cd Backend
npm test
```

Frontend checks/build:

```bash
cd Frontend
npm run lint
npm run build
```

## Important safety notes

- No `.env` files, local secrets, Git history, or `node_modules` are included in this cleaned package.
- Do not run seed, repair, or migration scripts against a shared MongoDB database unless you intend to change its data.
- A book metadata record is not proof that its full text is readable. LIBRIS separates catalog information from verified access information.
- Some vision features are not yet implemented end-to-end. See `docs/PROJECT_AUDIT.md` and `docs/FEATURE_GAPS.md` before treating this as production complete.


## Journey page redesign
The Journey page uses the shared LIBRIS dashboard sidebar and a responsive dark-blue reading timeline layout. It continues to load activity from `GET /api/journey/overview`. For a clean setup, run `npm install` inside `Frontend` and `Backend`; local `.env` files are intentionally excluded and must be restored from your own secure backup.
