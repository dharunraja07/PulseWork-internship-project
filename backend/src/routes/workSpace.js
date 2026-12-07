import { Router } from "express";
import Workspace from "../models/Workspace.js";
import WorkspaceUser from "../models/wsUserMap.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const memberships = await WorkspaceUser.find({ userId: req.user.userId })
      .populate("workspaceId")
      .sort({ _id: -1 });

    res.json(
      memberships
        .filter((membership) => membership.workspaceId)
        .map((membership) => ({
          ...membership.workspaceId.toObject(),
          role: membership.role,
        })),
    );
  } catch (error) {
    console.error("Workspace listing failed:", error);
    res.status(500).json({ message: "Unable to load workspaces." });
  }
});

router.post("/", async (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (!name) {
    return res.status(400).json({ message: "Workspace name is required." });
  }

  let workspace;
  try {
    workspace = await Workspace.create({
      name,
      userId: req.user.userId,
    });
    const membership = await WorkspaceUser.create({
      userId: req.user.userId,
      workspaceId: workspace._id,
      role: "Admin",
    });

    res.status(201).json({
      ...workspace.toObject(),
      role: membership.role,
    });
  } catch (error) {
    if (workspace) {
      await Workspace.deleteOne({ _id: workspace._id }).catch((cleanupError) => {
        console.error("Workspace creation cleanup failed:", cleanupError);
      });
    }

    console.error("Workspace creation failed:", error);
    res.status(400).json({ message: "Unable to create workspace." });
  }
});

export default router;
