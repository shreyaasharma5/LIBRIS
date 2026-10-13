import "dotenv/config";
import mongoose from "mongoose";
import Book from "./models/book.js";
import Library from "./models/library.js";
import User from "./models/user.js";

const resources = [
  {
    title: "Principles of Data Science",
    author: "OpenStax",
    isbn: "LIBRIS-OPENSTAX-PDS-2026",
    category: "Data Science",
    yearOfPublication: 2026,
    description: "An introductory open educational textbook covering data science foundations, data analysis, machine learning, neural networks, and related concepts.",
    summary: "A practical foundation for data science and introductory machine learning.",
    themes: ["data science", "machine learning", "statistics", "data analysis", "neural networks", "artificial intelligence"],
    language: "English",
    popularityScore: 80,
    readUrl: "https://openstax.org/books/principles-data-science/pages/preface",
    infoUrl: "https://openstax.org/books/principles-data-science/pages/preface",
  },
  {
    title: "Introduction to Computer Science",
    author: "OpenStax",
    isbn: "LIBRIS-OPENSTAX-ICS-2026",
    category: "Computer Science",
    yearOfPublication: 2026,
    description: "An open educational introduction to core computer science concepts, computing, algorithms, programming, and problem solving.",
    summary: "A broad computer science foundation for learners beginning technical study.",
    themes: ["computer science", "programming", "algorithms", "computing", "problem solving"],
    language: "English",
    popularityScore: 78,
    readUrl: "https://openstax.org/books/introduction-computer-science/pages/preface",
    infoUrl: "https://openstax.org/books/introduction-computer-science/pages/preface",
  },
  {
    title: "Introduction to Python Programming",
    author: "OpenStax",
    isbn: "LIBRIS-OPENSTAX-PY-2026",
    category: "Programming",
    yearOfPublication: 2026,
    description: "An open educational introduction to Python programming and computational problem solving, useful as a foundation for computer science and data science.",
    summary: "A beginner-friendly Python foundation for programming and data-oriented learning.",
    themes: ["python", "programming", "coding", "computer science", "data science"],
    language: "English",
    popularityScore: 79,
    readUrl: "https://openstax.org/books/introduction-python-programming/pages/preface",
    infoUrl: "https://openstax.org/books/introduction-python-programming/pages/preface",
  },
  {
    title: "Introductory Statistics 2e",
    author: "OpenStax",
    isbn: "LIBRIS-OPENSTAX-STAT-2E-2026",
    category: "Statistics",
    yearOfPublication: 2026,
    description: "An open educational statistics textbook covering foundational statistical concepts used in data analysis and machine learning.",
    summary: "A statistics foundation that supports data science and machine learning study.",
    themes: ["statistics", "probability", "data analysis", "regression", "data science"],
    language: "English",
    popularityScore: 77,
    readUrl: "https://openstax.org/books/introductory-statistics-2e/pages/preface",
    infoUrl: "https://openstax.org/books/introductory-statistics-2e/pages/preface",
  },
];

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const library = await Library.findOne().sort({ createdAt: 1 });
    if (!library) throw new Error("No LIBRIS library found. Run the main seed first.");

    const librarian = await User.findOne({ role: "librarian" }) || await User.findOne({ role: "admin" });
    if (!librarian) throw new Error("No librarian/admin user found.");

    let created = 0;
    let updated = 0;

    for (const resource of resources) {
      const bookData = {
        ...resource,
        coverImageUrl: "",
        source: "openstax",
        sourceId: resource.isbn,
        library: library._id,
        addedBy: librarian._id,
        quantity: 0,
        availability: "available",
        accessStatus: "external-read",
        accessSources: [{
          provider: "OpenStax",
          sourceId: resource.isbn,
          accessType: "external-read",
          status: "verified",
          readUrl: resource.readUrl,
          infoUrl: resource.infoUrl,
          format: "web/PDF",
          license: "OpenStax open educational resource license",
          verifiedAt: new Date(),
        }],
      };

      const existing = await Book.findOne({ isbn: resource.isbn });
      if (existing) {
        await Book.findByIdAndUpdate(existing._id, bookData, { new: true, runValidators: true });
        updated++;
      } else {
        await Book.create(bookData);
        created++;
      }
    }

    console.log("\nLIBRIS EDUCATIONAL CATALOG READY");
    console.log(`Resources: ${resources.length}`);
    console.log(`Created: ${created}`);
    console.log(`Updated: ${updated}`);
    console.log("Provider: OpenStax");
    console.log("Access: verified external-read links");
  } catch (error) {
    console.error("EDUCATIONAL RESOURCE SEED FAILED:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
};

run();
