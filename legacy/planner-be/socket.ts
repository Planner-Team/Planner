
import { Server as SocketIOServer, Socket } from "socket.io";
import { Server as httpServer } from "http";
import dotenv from "dotenv";

dotenv.config();

let io: SocketIOServer | null = null;

export const initializeSocket = (server: httpServer): SocketIOServer => {
  io = new SocketIOServer(server, {
    cors: { origin: [ process.env.FE_URL as string] },
  });
  io.on("connection", (socket: Socket) => {
    // console.log("User connected:", socket.id);

    socket.on("disconnect", () => {
      // console.log("User disconnected", socket.id);
    });
  });

  return io;
};

export const getSocketInstance = (): SocketIOServer => {
  if (!io) {
    throw new Error("Socket is not initialized");
  }
  return io;
};
