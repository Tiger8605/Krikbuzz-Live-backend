import { generateCommentary } from "./commentaryService.js";
import Ball from "../models/ballModel.js";
import { broadcastCommentary } from "../websocket/wsServer.js";

interface CommentaryJob {
  matchId: string;
  seq: number;
  batter: string;
  bowler: string;
  runs: number;
  wickets: number;
  extras: number;
  commentary?: string;
  eventType: "normal" | "four" | "six" | "wide" | "no-ball" | "wicket";
}

const commentaryQueue: CommentaryJob[] = [];

let isProcessing = false;

const MIN_REQUEST_INTERVAL = 15000;
const MAX_QUEUE_SIZE = 3;

const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const addCommentaryJob = (
  job: CommentaryJob
): void => {
  // Generate AI commentary only for important events
  if (!["four", "six", "wicket"].includes(job.eventType)) {
    return;
  }

  // Prevent an unlimited queue
  if (commentaryQueue.length >= MAX_QUEUE_SIZE) {
    console.log("AI commentary queue full. Skipping event.");
    return;
  }

  commentaryQueue.push(job);
  void processQueue();
};

const processQueue = async (): Promise<void> => {
  if (isProcessing) return;

  isProcessing = true;

  try {
    while (commentaryQueue.length > 0) {
      const job = commentaryQueue.shift();

      if (!job) continue;

      try {
        const aiCommentary = await generateCommentary(job);

        // Save AI commentary in MongoDB
await Ball.updateOne(
  {
    matchId: job.matchId,
    seq: job.seq,
  },
  {
    $set: {
      aiCommentary,
    },
  }
);

// Send AI commentary to connected users
broadcastCommentary(
  job.matchId,
  job.seq,
  aiCommentary
);
      } catch (error: any) {
        console.error(
          "AI commentary failed:",
          error.message || error
        );
      }

      // Keep requests below the free-tier limit
      if (commentaryQueue.length > 0) {
        await delay(MIN_REQUEST_INTERVAL);
      }
    }
  } finally {
    isProcessing = false;

    // Handle a job added just as processing finished
    if (commentaryQueue.length > 0) {
      void processQueue();
    }
  }
};