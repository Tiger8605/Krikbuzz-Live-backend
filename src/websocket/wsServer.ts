
import type { Server } from "node:http";
import { WebSocket, WebSocketServer } from "ws";

import Match from "../models/matchModel.js";
import Ball from "../models/ballModel.js";

interface ClientConnection {
  ws: WebSocket;
  matchId: string;
  lastSeq: number;
  replaying: boolean;
  pendingEvents: any[];
}

const clients = new Set<ClientConnection>();

// ============================================
// Send event to a connected client
// ============================================

const sendEvent = (
  client: ClientConnection,
  event: any
): void => {
  if (event.seq <= client.lastSeq) {
    return;
  }

  if (client.ws.readyState !== WebSocket.OPEN) {
    return;
  }

  client.ws.send(
    JSON.stringify({
      type: "ball",
      ...event,
    })
  );

  client.lastSeq = event.seq;
};

// ============================================
// Broadcast new ball to match subscribers
// ============================================

export const broadcastBall = (
  matchId: string,
  ball: any
): void => {
  clients.forEach((client) => {
    if (client.matchId !== matchId) {
      return;
    }

    if (client.replaying) {
      client.pendingEvents.push(ball);
      return;
    }

    sendEvent(client, ball);
  });
};

export const broadcastCommentary = (
  matchId: string,
  seq: number,
  commentary: string
): void => {
  clients.forEach((client) => {
    if (
      client.matchId !== matchId ||
      client.ws.readyState !== WebSocket.OPEN
    ) {
      return;
    }

    client.ws.send(
      JSON.stringify({
        type: "ai_commentary",
        matchId,
        seq,
        commentary,
      })
    );
  });
};

// ============================================
// Broadcast chat message to match subscribers
// ============================================

export const broadcastChatMessage = (
  matchId: string,
  chatMessage: any
): void => {
  clients.forEach((client) => {
    if (
      client.matchId !== matchId ||
      client.ws.readyState !== WebSocket.OPEN
    ) {
      return;
    }

    client.ws.send(
      JSON.stringify({
        type: "chat",
        message: chatMessage,
      })
    );
  });
};

// ============================================
// Initialize WebSocket server
// ============================================

export const initializeWebSocket = (
  server: Server
): void => {
  const wss = new WebSocketServer({
    noServer: true,
  });

  // Handle WebSocket upgrade requests
  server.on("upgrade", (request, socket, head) => {
    const url = new URL(
      request.url || "/",
      `http://${request.headers.host || "localhost"}`
    );

    if (url.pathname !== "/ws") {
      socket.destroy();
      return;
    }

    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit("connection", ws, request);
    });
  });

  // Handle new connections
  wss.on("connection", async (ws, request) => {
    try {
      const url = new URL(
        request.url || "/",
        `http://${request.headers.host || "localhost"}`
      );

      const matchId = url.searchParams.get("matchId");
      const sinceValue = url.searchParams.get("since") || "0";
      const since = Number(sinceValue);

      if (
        !matchId ||
        !Number.isSafeInteger(since) ||
        since < 0
      ) {
        ws.close(1008, "Invalid matchId or sequence number");
        return;
      }

      const match = await Match.findOne({ matchId });

      if (!match) {
        ws.close(1008, "Match not found");
        return;
      }

      const client: ClientConnection = {
        ws,
        matchId,
        lastSeq: since,
        replaying: true,
        pendingEvents: [],
      };

      // Register before fetching missed balls.
      clients.add(client);

      // Fetch missed balls in sequence order.
      const missedBalls = await Ball.find({
        matchId,
        seq: { $gt: since },
      })
        .sort({ seq: 1 })
        .lean();

      missedBalls.forEach((ball) => {
        sendEvent(client, ball);
      });

      // Send events received while replay was running.
      client.pendingEvents.sort((a, b) => a.seq - b.seq);

      client.pendingEvents.forEach((event) => {
        sendEvent(client, event);
      });

      client.pendingEvents = [];
      client.replaying = false;

      ws.send(
        JSON.stringify({
          type: "replay_complete",
          lastSeq: client.lastSeq,
        })
      );

      ws.on("close", () => {
        clients.delete(client);
      });

      ws.on("error", () => {
        clients.delete(client);
      });
    } catch (err) {
      console.error("WebSocket connection error:", err);

      if (ws.readyState === WebSocket.OPEN) {
        ws.close(1011, "Internal server error");
      }
    }
  });

  console.log("WebSocket server initialized at /ws");
};
