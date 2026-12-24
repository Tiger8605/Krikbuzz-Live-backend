import mongoose from "mongoose";

import Match from "../models/matchModel.js";
import Ball from "../models/ballModel.js";
import { broadcastBall } from "../websocket/wsServer.js";
import { scorePredictions } from "../controllers/predictionController.js";
import { addCommentaryJob } from "./commentaryQueue.js";

interface BallInput {
  matchId: string;
  innings: number;
  batter: string;
  bowler: string;
  runs: number;
  extras?: number;
  wickets?: number;
  commentary?: string;
  eventType?: "normal" | "four" | "six" | "wide" | "no-ball" | "wicket";
  isLegalDelivery?: boolean;
}

export const addBall = async (data: BallInput) => {
  const session = await mongoose.startSession();

  let savedBall: any = null;

  try {
    await session.withTransaction(async () => {
      const match = await Match.findOne({
        matchId: data.matchId,
      }).session(session);

      if (!match) {
        throw new Error("Match not found");
      }

      if (match.status !== "live") {
        throw new Error("Match is not live");
      }
      // Initialize score if it is missing.
      if (!match.score) {
        match.score = {
          runs: 0,
          wickets: 0,
          overs: "0.0",
        };
      }

      const seq = match.currentSeq + 1;

      // Calculate the current legal delivery number.
      const oversParts = match.score.overs.split(".");
      const completedOvers = Number(oversParts[0] || 0);
      const completedBalls = Number(oversParts[1] || 0);

      const legalBallsBefore = completedOvers * 6 + completedBalls;

      const isLegalDelivery = data.isLegalDelivery ?? true;

      const legalBallsAfter = legalBallsBefore + (isLegalDelivery ? 1 : 0);

      const over = Math.floor(legalBallsBefore / 6);
      const ball = isLegalDelivery
        ? (legalBallsBefore % 6) + 1
        : legalBallsBefore % 6;

      const totalRuns = data.runs + (data.extras ?? 0);

      // Save the ball.
      const createdBalls = await Ball.create(
        [
          {
            matchId: data.matchId,
            seq,
            innings: data.innings,
            over,
            ball,
            batter: data.batter,
            bowler: data.bowler,
            runs: data.runs,
            extras: data.extras ?? 0,
            wickets: data.wickets ?? 0,
            commentary: data.commentary ?? "",
            eventType: data.eventType ?? "normal",
            isLegalDelivery,
          },
        ],
        { session },
      );

      savedBall = createdBalls[0].toObject();

      // Update the match score.
      match.currentSeq = seq;
      match.currentInnings = data.innings;

      match.score.runs += totalRuns;
      match.score.wickets += data.wickets ?? 0;

      match.score.overs = `${Math.floor(legalBallsAfter / 6)}.${legalBallsAfter % 6}`;

      await match.save({ session });
    });

    // Broadcast only after the transaction commits.
if (savedBall) {
  broadcastBall(data.matchId, savedBall);

  // Generate AI commentary in the background
  addCommentaryJob({
    matchId: data.matchId,
    seq: savedBall.seq,
    batter: data.batter,
    bowler: data.bowler,
    runs: data.runs,
    wickets: data.wickets ?? 0,
    extras: data.extras ?? 0,
    commentary: data.commentary,
     eventType: data.eventType ?? "normal",
  });

  await scorePredictions(data.matchId, savedBall.seq);
}

    return savedBall;
  } finally {
    await session.endSession();
  }
};
