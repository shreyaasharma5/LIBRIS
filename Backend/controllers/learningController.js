import asyncHandler from "express-async-handler";
import User from "../models/user.js";
import Book from "../models/book.js";
import LearningPath from "../models/learningPath.js";
import { generateLearningPath } from "../services/learningPathService.js";

export const getLearningOverview = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("name interests preferredTopics learningGoals skillLevel").lean();
  const paths = await LearningPath.find({ user: req.user._id, active: true }).populate("stages.resourceIds", "title author coverImageUrl accessStatus source sourceId readUrl").sort({ updatedAt: -1 }).limit(10).lean();
  res.json({ success: true, user, paths });
});

export const createLearningPath = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("interests preferredTopics learningGoals skillLevel").lean();
  const goal = String(req.body?.goal || user?.learningGoals?.[0] || "").trim().slice(0, 160);
  if (!goal) return res.status(400).json({ success: false, message: "Please provide a learning goal." });

  await LearningPath.updateMany({ user: req.user._id, active: true }, { $set: { active: false } });
  const generated = await generateLearningPath({ goal, skillLevel: user?.skillLevel || "not-specified", interests: [...(user?.interests || []), ...(user?.preferredTopics || [])] });
  const created = await LearningPath.create({ user: req.user._id, goal, skillLevel: user?.skillLevel || "not-specified", ...generated, stages: generated.stages.map((stage, index) => ({ ...stage, status: index === 0 ? "current" : "locked" })) });
  const path = await LearningPath.findById(created._id).populate("stages.resourceIds", "title author coverImageUrl accessStatus source sourceId readUrl").lean();

  res.status(201).json({ success: true, path });
});

export const getLearningPath = asyncHandler(async (req, res) => {
  const path = await LearningPath.findOne({ _id: req.params.id, user: req.user._id }).populate("stages.resourceIds", "title author coverImageUrl accessStatus source sourceId readUrl").lean();
  if (!path) return res.status(404).json({ success: false, message: "Learning path not found." });
  res.json({ success: true, path });
});

export const completeLearningStage = asyncHandler(async (req, res) => {
  const path = await LearningPath.findOne({ _id: req.params.id, user: req.user._id });
  if (!path) return res.status(404).json({ success: false, message: "Learning path not found." });
  const stageIndex = Number(req.body?.stageIndex);
  if (!Number.isInteger(stageIndex) || stageIndex < 0 || stageIndex >= path.stages.length) return res.status(400).json({ success: false, message: "Invalid stage." });

  path.stages.forEach((stage, index) => {
    if (index < stageIndex + 1) stage.status = "completed";
    else if (index === stageIndex + 1) stage.status = "current";
    else stage.status = "locked";
  });
  path.progress = path.stages.length ? Math.round((path.stages.filter((stage) => stage.status === "completed").length / path.stages.length) * 100) : 0;
  await path.save();
  res.json({ success: true, path });
});
