# LIBRIS Home Dashboard Redesign

The home route now uses a dark editorial dashboard inspired by the supplied reference image while keeping the existing LIBRIS feed, search modal, wishlist API calls, book-opening logic, personalization endpoint, library links, and route destinations.

## UI changes
- Dark navy dashboard shell with a left-side navigation rail.
- Purple/blue accents, compact search bar, welcome panel, and CSS-built book illustration.
- Personalization signals displayed as a compact dashboard panel.
- Book shelves use a responsive six-column desktop grid and darker cards.
- Search modal has matching dark styling.
- Mobile layout collapses the sidebar navigation into a horizontal rail.

## Scope and verification
- Only the home page component and shared stylesheet were changed for the redesign.
- No backend routes or data models were changed by this UI redesign.
- JSX parser check passed using the installed TypeScript compiler's JSX parser.
- A full Vite production build could not be verified in this environment because npm dependency installation did not complete. Run `npm ci` and `npm run build` in `Frontend` on your machine before replacing your working copy.
