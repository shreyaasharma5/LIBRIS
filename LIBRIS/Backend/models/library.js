import mongoose from 'mongoose';

const librarySchema = mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    location: {
      type: String,
      required: true,
    },
    contactNumber: {
      type: String,
      required: true,
    },
    librarian: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    totalFineCollected: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

const Library = mongoose.model('Library', librarySchema);
export default Library;
