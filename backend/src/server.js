import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";

import taskRouter from "./routes/tasks.js";
import userRouter from "./routes/users.js";
import authRouter from "./routes/auth.js";
import aiRouter from "./routes/ai.js";
import workspaceRouter from "./routes/workSpace.js"

import requireAuth from "./middlewares/auth.js";
import aiRateLimiter from "./middlewares/rateLimit.js";
import socketAuth from "./sockets/socketAuth.js";
import socketHandler from "./sockets/socketHandler.js";
import workspaceHandler from "./sockets/workspaceHandler.js";
import logger from "./config/logger.js"
import morgan from 'morgan';


import http from "http";
import { Server } from "socket.io";

const app = express();
const server = http.createServer(app);
const allowedOrigins = [
  process.env.CLIENT_URL,
  "https://pulse-work-internship-project.vercel.app",
  "http://localhost:5173",
].filter((origin, index, origins) => origin && origins.indexOf(origin) === index);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
  },
});

io.use(socketAuth);
workspaceHandler(io);
socketHandler(io);
app.set("workspaceHandler", workspaceHandler);

app.use(
  morgan("combined",{
    stream: {
      write : (message) => {
        logger.http(message.trim());
      }
    }
  })
);

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URL;

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// Request logging
app.use((req, res, next) => {
  logger.info("Received request:", req.method, req.path);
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
app.use("/api/ai",requireAuth, aiRateLimiter, aiRouter);

//Workspace
app.use("/api/workspaces", requireAuth,workspaceRouter); 

// Task routes
app.use(
  "/api/tasks",  requireAuth, taskRouter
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
    logger.info(
      `MongoDB connected to database: ${mongoose.connection.name}`
    );

    server.listen(PORT, () => {
      logger.info(`Server running at http://localhost:${PORT}`);
    });
    // server.listen(3000 , () => {
    //   logger.info(`Server Running at http://localhost`)
    // })

  })
  .catch((error) => {
    console.error(
      "MongoDB connection failed:",
      error.message
    );

    process.exit(1);
  });
