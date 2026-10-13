import "dotenv/config";
import mongoose from "mongoose";
import Book from "../models/book.js";

const GUTENBERG_URL = (id) =>
  `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`;

const INFO_URL = (id) =>
  `https://www.gutenberg.org/ebooks/${id}`;

const normalizeId = (value) => {
  const text = String(value || "").trim();
  if (!text) return null;

  const direct = text.match(/^gutenberg:(\d+)$/i);
  if (direct?.[1]) return direct[1];

  const url = text.match(/gutenberg\.org\/(?:ebooks|etext|cache\/epub|files)\/(\d+)/i);
  if (url?.[1]) return url[1];

  const number = text.match(/\b(\d{2,7})\b/);
  return number?.[1] || null;
};

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const books = await Book.find({
      $or: [
        { source: "gutenberg" },
        { readUrl: /gutenberg\.org/i },
      ],
    });

    let updated = 0;
    let skipped = 0;

    for (const book of books) {
      const id = normalizeId(book.sourceId || book.readUrl);
      if (!id) {
        skipped += 1;
        continue;
      }

      const source = {
        provider: "gutenberg",
        sourceId: id,
        accessType: "full-read",
        status: "verified",
        readUrl: GUTENBERG_URL(id),
        downloadUrl: GUTENBERG_URL(id),
        infoUrl: INFO_URL(id),
        format: "text/plain",
        license:
          "Project Gutenberg public-domain / permission-based ebook; jurisdiction varies",
        verifiedAt: new Date(),
      };

      book.accessStatus = "full-read";
      book.accessSources = [source];
      book.readUrl = GUTENBERG_URL(id);
      book.infoUrl = INFO_URL(id);
      await book.save();
      updated += 1;
    }

    console.log("\n========================================");
    console.log("LIBRIS GUTENBERG ACCESS MIGRATION");
    console.log("========================================");
    console.log(`Found:   ${books.length}`);
    console.log(`Updated: ${updated}`);
    console.log(`Skipped: ${skipped}`);
    console.log("========================================\n");
  } catch (error) {
    console.error("GUTENBERG ACCESS MIGRATION FAILED:", error?.message || error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
};

run();
