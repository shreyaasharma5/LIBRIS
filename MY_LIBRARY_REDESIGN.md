# LIBRIS — My Library redesign

This update redesigns the My Library page to match the dark navy, blue and purple LIBRIS dashboard style.

## Included
- Unified left dashboard navigation and top bar consistent with the Home page.
- My Library hero, live search, summary cards, book grid and right-side reading widgets.
- All Books, Currently Reading, Completed, Wishlist, Borrowing and History views.
- Existing API endpoints, wishlist removal/opening, continue-reading navigation, borrowing status and history logic retained.
- Completed reading records are separated from active reading records and included in history.

## Setup
1. Copy your private environment values into `Backend/.env` and `Frontend/.env` as needed. These files are intentionally not included in the clean archive.
2. In one terminal: `cd Backend && npm install && npm run dev`
3. In another terminal: `cd Frontend && npm install && npm run dev`

The frontend defaults to the backend URL `http://localhost:5001` unless `VITE_API_URL` is configured.
