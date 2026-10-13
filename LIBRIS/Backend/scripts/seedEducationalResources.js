import mongoose from "mongoose";
import dotenv from "dotenv";

import Book from "../models/book.js";
import Library from "../models/library.js";
import User from "../models/user.js";

dotenv.config();

/*
=========================================================
LIBRIS EDUCATIONAL RESOURCE SEED
=========================================================

Purpose:
Add legitimate open educational resources to the LIBRIS
catalogue without downloading or hosting their content.

Current source:
OpenStax

These resources are stored as externally readable resources.
LIBRIS provides the legitimate official reading URL.

IMPORTANT:
LIBRIS does NOT claim to host these textbooks.
=========================================================
*/

const educationalResources = [
  {
    title: "Principles of Data Science",
    author: "OpenStax",
    isbn: "openstax-principles-data-science",
    category: "Data Science",
    description:
      "An introductory open educational textbook covering data science foundations, data analysis, statistics, machine learning, neural networks, and responsible use of data.",
    summary:
      "A beginner-friendly foundation for understanding data science and the concepts that lead into machine learning and artificial intelligence.",
    yearOfPublication: 2025,
    rating: 4.8,
    isMustRead: true,

    readUrl:
      "https://openstax.org/books/principles-data-science/pages/preface",

    infoUrl:
      "https://openstax.org/books/principles-data-science/pages/preface",

    quantity: 0,
    availability: "outOfStock",
  },

  {
    title: "Introduction to Computer Science",
    author: "OpenStax",
    isbn: "openstax-introduction-computer-science",
    category: "Computer Science",
    description:
      "A comprehensive introduction to computer science covering computational thinking, algorithms, programming, data, systems, and fundamental computing concepts.",
    summary:
      "A strong foundation for beginners preparing to study programming, data science, artificial intelligence, and other areas of computing.",
    yearOfPublication: 2025,
    rating: 4.7,
    isMustRead: true,

    readUrl:
      "https://openstax.org/books/introduction-computer-science/pages/preface",

    infoUrl:
      "https://openstax.org/books/introduction-computer-science/pages/preface",

    quantity: 0,
    availability: "outOfStock",
  },

  {
    title: "Introduction to Python Programming",
    author: "OpenStax",
    isbn: "openstax-introduction-python-programming",
    category: "Programming",
    description:
      "An introductory Python programming textbook covering programming fundamentals, problem solving, data structures, functions, and practical programming concepts.",
    summary:
      "A beginner-friendly programming foundation that can prepare learners for data science, machine learning, and artificial intelligence.",
    yearOfPublication: 2025,
    rating: 4.8,
    isMustRead: true,

    readUrl:
      "https://openstax.org/books/introduction-python-programming/pages/preface",

    infoUrl:
      "https://openstax.org/books/introduction-python-programming/pages/preface",

    quantity: 0,
    availability: "outOfStock",
  },

  {
    title: "Introductory Statistics 2e",
    author: "OpenStax",
    isbn: "openstax-introductory-statistics-2e",
    category: "Statistics",
    description:
      "An open educational statistics textbook covering descriptive statistics, probability, distributions, sampling, inference, regression, and statistical reasoning.",
    summary:
      "Provides the statistical foundation needed for data analysis and further study in machine learning and artificial intelligence.",
    yearOfPublication: 2024,
    rating: 4.7,
    isMustRead: false,

    readUrl:
      "https://openstax.org/books/introductory-statistics-2e/pages/preface",

    infoUrl:
      "https://openstax.org/books/introductory-statistics-2e/pages/preface",

    quantity: 0,
    availability: "outOfStock",
  },
];

/*
=========================================================
HELPERS
=========================================================
*/

const getCoverUrl = () => null;

/*
=========================================================
SEED
=========================================================
*/

const run = async () => {
  try {
    console.log("");
    console.log("========================================");
    console.log("   LIBRIS EDUCATIONAL RESOURCE SEED");
    console.log("========================================");

    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing from .env");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected.");

    /*
    -----------------------------------------------------
    FIND LIBRARY
    -----------------------------------------------------
    */

    const library = await Library.findOne().sort({ createdAt: 1 });

    if (!library) {
      throw new Error(
        "No library exists. Create a library from the Admin Dashboard first."
      );
    }

    console.log(`Library: ${library.name}`);

    /*
    -----------------------------------------------------
    FIND LIBRARIAN / ADMIN
    -----------------------------------------------------
    */

    const librarian =
      (await User.findOne({
        role: "librarian",
        assignedLibrary: library._id,
      })) ||
      (await User.findOne({
        role: "admin",
      }));

    if (!librarian) {
      throw new Error(
        "No librarian/admin user exists to assign as addedBy."
      );
    }

    /*
    -----------------------------------------------------
    COUNTERS
    -----------------------------------------------------
    */

    let created = 0;
    let updated = 0;

    /*
    -----------------------------------------------------
    PROCESS RESOURCES
    -----------------------------------------------------
    */

    for (const resource of educationalResources) {
      const existingBook = await Book.findOne({
        isbn: resource.isbn,
      });

      const bookData = {
        ...resource,

        coverImageUrl: existingBook?.coverImageUrl || getCoverUrl(),

        library: library._id,

        addedBy: librarian._id,

        /*
        These are external educational resources.
        They are not physical library inventory.
        */
        quantity: existingBook?.quantity ?? 0,

        availability:
          existingBook?.availability || "outOfStock",
      };

      if (existingBook) {
        await Book.findByIdAndUpdate(
          existingBook._id,
          {
            $set: bookData,
          },
          {
            new: true,
            runValidators: true,
          }
        );

        updated++;

        console.log(`UPDATED: ${resource.title}`);
      } else {
        await Book.create(bookData);

        created++;

        console.log(`CREATED: ${resource.title}`);
      }
    }

    /*
    -----------------------------------------------------
    FINAL RESULT
    -----------------------------------------------------
    */

    const totalEducational = await Book.countDocuments({
      isbn: {
        $in: educationalResources.map((resource) => resource.isbn),
      },
    });

    console.log("");
    console.log("========================================");
    console.log(" EDUCATIONAL RESOURCE SEED COMPLETE");
    console.log("========================================");
    console.log(`Created: ${created}`);
    console.log(`Updated: ${updated}`);
    console.log(`Educational resources: ${totalEducational}`);
    console.log(`Library: ${library.name}`);
    console.log("========================================");
    console.log("");

    await mongoose.disconnect();

    console.log("MongoDB disconnected.");
  } catch (error) {
    console.error("");
    console.error("========================================");
    console.error(" EDUCATIONAL RESOURCE SEED FAILED");
    console.error("========================================");
    console.error(error.message);
    console.error("========================================");
    console.error("");

    await mongoose.disconnect().catch(() => {});

    process.exit(1);
  }
};

run();