
import "dotenv/config";
import express from "express";
import cors from "cors";
import connectDB from "./config/db.js";

import authRoutes from "./routes/authRoutes.js";
import libraryRoutes from "./routes/libraryRoutes.js";
import bookRoutes from "./routes/bookRoutes.js";
import requestRoutes from "./routes/requestRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";
import readingRoutes from "./routes/readingRoutes.js";
import recommendationRoutes from "./routes/recommendationRoutes.js";
import smartReadingRoutes from "./routes/smartReadingRoutes.js";
import journeyRoutes from "./routes/journeyRoutes.js";
import learningRoutes from "./routes/learningRoutes.js";
import { platformSearchMiddleware } from "./middleware/platformSearchMiddleware.js";

// Validate required environment variables
const requiredEnv = ["MONGO_URI", "JWT_SECRET"];

for (const key of requiredEnv) {
  const value = process.env[key]?.trim();

  if (!value || value.startsWith("replace_with_")) {
    console.error(
      `\nLIBRIS CONFIGURATION ERROR: ${key} is missing or still has its example placeholder.`
    );
    console.error(
      "Copy Backend/.env.example to Backend/.env and fill in all required values.\n"
    );
    process.exit(1);
  }
}

const app = express();

app.disable("x-powered-by");

// CORS configuration for local and production frontend
const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://libris-frontend-five.vercel.app",
  "https://libris-frontend-h8j8n2iqu-shreya-sharma1.vercel.app",
  "https://libris-frontend-git-backup-local-clean-libris-shreya-sharma1.vercel.app",
  ...(process.env.FRONTEND_URL || "")
    .split(",")
    .map((url) => url.trim().replace(/\/+$/, ""))
    .filter(Boolean),
];

app.use(
  cors({
    origin: (origin, callback) => {
      const isAllowedVercelDeployment =
        origin &&
        /^https:\/\/libris-frontend(?:-[a-z0-9-]+)?\.vercel\.app$/i.test(
          origin
        );

      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        isAllowedVercelDeployment
      ) {
        return callback(null, true);
      }

      console.warn("Blocked CORS origin:", origin);
      return callback(new Error("Not allowed by LIBRIS CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    optionsSuccessStatus: 204,
  })
);

app.use(express.json({ limit: "1mb" }));

// Health check routes
app.get("/", (_req, res) => {
  res.status(200).json({
    service: "LIBRIS API",
    status: "ok",
  });
});

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
  });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/libraries", libraryRoutes);
app.use("/api/books/search/global", platformSearchMiddleware);
app.use("/api/books", bookRoutes);
app.use("/api/request", requestRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/reading", readingRoutes);
app.use("/api/recommendations", recommendationRoutes);
app.use("/api/smart-reading", smartReadingRoutes);
app.use("/api/learning", learningRoutes);
app.use("/api/journey", journeyRoutes);

// Global error handler
app.use((err, _req, res, _next) => {
  console.error("LIBRIS API error:", err);

  const status = Number(err.status || err.statusCode) || 500;

  res.status(status).json({
    message:
      status >= 500
        ? "A server error occurred. Check the Backend terminal."
        : err.message,
  });
});

// Render automatically provides PORT
const PORT = Number(process.env.PORT) || 5001;

// Connect database and start server
try {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`LIBRIS API is running on port ${PORT}`);
    console.log("MongoDB connection is ready.");
  });
} catch (error) {
  console.error("LIBRIS could not start because MongoDB connection failed.");
  console.error(
    "MongoDB error:",
    error?.name || "UnknownError",
    error?.code || ""
  );
  console.error(
    "Details:",
    error?.message || "No error message was provided."
  );

  // Safe MongoDB server diagnostics
  const serverDescriptions = error?.reason?.servers;

  if (
    serverDescriptions &&
    typeof serverDescriptions[Symbol.iterator] === "function"
  ) {
    for (const [address, server] of serverDescriptions) {
      const serverError = server?.error;

      if (serverError) {
        console.error(
          `MongoDB server ${address}:`,
          serverError.name || "Error",
          serverError.code || "",
          serverError.message || ""
        );
      } else {
        console.error(
          `MongoDB server ${address}:`,
          server?.type || "No server description"
        );
      }
    }
  }

  process.exit(1);
}
