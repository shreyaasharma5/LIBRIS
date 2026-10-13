import mongoose from "mongoose";

const ReadingProgressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    bookKey: {
      type: String,
      required: true,
      trim: true,
    },
    title: {
      type: String,
      default: "",
      trim: true,
    },
    author: {
      type: String,
      default: "",
      trim: true,
    },
    progress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    position: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalUnits: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ["want-to-read", "currently-reading", "finished", "on-hold", "dnf"],
      default: "currently-reading",
    },
    timeSpentSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    category: {
      type: String,
      default: "",
      trim: true,
    },
    activityDates: {
      type: [String],
      default: [],
    },
    lastReadAt: {
      type: Date,
      default: Date.now,
    },
    startedAt: Date,
    completedAt: Date,
  },
  { timestamps: true }
);

ReadingProgressSchema.index({ user: 1, bookKey: 1 }, { unique: true });

export default mongoose.models.ReadingProgress ||
  mongoose.model("ReadingProgress", ReadingProgressSchema);
