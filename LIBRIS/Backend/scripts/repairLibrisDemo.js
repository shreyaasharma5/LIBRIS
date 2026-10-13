import "dotenv/config";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const backend = path.resolve(here, "..");

const run = (script) =>
  new Promise((resolve, reject) => {
    console.log(`\n▶ Running ${script}...\n`);
    const child = spawn(process.execPath, [path.join(here, script)], {
      cwd: backend,
      stdio: "inherit",
      env: process.env,
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${script} exited with code ${code}`));
    });
  });

const main = async () => {
  try {
    await run("migrateGutenbergAccess.js");
    await run("../seedEducationalResources.js");
    await run("scripts/expandOpenStaxCollection.js");
    await run("repairLearningPaths.js");
    console.log("\n========================================");
    console.log("LIBRIS DEMO REPAIR COMPLETE");
    console.log("Search + access + catalogue + learning paths are ready.");
    console.log("========================================\n");
  } catch (error) {
    console.error("\nLIBRIS DEMO REPAIR FAILED:", error.message);
    process.exitCode = 1;
  }
};

main();
