# LIBRIS Learning Paths redesign

## Updated files
- `Frontend/src/pages/learning-paths.jsx` — rebuilt the Learning Paths screen to match the supplied navy/blue/purple dashboard reference while retaining the existing learning overview, path generation, stage completion, and resource-opening API flows.
- `Frontend/src/pages/learning-paths.css` — page-scoped responsive styles. It intentionally does not edit the global stylesheet, which helps prevent the global CSS conflicts seen on other pages.

## Design structure
- Left navigation rail and profile section
- Sticky top search bar
- Learning Paths hero and goal input
- Current learning path and stage progression
- Filterable Explore Learning Paths cards and popular paths
- Right rail with progress, quick links, and promotional panel
- Responsive layouts for tablet and mobile

## Setup
1. Keep a backup of your existing `LIBRIS` folder before replacing anything.
2. Extract this archive.
3. Restore your own local `Backend/.env` and any frontend `.env` values from your backup. Secret environment files are intentionally not included.
4. Run `npm install` inside `Backend` and `Frontend`.
5. Start the backend and frontend using the scripts in their respective `package.json` files.

`node_modules`, build output, `.git` internals, and private `.env` files are excluded. Do not share your `.env` files publicly.
