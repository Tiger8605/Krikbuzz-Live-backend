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

const MAX_OVERS = 20;
const MAX_WICKETS = 10;
const MAX_LEGAL_BALLS = MAX_OVERS * 6;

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

      if (data.innings !== match.currentInnings) {
        throw new Error(
          `Invalid innings. Current innings is ${match.currentInnings}.`,
        );
      }

      if (!match.score) {
        match.score = {
          runs: 0,
          wickets: 0,
          overs: "0.0",
        };
      }

      const isLegalDelivery =
        data.isLegalDelivery ??
        (data.eventType !== "wide" && data.eventType !== "no-ball");

      const inningsScores = match.inningsScores as any;

      // Find the current innings score.
      let currentInningsScore = inningsScores.find(
        (item: any) => item.innings === match.currentInnings,
      );

      // Create the first innings record when necessary.
      if (!currentInningsScore) {
        currentInningsScore = {
          innings: match.currentInnings,
          battingTeam: match.battingTeam,
          runs: 0,
          wickets: 0,
          legalBalls: 0,
          overs: "0.0",
          completed: false,
        };

        inningsScores.push(currentInningsScore);
      }

      if (
        currentInningsScore.completed ||
        currentInningsScore.legalBalls >= MAX_LEGAL_BALLS ||
        currentInningsScore.wickets >= MAX_WICKETS
      ) {
        throw new Error("This innings has already finished");
      }

      const legalBallsBefore = currentInningsScore.legalBalls;
      const legalBallsAfter = legalBallsBefore + (isLegalDelivery ? 1 : 0);

      const over = Math.floor(legalBallsBefore / 6);
      const ball = (legalBallsBefore % 6) + 1;

      const totalRuns = data.runs + (data.extras ?? 0);
      const totalWickets = currentInningsScore.wickets + (data.wickets ?? 0);

      if (totalWickets > MAX_WICKETS) {
        throw new Error("An innings cannot have more than 10 wickets");
      }

      const seq = match.currentSeq + 1;

      // Save the delivery.
      const createdBalls = await Ball.create(
        [
          {
            matchId: data.matchId,
            seq,
            innings: match.currentInnings,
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

      // Update the current innings.
      currentInningsScore.runs += totalRuns;
      currentInningsScore.wickets = totalWickets;
      currentInningsScore.legalBalls = legalBallsAfter;
      currentInningsScore.overs = `${Math.floor(legalBallsAfter / 6)}.${legalBallsAfter % 6}`;

      // Keep the existing score object compatible with the frontend.
      match.score.runs = currentInningsScore.runs;
      match.score.wickets = currentInningsScore.wickets;
      match.score.overs = currentInningsScore.overs;
      match.currentSeq = seq;

      const targetReached =
        match.currentInnings === 2 &&
        match.target !== null &&
        match.target !== undefined &&
        currentInningsScore.runs >= match.target;

      const inningsFinished =
        currentInningsScore.legalBalls >= MAX_LEGAL_BALLS ||
        currentInningsScore.wickets >= MAX_WICKETS ||
        targetReached;

      if (inningsFinished) {
        currentInningsScore.completed = true;

        if (match.currentInnings === 1) {
          // First innings is complete. Start the second innings.
          const firstInningsRuns = currentInningsScore.runs;

          match.target = firstInningsRuns + 1;
          match.currentInnings = 2;
          match.battingTeam = match.battingTeam === "teamA" ? "teamB" : "teamA";

          inningsScores.push({
            innings: 2,
            battingTeam: match.battingTeam,
            runs: 0,
            wickets: 0,
            legalBalls: 0,
            overs: "0.0",
            completed: false,
          });

          // Reset the live score for the chasing team.
          match.score.runs = 0;
          match.score.wickets = 0;
          match.score.overs = "0.0";
        } else {
          // Second innings is complete.
          match.status = "completed";

          const firstInnings = inningsScores.find(
            (item: any) => item.innings === 1,
          );

          const secondInningsRuns = currentInningsScore.runs;
          const firstInningsRuns = firstInnings?.runs ?? 0;

          if (secondInningsRuns > firstInningsRuns) {
            const wicketsRemaining = MAX_WICKETS - currentInningsScore.wickets;

            const winningTeam =
              match.battingTeam === "teamA"
                ? match.teamA?.name
                : match.teamB?.name;

            if (!winningTeam) {
              throw new Error("Unable to determine winning team");
            }

            match.winner = winningTeam;
            match.result = `${match.winner} won by ${wicketsRemaining} wickets`;

            match.result = `${match.winner} won by ${wicketsRemaining} wickets`;
          } else if (secondInningsRuns < firstInningsRuns) {
            const runDifference = firstInningsRuns - secondInningsRuns;

            const winningTeam =
              match.battingTeam === "teamA"
                ? match.teamB?.name
                : match.teamA?.name;

            if (!winningTeam) {
              throw new Error("Unable to determine winning team");
            }

            match.winner = winningTeam;
            match.result = `${match.winner} won by ${runDifference} runs`;

            match.result = `${match.winner} won by ${runDifference} runs`;
          } else {
            match.winner = null;
            match.result = "Match tied";
          }
        }
      }

      await match.save({ session });
    });

    // Broadcast only after the database transaction commits.
    if (savedBall) {
      broadcastBall(data.matchId, savedBall);

      // Generate AI commentary in the background.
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
