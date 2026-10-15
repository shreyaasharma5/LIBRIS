# LIBRIS Project Audit & Cleanup Notes

## What was inspected

The supplied archive contained the original React/Express/MongoDB application plus a separate `LIBRIS-UI-Redesign` prototype, Git internals, local dependency folders, environment files, and a stray root lockfile/status artifact. The two frontend projects use different routing/state approaches; the redesign prototype includes its own local reading-store behavior and should not replace the original backend-connected application without deliberate integration.

## Architecture preserved

- React + Vite + React Router frontend.
- Express + Mongoose + MongoDB backend.
- JWT/password authentication and Google sign-in flow.
- Role-aware student, librarian, and admin routes.
- Book feed/discovery and global/platform search.
- Book access verification and legitimate Gutenberg reading paths.
- Book details, supported reading view, and reading progress tracking.
- Wishlist and My Library experience, including history/borrowing tabs.
- AI-assisted search, Smart Reading question answering, and recommendation/personal-fit logic where configured.
- Learning paths, stages, and learning journey overview.
- Library records, borrow/return requests, librarian approvals, admin user/library management, and existing fine calculation.

## Changes made in this cleaned copy

1. Kept one canonical application (`Backend` + `Frontend`) and removed the disconnected `LIBRIS-UI-Redesign` prototype from the deliverable.
2. Removed `.git`, `node_modules`, build/cache output, local `.env` files, duplicate unused pages, unused starter assets, and the stray root lockfile/artifact.
3. Preserved `.env.example` templates and package lockfiles for reproducible dependency installation.
4. Added a clear root README and project audit/feature-gap documentation.
5. Added a first-class `/smart-reading` route and a Reading Studio navigation item, so the existing reading-progress dashboard is discoverable from the app.
6. Harmonized the Learning Paths and Reading Studio dashboards with the warm editorial design system already used by LIBRIS, instead of leaving those top-level pages in a mismatched dark dashboard style.
7. Added a designed not-found page for unknown routes.
8. Added the focused feature-relevance test to the backend `npm test` script.
9. Retained the existing access-verification behavior and avoided claiming a book is fully readable merely because metadata or a preview exists.

## Validation performed in this environment

- All backend JavaScript files passed `node --check`.
- All frontend JavaScript/JSX source files passed Babel parser syntax checks after the changes.
- `node --test features/featureRelevance.test.js` passed.
- A full Vite production build could not be completed in this environment because the archived platform-specific `node_modules` did not contain the Linux Rollup optional binary. The cleaned package intentionally excludes `node_modules`; run `npm install` in `Frontend` on the target machine and then `npm run build`.

## Before production use

- Configure real environment values and rotate any credential that was ever shared in an archive or chat.
- Test the live MongoDB connection and auth flows using a real account.
- Test Google OAuth origins and provider credentials.
- Validate every external access URL and provider response against current provider terms.
- Review the outstanding items in `FEATURE_GAPS.md`.
