import mongoose from "mongoose";

const wsUserMapSchema = new mongoose.Schema({
  userId:{
    type:mongoose.Schema.Types.ObjectId,
    ref:"User",
    required: true
  },
  workspaceId:{
    type:mongoose.Schema.Types.ObjectId,
    ref:"Workspace",
    required: true
  },
  role:{
      type:String,
      enum: ["Admin", "Member"], 
      default: "Member" },
  
});

wsUserMapSchema.index({ userId: 1, workspaceId: 1 }, { unique: true });
                       // (model name,Schema , DB collection name)
const map = mongoose.model("wsUserMap", wsUserMapSchema, "wsUserMaps");
export default map;