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

import http from "http";
import { Server } from "socket.io";

const app = express();
const server = http.createServer(app);
const io = new Server(server);

io.on("connection", (socket) => {
    console.log("A user connected:", socket.id);
    //io.emit("connection_message", "Welcome to the Socket.IO server!");
    
    socket.on("send_message", (data) => {
        console.log("Received message:", data);
        socket.broadcast.emit("receive_message", 
            {
                message: data.message,
                response: "Message received successfully"
            }
        );
    });
    socket.on("join_room",(roomId) => {
      console.log("User is needed to join roomId ", roomId);
      if(roomId){
        socket.join(roomId)
        console.log("Added to a room", socket.rooms);
      }

    })


    socket.on("disconnect", () => {
        console.log("A user disconnected:", socket.id);
    });

});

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
app.use("/api/ai",requireAuth, aiRateLimiter, aiRouter);

//Workspace
app.use("/api/workspaces", requireAuth,workspaceRouter); 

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

    server.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
    // server.listen(3000 , () => {
    //   console.log(`Server Running at http://localhost`)
    // })

  })
  .catch((error) => {
    console.error(
      "MongoDB connection failed:",
      error.message
    );

    process.exit(1);
  });
