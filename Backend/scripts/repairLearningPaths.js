import "dotenv/config";
import mongoose from "mongoose";
import LearningPath from "../models/learningPath.js";
import { generateLearningPath } from "../services/learningPathService.js";

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const paths = await LearningPath.find({ active: true });
    let repaired = 0;

    for (const path of paths) {
      const generated = await generateLearningPath({
        goal: path.goal,
        skillLevel: path.skillLevel || "not-specified",
      });

      path.title = generated.title;
      path.description = generated.description;
      path.source = generated.source;
      path.stages = generated.stages.map((stage, index) => ({
        ...stage,
        status: index === 0 ? "current" : "locked",
      }));
      path.progress = 0;

      await path.save();
      repaired += 1;
      console.log(`Repaired: ${path.goal}`);
    }

    console.log("\n========================================");
    console.log("LIBRIS LEARNING PATH REPAIR COMPLETE");
    console.log("========================================");
    console.log(`Active paths repaired: ${repaired}`);
    console.log("========================================\n");
  } catch (error) {
    console.error("LEARNING PATH REPAIR FAILED:", error?.message || error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
};

run();
