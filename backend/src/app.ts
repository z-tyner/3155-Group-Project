/**
 * @file app.ts
 * @description Express application setup, configuring global middleware (JSON parsing and error handling) and mounting API route endpoints.
 */

import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Import API routes
import authRoutes from "./routes/authRoutes.js";
import postRoutes from "./routes/postRoutes.js";
import commentRoutes from "./routes/commentRoutes.js";
import cardRoutes from "./routes/cardRoutes.js";
import characterRoutes from "./routes/characterRoutes.js";
import runRoutes from "./routes/runRoutes.js";
import leaderboardRoutes from "./routes/leaderboardRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";

import { errorHandler } from "./middleware/errorHandler.js";

const app = express();

// Global middleware
app.use(express.json());
// Register auth endpoints
app.use("/api/auth", authRoutes);

// Register forum endpoints
app.use("/api/posts", postRoutes);
app.use("/api", commentRoutes);

// Register game endpoints
app.use("/api/characters", characterRoutes);
app.use("/api/cards", cardRoutes);
app.use("/api/runs", runRoutes);
app.use("/api/leaderboard", leaderboardRoutes);

// Register AI endpoints (The Grand Mutator)
app.use("/api/ai", aiRoutes);
// Register user profile endpoints
app.use("/api/users", userRoutes);
// Health check endpoint for Render
app.get("/api/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
});

// Register S3 image upload endpoints
app.use("/api/uploads", uploadRoutes);

// Serve built frontend in production (single-service Render deployment)
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDistDir = path.resolve(__dirname, "../../frontend/dist");
if (fs.existsSync(frontendDistDir)) {
    app.use(express.static(frontendDistDir));
    app.get(/^\/(?!api).*/, (_req, res) => {
        res.sendFile(path.join(frontendDistDir, "index.html"));
    });
}

// Centralized error handling (must be registered after all routes)
app.use(errorHandler);

export default app;