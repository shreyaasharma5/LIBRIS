# LIBRIS — Clean Project Package

This package consolidates the LIBRIS source into one top-level folder:

- `Frontend/` — React + Vite UI
- `Backend/` — Express + MongoDB API
- `docs/` and project documentation

## Important: environment files

For security, real `.env` files are not included in this ZIP. Before running the project, copy your existing local values into:

- `Backend/.env` using `Backend/.env.example` as a reference
- `Frontend/.env` using `Frontend/.env.example` as a reference

Do not commit or share real `.env` files. The uploaded archive contained live-looking MongoDB credentials and a JWT secret; rotate the MongoDB password and regenerate `JWT_SECRET` before continuing.

## Install and run on Windows

Open two VS Code terminals.

Backend:
```bash
cd Backend
npm install
npm run dev
```

Frontend:
```bash
cd Frontend
npm install
npm run dev
```

Keep the existing `PORT=5001` and `VITE_API_URL=http://localhost:5001` unless you intentionally change the API port.

## MongoDB troubleshooting

The current diagnostics already confirmed that SRV DNS resolution succeeds and TCP connections to all three discovered MongoDB hosts on port 27017 succeed. That rules out a basic DNS failure and a simple blocked TCP port, but does not prove MongoDB authentication or TLS/driver negotiation works.

The backend startup error handler in this clean package prints the Mongoose error name/code and safe per-server error details without printing the connection URI. Run `npm run dev` and use that output to identify the remaining cause.

## Scope

This package excludes `node_modules`, real `.env` files, Git internals, build output and caches. Dependency lockfiles and application source are retained. Existing routes and UI components are preserved; no full rebuild was performed.
