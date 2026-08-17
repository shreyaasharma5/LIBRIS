import "dotenv/config";
import mongoose from "mongoose";
import Book from "./models/book.js";
import Library from "./models/library.js";
import User from "./models/user.js";

const books = [
  {
    title: "Pride and Prejudice",
    author: "Jane Austen",
    isbn: "9780141439518",
    category: "Romance",
    yearOfPublication: 1813,
    rating: 4.8,
    isMustRead: true,
    description:
      "A witty classic about relationships, social expectations, first impressions, and personal growth.",
    summary:
      "Elizabeth Bennet navigates family, society, and her changing understanding of Mr. Darcy.",
    gutenbergId: "1342",
  },

  {
    title: "The Great Gatsby",
    author: "F. Scott Fitzgerald",
    isbn: "9780743273565",
    category: "Classic",
    yearOfPublication: 1925,
    rating: 4.5,
    isMustRead: true,
    description:
      "A portrait of ambition, wealth, love, and illusion during the Jazz Age.",
    summary:
      "A tragic story about longing and the gap between the dream people pursue and the reality they inhabit.",
    gutenbergId: "64317",
  },

  {
    title: "Frankenstein",
    author: "Mary Shelley",
    isbn: "9780486282114",
    category: "Classic",
    yearOfPublication: 1818,
    rating: 4.7,
    isMustRead: true,
    description:
      "A scientist creates a living being and faces the consequences of his ambition.",
    summary:
      "A landmark Gothic novel exploring creation, responsibility, isolation, and humanity.",
    gutenbergId: "84",
  },

  {
    title: "Alice's Adventures in Wonderland",
    author: "Lewis Carroll",
    isbn: "9781503222687",
    category: "Fantasy",
    yearOfPublication: 1865,
    rating: 4.7,
    isMustRead: true,
    description:
      "Alice falls into a strange world filled with curious creatures and impossible adventures.",
    summary:
      "A surreal fantasy adventure exploring imagination, identity, language, and logic.",
    gutenbergId: "11",
  },

  {
    title: "Dracula",
    author: "Bram Stoker",
    isbn: "9780486411095",
    category: "Horror",
    yearOfPublication: 1897,
    rating: 4.7,
    isMustRead: true,
    description:
      "A classic Gothic horror novel following the terrifying encounter with Count Dracula.",
    summary:
      "A group of people confront an ancient vampire whose influence spreads across Europe.",
    gutenbergId: "345",
  },

  {
    title: "Jane Eyre",
    author: "Charlotte Brontë",
    isbn: "9780141441146",
    category: "Classic",
    yearOfPublication: 1847,
    rating: 4.8,
    isMustRead: true,
    description:
      "A young woman's journey through hardship, independence, love, and self-discovery.",
    summary:
      "Jane Eyre struggles against social expectations while searching for independence and genuine love.",
    gutenbergId: "1260",
  },

  {
    title: "Little Women",
    author: "Louisa May Alcott",
    isbn: "9780147514011",
    category: "Classic",
    yearOfPublication: 1868,
    rating: 4.7,
    isMustRead: true,
    description:
      "The lives, dreams, relationships, and challenges of the four March sisters.",
    summary:
      "A warm coming-of-age story about family, ambition, love, sacrifice, and growing up.",
    gutenbergId: "514",
  },

  {
    title: "Moby-Dick",
    author: "Herman Melville",
    isbn: "9781503280786",
    category: "Classic",
    yearOfPublication: 1851,
    rating: 4.4,
    isMustRead: false,
    description:
      "A sailor joins Captain Ahab's obsessive pursuit of the legendary white whale.",
    summary:
      "An epic adventure examining obsession, fate, nature, identity, and the human struggle against the unknown.",
    gutenbergId: "2701",
  },

  {
    title: "The Adventures of Sherlock Holmes",
    author: "Arthur Conan Doyle",
    isbn: "9781505250336",
    category: "Mystery",
    yearOfPublication: 1892,
    rating: 4.8,
    isMustRead: true,
    description:
      "A collection of Sherlock Holmes mysteries featuring brilliant deductions and unforgettable cases.",
    summary:
      "Sherlock Holmes and Dr. Watson solve a series of fascinating mysteries using observation and deduction.",
    gutenbergId: "1661",
  },

  {
    title: "The Picture of Dorian Gray",
    author: "Oscar Wilde",
    isbn: "9780141439570",
    category: "Classic",
    yearOfPublication: 1890,
    rating: 4.6,
    isMustRead: true,
    description:
      "A young man's portrait ages while he remains physically unchanged.",
    summary:
      "A Gothic tale about beauty, morality, temptation, vanity, and the consequences of one's choices.",
    gutenbergId: "174",
  },
];

/* =========================================================
   PROJECT GUTENBERG URLS
   ========================================================= */

const getGutenbergReadUrl = (id) => {
  return `https://www.gutenberg.org/ebooks/${id}`;
};

const getGutenbergCoverUrl = (id) => {
  return `https://www.gutenberg.org/cache/epub/${id}/pg${id}.cover.medium.jpg`;
};

/* =========================================================
   SEED
   ========================================================= */

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected.");

    const library = await Library.findOne().sort({
      createdAt: 1,
    });

    if (!library) {
      throw new Error(
        "No library exists. Create a library from the Admin Dashboard first."
      );
    }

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

    let created = 0;
    let updated = 0;

    /*
     * Remove the old seeded collection first.
     *
     * This gets rid of the books whose old readUrl
     * pointed to Open Library.
     */
    await Book.deleteMany({
      library: library._id,
    });

    console.log(
      "Removed old LIBRIS seeded books."
    );

    for (const data of books) {
      const bookData = {
        title: data.title,
        author: data.author,
        isbn: data.isbn,
        category: data.category,
        yearOfPublication:
          data.yearOfPublication,
        rating: data.rating,
        isMustRead: data.isMustRead,
        description: data.description,
        summary: data.summary,

        /*
         * REAL DIRECT COVER IMAGE
         */
        coverImageUrl:
          getGutenbergCoverUrl(
            data.gutenbergId
          ),

        /*
         * REAL ONLINE READING PAGE
         */
        readUrl:
          getGutenbergReadUrl(
            data.gutenbergId
          ),

        /*
         * BOOK INFORMATION PAGE
         */
        infoUrl:
          getGutenbergReadUrl(
            data.gutenbergId
          ),

        /*
         * ONLINE READING IS AVAILABLE
         */
        onlineAvailable: true,

        /*
         * LIBRARY
         */
        library:
          library._id,

        /*
         * ADDED BY
         */
        addedBy:
          librarian._id,

        /*
         * INVENTORY
         */
        quantity: 5,

        availability:
          "available",
      };

      await Book.create(
        bookData
      );

      created++;
    }

    console.log("");
    console.log(
      "========================================"
    );
    console.log(
      "       LIBRIS BOOK SEED COMPLETE"
    );
    console.log(
      "========================================"
    );
    console.log(
      `Created: ${created}`
    );
    console.log(
      `Updated: ${updated}`
    );
    console.log(
      `Total books: ${books.length}`
    );
    console.log(
      `Library: ${library.name}`
    );
    console.log(
      `Library ID: ${library._id}`
    );
    console.log(
      "Reading Provider: Project Gutenberg"
    );
    console.log(
      "Open Library: DISABLED"
    );
    console.log(
      "Google Books API: DISABLED"
    );
    console.log(
      "========================================"
    );
    console.log("");

    await mongoose.disconnect();

    console.log(
      "MongoDB disconnected."
    );
  } catch (error) {
    console.error("");
    console.error(
      "========================================"
    );
    console.error(
      "          BOOK SEED FAILED"
    );
    console.error(
      "========================================"
    );
    console.error(
      error.message
    );
    console.error("");

    await mongoose
      .disconnect()
      .catch(() => {});

    process.exit(1);
  }
};

run();