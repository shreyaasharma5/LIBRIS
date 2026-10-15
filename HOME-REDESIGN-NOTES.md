# LIBRIS Home Page Redesign Notes

## What changed
- Kept the existing React home page and its existing backend integrations.
- Preserved book feed loading, personalization loading, library loading, wishlist API calls, global search API calls, autocomplete behavior, access-aware book opening, and route navigation.
- Reworked the home hero into a more compact editorial layout using the existing `/libris-hero.jpg` asset.
- Added clickable prompt chips that open the existing Smart Discovery modal with the prompt prefilled.
- Added a “Your Next Chapter” section connected to the existing `/learning-paths` route and current personalization signals.
- Replaced horizontal-scrolling book rails with responsive card grids to remove the prominent desktop scrollbars.
- Refined card sizing, cover proportions, access badges, buttons, spacing, and hover/focus states.
- Updated home-page color treatment to forest green, warm ivory, terracotta, and paper white.
- Scoped most new visual styles to `.libris-home` to reduce impact on other routes.

## Important implementation note
The redesign changes presentation and adds a route-linked learning-path call to action. It does not claim to implement new AI services. Existing APIs and data remain the source of book, availability, recommendation, and profile information.

## Verification
- Source files were reviewed after the changes.
- A full Vite build could not be run in this environment because dependencies were not installed; the package installation attempt stalled. Run `npm ci` inside `Frontend`, then `npm run build` and `npm run lint` locally to verify with your environment.
