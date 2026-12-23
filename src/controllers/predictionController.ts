
import { Request, Response, NextFunction } from "express";
import Prediction from "../models/predictionModel.js";
import Match from "../models/matchModel.js";
import Ball from "../models/ballModel.js";

export const submitPrediction = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { matchId, predictedRuns, predictedWicket } = req.body;

    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    if (
      !matchId ||
      !Number.isInteger(predictedRuns) ||
      predictedRuns < 0 ||
      predictedRuns > 6 ||
      typeof predictedWicket !== "boolean"
    ) {
      return res.status(400).json({
        message: "Invalid prediction data",
      });
    }

    const match = await Match.findOne({ matchId });

    if (!match || match.status !== "live") {
      return res.status(404).json({
        message: "Live match not found",
      });
    }

    const targetSeq = match.currentSeq + 1;

    const existingPrediction = await Prediction.findOne({
      userId,
      matchId,
      targetSeq,
    });

    if (existingPrediction) {
      return res.status(409).json({
        message: "Prediction already submitted for this ball",
      });
    }

    const prediction = await Prediction.create({
      userId,
      matchId,
      targetSeq,
      predictedRuns,
      predictedWicket,
    });

    return res.status(201).json({
      message: "Prediction submitted successfully",
      prediction,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyPredictions = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    const predictions = await Prediction.find({ userId }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      predictions,
    });
  } catch (error) {
    next(error);
  }
};

export const scorePredictions = async (
  matchId: string,
  targetSeq: number
) => {
  const ball = await Ball.findOne({ matchId, seq: targetSeq });

  if (!ball) {
    throw new Error("Actual ball not found");
  }

  const predictions = await Prediction.find({
    matchId,
    targetSeq,
    isScored: false,
  });

  for (const prediction of predictions) {
    let points = 0;

    if (prediction.predictedRuns === ball.runs) {
      points += 10;
    }

    if (prediction.predictedWicket === (ball.wickets > 0)) {
      points += 5;
    }

    prediction.points = points;
    prediction.isScored = true;

    await prediction.save();
  }
};
