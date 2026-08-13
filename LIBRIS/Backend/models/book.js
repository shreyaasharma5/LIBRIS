import mongoose from 'mongoose';

const BookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },
    author: {
      type: String,
      required: true,
    },
    isbn: {
      type: String,
      required: true,
      unique: true,
    },
    category: {
      type: String,
      required: true,
    },
    description: {
      type: String,
    },
    summary:{
      type: String,
    },
    yearOfPublication: {
      type: Number,
      required: true,
    },
    coverImageUrl: {
      type: String,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
    },
    availability: {
      type: String,
      enum: ['available', 'outOfStock'],
      default: 'available',
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    usersHistory: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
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
    library: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Library',
      required: true,
    },
  },
  { timestamps: true }
);

const Book = mongoose.models.Book || mongoose.model('Book', BookSchema);

export default Book;
