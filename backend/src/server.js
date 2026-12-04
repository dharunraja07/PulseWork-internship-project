import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";

import taskRouter from "./routes/tasks.js";
import userRouter from "./routes/users.js";
import authRouter from "./routes/auth.js";
import aiRouter from "./routes/ai.js";

import requireAuth from "./middlewares/auth.js";
import aiRateLimiter from "./middlewares/rateLimit.js";

const app = express();

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URL;

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
}));
app.use(express.json());

// Request logging
app.use((req, res, next) => {
  console.log("Received request:", req.method, req.path);
  next();
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    application: "PulseWorks AI",
    status: "running",
    database: mongoose.connection.name,
  });
});

// AI routes
app.use(
  "/api/ai",
  requireAuth,
  aiRateLimiter,
  aiRouter
);

// Task routes
app.use(
  "/api/tasks",
  requireAuth,
  taskRouter
);

// User routes
app.use("/api/users", userRouter);

// Authentication routes
app.use("/api/auth", authRouter);

// Root route
app.get("/", (req, res) => {
  res.json({
    name: "PulseWorks AI API",
    status: "running",
  });

  app.use((req, res) => {
    res.status(404).json({ message: "Route not found." });
  });

  app.use((error, req, res, next) => {
    console.error("Unhandled API error:", error);
    if (res.headersSent) return next(error);
    res.status(error.status || 500).json({
      message: error.message || "Internal server error.",
    });
  });
});

// Database connection
if (!MONGO_URI) {
  console.error("MONGO_URL is not configured.");
  process.exit(1);
}

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log(
      `MongoDB connected to database: ${mongoose.connection.name}`
    );

    app.listen(PORT, () => {
      console.log(`API running at http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error(
      "MongoDB connection failed:",
      error.message
    );

    process.exit(1);
  });
