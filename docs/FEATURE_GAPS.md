# LIBRIS Vision Alignment — Feature Gap List

This list distinguishes existing functionality from the longer-term product vision. A page or service is not considered complete merely because a related button or screen exists.

## Already present in the codebase (configuration/data dependent)

- Book discovery through existing local/global/platform search integrations.
- Book metadata and source/access metadata in book records.
- Conservative digital access verification for supported Gutenberg resources and source links.
- AI-assisted natural-language search when Gemini is configured.
- Personalized recommendation ranking and book-fit explanations.
- Smart Reading questions grounded in retrieved text/context, plus supported explain/simplify/vocabulary/summary modes.
- Learning-path generation and stage progress.
- Reading progress/time tracking, wishlist, reading history, and personal library.
- Physical library catalog, borrow/return requests, librarian approval, and overdue fine calculation.
- Admin user/library operations.

## Still needed to fully match the intended vision

### Universal metadata aggregation
- Add a normalized provider adapter for Google Books and Open Library if not already enabled in the active search path.
- Store provider attribution, ISBN/edition identity, source URL, and freshness timestamps consistently.
- Add robust edition deduplication and explicit metadata provenance.

### AI Reading Studio
- Add secure document upload and ownership-aware document storage.
- Persist extracted document text/chunks and source page numbers.
- Upgrade keyword retrieval to a durable semantic/vector index when justified.
- Add a first-class summary library with selectable length/difficulty.
- Implement a real chapter-grounded quiz generator, answer explanations, attempt history, and weak-topic analysis. The current project does not have a complete quiz domain/API workflow.

### Physical library operations
- Implement a reservation queue with concurrency-safe allocation when a copy is returned.
- Add scheduled due-date reminders and notification preferences.
- Review fine rules and payment/adjustment auditability for the target institution.

### User and community features
- Add persistent ratings/reviews if needed, with moderation and clear rating provenance.
- Add shareable reading lists/reading clubs only after privacy and moderation requirements are defined.

### Admin intelligence
- Add actual demand analytics from searches, reservations, and borrowing history.
- Label forecasts as estimates and show the underlying time window/data volume.

### Production hardening
- Add end-to-end tests for auth/session restoration, access labels, wishlist persistence, learning-path updates, borrow/return, and admin authorization.
- Verify authorization for every route and database mutation against a live configured database.
- Add API rate limiting, monitoring, and provider failure observability before public deployment.

## Recommended implementation order

1. Make search + metadata + access-status behavior trustworthy.
2. Verify auth, wishlist, reading progress, and learning paths end-to-end.
3. Build document-backed Chat with a Book, summaries, and quiz generation.
4. Add reservation queues and due-date notifications.
5. Add demand analytics and optional community features.
