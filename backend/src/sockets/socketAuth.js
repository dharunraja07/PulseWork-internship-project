import jwt from "jsonwebtoken";

const socketAuth = (socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) {
    return next(new Error("Authentication required"));
  }
  if (!process.env.JWT_SECRET) {
    return next(new Error("Socket authentication is not configured"));
  }

  try {
    const user = jwt.verify(token, process.env.JWT_SECRET);
    if (typeof user !== "object" || !user.userId) {
      return next(new Error("Invalid authentication token"));
    }
    socket.data.user = user;
    return next();
  } catch {
    return next(new Error("Invalid or expired token"));
  }
};

export default socketAuth;