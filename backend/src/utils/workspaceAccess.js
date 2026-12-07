import mongoose from "mongoose";
import Map from "../models/wsUserMap.js";

export const isWorkspaceMember = async (userId, workspaceId) => {
  if (!mongoose.isValidObjectId(workspaceId)) return false;

  return Boolean(await Map.exists({ userId, workspaceId }));
};
