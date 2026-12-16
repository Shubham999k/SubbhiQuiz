import { getActiveSession, resolveCorrectOption } from "./sessionStore.js";
import { registerSessionHandlers } from "./handlers/sessionHandlers.js";
import { registerModerationHandlers } from "./handlers/moderationHandlers.js";
import { registerResultHandlers } from "./handlers/resultHandlers.js";

export { getActiveSession, resolveCorrectOption };

export const setupSocket = (io) => {
  io.on("connection", (socket) => {
    console.log("A user connected:", socket.id);
    socket.emit("app_version", process.env.APP_VERSION || "1.0.0");

    registerSessionHandlers(io, socket);
    registerModerationHandlers(io, socket);
    registerResultHandlers(io, socket);

    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.id);
    });
  });
};
