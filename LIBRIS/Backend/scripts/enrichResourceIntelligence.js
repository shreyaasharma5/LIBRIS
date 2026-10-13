import dotenv from "dotenv";
import mongoose from "mongoose";
import Book from "../models/book.js";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error("❌ MONGO_URI is missing from .env");
  process.exit(1);
}

/*
=========================================================
LIBRIS RESOURCE INTELLIGENCE ENRICHMENT
=========================================================

This version uses explicit metadata for the current
LIBRIS catalogue.

It is intentionally deterministic so that incorrect
classifications do not enter recommendations or
learning paths.

It is safe to run multiple times.
=========================================================
*/

const RESOURCE_INTELLIGENCE = {
  "Pride and Prejudice": {
    resourceType: "book",
    topics: ["Literature", "Romance", "Classic Fiction"],
    skills: ["Literary Analysis", "Critical Reading", "Critical Thinking"],
    difficulty: "beginner",
    prerequisites: [],
    learningOutcomes: [
      "Analyze literary themes",
      "Understand character development",
      "Develop critical reading skills",
    ],
    targetAudience: [
      "General Readers",
      "Students",
      "Literature Enthusiasts",
    ],
    estimatedReadingMinutes: 600,
  },

  "The Great Gatsby": {
    resourceType: "book",
    topics: ["Literature", "Classic Fiction", "American Literature"],
    skills: ["Literary Analysis", "Critical Reading", "Critical Thinking"],
    difficulty: "beginner",
    prerequisites: [],
    learningOutcomes: [
      "Analyze literary themes and symbolism",
      "Understand character development",
      "Develop critical reading skills",
    ],
    targetAudience: [
      "General Readers",
      "Students",
      "Literature Enthusiasts",
    ],
    estimatedReadingMinutes: 450,
  },

  "Frankenstein": {
    resourceType: "book",
    topics: ["Literature", "Gothic Fiction", "Classic Fiction"],
    skills: ["Literary Analysis", "Critical Reading", "Critical Thinking"],
    difficulty: "beginner",
    prerequisites: [],
    learningOutcomes: [
      "Analyze literary themes",
      "Examine ethical questions in fiction",
      "Develop critical reading skills",
    ],
    targetAudience: [
      "General Readers",
      "Students",
      "Literature Enthusiasts",
    ],
    estimatedReadingMinutes: 500,
  },

  "Alice's Adventures in Wonderland": {
    resourceType: "book",
    topics: ["Literature", "Children's Literature", "Fantasy"],
    skills: ["Critical Reading", "Literary Analysis", "Creative Thinking"],
    difficulty: "beginner",
    prerequisites: [],
    learningOutcomes: [
      "Explore literary themes",
      "Analyze imaginative storytelling",
      "Develop creative reading skills",
    ],
    targetAudience: [
      "General Readers",
      "Students",
      "Young Readers",
    ],
    estimatedReadingMinutes: 300,
  },

  "Dracula": {
    resourceType: "book",
    topics: ["Literature", "Gothic Fiction", "Horror"],
    skills: ["Literary Analysis", "Critical Reading", "Critical Thinking"],
    difficulty: "beginner",
    prerequisites: [],
    learningOutcomes: [
      "Analyze literary themes",
      "Examine character development",
      "Develop critical reading skills",
    ],
    targetAudience: [
      "General Readers",
      "Students",
      "Literature Enthusiasts",
    ],
    estimatedReadingMinutes: 600,
  },

  "Jane Eyre": {
    resourceType: "book",
    topics: ["Literature", "Romance", "Classic Fiction"],
    skills: ["Literary Analysis", "Critical Reading", "Critical Thinking"],
    difficulty: "beginner",
    prerequisites: [],
    learningOutcomes: [
      "Analyze literary themes",
      "Understand character development",
      "Explore narrative structure",
    ],
    targetAudience: [
      "General Readers",
      "Students",
      "Literature Enthusiasts",
    ],
    estimatedReadingMinutes: 650,
  },

  "Little Women": {
    resourceType: "book",
    topics: ["Literature", "Classic Fiction", "Coming-of-Age"],
    skills: ["Literary Analysis", "Critical Reading", "Critical Thinking"],
    difficulty: "beginner",
    prerequisites: [],
    learningOutcomes: [
      "Analyze literary themes",
      "Understand character development",
      "Develop critical reading skills",
    ],
    targetAudience: [
      "General Readers",
      "Students",
      "Literature Enthusiasts",
    ],
    estimatedReadingMinutes: 650,
  },

  "Moby-Dick": {
    resourceType: "book",
    topics: ["Literature", "Classic Fiction", "Adventure"],
    skills: ["Literary Analysis", "Critical Reading", "Critical Thinking"],
    difficulty: "beginner",
    prerequisites: [],
    learningOutcomes: [
      "Analyze literary themes and symbolism",
      "Understand narrative structure",
      "Develop critical reading skills",
    ],
    targetAudience: [
      "General Readers",
      "Students",
      "Literature Enthusiasts",
    ],
    estimatedReadingMinutes: 900,
  },

  "The Adventures of Sherlock Holmes": {
    resourceType: "book",
    topics: ["Literature", "Mystery", "Detective Fiction"],
    skills: ["Critical Thinking", "Logical Reasoning", "Reading Comprehension"],
    difficulty: "beginner",
    prerequisites: [],
    learningOutcomes: [
      "Analyze mystery narratives",
      "Develop logical reasoning",
      "Improve reading comprehension",
    ],
    targetAudience: [
      "General Readers",
      "Students",
      "Mystery Enthusiasts",
    ],
    estimatedReadingMinutes: 500,
  },

  "The Picture of Dorian Gray": {
    resourceType: "book",
    topics: ["Literature", "Classic Fiction", "Gothic Fiction"],
    skills: ["Literary Analysis", "Critical Reading", "Critical Thinking"],
    difficulty: "beginner",
    prerequisites: [],
    learningOutcomes: [
      "Analyze literary themes",
      "Examine symbolism and character development",
      "Develop critical reading skills",
    ],
    targetAudience: [
      "General Readers",
      "Students",
      "Literature Enthusiasts",
    ],
    estimatedReadingMinutes: 500,
  },

  "Principles of Data Science": {
    resourceType: "textbook",
    topics: [
      "Data Science",
      "Statistics",
      "Machine Learning",
    ],
    skills: [
      "Data Analysis",
      "Statistical Reasoning",
      "Machine Learning Fundamentals",
    ],
    difficulty: "beginner-intermediate",
    prerequisites: ["Basic Mathematics"],
    learningOutcomes: [
      "Understand data science fundamentals",
      "Analyze and interpret data",
      "Understand core machine learning concepts",
    ],
    targetAudience: [
      "Students",
      "Aspiring Data Scientists",
      "Aspiring AI Engineers",
    ],
    estimatedReadingMinutes: 1000,
  },

  "Introduction to Computer Science": {
    resourceType: "textbook",
    topics: [
      "Computer Science",
      "Programming",
    ],
    skills: [
      "Computational Thinking",
      "Programming Fundamentals",
      "Problem Solving",
    ],
    difficulty: "beginner",
    prerequisites: ["Basic Computer Literacy"],
    learningOutcomes: [
      "Understand fundamental computer science concepts",
      "Develop computational thinking",
      "Understand programming fundamentals",
    ],
    targetAudience: [
      "Beginners",
      "Students",
      "Aspiring Programmers",
    ],
    estimatedReadingMinutes: 900,
  },

  "Introduction to Python Programming": {
    resourceType: "textbook",
    topics: [
      "Computer Science",
      "Programming",
      "Python",
    ],
    skills: [
      "Python Programming",
      "Programming Fundamentals",
      "Problem Solving",
    ],
    difficulty: "beginner",
    prerequisites: ["Basic Computer Literacy"],
    learningOutcomes: [
      "Understand Python fundamentals",
      "Write basic Python programs",
      "Develop programming problem-solving skills",
    ],
    targetAudience: [
      "Beginners",
      "Students",
      "Aspiring Programmers",
    ],
    estimatedReadingMinutes: 900,
  },

  "Introductory Statistics 2e": {
    resourceType: "textbook",
    topics: [
      "Statistics",
      "Mathematics",
      "Data Science",
    ],
    skills: [
      "Statistical Analysis",
      "Probability",
      "Quantitative Reasoning",
    ],
    difficulty: "beginner-intermediate",
    prerequisites: ["Basic Mathematics"],
    learningOutcomes: [
      "Understand statistical concepts",
      "Analyze data using statistical methods",
      "Apply probability and quantitative reasoning",
    ],
    targetAudience: [
      "Students",
      "Beginners",
      "Aspiring Data Scientists",
    ],
    estimatedReadingMinutes: 850,
  },
};


/*
=========================================================
HELPERS
=========================================================
*/

function mergeUnique(existing = [], incoming = []) {
  return [
    ...new Set([
      ...(existing || []),
      ...(incoming || []),
    ]),
  ];
}


/*
=========================================================
MAIN
=========================================================
*/

async function main() {
  try {
    console.log("\n==============================================");
    console.log("LIBRIS RESOURCE INTELLIGENCE ENRICHMENT");
    console.log("==============================================\n");

    await mongoose.connect(MONGO_URI);

    console.log("✅ MongoDB connected");

    const books = await Book.find({}).lean();

    console.log(`Resources found: ${books.length}\n`);

    let updated = 0;
    let unmatched = 0;
    let failed = 0;

    const topicCounts = {};

    for (const book of books) {
      try {
        const intelligence =
          RESOURCE_INTELLIGENCE[book.title];

        /*
        -------------------------------------------------
        Unknown resource
        -------------------------------------------------
        */

        if (!intelligence) {
          unmatched++;

          console.log(
            `⚠ ${book.title} → no explicit intelligence mapping`
          );

          continue;
        }


        /*
        -------------------------------------------------
        Update only intelligence fields.
        Existing source/access/library information is
        completely untouched.
        -------------------------------------------------
        */

        const update = {
          resourceType: intelligence.resourceType,

          topics: mergeUnique(
            book.topics,
            intelligence.topics
          ),

          skills: mergeUnique(
            book.skills,
            intelligence.skills
          ),

          difficulty: intelligence.difficulty,

          prerequisites: mergeUnique(
            book.prerequisites,
            intelligence.prerequisites
          ),

          learningOutcomes: mergeUnique(
            book.learningOutcomes,
            intelligence.learningOutcomes
          ),

          targetAudience: mergeUnique(
            book.targetAudience,
            intelligence.targetAudience
          ),

          estimatedReadingMinutes:
            intelligence.estimatedReadingMinutes,
        };


        await Book.updateOne(
          {
            _id: book._id,
          },
          {
            $set: update,
          }
        );

        updated++;


        /*
        -------------------------------------------------
        Topic report
        -------------------------------------------------
        */

        const primaryTopic =
          intelligence.topics[0];

        topicCounts[primaryTopic] =
          (topicCounts[primaryTopic] || 0) + 1;


        console.log(
          `✓ ${book.title} → ${primaryTopic} / ${intelligence.difficulty}`
        );
      } catch (error) {
        failed++;

        console.error(
          `✗ ${book.title}: ${error.message}`
        );
      }
    }


    /*
    =====================================================
    FINAL REPORT
    =====================================================
    */

    console.log("\n==============================================");
    console.log("RESOURCE INTELLIGENCE COMPLETE");
    console.log("==============================================");

    console.log(
      `Resources processed: ${books.length}`
    );

    console.log(
      `Updated: ${updated}`
    );

    console.log(
      `Unmatched: ${unmatched}`
    );

    console.log(
      `Failed: ${failed}`
    );

    console.log("\nTopic distribution:");

    Object.entries(topicCounts)
      .sort((a, b) => b[1] - a[1])
      .forEach(([topic, count]) => {
        console.log(
          `   ${topic}: ${count}`
        );
      });

    console.log(
      "\n✅ LIBRIS resource intelligence is ready."
    );

    console.log(
      "==============================================\n"
    );

    await mongoose.disconnect();
  } catch (error) {
    console.error(
      "\n❌ RESOURCE INTELLIGENCE FAILED"
    );

    console.error(error.message);

    await mongoose.disconnect();

    process.exit(1);
  }
}


main();