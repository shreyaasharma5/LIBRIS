import mongoose from "mongoose";

/*
=========================================================
LIBRIS RESOURCE-AWARE BOOK MODEL
=========================================================

A "Book" in the current application can represent:

- Traditional library book
- Public-domain book
- Open educational textbook
- External reading resource
- Other legitimate reading/learning resources

The model keeps the existing library functionality while
adding the intelligence needed for:

- Smart Search
- Recommendations
- Learning Paths
- Skill Matching
- "Is This For Me?"
- Personalized Discovery
- Access-aware decisions
=========================================================
*/

/*
---------------------------------------------------------
ACCESS SOURCE
---------------------------------------------------------

One resource may have multiple legitimate access sources.

Example:

A book may be:
- readable through Gutenberg
- previewable through Google Books
- available through a physical library

LIBRIS should keep those sources separate.
---------------------------------------------------------
*/

const AccessSourceSchema = new mongoose.Schema(
  {
    provider: {
      type: String,
      required: true,
      trim: true,
    },

    sourceId: {
      type: String,
      trim: true,
    },

    accessType: {
      type: String,

      enum: [
        "full-read",
        "external-read",
        "library-borrow",
        "download",
        "preview",
        "metadata-only",
      ],

      required: true,
    },

    status: {
      type: String,

      enum: [
        "verified",
        "unverified",
        "unavailable",
        "expired",
      ],

      default: "unverified",
    },

    readUrl: {
      type: String,
      trim: true,
    },

    downloadUrl: {
      type: String,
      trim: true,
    },

    infoUrl: {
      type: String,
      trim: true,
    },

    format: {
      type: String,
      trim: true,
    },

    license: {
      type: String,
      trim: true,
    },

    verifiedAt: {
      type: Date,
    },

    verificationExpiresAt: {
      type: Date,
    },
  },
  {
    _id: false,
  }
);

/*
---------------------------------------------------------
BOOK / RESOURCE SCHEMA
---------------------------------------------------------
*/

const BookSchema = new mongoose.Schema(
  {
    /*
    =====================================================
    CORE IDENTITY
    =====================================================
    */

    title: {
      type: String,
      required: true,
      trim: true,
    },

    author: {
      type: String,
      required: true,
      trim: true,
    },

    isbn: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    /*
    =====================================================
    RESOURCE TYPE
    =====================================================

    This allows LIBRIS to grow beyond conventional books.
    */

    resourceType: {
      type: String,

      enum: [
        "book",
        "textbook",
        "educational-resource",
        "article",
        "reference",
      ],

      default: "book",
      index: true,
    },

    /*
    =====================================================
    CLASSIFICATION
    =====================================================
    */

    category: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },

    topics: {
      type: [String],
      default: [],
      index: true,
    },

    themes: {
      type: [String],
      default: [],
    },

    /*
    =====================================================
    RESOURCE INTELLIGENCE
    =====================================================

    These fields form the foundation for intelligent
    recommendations and learning paths.
    */

    difficulty: {
      type: String,

      enum: [
        "beginner",
        "beginner-intermediate",
        "intermediate",
        "intermediate-advanced",
        "advanced",
        "unknown",
      ],

      default: "unknown",
      index: true,
    },

    skills: {
      type: [String],
      default: [],
      index: true,
    },

    prerequisites: {
      type: [String],
      default: [],
    },

    learningOutcomes: {
      type: [String],
      default: [],
    },

    targetAudience: {
      type: [String],
      default: [],
    },

    estimatedReadingMinutes: {
      type: Number,
      min: 0,
      default: null,
    },

    /*
    =====================================================
    CONTENT DESCRIPTION
    =====================================================
    */

    description: {
      type: String,
      default: "",
    },

    summary: {
      type: String,
      default: "",
    },

    /*
    =====================================================
    PUBLICATION / PRESENTATION
    =====================================================
    */

    yearOfPublication: {
      type: Number,
      required: true,
    },

    language: {
      type: String,
      default: "English",
      trim: true,
    },

    coverImageUrl: {
      type: String,
      trim: true,
    },

    /*
    =====================================================
    RECOMMENDATION SIGNALS
    =====================================================
    */

    rating: {
      type: Number,

      default: 0,

      min: 0,

      max: 5,
    },

    popularityScore: {
      type: Number,

      default: 0,

      min: 0,
    },

    isMustRead: {
      type: Boolean,

      default: false,
    },

    /*
    =====================================================
    SOURCE IDENTITY
    =====================================================

    These fields allow LIBRIS to know where a resource
    originated.

    Example:

    source = gutenberg
    sourceId = 1342
    */

    source: {
      type: String,
      default: "local",
      trim: true,
      index: true,
    },

    sourceId: {
      type: String,
      trim: true,
      index: true,
    },

    /*
    =====================================================
    ACCESS / READING
    =====================================================
    */

    readUrl: {
      type: String,
      trim: true,
    },

    infoUrl: {
      type: String,
      trim: true,
    },

    accessSources: {
      type: [AccessSourceSchema],
      default: [],
    },

    accessStatus: {
      type: String,

      enum: [
        "full-read",
        "external-read",
        "library-available",
        "preview-only",
        "metadata-only",
        "unverified",
      ],

      default: "unverified",

      index: true,
    },

    /*
    =====================================================
    PHYSICAL LIBRARY INVENTORY
    =====================================================

    IMPORTANT:

    Digital access and physical inventory are separate.

    A Gutenberg book may have:
      quantity = 0

    while:
      accessStatus = full-read
    */

    quantity: {
      type: Number,

      required: true,

      min: 0,

      default: 0,
    },

    availability: {
      type: String,

      enum: [
        "available",
        "outOfStock",
      ],

      default: "available",
    },

    /*
    =====================================================
    LIBRARY OWNERSHIP
    =====================================================
    */

    addedBy: {
      type: mongoose.Schema.Types.ObjectId,

      ref: "User",

      required: true,
    },

    library: {
      type: mongoose.Schema.Types.ObjectId,

      ref: "Library",

      required: true,
    },

    /*
    =====================================================
    BORROWING HISTORY
    =====================================================
    */

    usersHistory: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,

          ref: "User",
        },

        borrowedAt: {
          type: Date,

          default: Date.now,
        },

        returnedAt: {
          type: Date,
        },
      },
    ],
  },

  {
    timestamps: true,
  }
);

/*
=========================================================
INDEXES
=========================================================
*/

BookSchema.index({
  title: "text",

  author: "text",

  description: "text",

  summary: "text",

  category: "text",

  topics: "text",

  themes: "text",

  skills: "text",

  prerequisites: "text",
});

/*
---------------------------------------------------------
SOURCE + SOURCE ID
---------------------------------------------------------

Useful for duplicate detection during ingestion.
---------------------------------------------------------
*/

BookSchema.index(
  {
    source: 1,

    sourceId: 1,
  },

  {
    sparse: true,
  }
);

/*
---------------------------------------------------------
MODEL
---------------------------------------------------------
*/

const Book =
  mongoose.models.Book ||
  mongoose.model("Book", BookSchema);

export default Book;