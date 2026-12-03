import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import taskRouter from "./routes/tasks.js";
import userRouter from "./routes/users.js";
import authRouter from "./routes/auth.js";
import requireAuth from "./middlewares/auth.js";
import aiRouter from "./routes/ai.js";    
import aiRateLimiter from "./middlewares/rateLimit.js";

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URL;

app.use(cors());
app.use(express.json());
app.use("/api/ai",requireAuth, aiRouter);


app.use((req, res, next) => {
  console.log("Received request:", req.method, req.path);
  next();
});

app.get("/api/health", (req, res) => {
  res.json({ application: "PulseWorks AI", status: "running", database: mongoose.connection.name });
});

app.use("/api/tasks",requireAuth, taskRouter)
app.use("/api/auth",authRouter)

app.use("/api/tasks", taskRouter);
app.use("/api/users", userRouter);
app.use("/api/auth", authRouter);

app.get("/", (req, res) => {
  res.json({ name: "PulseWorks AI API", status: "running" });
});

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log(`MongoDB connected to database: ${mongoose.connection.name}`);
    app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });
