import { startMatchSimulator } from "./simulator/matchSimulator.js";

import "dotenv/config";

import { createServer } from "node:http";

import app from "./app.js";
import connectDB from "./config/db.js";
import { initializeWebSocket } from "./websocket/wsServer.js";

const PORT = Number(process.env.PORT) || 5000;

// Create HTTP server
const httpServer = createServer(app);

const startServer = async (): Promise<void> => {
  try {
    // Connect to MongoDB first
    await connectDB();

    // Initialize WebSocket
    initializeWebSocket(httpServer);

    await startMatchSimulator();

    // Start HTTP server
    httpServer.listen(PORT, () => {
      console.log("--------------------------------");
      console.log("🏏 KRIKBUZZ LIVE BACKEND");
      console.log("--------------------------------");
      console.log(`Server: http://localhost:${PORT}`);
      console.log(`Health: http://localhost:${PORT}/api/health`);
      console.log(`WebSocket: ws://localhost:${PORT}/ws`);
      console.log(`Health: http://localhost:${PORT}/api/health`);
      console.log("--------------------------------");
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();
