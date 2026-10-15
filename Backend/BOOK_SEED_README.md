# LIBRIS Book Integration

The Books feature is now connected to the real MongoDB book feed.

## One-time book population

From `LIBRIS/Backend` run:

```bash
npm run seed:books
```

The seed is safe to rerun: existing ISBNs are skipped.

It adds 18 curated books to the first existing LIBRIS library and assigns them to the existing librarian (or admin if no librarian is found). Each book includes:

- title, author, ISBN, category
- description and summary
- rating and Must Read flag
- quantity/availability
- Open Library cover
- Open Library book/read link

After the seed finishes, refresh `/books`.

## Discovery logic

`GET /api/books/feed` now provides:

- Recommended for You
- Trending Now
- Because You Liked This
- Must Read
- Fresh Arrivals
- Hidden Gems
- Available Now

The frontend removes duplicate books between sections.

## Important

Do not commit `.env` files or database credentials to GitHub.


## LIBRIS Resource Network

The catalogue is intentionally split between resources that can be read inside LIBRIS and resources that are legitimately readable on an external provider. LIBRIS stores metadata and verified access information; it does not claim to host every resource.

### Expand the catalogue

From `Backend/`:

```bash
npm run catalog:expand
```

This imports up to 1,000 new English public-domain Gutenberg records and marks their access sources for verification.

For educational resources:

```bash
npm run catalog:educational
```

The current educational seed contains verified OpenStax external-reading resources.

After ingestion, run the existing access-sync workflow before relying on `full-read` access in the UI.
