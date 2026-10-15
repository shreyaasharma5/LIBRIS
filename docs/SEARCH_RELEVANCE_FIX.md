# LIBRIS Search Relevance Fix

## What changed

- Replaced substring matching with whole-word/phrase matching in search relevance checks. This prevents the query token `ai` from matching unrelated words such as `fairy` or `Isaiah`.
- Added the book title to the domain-relevance signal text.
- For AI searches, external metadata discovery now searches targeted concepts: artificial intelligence, machine learning, and deep learning.
- Deduplicated matching works across metadata providers using normalized title and author.
- Relevant local catalogue records remain discoverable even if digital access cannot be verified.
- Local catalogue records no longer receive an inferred digital reader URL solely because they have a local database ID. Access status remains separate from metadata relevance.

## Manual regression checks

Run the app and try:
- `AI books` — should prioritize AI, artificial intelligence, machine learning, and deep learning titles; should not return fairy tales or religious commentaries because they contain the letters `ai`.
- `beginner Python books` — should prioritize introductory Python/programming resources.
- `DBMS normalization` — should prioritize database systems and normalization resources.
- An exact title — should prioritize exact title matches and related editions.

Search results may include books without verified full-text access. Such results should show their metadata/source and must not claim full reading access unless that access is verified.

## Validation performed

- `node --check` passed for `Backend/middleware/platformSearchMiddleware.js`.
- Existing isolated backend feature relevance test passed with `node --test Backend/features/featureRelevance.test.js`.
- Full frontend production build and live third-party API responses were not verified in this environment.
