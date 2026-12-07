
import { Router } from "express";
import { analyzeContent } from "../ai/gemini-text.js";
import Task from "../models/Task.js";
import { isWorkspaceMember } from "../utils/workspaceAccess.js";

const router = Router();

// Existing general content analysis endpoint.
router.post("/analyse", async (req, res) => {
  try {
    const { content } = req.body;

    if (typeof content !== "string" || !content.trim()) {
      return res.status(400).json({
        message: "Content is required",
      });
    }

    const result = await analyzeContent(content.trim());

    return res.json({
      message: "Analysis completed",
      result,
    });

  } catch (error) {
    console.error("Content analysis error:", error);

    return res.status(500).json({
      message: "Unable to analyze the content. Please try again.",
    });
  }
});

// Summarize only the description of the requested task.
router.post("/analyse/:taskId", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { taskId } = req.params;
    const { customPrompt = "" } = req.body ?? {};
    const { workspaceId } = req.query;

    if (typeof customPrompt !== "string") {
      return res.status(400).json({
        message: "Custom prompt must be text.",
      });
    }

    if (customPrompt.length > 2000) {
      return res.status(400).json({
        message: "Custom prompt cannot exceed 2000 characters.",
      });
    }

    // Retrieve only the task description.
    // Also verify that the task belongs to the logged-in user.
    if (workspaceId && !(await isWorkspaceMember(userId, workspaceId))) {
      return res.status(404).json({ message: "Task not found." });
    }

    const taskFilter = workspaceId
      ? { _id: taskId, workspaceId }
      : {
          _id: taskId,
          userId,
          $or: [{ workspaceId: { $exists: false } }, { workspaceId: null }],
        };
    const task = await Task.findOne(taskFilter).select("description");

    if (!task) {
      return res.status(404).json({
        message: "Task not found.",
      });
    }

    const description = task.description?.trim();

    if (!description) {
      return res.status(400).json({
        message: "Task description is required to generate a summary.",
      });
    }

    // Default prompt
    const defaultPrompt =
      "Summarize the task description clearly and concisely. " +
      "Explain the main objective and the important activities in simple language. " +
      "Do not add information that is not present in the description.";

    // Use custom prompt when provided.
    // Otherwise use the default prompt.
    const prompt = customPrompt.trim() || defaultPrompt;

    // Only prompt and description are sent to Gemini.
    // Attachments, title, owner and status are excluded.
    const content = `${prompt}\n\nTask Description:\n${description}`;

    const result = await analyzeContent(content);

    return res.json({
      message: "Task summarized successfully",
      result,
    });

  } catch (error) {
    console.error("Task summary error:", error);

    return res.status(500).json({
      message: "Unable to summarize task. Please try again.",
    });
  }
});

export default router;
