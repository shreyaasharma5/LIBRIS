import "dotenv/config";
import mongoose from "mongoose";
import Book from "./models/book.js";
import Library from "./models/library.js";
import User from "./models/user.js";

const books = [
  {
    title: "The Alchemist",
    author: "Paulo Coelho",
    isbn: "9780061122415",
    category: "Fiction",
    yearOfPublication: 1988,
    rating: 4.6,
    isMustRead: true,
    description:
      "A young shepherd follows a recurring dream and sets out on a journey that changes how he understands purpose, courage, and destiny.",
    summary:
      "A philosophical adventure about pursuing a dream and learning to recognize the meaning hidden in the journey.",
  },

  {
    title: "Atomic Habits",
    author: "James Clear",
    isbn: "9780735211292",
    category: "Self Growth",
    yearOfPublication: 2018,
    rating: 4.8,
    isMustRead: true,
    description:
      "A practical framework for building good habits, breaking bad ones, and making small improvements that compound over time.",
    summary:
      "A systems-focused guide to making tiny behavioral changes that lead to remarkable long-term results.",
  },

  {
    title: "Deep Work",
    author: "Cal Newport",
    isbn: "9781455586691",
    category: "Self Growth",
    yearOfPublication: 2016,
    rating: 4.6,
    isMustRead: true,
    description:
      "An argument for focused, distraction-free work in an increasingly connected world.",
    summary:
      "Explores how cultivating deep concentration can improve learning, creativity, and professional performance.",
  },

  {
    title: "The Psychology of Money",
    author: "Morgan Housel",
    isbn: "9780857197689",
    category: "Finance",
    yearOfPublication: 2020,
    rating: 4.7,
    isMustRead: true,
    description:
      "A collection of stories about how people think about wealth, risk, saving, investing, and financial decisions.",
    summary:
      "Shows why financial success is often driven more by behavior and mindset than by mathematical knowledge.",
  },

  {
    title: "The Midnight Library",
    author: "Matt Haig",
    isbn: "9780525559474",
    category: "Fiction",
    yearOfPublication: 2020,
    rating: 4.3,
    isMustRead: false,
    description:
      "A magical library between life and death offers a woman the chance to explore lives she might have lived.",
    summary:
      "A reflective story about regret, possibility, and discovering what makes a life worth living.",
  },

  {
    title: "Ikigai",
    author: "Héctor García and Francesc Miralles",
    isbn: "9780143130727",
    category: "Self Growth",
    yearOfPublication: 2016,
    rating: 4.5,
    isMustRead: false,
    description:
      "An exploration of the Japanese concept of purpose and the habits associated with a long, meaningful life.",
    summary:
      "Combines philosophy, lifestyle ideas, and observations about finding purpose in everyday life.",
  },

  {
    title: "1984",
    author: "George Orwell",
    isbn: "9780451524935",
    category: "Dystopian",
    yearOfPublication: 1949,
    rating: 4.7,
    isMustRead: true,
    description:
      "A dystopian novel about surveillance, propaganda, language, and an individual's struggle against totalitarian power.",
    summary:
      "A warning about political control, manipulated truth, and the erosion of individual freedom.",
  },

  {
    title: "To Kill a Mockingbird",
    author: "Harper Lee",
    isbn: "9780061120084",
    category: "Classic",
    yearOfPublication: 1960,
    rating: 4.7,
    isMustRead: true,
    description:
      "A coming-of-age story that examines justice, empathy, prejudice, and moral courage in a small Southern town.",
    summary:
      "Seen through a child's eyes, the novel explores compassion and the consequences of racial injustice.",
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
  },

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
  },

  {
    title: "The Hobbit",
    author: "J.R.R. Tolkien",
    isbn: "9780547928227",
    category: "Fantasy",
    yearOfPublication: 1937,
    rating: 4.8,
    isMustRead: true,
    description:
      "A quiet hobbit is drawn into an unexpected adventure involving dwarves, dragons, riddles, and courage.",
    summary:
      "A classic fantasy adventure about Bilbo Baggins discovering bravery and a larger world beyond home.",
  },

  {
    title: "Harry Potter and the Philosopher's Stone",
    author: "J.K. Rowling",
    isbn: "9781408855652",
    category: "Fantasy",
    yearOfPublication: 1997,
    rating: 4.8,
    isMustRead: true,
    description:
      "A young wizard begins his first year at Hogwarts and discovers friendship, magic, and a dangerous legacy.",
    summary:
      "Harry enters the wizarding world and begins uncovering the mystery surrounding his past.",
  },

  {
    title: "Sapiens",
    author: "Yuval Noah Harari",
    isbn: "9780062316097",
    category: "History",
    yearOfPublication: 2011,
    rating: 4.6,
    isMustRead: true,
    description:
      "A sweeping account of human history from early hunter-gatherers to modern societies.",
    summary:
      "Examines how shared stories, institutions, science, and technology shaped human civilization.",
  },

  {
    title: "The 7 Habits of Highly Effective People",
    author: "Stephen R. Covey",
    isbn: "9781982137274",
    category: "Self Growth",
    yearOfPublication: 1989,
    rating: 4.7,
    isMustRead: false,
    description:
      "A principle-centered approach to personal effectiveness, leadership, priorities, and relationships.",
    summary:
      "Presents seven enduring habits designed to help readers become more proactive, focused, and effective.",
  },

  {
    title: "Steve Jobs",
    author: "Walter Isaacson",
    isbn: "9781451648546",
    category: "Biography",
    yearOfPublication: 2011,
    rating: 4.5,
    isMustRead: false,
    description:
      "A detailed biography of the Apple co-founder based on extensive interviews and reporting.",
    summary:
      "Explores Jobs's life, personality, product philosophy, relationships, and impact on technology.",
  },

  {
    title: "The Lean Startup",
    author: "Eric Ries",
    isbn: "9780307887894",
    category: "Business",
    yearOfPublication: 2011,
    rating: 4.4,
    isMustRead: false,
    description:
      "A methodology for building products through rapid experimentation, validated learning, and customer feedback.",
    summary:
      "Introduces a practical approach to reducing startup waste while learning what customers actually need.",
  },

  {
    title: "The Pragmatic Programmer",
    author: "David Thomas and Andrew Hunt",
    isbn: "9780135957059",
    category: "Technology",
    yearOfPublication: 1999,
    rating: 4.8,
    isMustRead: true,
    description:
      "A classic collection of practical principles for becoming a better software developer.",
    summary:
      "Covers software craftsmanship, debugging, design, automation, communication, and maintainable engineering.",
  },

  {
    title: "Clean Code",
    author: "Robert C. Martin",
    isbn: "9780132350884",
    category: "Technology",
    yearOfPublication: 2008,
    rating: 4.7,
    isMustRead: true,
    description:
      "A practical guide to writing readable, maintainable, and professional software.",
    summary:
      "Explains techniques and principles for improving code quality, naming, functions, classes, and architecture.",
  },
];

/* =========================================================
   BOOK URL HELPERS
   ========================================================= */

const getCoverUrl = (isbn) => {
  return `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`;
};

const getReadUrl = (isbn) => {
  return `https://openlibrary.org/isbn/${isbn}`;
};

const getInfoUrl = (isbn) => {
  return `https://openlibrary.org/isbn/${isbn}`;
};


/* =========================================================
   SEED FUNCTION
   ========================================================= */

const run = async () => {
  try {
    /* -----------------------------
       CONNECT DATABASE
    ----------------------------- */

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected.");


    /* -----------------------------
       FIND LIBRARY
    ----------------------------- */

    const library = await Library.findOne().sort({ createdAt: 1 });

    if (!library) {
      throw new Error(
        "No library exists. Create a library from the Admin Dashboard first."
      );
    }


    /* -----------------------------
       FIND LIBRARIAN / ADMIN
    ----------------------------- */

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


    /* -----------------------------
       COUNTERS
    ----------------------------- */

    let created = 0;
    let updated = 0;


    /* -----------------------------
       PROCESS EVERY BOOK
    ----------------------------- */

    for (const data of books) {

      const bookData = {
        ...data,

        /*
         * COVER
         */
        coverImageUrl: getCoverUrl(data.isbn),

        /*
         * READING / INFORMATION
         */
        readUrl: getReadUrl(data.isbn),
        infoUrl: getInfoUrl(data.isbn),

        /*
         * LIBRARY
         */
        library: library._id,

        /*
         * USER WHO ADDED BOOK
         */
        addedBy: librarian._id,

        /*
         * DEFAULT INVENTORY
         */
        quantity: 5,

        availability: "available",
      };


      /* -----------------------------
         FIND EXISTING BOOK
      ----------------------------- */

      const existingBook = await Book.findOne({
        isbn: data.isbn,
        library: library._id,
      });


      /* -----------------------------
         UPDATE EXISTING
      ----------------------------- */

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

      }

      /* -----------------------------
         CREATE NEW
      ----------------------------- */

      else {

        await Book.create(bookData);

        created++;

      }
    }


    /* -----------------------------
       SUCCESS MESSAGE
    ----------------------------- */

    console.log("");
    console.log("========================================");
    console.log("       LIBRIS BOOK SEED COMPLETE");
    console.log("========================================");
    console.log(`Created: ${created}`);
    console.log(`Updated: ${updated}`);
    console.log(`Total books processed: ${books.length}`);
    console.log(`Library: ${library.name}`);
    console.log(`Library ID: ${library._id}`);
    console.log("========================================");
    console.log("");


    /* -----------------------------
       DISCONNECT
    ----------------------------- */

    await mongoose.disconnect();

    console.log("MongoDB disconnected.");

  } catch (error) {

    console.error("");
    console.error("========================================");
    console.error("          BOOK SEED FAILED");
    console.error("========================================");
    console.error(error.message);
    console.error("");


    await mongoose
      .disconnect()
      .catch(() => {});

    process.exit(1);
  }
};


/* =========================================================
   START
   ========================================================= */

run();