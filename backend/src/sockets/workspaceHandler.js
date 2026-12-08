import mongoose from "mongoose";
import Map from "../models/wsUserMap.js";

const workspaceHandler = (io) => {
  io.on("connection", (socket) => {
    socket.on("workspace:join", async (workspaceId, acknowledge) => {
      const respond = (result) => {
        if (typeof acknowledge === "function") acknowledge(result);
      };

      if (!mongoose.isValidObjectId(workspaceId)) {
        respond({ ok: false, message: "Invalid workspace ID" });
        return;
      }

      try {
        const membership = await Map.exists({
          userId: socket.data.user.userId,
          workspaceId,
        });
        if (!membership) {
          respond({ ok: false, message: "Workspace access denied" });
          return;
        }

        await socket.join(`workspace:${workspaceId}`);
        respond({ ok: true });
      } catch (error) {
        console.error("Unable to join workspace socket room:", error);
        respond({ ok: false, message: "Unable to join workspace updates" });
      }
    });

    socket.on("workspace:leave", (workspaceId) => {
      if (mongoose.isValidObjectId(workspaceId)) {
        socket.leave(`workspace:${workspaceId}`);
      }
    });
  });
};

export default workspaceHandler;