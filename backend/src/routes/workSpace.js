import { Router } from "express";
import mongoose from "mongoose";
import WorkSpace from "../models/Workspace.js";
import Map from "../models/wsUserMap.js";
import User from "../models/User.js";

const router = Router();

router.post("/add",async(req,res)=>{
  const content=req.body?.content;
  let workspaceName=content?.name;
  let userId=content?.userId;
  let result=await WorkSpace.create({name: workspaceName,userId:userId})
  if(result){
    let MapResult=await Map.create({userId:userId,workspaceId: result._id,r})
    if(MapResult){
      res.join({message:"Workspace created successfully",result});
      const workspaceHandler=req.app.get("woekspaceHandler");
      workspaceHandler.joinRoom(userId,result._id).catch((err)=>{
        console.error("error joined room:",err);
      })
    }
  }
  res.status(400).json({message:"Workspace creation failed"});
})

router.post("/wsTask",(req,res)=>{
  const {title,description=' ',status='to do',owner,workspaceId}=req.body
  Task.insertOne({
    title: title,
    description: description,
    status: status,
    owner: owner,
    userId: req.useruserId,
    workspaceId: workspaceId,
    taskVisiblity:"public"
  }).then((result)=>{
    const workspaceHandler=req.app.get("workspaceHandler");
    workspaceHandler.broadCastEvent(workspaceId, "new_task",result);
    res.json(result)
  }).catch((err)=>{
    console.log(err)
    res.status(400).json({error: err})
  })
})






router.get("/", async (req, res) => {
  try {
    const memberships = await Map.find({ userId: req.user.userId })
      .populate("workspaceId", "name createdAt");
    const workspaces = await Promise.all(
      memberships
        .filter((membership) => membership.workspaceId)
        .map(async (membership) => ({
          ...membership.workspaceId.toObject(),
          role: membership.role,
          memberCount: await Map.countDocuments({ workspaceId: membership.workspaceId._id }),
        }))
    );
    res.json(workspaces);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get("/:workspaceId", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.workspaceId)) {
      return res.status(400).json({ message: "Invalid workspace ID" });
    }
    const membership = await Map.findOne({
      userId: req.user.userId,
      workspaceId: req.params.workspaceId,
    });
    if (!membership) return res.status(403).json({ message: "Workspace access denied" });

    const workspace = await WorkSpace.findById(req.params.workspaceId).select("name createdAt");
    if (!workspace) return res.status(404).json({ message: "Workspace not found" });
    const members = await Map.find({ workspaceId: workspace._id })
      .populate("userId", "name email")
      .select("userId role");
    res.json({
      ...workspace.toObject(),
      role: membership.role,
      members: members
        .filter((member) => member.userId)
        .map((member) => ({
          _id: member.userId._id,
          name: member.userId.name,
          email: member.userId.email,
          role: member.role,
        })),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post("/", async (req, res) => {
  const name = req.body?.name?.trim();
  if (!name || name.length < 3 || name.length > 120) {
    return res.status(400).json({ message: "Workspace name must be 3-120 characters" });
  }

  let workspace;
  try {
    workspace = await WorkSpace.create({ name, userId: req.user.userId });
    await Map.create({ userId: req.user.userId, workspaceId: workspace._id, role: "Admin" });
    res.status(201).json({ ...workspace.toObject(), role: "Admin", memberCount: 1 });
  } catch (error) {
    if (workspace) {
      try {
        await WorkSpace.deleteOne({ _id: workspace._id });
      } catch (cleanupError) {
        console.error("Unable to clean up workspace after membership creation failed:", cleanupError);
      }
    }
    res.status(400).json({ message: error.message });
  }
});

router.post("/:workspaceId/members", async (req, res) => {
  const email = req.body?.email?.trim().toLowerCase();
  if (!email) return res.status(400).json({ message: "Member email is required" });
  if (!mongoose.isValidObjectId(req.params.workspaceId)) {
    return res.status(400).json({ message: "Invalid workspace ID" });
  }

  try {
    const adminMembership = await Map.findOne({
      userId: req.user.userId,
      workspaceId: req.params.workspaceId,
      role: "Admin",
    });
    if (!adminMembership) return res.status(403).json({ message: "Workspace admin access required" });

    const user = await User.findOne({ email }).select("_id name email");
    if (!user) return res.status(404).json({ message: "No account found for that email" });

    const membership = await Map.create({
      userId: user._id,
      workspaceId: req.params.workspaceId,
      role: "Member",
    });
    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: membership.role,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "User is already a workspace member" });
    }
    res.status(400).json({ message: error.message });
  }
});

export default router;