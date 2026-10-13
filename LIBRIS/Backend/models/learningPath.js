import mongoose from "mongoose";

const stageSchema = new mongoose.Schema(
  {
    order: { type: Number, required: true },
    title: { type: String, required: true, trim: true },
    objective: { type: String, default: "", trim: true },
    skills: { type: [String], default: [] },
    resourceIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Book" }],
    estimatedTime: { type: String, default: "Flexible" },
    status: { type: String, enum: ["locked", "current", "completed"], default: "locked" },
  },
  { _id: true }
);

const learningPathSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    goal: { type: String, required: true, trim: true },
    skillLevel: { type: String, default: "not-specified" },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    source: { type: String, enum: ["ai", "libris-structured"], default: "libris-structured" },
    stages: { type: [stageSchema], default: [] },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

learningPathSchema.index({ user: 1, active: 1, updatedAt: -1 });

export default mongoose.models.LearningPath || mongoose.model("LearningPath", learningPathSchema);
