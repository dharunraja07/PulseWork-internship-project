import { Router } from "express";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import Task from "../models/Task.js";
import { isWorkspaceMember } from "../utils/workspaceAccess.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (file.mimetype.startsWith("image/") || file.mimetype.startsWith("video/")) {
      callback(null, true);
      return;
    }
    callback(new Error("Only image and video files are allowed."));
  },
});

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uploadToCloudinary = (file) =>
  new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ resource_type: "auto", folder: "task-attachments" }, (error, result) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(result);
      })
      .end(file.buffer);
  });

const hasCloudinaryConfig = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET,
  );

const personalTaskFilter = (userId) => ({
  userId,
  $or: [{ workspaceId: { $exists: false } }, { workspaceId: null }],
});

const emitWorkspaceTask = (req, event, task) => {
  if (!task.workspaceId) return;
  const io = req.app.get("io");
  if (io) io.to(`workspace:${task.workspaceId}`).emit(event, task);
};

const findAccessibleTask = async (req, taskId) => {
  const { workspaceId } = req.query;

  if (workspaceId) {
    if (!(await isWorkspaceMember(req.user.userId, workspaceId))) return null;
    return Task.findOne({ _id: taskId, workspaceId });
  }

  return Task.findOne({
    _id: taskId,
    ...personalTaskFilter(req.user.userId),
  });
};

const parseAttachments = (req, res, next) => {
  upload.array("files", 5)(req, res, (error) => {
    if (error) {
      return res.status(400).json({ message: error.message });
    }
    next();
  });
};

router.get("/", async (req, res) => {
  try {
    const { workspaceId } = req.query;
    if (workspaceId && !(await isWorkspaceMember(req.user.userId, workspaceId))) {
      return res.status(404).json({ message: "Workspace not found." });
    }

    const filter = workspaceId
      ? { workspaceId }
      : personalTaskFilter(req.user.userId);
    const tasks = await Task.find(filter).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    console.error("Task listing failed:", error);
    res.status(500).json({ message: "Unable to load tasks." });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const task = await findAccessibleTask(req, req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });
    res.json(task);
  } catch (error) {
    res.status(400).json({ message: "Invalid task ID", error: error.message });
  }
});

router.post("/:id/attachments", parseAttachments, async (req, res) => {
  if (!hasCloudinaryConfig()) {
    return res.status(503).json({ message: "Cloudinary is not configured on the server." });
  }

  if (!req.files?.length) {
    return res.status(400).json({ message: "Choose at least one image or video." });
  }

  try {
    const task = await findAccessibleTask(req, req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    const attachments = await Promise.all(
      req.files.map(async (file) => {
        const result = await uploadToCloudinary(file);
        return {
          name: file.originalname,
          url: result.secure_url,
          publicId: result.public_id,
          resourceType: result.resource_type,
        };
      }),
    );

    task.attachments.push(...attachments);
    await task.save();
    emitWorkspaceTask(req, "workspace:task-updated", task);
    res.status(201).json({ message: "Attachments uploaded successfully.", task });
  } catch (error) {
    console.error("Task attachment upload failed:", error);
    res.status(500).json({ message: "Unable to upload attachments." });
  }
});

router.delete("/:id/attachments/:attachmentId", async (req, res) => {
  if (!hasCloudinaryConfig()) {
    return res.status(503).json({ message: "Cloudinary is not configured on the server." });
  }

  try {
    const task = await findAccessibleTask(req, req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    const attachment = task.attachments.id(req.params.attachmentId);
    if (!attachment) {
      return res.status(404).json({ message: "Attachment not found" });
    }
    if (!["image", "video"].includes(attachment.resourceType)) {
      return res.status(400).json({ message: "Attachment type is not supported." });
    }

    const result = await cloudinary.uploader.destroy(attachment.publicId, {
      resource_type: attachment.resourceType,
      invalidate: true,
    });
    if (result.result !== "ok" && result.result !== "not found") {
      console.error("Cloudinary attachment deletion failed:", result);
      return res.status(502).json({ message: "Unable to remove attachment from Cloudinary." });
    }

    task.attachments.pull(attachment._id);
    await task.save();
    emitWorkspaceTask(req, "workspace:task-updated", task);
    res.json({ message: "Attachment removed successfully.", task });
  } catch (error) {
    console.error("Task attachment deletion failed:", error);
    res.status(500).json({ message: "Unable to remove attachment." });
  }
});

router.post("/", (req, res) => {
  const { title, description = "", status = "To do", owner } = req.body;
  if (!title || !owner) {
    return res.status(400).json({ message: "Title and owner are required" });
  }

  Task.create({
    title,
    description,
    status,
    owner,
    userId: req.user.userId, // Fixed casing
  })
    .then((task) => res.status(201).json(task))
    .catch((error) => res.status(400).json({ message: error.message }));
});

router.post("/wsTask", async (req, res) => {
  const { title, description = "", status = "To do", owner, workspaceId } = req.body;
  if (!title || !owner || !workspaceId) {
    return res.status(400).json({
      message: "Title, owner, and workspace are required.",
    });
  }

  try {
    if (!(await isWorkspaceMember(req.user.userId, workspaceId))) {
      return res.status(404).json({ message: "Workspace not found." });
    }

    const task = await Task.create({
      title,
      description,
      status,
      owner,
      workspaceId,
      taskVisibility: "public",
      userId: req.user.userId,
    });
    emitWorkspaceTask(req, "workspace:task-created", task);
    res.status(201).json(task);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});


router.put("/:id", async (req, res) => {
  const allowedFields = ["title", "description", "status", "owner"];
  const update = Object.fromEntries(
    allowedFields.filter((field) => Object.hasOwn(req.body, field)).map((field) => [field, req.body[field]])
  );
  try {
    const { workspaceId } = req.query;
    if (workspaceId && !(await isWorkspaceMember(req.user.userId, workspaceId))) {
      return res.status(404).json({ message: "Task not found" });
    }
    const taskFilter = workspaceId
      ? { _id: req.params.id, workspaceId }
      : { _id: req.params.id, ...personalTaskFilter(req.user.userId) };
    const task = await Task.findOneAndUpdate(
      taskFilter,
      { $set: update },
      { new: true, runValidators: true },
    );
    if (!task) return res.status(404).json({ message: "Task not found" });
    emitWorkspaceTask(req, "workspace:task-updated", task);
    res.json({ message: "Task updated successfully", task });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { workspaceId } = req.query;
    if (workspaceId && !(await isWorkspaceMember(req.user.userId, workspaceId))) {
      return res.status(404).json({ message: "Task not found" });
    }
    const taskFilter = workspaceId
      ? { _id: req.params.id, workspaceId }
      : { _id: req.params.id, ...personalTaskFilter(req.user.userId) };
    const task = await Task.findOneAndDelete(taskFilter);
    if (!task) return res.status(404).json({ message: "Task not found" });
    emitWorkspaceTask(req, "workspace:task-deleted", task);
    res.json({ message: "Deleted successfully", task });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

export default router;