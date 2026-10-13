import dotenv from "dotenv";
import mongoose from "mongoose";

import Book from "../models/book.js";
import Library from "../models/library.js";
import User from "../models/user.js";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error("❌ MONGO_URI is missing from .env");
  process.exit(1);
}


/*
=========================================================
LIBRIS — OPENSTAX RESOURCE NETWORK EXPANSION
=========================================================

Adds legitimate OpenStax educational resources.

Important:

- External reading only
- No full-text ingestion
- No fake library inventory
- No fabricated availability
- Safe to run repeatedly
- Existing resources are preserved
=========================================================
*/


const OPENSTAX_RESOURCES = [

  {
    title: "Algebra and Trigonometry 2e",
    author: "OpenStax",
    isbn: "openstax:algebra-and-trigonometry-2e",
    category: "Mathematics",
    yearOfPublication: 2021,

    description:
      "An introductory textbook covering algebra, functions, trigonometry, equations, and mathematical modeling.",

    summary:
      "Builds foundational algebraic and trigonometric skills for further study in mathematics and related fields.",

    topics: [
      "Mathematics",
      "Algebra",
      "Trigonometry",
    ],

    skills: [
      "Algebraic Reasoning",
      "Problem Solving",
      "Quantitative Reasoning",
    ],

    difficulty: "beginner-intermediate",

    prerequisites: [
      "Basic Mathematics",
    ],

    learningOutcomes: [
      "Understand algebraic concepts",
      "Solve equations and inequalities",
      "Apply trigonometric reasoning",
    ],

    targetAudience: [
      "Students",
      "Beginners",
      "Engineering Students",
    ],

    estimatedReadingMinutes: 1200,

    slug: "algebra-and-trigonometry-2e",
  },


  {
    title: "Calculus Volume 1",
    author: "OpenStax",
    isbn: "openstax:calculus-volume-1",
    category: "Mathematics",
    yearOfPublication: 2016,

    description:
      "An introductory calculus textbook covering functions, limits, derivatives, and integration.",

    summary:
      "Introduces the fundamental ideas of differential and integral calculus.",

    topics: [
      "Mathematics",
      "Calculus",
    ],

    skills: [
      "Mathematical Reasoning",
      "Problem Solving",
      "Quantitative Analysis",
    ],

    difficulty: "intermediate",

    prerequisites: [
      "Algebra",
      "Trigonometry",
    ],

    learningOutcomes: [
      "Understand limits and continuity",
      "Apply differentiation",
      "Understand introductory integration",
    ],

    targetAudience: [
      "Students",
      "Engineering Students",
      "Mathematics Students",
    ],

    estimatedReadingMinutes: 1400,

    slug: "calculus-volume-1",
  },


  {
    title: "Biology 2e",
    author: "Mary Ann Clark, Matthew Douglas, Jung Choi",
    isbn: "openstax:biology-2e",
    category: "Biology",
    yearOfPublication: 2018,

    description:
      "A comprehensive introductory biology textbook covering foundational concepts and biological systems.",

    summary:
      "Introduces biology through evolution, cellular processes, genetics, ecology, and scientific inquiry.",

    topics: [
      "Biology",
      "Life Sciences",
    ],

    skills: [
      "Scientific Reasoning",
      "Biological Analysis",
      "Research Skills",
    ],

    difficulty: "beginner-intermediate",

    prerequisites: [],

    learningOutcomes: [
      "Understand fundamental biology",
      "Explain biological processes",
      "Apply scientific reasoning",
    ],

    targetAudience: [
      "Students",
      "Science Learners",
      "General Readers",
    ],

    estimatedReadingMinutes: 1600,

    slug: "biology-2e",
  },


  {
    title: "Anatomy and Physiology 2e",
    author: "OpenStax",
    isbn: "openstax:anatomy-and-physiology-2e",
    category: "Biology",
    yearOfPublication: 2022,

    description:
      "An introductory textbook covering the structure and function of the human body.",

    summary:
      "Explores human anatomy, physiological systems, tissues, organs, and homeostasis.",

    topics: [
      "Biology",
      "Human Anatomy",
      "Physiology",
    ],

    skills: [
      "Scientific Reasoning",
      "Biological Analysis",
      "Health Science Foundations",
    ],

    difficulty: "intermediate",

    prerequisites: [
      "Basic Biology",
    ],

    learningOutcomes: [
      "Understand human body systems",
      "Explain physiological processes",
      "Connect anatomy with physiology",
    ],

    targetAudience: [
      "Students",
      "Health Science Students",
      "Biology Learners",
    ],

    estimatedReadingMinutes: 1800,

    slug: "anatomy-and-physiology-2e",
  },


  {
    title: "Astronomy 2e",
    author: "OpenStax",
    isbn: "openstax:astronomy-2e",
    category: "Physics",
    yearOfPublication: 2022,

    description:
      "An introductory astronomy textbook exploring stars, planets, galaxies, and the universe.",

    summary:
      "Introduces the scientific study of the universe, celestial objects, and astronomical phenomena.",

    topics: [
      "Astronomy",
      "Physics",
      "Space Science",
    ],

    skills: [
      "Scientific Reasoning",
      "Quantitative Analysis",
      "Scientific Literacy",
    ],

    difficulty: "beginner-intermediate",

    prerequisites: [
      "Basic Mathematics",
    ],

    learningOutcomes: [
      "Understand astronomical concepts",
      "Explain properties of celestial objects",
      "Develop scientific reasoning",
    ],

    targetAudience: [
      "Students",
      "Science Learners",
      "General Readers",
    ],

    estimatedReadingMinutes: 1400,

    slug: "astronomy-2e",
  },


  {
    title: "Chemistry 2e",
    author: "OpenStax",
    isbn: "openstax:chemistry-2e",
    category: "Chemistry",
    yearOfPublication: 2019,

    description:
      "An introductory chemistry textbook covering atoms, molecules, reactions, thermodynamics, and chemical systems.",

    summary:
      "Builds foundational understanding of chemistry through concepts, equations, experiments, and applications.",

    topics: [
      "Chemistry",
      "Physical Science",
    ],

    skills: [
      "Scientific Reasoning",
      "Quantitative Analysis",
      "Problem Solving",
    ],

    difficulty: "beginner-intermediate",

    prerequisites: [
      "Basic Mathematics",
    ],

    learningOutcomes: [
      "Understand chemical principles",
      "Solve introductory chemistry problems",
      "Interpret chemical reactions",
    ],

    targetAudience: [
      "Students",
      "Science Learners",
      "Engineering Students",
    ],

    estimatedReadingMinutes: 1600,

    slug: "chemistry-2e",
  },


  {
    title: "Psychology 2e",
    author: "OpenStax",
    isbn: "openstax:psychology-2e",
    category: "Psychology",
    yearOfPublication: 2020,

    description:
      "An introductory psychology textbook covering behavior, cognition, development, personality, and mental health.",

    summary:
      "Provides a broad introduction to psychological concepts and research.",

    topics: [
      "Psychology",
      "Human Behavior",
      "Cognitive Science",
    ],

    skills: [
      "Critical Thinking",
      "Behavioral Analysis",
      "Research Skills",
    ],

    difficulty: "beginner",

    prerequisites: [],

    learningOutcomes: [
      "Understand psychological concepts",
      "Analyze human behavior",
      "Interpret basic psychological research",
    ],

    targetAudience: [
      "Students",
      "General Readers",
      "Self-Learners",
    ],

    estimatedReadingMinutes: 1200,

    slug: "psychology-2e",
  },


  {
    title: "Introduction to Sociology 3e",
    author: "OpenStax",
    isbn: "openstax:introduction-to-sociology-3e",
    category: "Sociology",
    yearOfPublication: 2021,

    description:
      "An introductory sociology textbook examining society, culture, institutions, inequality, and social change.",

    summary:
      "Introduces major sociological concepts and frameworks for understanding society.",

    topics: [
      "Sociology",
      "Social Science",
      "Society",
    ],

    skills: [
      "Critical Thinking",
      "Social Analysis",
      "Research Skills",
    ],

    difficulty: "beginner",

    prerequisites: [],

    learningOutcomes: [
      "Understand sociological concepts",
      "Analyze social structures",
      "Examine patterns of social change",
    ],

    targetAudience: [
      "Students",
      "Social Science Learners",
      "General Readers",
    ],

    estimatedReadingMinutes: 1200,

    slug: "introduction-to-sociology-3e",
  },


  {
    title: "Introduction to Business",
    author: "Lawrence J. Gitman and contributors",
    isbn: "openstax:introduction-to-business",
    category: "Business",
    yearOfPublication: 2018,

    description:
      "An introductory business textbook covering management, marketing, finance, entrepreneurship, and organizational decision-making.",

    summary:
      "Introduces the major concepts and functions involved in modern business.",

    topics: [
      "Business",
      "Management",
      "Entrepreneurship",
    ],

    skills: [
      "Business Fundamentals",
      "Decision Making",
      "Analytical Thinking",
    ],

    difficulty: "beginner",

    prerequisites: [],

    learningOutcomes: [
      "Understand core business concepts",
      "Analyze business decisions",
      "Understand major business functions",
    ],

    targetAudience: [
      "Students",
      "Aspiring Professionals",
      "Entrepreneurs",
    ],

    estimatedReadingMinutes: 1100,

    slug: "introduction-business",
  },


  {
    title: "Principles of Economics 3e",
    author: "Steven A. Greenlaw, David Shapiro, Daniel MacDonald",
    isbn: "openstax:principles-of-economics-3e",
    category: "Economics",
    yearOfPublication: 2022,

    description:
      "An introductory economics textbook covering microeconomic and macroeconomic principles.",

    summary:
      "Explores supply and demand, markets, economic growth, inflation, and other foundational economic concepts.",

    topics: [
      "Economics",
      "Microeconomics",
      "Macroeconomics",
    ],

    skills: [
      "Economic Reasoning",
      "Quantitative Analysis",
      "Decision Making",
    ],

    difficulty: "beginner-intermediate",

    prerequisites: [
      "Basic Mathematics",
    ],

    learningOutcomes: [
      "Understand fundamental economic principles",
      "Analyze supply and demand",
      "Understand macroeconomic indicators",
    ],

    targetAudience: [
      "Students",
      "Economics Learners",
      "General Readers",
    ],

    estimatedReadingMinutes: 1300,

    slug: "principles-economics-3e",
  },


  {
    title: "Principles of Management",
    author: "OpenStax",
    isbn: "openstax:principles-of-management",
    category: "Business",
    yearOfPublication: 2019,

    description:
      "An introductory textbook exploring management principles, organizational behavior, leadership, and decision-making.",

    summary:
      "Develops foundational understanding of how organizations and managers operate.",

    topics: [
      "Business",
      "Management",
      "Leadership",
    ],

    skills: [
      "Leadership",
      "Decision Making",
      "Organizational Thinking",
    ],

    difficulty: "beginner",

    prerequisites: [],

    learningOutcomes: [
      "Understand management principles",
      "Analyze organizational decisions",
      "Develop leadership awareness",
    ],

    targetAudience: [
      "Students",
      "Aspiring Managers",
      "Professionals",
    ],

    estimatedReadingMinutes: 1100,

    slug: "principles-management",
  },


  {
    title: "Principles of Marketing",
    author: "OpenStax",
    isbn: "openstax:principles-of-marketing",
    category: "Business",
    yearOfPublication: 2022,

    description:
      "An introductory marketing textbook covering customers, markets, branding, promotion, and marketing strategy.",

    summary:
      "Introduces the principles and strategic thinking behind modern marketing.",

    topics: [
      "Marketing",
      "Business",
      "Consumer Behavior",
    ],

    skills: [
      "Marketing Analysis",
      "Strategic Thinking",
      "Consumer Analysis",
    ],

    difficulty: "beginner",

    prerequisites: [],

    learningOutcomes: [
      "Understand marketing fundamentals",
      "Analyze consumer behavior",
      "Develop basic marketing strategies",
    ],

    targetAudience: [
      "Students",
      "Marketing Learners",
      "Aspiring Professionals",
    ],

    estimatedReadingMinutes: 1000,

    slug: "principles-marketing",
  },


  {
    title: "American Government 4e",
    author: "OpenStax",
    isbn: "openstax:american-government-4e",
    category: "Political Science",
    yearOfPublication: 2022,

    description:
      "An introductory political science textbook covering government institutions, political behavior, and public policy.",

    summary:
      "Explores how government works and how political institutions shape society.",

    topics: [
      "Political Science",
      "Government",
      "Civics",
    ],

    skills: [
      "Critical Thinking",
      "Civic Reasoning",
      "Political Analysis",
    ],

    difficulty: "beginner",

    prerequisites: [],

    learningOutcomes: [
      "Understand government institutions",
      "Analyze political systems",
      "Develop civic understanding",
    ],

    targetAudience: [
      "Students",
      "Civics Learners",
      "General Readers",
    ],

    estimatedReadingMinutes: 1200,

    slug: "american-government-4e",
  },


  {
    title: "World History, Volume 1",
    author: "OpenStax",
    isbn: "openstax:world-history-volume-1",
    category: "History",
    yearOfPublication: 2019,

    description:
      "An introductory world history resource exploring societies, civilizations, cultures, and historical change.",

    summary:
      "Provides a broad chronological and thematic introduction to world history.",

    topics: [
      "History",
      "World History",
      "Civilization",
    ],

    skills: [
      "Historical Analysis",
      "Critical Thinking",
      "Research Skills",
    ],

    difficulty: "beginner",

    prerequisites: [],

    learningOutcomes: [
      "Understand major historical developments",
      "Analyze historical context",
      "Compare civilizations and societies",
    ],

    targetAudience: [
      "Students",
      "History Learners",
      "General Readers",
    ],

    estimatedReadingMinutes: 1500,

    slug: "world-history-volume-1",
  },


  {
    title: "College Success",
    author: "OpenStax",
    isbn: "openstax:college-success",
    category: "Education",
    yearOfPublication: 2020,

    description:
      "A student-focused resource covering learning strategies, academic success, time management, and college skills.",

    summary:
      "Helps students develop effective academic habits and strategies for successful learning.",

    topics: [
      "Education",
      "Study Skills",
      "Learning",
    ],

    skills: [
      "Study Skills",
      "Time Management",
      "Self-Regulated Learning",
    ],

    difficulty: "beginner",

    prerequisites: [],

    learningOutcomes: [
      "Develop effective study strategies",
      "Improve time management",
      "Build academic learning habits",
    ],

    targetAudience: [
      "Students",
      "College Students",
      "Self-Learners",
    ],

    estimatedReadingMinutes: 800,

    slug: "college-success",
  },

];


/*
=========================================================
HELPERS
=========================================================
*/

function getOpenStaxUrl(slug) {
  return `https://openstax.org/books/${slug}/pages/preface`;
}


function getInfoUrl(slug) {
  return `https://openstax.org/details/books/${slug}/`;
}


/*
=========================================================
MAIN
=========================================================
*/

async function main() {
  try {
    console.log("\n==============================================");
    console.log("LIBRIS OPENSTAX RESOURCE NETWORK EXPANSION");
    console.log("==============================================\n");

    await mongoose.connect(MONGO_URI);

    console.log("✅ MongoDB connected");

    const library =
      await Library.findOne().sort({
        createdAt: 1,
      });

    if (!library) {
      throw new Error(
        "No library exists."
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
        "No librarian/admin user exists."
      );
    }


    let created = 0;
    let updated = 0;
    let skipped = 0;


    for (const resource of OPENSTAX_RESOURCES) {
      try {
        const readUrl =
          getOpenStaxUrl(resource.slug);

        const infoUrl =
          getInfoUrl(resource.slug);


        const existing =
          await Book.findOne({
            isbn: resource.isbn,
          });


        const accessSource = {
          provider: "OpenStax",

          sourceId: resource.slug,

          accessType: "external-read",

          status: "verified",

          readUrl,

          infoUrl,

          format: "HTML / PDF",

          license:
            "OpenStax open license",

          verifiedAt: new Date(),
        };


        const bookData = {
          title: resource.title,

          author: resource.author,

          isbn: resource.isbn,

          resourceType: "textbook",

          category: resource.category,

          topics: resource.topics,

          skills: resource.skills,

          difficulty: resource.difficulty,

          prerequisites:
            resource.prerequisites,

          learningOutcomes:
            resource.learningOutcomes,

          targetAudience:
            resource.targetAudience,

          estimatedReadingMinutes:
            resource.estimatedReadingMinutes,

          description:
            resource.description,

          summary:
            resource.summary,

          yearOfPublication:
            resource.yearOfPublication,

          language: "English",

          coverImageUrl: "",

          rating: 0,

          popularityScore: 0,

          isMustRead: false,

          source: "openstax",

          sourceId: resource.slug,

          readUrl,

          infoUrl,

          accessSources: [
            accessSource,
          ],

          accessStatus:
            "external-read",

          /*
          No physical library copies.
          */

          quantity: 0,

          availability: "outOfStock",

          addedBy:
            librarian._id,

          library:
            library._id,
        };


        if (existing) {
          await Book.findByIdAndUpdate(
            existing._id,
            {
              $set: bookData,
            },
            {
              new: true,
              runValidators: true,
            }
          );

          updated++;

          console.log(
            `↻ Updated: ${resource.title}`
          );
        } else {
          await Book.create(bookData);

          created++;

          console.log(
            `✓ Added: ${resource.title}`
          );
        }
      } catch (error) {
        skipped++;

        console.error(
          `✗ ${resource.title}: ${error.message}`
        );
      }
    }


    /*
    =====================================================
    FINAL REPORT
    =====================================================
    */

    const total =
      await Book.countDocuments();


    console.log("\n==============================================");
    console.log("OPENSTAX EXPANSION COMPLETE");
    console.log("==============================================");

    console.log(
      `OpenStax resources processed: ${OPENSTAX_RESOURCES.length}`
    );

    console.log(
      `Created: ${created}`
    );

    console.log(
      `Updated: ${updated}`
    );

    console.log(
      `Failed/Skipped: ${skipped}`
    );

    console.log(
      `Total LIBRIS resources now: ${total}`
    );

    console.log(
      "\n✅ OpenStax resource network expanded."
    );

    console.log(
      "==============================================\n"
    );

    await mongoose.disconnect();
  } catch (error) {
    console.error(
      "\n❌ OPENSTAX EXPANSION FAILED"
    );

    console.error(error.message);

    await mongoose.disconnect().catch(() => {});

    process.exit(1);
  }
}


main();