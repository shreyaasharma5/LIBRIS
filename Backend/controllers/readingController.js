import asyncHandler from "express-async-handler";

import Book from "../models/book.js";

import {
  resolveBookAccess,
  readVerifiedSource,
} from "../services/accessVerificationService.js";

const GUTENBERG_API = "https://gutendex.com/books";

const GUTENBERG_METADATA_TIMEOUT_MS = 5000;

// Small in-memory cache so opening the same Gutenberg resource
// repeatedly does not trigger a metadata request every time.
const gutenbergMetadataCache = new Map();

// ============================================================
// GUTENBERG TEXT CLEANING
// ============================================================

const cleanGutenbergText = (text) => {
  if (!text) return "";

  const start = text.search(
    /\*\*\* START OF THE PROJECT GUTENBERG EBOOK/i
  );

  const end = text.search(
    /\*\*\* END OF THE PROJECT GUTENBERG EBOOK/i
  );

  const contentStart =
    start >= 0
      ? text.indexOf("\n", start) + 1
      : 0;

  const contentEnd =
    end > contentStart
      ? end
      : text.length;

  return text
    .slice(contentStart, contentEnd)
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .trim();
};

// ============================================================
// GUTENBERG ID
// ============================================================

const parseGutenbergId = (value) => {
  const match = String(value || "").match(
    /^gutenberg:(\d+)$/i
  );

  return match?.[1] || null;
};

// ============================================================
// VERIFIED GUTENBERG SOURCE
// ============================================================

const findGutenbergSource = (access) =>
  access?.sources?.find(
    (source) =>
      String(source?.provider || "").toLowerCase() ===
        "gutenberg" &&
      source?.status === "verified" &&
      source?.readUrl
  );

// ============================================================
// GUTENBERG HEADER METADATA
// ============================================================
//
// Project Gutenberg text files normally contain metadata near
// the beginning of the downloaded text:
//
// Title: The Science of Human Nature: A Psychology for Beginners
// Author: William Henry Pyle
//
// This is used as a fallback when Gutendex is unavailable.
//
// IMPORTANT:
// The verified Gutenberg text is already required for reading,
// so extracting metadata from that same verified source avoids
// making metadata availability a dependency of the reader.
// ============================================================

const extractGutenbergTextMetadata = (rawText) => {
  if (!rawText) {
    return {
      title: "",
      author: "",
      language: "",
    };
  }

  const titleMatch = rawText.match(
    /^Title:\s*(.+?)\s*$/im
  );

  const authorMatch = rawText.match(
    /^Author:\s*(.+?)\s*$/im
  );

  const languageMatch = rawText.match(
    /^Language:\s*(.+?)\s*$/im
  );

  return {
    title: String(
      titleMatch?.[1] || ""
    ).trim(),

    author: String(
      authorMatch?.[1] || ""
    ).trim(),

    language: String(
      languageMatch?.[1] || ""
    ).trim(),
  };
};

// ============================================================
// GUTENBERG METADATA FROM GUTENDEX
// ============================================================
//
// Gutendex is used only as metadata enrichment.
// It never determines whether a book is readable.
//
// If Gutendex fails, the reader continues normally and metadata
// is extracted directly from the verified Gutenberg text.
// ============================================================

const getGutenbergMetadata = async (gutenbergId) => {
  const cacheKey = String(gutenbergId);

  if (gutenbergMetadataCache.has(cacheKey)) {
    return gutenbergMetadataCache.get(cacheKey);
  }

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    GUTENBERG_METADATA_TIMEOUT_MS
  );

  try {
    const response = await fetch(
      `${GUTENBERG_API}/${encodeURIComponent(gutenbergId)}`,
      {
        signal: controller.signal,
        headers: {
          Accept: "application/json",
        },
      }
    );

    if (!response.ok) {
      throw new Error(
        `Gutendex metadata request failed with status ${response.status}`
      );
    }

    const data = await response.json();

    const firstAuthor =
      Array.isArray(data.authors)
        ? data.authors[0]
        : null;

    const metadata = {
      title: String(
        data.title || ""
      ).trim(),

      author: String(
        firstAuthor?.name || ""
      ).trim(),

      coverImageUrl: String(
        data.formats?.["image/jpeg"] || ""
      ).trim(),

      subjects: Array.isArray(data.subjects)
        ? data.subjects
        : [],

      bookshelves: Array.isArray(data.bookshelves)
        ? data.bookshelves
        : [],

      languages: Array.isArray(data.languages)
        ? data.languages
        : [],
    };

    gutenbergMetadataCache.set(
      cacheKey,
      metadata
    );

    return metadata;
  } catch (error) {
    console.warn(
      `GUTENBERG METADATA LOOKUP FAILED [${gutenbergId}]:`,
      error?.message || error
    );

    // Metadata failure must NEVER make an otherwise verified,
    // readable Gutenberg resource unavailable.
    return {
      title: "",
      author: "",
      coverImageUrl: "",
      subjects: [],
      bookshelves: [],
      languages: [],
    };
  } finally {
    clearTimeout(timeout);
  }
};

// ============================================================
// MAIN READING CONTROLLER
// ============================================================

export const getPlatformBookContent =
  asyncHandler(async (req, res) => {
    const requestedId = String(
      req.params.bookId || ""
    );

    // ==========================================================
    // REMOTE GUTENBERG READER
    // ==========================================================

    const remoteGutenbergId =
      parseGutenbergId(requestedId);

    if (remoteGutenbergId) {
      const remoteBook = {
        _id: `gutenberg:${remoteGutenbergId}`,

        source: "gutenberg",

        sourceId: remoteGutenbergId,

        readUrl:
          `https://www.gutenberg.org/ebooks/${remoteGutenbergId}`,
      };

      // --------------------------------------------------------
      // VERIFY ACCESS
      // --------------------------------------------------------

      const access =
        await resolveBookAccess(
          remoteBook
        );

      const source =
        findGutenbergSource(access);

      if (!source) {
        return res.status(404).json({
          success: false,
          available: false,
          message:
            "This book is not currently available for online reading on LIBRIS.",
        });
      }

      // --------------------------------------------------------
      // READ VERIFIED SOURCE
      // --------------------------------------------------------
      //
      // We intentionally read the verified source before deciding
      // the final metadata.
      //
      // This gives us a reliable fallback because Project
      // Gutenberg's own text contains Title / Author metadata.
      // --------------------------------------------------------

      try {
        const rawText =
          await readVerifiedSource(
            source
          );

        // ------------------------------------------------------
        // METADATA FROM VERIFIED TEXT
        // ------------------------------------------------------

        const textMetadata =
          extractGutenbergTextMetadata(
            rawText
          );

        // ------------------------------------------------------
        // OPTIONAL GUTENDEX ENRICHMENT
        // ------------------------------------------------------

        const remoteMetadata =
          await getGutenbergMetadata(
            remoteGutenbergId
          );

        // ------------------------------------------------------
        // FINAL METADATA PRIORITY
        // ------------------------------------------------------
        //
        // 1. Gutendex metadata if available
        // 2. Verified Gutenberg text metadata
        // 3. Safe fallback
        //
        // Access verification is completely separate.
        // ------------------------------------------------------

        const title =
          remoteMetadata.title ||
          textMetadata.title ||
          `Gutenberg Book ${remoteGutenbergId}`;

        const author =
          remoteMetadata.author ||
          textMetadata.author ||
          "Unknown Author";

        const language =
          remoteMetadata.languages?.[0] ||
          textMetadata.language ||
          "en";

        return res.status(200).json({
          success: true,

          available: true,

          book: {
            _id:
              `gutenberg:${remoteGutenbergId}`,

            title,

            author,

            source: "gutenberg",

            sourceId:
              remoteGutenbergId,

            provider:
              "Project Gutenberg",

            coverImageUrl:
              remoteMetadata.coverImageUrl ||
              null,

            topics:
              remoteMetadata.subjects ||
              [],

            themes:
              remoteMetadata.bookshelves ||
              [],

            language,

            accessStatus:
              "full-read",

            verifiedReadable:
              true,
          },

          content:
            cleanGutenbergText(
              rawText
            ),

          source:
            "Project Gutenberg",

          sourceBookId:
            remoteGutenbergId,

          sourceUrl:
            source.readUrl,

          licenseNotice:
            source.license ||
            "Project Gutenberg public-domain / permission-based ebook; jurisdiction varies",
        });
      } catch (error) {
        console.error(
          `VERIFIED GUTENBERG READ FAILED [${remoteGutenbergId}]:`,
          error?.message || error
        );

        return res.status(404).json({
          success: false,
          available: false,
          message:
            "The verified reading source is temporarily unavailable.",
        });
      }
    }

    // ==========================================================
    // LOCAL LIBRIS BOOK
    // ==========================================================

    const book =
      await Book.findById(
        requestedId
      ).lean();

    if (!book) {
      return res.status(404).json({
        success: false,
        message: "Book not found.",
      });
    }

    // ----------------------------------------------------------
    // RESOLVE ACCESS
    // ----------------------------------------------------------

    const access =
      await resolveBookAccess(
        book
      );

    if (!access.readable) {
      return res.status(404).json({
        success: false,
        available: false,
        message:
          "This book is not currently available for online reading on LIBRIS.",
      });
    }

    const source =
      access.sources?.find(
        (item) =>
          item?.status === "verified" &&
          item?.readUrl
      );

    if (!source) {
      return res.status(404).json({
        success: false,
        available: false,
        message:
          "No verified reading source is available.",
      });
    }

    const providerName =
      String(
        source.provider ||
          book.source ||
          ""
      ).toLowerCase();

    const isOpenStax =
      providerName.includes(
        "openstax"
      ) ||
      String(
        source.readUrl || ""
      ).includes(
        "openstax.org"
      );

    // ==========================================================
    // OPENSTAX EXTERNAL READING
    // ==========================================================

    if (
      isOpenStax ||
      (
        access.accessStatus ===
          "external-read" &&
        !providerName.includes(
          "gutenberg"
        )
      )
    ) {
      return res.status(200).json({
        success: true,

        available: true,

        externalOnly: true,

        book: {
          _id: String(
            book._id
          ),

          title:
            book.title,

          author:
            book.author,

          category:
            book.category ||
            "",

          coverImageUrl:
            book.coverImageUrl ||
            null,

          source:
            book.source ||
            source.provider ||
            "LIBRIS",

          sourceId:
            source.sourceId ||
            book.sourceId ||
            null,

          provider:
            source.provider ||
            book.provider ||
            "LIBRIS",

          accessStatus:
            access.accessStatus ||
            "external-read",

          verifiedReadable:
            false,
        },

        content: "",

        source:
          source.provider ||
          "LIBRIS",

        sourceBookId:
          source.sourceId ||
          null,

        sourceUrl:
          source.readUrl,

        licenseNotice:
          source.license ||
          "Open the official source to read this resource.",
      });
    }

    // ==========================================================
    // LOCAL VERIFIED FULL-TEXT RESOURCE
    // ==========================================================

    try {
      const rawText =
        await readVerifiedSource(
          source
        );

      return res.status(200).json({
        success: true,

        available: true,

        book: {
          _id: String(
            book._id
          ),

          title:
            book.title,

          author:
            book.author,

          category:
            book.category ||
            "",

          coverImageUrl:
            book.coverImageUrl ||
            null,

          source:
            book.source ||
            "local",

          sourceId:
            source.sourceId ||
            book.sourceId ||
            null,

          provider:
            source.provider ||
            book.provider ||
            "LIBRIS",

          accessStatus:
            access.accessStatus,

          verifiedReadable:
            true,
        },

        content:
          cleanGutenbergText(
            rawText
          ),

        source:
          source.provider ||
          "LIBRIS",

        sourceBookId:
          source.sourceId ||
          null,

        sourceUrl:
          source.readUrl,

        licenseNotice:
          source.license ||
          "Reading access provided through a verified LIBRIS source.",
      });
    } catch (error) {
      console.error(
        `VERIFIED SOURCE READ FAILED [${book._id}]:`,
        error?.message || error
      );

      return res.status(404).json({
        success: false,
        available: false,
        message:
          "The verified reading source is temporarily unavailable.",
      });
    }
  });

/*
 * Compatibility alias used by existing readingRoutes.js.
 */
export const getReadingContent =
  getPlatformBookContent;