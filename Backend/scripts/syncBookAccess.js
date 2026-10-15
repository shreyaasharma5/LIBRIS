import dotenv from "dotenv";
dotenv.config();

import connectDB from "../config/db.js";
import { syncAllBookAccess } from "../services/accessVerificationService.js";

const run = async () => {
  try {
    await connectDB();

    console.log("\n========================================");
    console.log("LIBRIS BOOK ACCESS SYNC");
    console.log("========================================\n");

    const summary =
      await syncAllBookAccess();

    console.log("\n========================================");
    console.log("SYNC COMPLETE");
    console.log("========================================");
    console.log(`Total:       ${summary.total}`);
    console.log(`Verified:    ${summary.verified}`);
    console.log(`Unavailable: ${summary.unavailable}`);
    console.log(`Errors:      ${summary.errors}`);
    console.log("========================================\n");

    process.exit(0);
  } catch (error) {
    console.error(
      "\nBOOK ACCESS SYNC FAILED:",
      error
    );

    process.exit(1);
  }
};

run();
