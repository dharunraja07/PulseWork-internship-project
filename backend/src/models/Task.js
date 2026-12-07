import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120,
    },
    owner: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["To do", "In progress", "Done"],
      default: "To do",
    },
    description: {
      type: String,
      default: "",
    },
    attachments: [{
      name: { type: String, required: true },
      url: { type: String, required: true },
      publicId: { type: String, required: true },
      resourceType: { type: String, enum: ["image", "video"], required: true },
    }],
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    taskVisibility: {
      type: String,
      enum: ["private", "public"],
      default: "private",
    },
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
    },
  },
  { timestamps: true },
);

const Task = mongoose.model("Task", taskSchema, "tasks");
export default Task;
