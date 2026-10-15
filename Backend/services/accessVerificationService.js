import Book from "../models/book.js";

/*
 * LIBRIS ACCESS VERIFICATION
 *
 * Search and discovery must never depend on a live third-party request.
 * A resource with a stored verified source is trusted immediately.
 * Known Gutenberg resources can also be resolved from their canonical
 * Project Gutenberg source URL without calling Gutendex.
 *
 * Live fetching is reserved for the actual reader and explicit sync jobs.
 */

const REQUEST_TIMEOUT_MS = 20000;
const VERIFY_CACHE_TTL = 30 * 60 * 1000;
const verificationCache = new Map();

const GUTENBERG_URLS = (id) => [
  `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`,
  `https://www.gutenberg.org/cache/epub/${id}/pg${id}-8.txt`,
  `https://www.gutenberg.org/files/${id}/${id}-8.txt`,
  `https://www.gutenberg.org/files/${id}/${id}.txt`,
];

const normalizeId = (value) => {
  if (value === null || value === undefined) return null;

  const text = String(value).trim();
  if (!text) return null;

  const direct = text.match(/^gutenberg:(\d+)$/i);
  if (direct?.[1]) return direct[1];

  const url = text.match(
    /gutenberg\.org\/(?:ebooks|etext|cache\/epub|files)\/(\d+)/i
  );
  if (url?.[1]) return url[1];

  const number = text.match(/\b(\d{2,7})\b/);
  return number?.[1] || null;
};

const withTimeout = async (url, options = {}) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    return await fetch(url, {
      ...options,
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": "LIBRIS-Digital-Library/1.0",
        ...(options.headers || {}),
      },
    });
  } finally {
    clearTimeout(timeout);
  }
};

const getCached = (key) => {
  const cached = verificationCache.get(key);
  if (!cached) return null;

  if (Date.now() - cached.checkedAt > VERIFY_CACHE_TTL) {
    verificationCache.delete(key);
    return null;
  }

  return cached;
};

const createGutenbergSource = (id) => {
  const gutenbergId = normalizeId(id);
  if (!gutenbergId) return null;

  const urls = GUTENBERG_URLS(gutenbergId);
  const now = new Date();

  return {
    provider: "gutenberg",
    sourceId: gutenbergId,
    accessType: "full-read",
    status: "verified",
    readUrl: urls[0],
    downloadUrl: urls[0],
    infoUrl: `https://www.gutenberg.org/ebooks/${gutenbergId}`,
    format: "text/plain",
    license:
      "Project Gutenberg public-domain / permission-based ebook; jurisdiction varies",
    verifiedAt: now,
    verificationExpiresAt: new Date(now.getTime() + VERIFY_CACHE_TTL),
  };
};

/*
 * This function is intentionally NOT used by normal search.
 * It is useful for explicit sync/verification jobs.
 */
const verifyGutenbergSourceLive = async (id) => {
  const gutenbergId = normalizeId(id);
  if (!gutenbergId) return null;

  const cached = getCached(`gutenberg-live:${gutenbergId}`);
  if (cached) return cached.source;

  for (const url of GUTENBERG_URLS(gutenbergId)) {
    try {
      const response = await withTimeout(url, {
        method: "GET",
        headers: {
          Accept: "text/plain,text/*;q=0.9,*/*;q=0.1",
          Range: "bytes=0-8191",
        },
      });

      if (!response.ok) continue;

      const sample = await response.text();
      const normalized = sample.toLowerCase();

      if (
        sample.trim().length < 1000 ||
        normalized.includes("404 not found") ||
        normalized.includes("page not found") ||
        normalized.includes("access denied")
      ) {
        continue;
      }

      const source = {
        ...createGutenbergSource(gutenbergId),
        readUrl: url,
        downloadUrl: url,
      };

      verificationCache.set(`gutenberg-live:${gutenbergId}`, {
        source,
        checkedAt: Date.now(),
      });

      return source;
    } catch (error) {
      console.warn(
        `GUTENBERG LIVE CHECK SKIPPED [${gutenbergId}]:`,
        error?.message || error
      );
    }
  }

  verificationCache.set(`gutenberg-live:${gutenbergId}`, {
    source: null,
    checkedAt: Date.now(),
  });

  return null;
};

const getStoredVerifiedSources = (book) => {
  if (!Array.isArray(book?.accessSources)) return [];

  return book.accessSources.filter(
    (source) =>
      source?.status === "verified" &&
      [
        "full-read",
        "external-read",
        "library-borrow",
        "download",
        "library-available",
      ].includes(source?.accessType) &&
      (source?.readUrl || source?.downloadUrl)
  );
};

const getCandidateGutenbergId = (book) =>
  normalizeId(book?.sourceId || book?.gutenbergId || book?.readUrl);

const isReadableStatus = (status) =>
  [
    "full-read",
    "external-read",
    "library-available",
  ].includes(status);

export const resolveBookAccess = async (book) => {
  if (!book) {
    return {
      readable: false,
      accessStatus: "unverified",
      sources: [],
    };
  }

  /* 1. Stored verified truth wins immediately. */
  const stored = getStoredVerifiedSources(book);

  if (stored.length) {
    return {
      readable: true,
      accessStatus: isReadableStatus(book.accessStatus)
        ? book.accessStatus
        : stored[0].accessType === "library-borrow" ||
          stored[0].accessType === "download"
        ? "external-read"
        : stored[0].accessType,
      sources: stored,
    };
  }

  /* 2. Known Gutenberg records are resolved locally, without Gutendex. */
  const provider = String(book.provider || book.source || "").toLowerCase();
  const isGutenbergBook =
    provider.includes("gutenberg") ||
    String(book?.readUrl || "").toLowerCase().includes("gutenberg.org") ||
    String(book?.accessSources?.[0]?.provider || "")
      .toLowerCase()
      .includes("gutenberg");

  if (isGutenbergBook) {
    const gutenbergId = getCandidateGutenbergId(book);
    const source = createGutenbergSource(gutenbergId);

    if (source) {
      return {
        readable: true,
        accessStatus: "full-read",
        sources: [source],
      };
    }
  }

  /* 3. Existing readable status is usable even if source metadata is sparse. */
  if (isReadableStatus(book.accessStatus) && book.readUrl) {
    return {
      readable: true,
      accessStatus: book.accessStatus,
      sources: [
        {
          provider: book.source || "LIBRIS",
          sourceId: book.sourceId,
          accessType:
            book.accessStatus === "library-available"
              ? "library-borrow"
              : book.accessStatus,
          status: "verified",
          readUrl: book.readUrl,
          infoUrl: book.infoUrl,
          verifiedAt: book.updatedAt || new Date(),
        },
      ],
    };
  }

  return {
    readable: false,
    accessStatus: book.accessStatus || "unverified",
    sources: [],
  };
};

export const verifyBookAccess = resolveBookAccess;

export const isBookReadable = async (book) => {
  const result = await resolveBookAccess(book);
  return Boolean(result.readable);
};

export const getVerifiedAccessSources = async (book) => {
  const result = await resolveBookAccess(book);
  return result.sources || [];
};

export const readVerifiedSource = async (source) => {
  if (!source?.readUrl) {
    throw new Error("No verified reading source.");
  }

  const response = await withTimeout(source.readUrl, {
    method: "GET",
    headers: {
      Accept: "text/plain,text/*;q=0.9,*/*;q=0.1",
    },
  });

  if (!response.ok) {
    throw new Error(`Verified source returned HTTP ${response.status}.`);
  }

  const content = await response.text();

  if (content.trim().length < 1000) {
    throw new Error("Verified source returned insufficient text.");
  }

  return content;
};

export const syncBookAccess = async (book) => {
  if (!book?._id) return null;

  const provider = String(book.source || "").toLowerCase();
  const isGutenberg = provider.includes("gutenberg");

  /*
   * For Gutenberg, persist the canonical source immediately. A later
   * explicit sync can perform a live check if required, but the catalogue
   * must not become unusable because Gutenberg is temporarily unavailable.
   */
  const result = isGutenberg
    ? {
        readable: Boolean(createGutenbergSource(book.sourceId || book.readUrl)),
        accessStatus: "full-read",
        sources: createGutenbergSource(book.sourceId || book.readUrl)
          ? [createGutenbergSource(book.sourceId || book.readUrl)]
          : [],
      }
    : await resolveBookAccess(book);

  const update = {
    accessSources: result.sources || [],
    accessStatus: result.readable ? result.accessStatus : "metadata-only",
  };

  await Book.updateOne({ _id: book._id }, { $set: update });

  return {
    ...result,
    ...update,
  };
};

export const syncAllBookAccess = async () => {
  const books = await Book.find({}).lean();

  const summary = {
    total: books.length,
    verified: 0,
    unavailable: 0,
    errors: 0,
  };

  for (const book of books) {
    try {
      const result = await syncBookAccess(book);

      if (result?.readable) summary.verified += 1;
      else summary.unavailable += 1;
    } catch (error) {
      summary.errors += 1;
      console.error(
        `BOOK ACCESS SYNC FAILED [${book._id}] ${book.title}:`,
        error?.message || error
      );
    }
  }

  return summary;
};

export { verifyGutenbergSourceLive };
