import asyncHandler from "express-async-handler";
import ReadingProgress from "../models/readingProgress.js";
import { generateGroundedAnswer } from "../services/ragService.js";

const safeBookKey = (value) =>
  String(value || "").trim().slice(0, 300);

export const getCurrentReading = asyncHandler(async (req, res) => {
  const progress = await ReadingProgress.find({
    user: req.user._id,
    status: "currently-reading",
  })
    .sort({ lastReadAt: -1 })
    .limit(12)
    .lean();

  res.status(200).json({
    success: true,
    progress,
  });
});

export const getReadingProgress = asyncHandler(async (req, res) => {
  const bookKey = safeBookKey(req.params.bookId);

  if (!bookKey) {
    return res.status(400).json({
      success: false,
      message: "Book ID is required.",
    });
  }

  const progress = await ReadingProgress.findOne({
    user: req.user._id,
    bookKey,
  }).lean();

  res.status(200).json({
    success: true,
    progress: progress || {
      bookKey,
      progress: 0,
      position: 0,
      totalUnits: 0,
      timeSpentSeconds: 0,
      status: "currently-reading",
    },
  });
});

export const saveReadingProgress = asyncHandler(async (req, res) => {
  const bookKey = safeBookKey(req.params.bookId);

  if (!bookKey) {
    return res.status(400).json({
      success: false,
      message: "Book ID is required.",
    });
  }

  const progressValue = Math.max(
    0,
    Math.min(100, Number(req.body.progress ?? 0))
  );

  const position = Math.max(
    0,
    Number(req.body.position ?? 0)
  );

  const totalUnits = Math.max(
    0,
    Number(req.body.totalUnits ?? 0)
  );

  const status =
    progressValue >= 100
      ? "finished"
      : "currently-reading";

  // The reader sends the duration of the current session
  // when the user exits the book.
  //
  // timeSpentSeconds is kept as a compatibility fallback
  // for any older frontend calls.
  const sessionSeconds = Math.max(
    0,
    Math.min(
      86400,
      Number(
        req.body.sessionTimeSeconds ??
          req.body.timeSpentSeconds ??
          0
      )
    )
  );

  const activityDate = new Date()
    .toISOString()
    .slice(0, 10);

  const update = {
    user: req.user._id,
    bookKey,
    title: String(req.body.title || "").slice(0, 300),
    author: String(req.body.author || "").slice(0, 200),
    category: String(req.body.category || "").slice(0, 120),
    progress: progressValue,
    position,
    totalUnits,
    status,
    lastReadAt: new Date(),
  };

  if (progressValue > 0) {
    update.startedAt = new Date();
  }

  if (progressValue >= 100) {
    update.completedAt = new Date();
  }

  const existing = await ReadingProgress.findOne({
    user: req.user._id,
    bookKey,
  });

  if (existing) {
    Object.assign(existing, update);

    // Add the current reading session to the existing
    // cumulative reading time.
    existing.timeSpentSeconds =
      Number(existing.timeSpentSeconds || 0) +
      sessionSeconds;

    const dates = Array.isArray(existing.activityDates)
      ? existing.activityDates
      : [];

    if (!dates.includes(activityDate)) {
      dates.push(activityDate);
    }

    existing.activityDates = dates.slice(-366);

    await existing.save();
  } else {
    update.activityDates = [activityDate];
    update.timeSpentSeconds = sessionSeconds;

    await ReadingProgress.create(update);
  }

  const saved = await ReadingProgress.findOne({
    user: req.user._id,
    bookKey,
  }).lean();

  res.status(200).json({
    success: true,
    progress: saved,
  });
});

export const askSmartReading = asyncHandler(async (req, res) => {
  const {
    bookId,
    title,
    question,
    context,
    mode,
  } = req.body || {};

  if (!bookId || !String(question || "").trim()) {
    return res.status(400).json({
      success: false,
      message: "bookId and question are required.",
    });
  }

  const cleanContext = String(context || "").trim();

  if (!cleanContext) {
    return res.status(400).json({
      success: false,
      message: "Reading context is required.",
    });
  }

  if (cleanContext.length > 60000) {
    return res.status(413).json({
      success: false,
      message:
        "Reading context is too large. Ask about the current reading section instead.",
    });
  }

  const result = await generateGroundedAnswer({
    question: String(question)
      .trim()
      .slice(0, 1200),

    context: cleanContext,

    bookTitle: title,

    mode: [
      "explain",
      "summary",
      "vocabulary",
      "simplify",
    ].includes(mode)
      ? mode
      : "explain",
  });

  res.status(200).json({
    success: true,
    ...result,
  });
});