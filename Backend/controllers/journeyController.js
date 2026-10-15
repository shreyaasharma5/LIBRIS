import asyncHandler from "express-async-handler";
import ReadingProgress from "../models/readingProgress.js";
import LearningPath from "../models/learningPath.js";

const dayKey = (date) => new Date(date).toISOString().slice(0, 10);

export const getJourneyOverview = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const [reading, paths] = await Promise.all([
    ReadingProgress.find({ user: userId }).sort({ lastReadAt: -1 }).lean(),
    LearningPath.find({ user: userId }).sort({ updatedAt: -1 }).limit(10).lean(),
  ]);

  const completed = reading.filter((item) => item.status === "finished" || Number(item.progress) >= 100);
  const currentlyReading = reading.filter((item) => item.status === "currently-reading" && Number(item.progress) < 100);
  const totalSeconds = reading.reduce((sum, item) => sum + Number(item.timeSpentSeconds || 0), 0);
  const activitySet = new Set();
  reading.forEach((item) => (item.activityDates || []).forEach((date) => activitySet.add(date)));

  const sortedDates = [...activitySet].sort().reverse();
  let streak = 0;
  const today = dayKey(new Date());
  const yesterday = dayKey(Date.now() - 86400000);
  let cursor = sortedDates[0] === today ? new Date() : sortedDates[0] === yesterday ? new Date(Date.now() - 86400000) : null;
  while (cursor) {
    const key = dayKey(cursor);
    if (!activitySet.has(key)) break;
    streak += 1;
    cursor = new Date(cursor.getTime() - 86400000);
  }

  const topicSet = new Set(reading.map((item) => String(item.category || "").trim()).filter(Boolean));
  const completedStages = paths.reduce((sum, path) => sum + (path.stages || []).filter((stage) => stage.status === "completed").length, 0);
  const totalStages = paths.reduce((sum, path) => sum + (path.stages || []).length, 0);
  const learningProgress = totalStages ? Math.round((completedStages / totalStages) * 100) : 0;
  const recentActivity = reading.slice(0, 8);
  const dailyActivity = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    const key = dayKey(date);
    const seconds = reading.reduce((sum, item) => {
      return sum + ((item.activityDates || []).includes(key) ? Number(item.timeSpentSeconds || 0) / Math.max(1, (item.activityDates || []).length) : 0);
    }, 0);
    return { date: key, active: activitySet.has(key), minutes: Math.round(seconds / 60) };
  });

  res.json({
    success: true,
    stats: {
      readingTimeSeconds: totalSeconds,
      resourcesStarted: reading.length,
      resourcesCompleted: completed.length,
      currentlyReading: currentlyReading.length,
      readingStreak: streak,
      topicsExplored: topicSet.size,
      learningMilestones: completedStages,
      learningProgress,
      dailyActivity,
    },
    recentActivity,
    activeLearningPaths: paths.slice(0, 4).map((path) => ({ _id: path._id, title: path.title, goal: path.goal, progress: path.progress, stages: path.stages?.length || 0 })),
  });
});
