import mongoose from 'mongoose';

const userSchema = mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      unique: true,
      required: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['student', 'librarian', 'admin'],
      default: 'student',
    },
    assignedLibrary: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Library',
      required: function () {
        return this.role === 'librarian';
      },
    },
    wishlist: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Book",
      },
    ],
    externalWishlist: {
  type: [
    {
      externalId: {
        type: String,
        required: true,
      },
      source: {
        type: String,
        required: true,
      },
      title: {
        type: String,
        required: true,
      },
      author: {
        type: String,
        default: "Unknown Author",
      },
      isbn: {
        type: String,
        default: "",
      },
      description: {
        type: String,
        default: "",
      },
      yearOfPublication: {
        type: Number,
        default: null,
      },
      coverImageUrl: {
        type: String,
        default: "",
      },
      readUrl: {
        type: String,
        default: "",
      },
      infoUrl: {
        type: String,
        default: "",
      },
    },
  ],
  default: [],
},
    pendingBorrowRequests: [
      {
        book: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Book',
        },
        library: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Library', 
        },
        status: {
          type: String,
          enum: ['pending', 'approved', 'denied'],
          default: 'pending',
        },
        requestedAt: {
          type: Date,
          default: Date.now,
        },
        message: String,
      },
    ],
    pendingReturnRequests: [
      {
        book: { type: mongoose.Schema.Types.ObjectId, ref: 'Book' },
        requestedAt: { type: Date, default: Date.now }
      }
    ],
    borrowRequests: [
      {
        book: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Book',
        },
        requestedAt: {
          type: Date,
          default: Date.now,
        }
      }
    ],
    returnRequests: [
      {
        book: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Book",
        },
        requestedAt: {
          type: Date,
          default: Date.now,
        }
      }
    ],

    
    currentlyBorrowedBooks: [
      {
        book: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Book',
        },
        borrowedAt: {
          type: Date,
          default: Date.now,
        },
        dueDate: {
          type: Date,
        },
      }
    ],
    previouslyBorrowedBooks: [
      {
        book: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Book',
        },
        borrowedAt: Date,
        returnedAt: Date,
        finePaid: {
          type: Number,
          default: 0,
        },
      }
    ],
  },
  { timestamps: true }
);

const User = mongoose.models.User || mongoose.model('User', userSchema);
export default User;
