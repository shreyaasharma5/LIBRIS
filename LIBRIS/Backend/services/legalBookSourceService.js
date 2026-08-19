const GUTENDEX_API = "https://gutendex.com/books";
const GUTENBERG_TEXT_BASE = "https://www.gutenberg.org/cache/epub";
const REQUEST_TIMEOUT_MS = 3500;
const VERIFY_CACHE_TTL = 30 * 60 * 1000;
const verificationCache = new Map();

const normalize = (value) =>
  String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const withTimeout = async (url, options = {}, timeoutMs = REQUEST_TIMEOUT_MS) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      redirect: "follow",
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
};

const getFallbackTextUrl = (id) =>
  `${GUTENBERG_TEXT_BASE}/${id}/pg${id}.txt`;

const getTextFormatUrl = (book) => {
  const formats = book?.formats || {};
  const entry = Object.entries(formats).find(([mime, url]) =>
    String(mime).toLowerCase().startsWith("text/plain") && Boolean(url)
  );

  return entry?.[1] || (book?.id ? getFallbackTextUrl(book.id) : null);
};

const getCoverUrl = (book) =>
  book?.formats?.["image/jpeg"] ||
  book?.formats?.["image/jpeg; charset=utf-8"] ||
  null;

const getAuthor = (book) =>
  Array.isArray(book?.authors) && book.authors[0]
    ? book.authors[0].name
    : "Unknown author";

const toPlatformBook = (book) => ({
  _id: `gutenberg:${book.id}`,
  source: "gutenberg",
  sourceId: String(book.id),
  title: book.title,
  author: getAuthor(book),
  category: Array.isArray(book.bookshelves) && book.bookshelves[0]
    ? book.bookshelves[0]
    : Array.isArray(book.subjects) && book.subjects[0]
      ? book.subjects[0]
      : "Classic Literature",
  description: Array.isArray(book.summaries) ? book.summaries[0] || "" : "",
  summary: Array.isArray(book.summaries) ? book.summaries[0] || "" : "",
  coverImageUrl: getCoverUrl(book),
  yearOfPublication: null,
  rating: 0,
  quantity: 1,
  availability: "available",
  platformReadable: true,
  onlineAvailable: true,
  readUrl: `/reader/gutenberg:${book.id}`,
  infoUrl: `https://www.gutenberg.org/ebooks/${book.id}`,
  library: { name: "LIBRIS Legal Reading Collection", location: "Online" },
  subjects: Array.isArray(book.subjects) ? book.subjects.slice(0, 12) : [],
  bookshelves: Array.isArray(book.bookshelves) ? book.bookshelves.slice(0, 12) : [],
  license: "Project Gutenberg public-domain / permission-based ebook; jurisdiction varies",
  provider: "Project Gutenberg",
  providerBookId: String(book.id),
});

const hasUsPublicDomainStatus = (book) => book?.copyright === false;

const hasReadableTextFormat = (book) => Boolean(getTextFormatUrl(book));

export const verifyGutenbergReadable = async (bookOrId) => {
  const book = typeof bookOrId === "object" ? bookOrId : null;
  const id = book ? book.id : bookOrId;
  if (!id) return false;

  const textUrl = getTextFormatUrl(book || { id });
  if (!textUrl) return false;

  const key = `${String(id)}:${textUrl}`;
  const cached = verificationCache.get(key);
  if (cached && Date.now() - cached.checkedAt < VERIFY_CACHE_TTL) {
    return cached.available;
  }

  let available = false;
  try {
    const response = await withTimeout(
      textUrl,
      {
        method: "GET",
        headers: {
          Accept: "text/plain",
          Range: "bytes=0-4095",
          "User-Agent": "LIBRIS-Digital-Library/1.0 (student reading library)",
        },
      },
      REQUEST_TIMEOUT_MS
    );

    if (response.ok) {
      const sample = await response.text();
      const normalized = sample.toLowerCase();
      available =
        sample.trim().length > 1000 &&
        !normalized.includes("404 not found") &&
        !normalized.includes("access denied") &&
        !normalized.includes("page not found");
    }
  } catch (error) {
    console.warn(`GUTENBERG VERIFY FAILED [${id}]:`, error.message);
    available = false;
  }

  verificationCache.set(key, { available, checkedAt: Date.now() });
  return available;
};

const fetchGutendex = async (params) => {
  const url = new URL(GUTENDEX_API);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, value);
    }
  }

  try {
    const response = await withTimeout(url.toString(), {
      headers: {
        Accept: "application/json",
        "User-Agent": "LIBRIS-Digital-Library/1.0 (student reading library)",
      },
    });

    if (!response.ok) return [];
    const data = await response.json();
    return Array.isArray(data?.results) ? data.results : [];
  } catch (error) {
    console.warn("GUTENDEX SOURCE FALLBACK:", error.message);
    return [];
  }
};

const dedupe = (books) => {
  const seen = new Set();
  return books.filter((book) => {
    const key = String(book.id);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const verifyCandidates = async (candidates, limit) => {
  const readable = [];
  // Verification is deliberately concurrent and bounded. Searching should
  // never wait through several serial 3.5s source checks.
  const concurrency = 8;

  for (let index = 0; index < candidates.length && readable.length < limit; index += concurrency) {
    const batch = candidates.slice(index, index + concurrency);
    const results = await Promise.all(
      batch.map(async (candidate) => {
        if (!hasUsPublicDomainStatus(candidate) || !hasReadableTextFormat(candidate)) {
          return null;
        }
        return (await verifyGutenbergReadable(candidate)) ? candidate : null;
      })
    );

    for (const result of results) {
      if (result) readable.push(toPlatformBook(result));
      if (readable.length >= limit) break;
    }
  }

  return readable;
};

export const searchGutenberg = async (query, { limit = 12, popular = false } = {}) => {
  const clean = String(query || "").trim();
  let raw = [];

  if (clean) {
    raw = await fetchGutendex({
      search: clean,
      languages: "en",
      copyright: "false",
      mime_type: "text/",
      sort: "popular",
    });

    if (!raw.length) {
      const terms = normalize(clean)
        .split(" ")
        .filter((term) => term.length > 2)
        .slice(0, 3);

      for (const term of terms) {
        const results = await fetchGutendex({
          search: term,
          languages: "en",
          copyright: "false",
          mime_type: "text/",
          sort: "popular",
        });
        raw.push(...results);
        if (raw.length >= limit * 2) break;
      }
    }
  } else if (popular) {
    raw = await fetchGutendex({
      languages: "en",
      copyright: "false",
      mime_type: "text/",
      sort: "popular",
    });
  }

  // Never verify an unnecessarily large candidate set for one search.
  const candidates = dedupe(raw).slice(0, Math.max(limit * 2, 12));
  return verifyCandidates(candidates, limit);
};

export const getGutenbergBook = async (id) => {
  const cleanId = String(id || "").replace(/[^0-9]/g, "");
  if (!cleanId) return null;

  const results = await fetchGutendex({
    ids: cleanId,
    copyright: "false",
    mime_type: "text/",
  });

  const book = results[0];
  if (!book || !hasUsPublicDomainStatus(book) || !hasReadableTextFormat(book)) return null;
  if (!(await verifyGutenbergReadable(book))) return null;
  return toPlatformBook(book);
};

export const getGutenbergText = async (id) => {
  const cleanId = String(id || "").replace(/[^0-9]/g, "");
  if (!cleanId) return null;

  const results = await fetchGutendex({
    ids: cleanId,
    copyright: "false",
    mime_type: "text/",
  });
  const book = results[0];

  if (!book || !hasUsPublicDomainStatus(book) || !hasReadableTextFormat(book)) {
    return null;
  }

  const textUrl = getTextFormatUrl(book);
  const response = await withTimeout(
    textUrl,
    {
      headers: {
        Accept: "text/plain",
        "User-Agent": "LIBRIS-Digital-Library/1.0 (student reading library)",
      },
    },
    15000
  );

  if (!response.ok) return null;
  const text = await response.text();
  if (!text.trim()) return null;

  return {
    content: text,
    source: "Project Gutenberg",
    sourceBookId: cleanId,
    sourceUrl: `https://www.gutenberg.org/ebooks/${cleanId}`,
    textUrl,
    licenseNotice:
      "This eBook is provided under the Project Gutenberg License. Copyright status can vary by country; users outside the United States should check local law.",
  };
};
