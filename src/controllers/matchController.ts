
import type { Request, Response, NextFunction } from "express";

import Match from "../models/matchModel.js";
import Ball from "../models/ballModel.js";

// ============================================
// GET /api/matches
// Get all matches
// ============================================

export const getMatches = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const matches = await Match.find().sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      count: matches.length,
      matches,
    });
  } catch (err) {
    next(err);
  }
};

// ============================================
// GET /api/matches/:id
// Get single match details
// ============================================

export const getMatchById = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const match = await Match.findOne({
      matchId: req.params.id,
    });

    if (!match) {
      res.status(404).json({
        success: false,
        message: "Match not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      match,
    });
  } catch (err) {
    next(err);
  }
};

// ============================================
// GET /api/matches/:id/balls?since=0
// Get all balls after a sequence number
// ============================================

export const getMatchBalls = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const matchId = req.params.id;
    const since = Number(req.query.since ?? 0);

    if (!Number.isSafeInteger(since) || since < 0) {
      res.status(400).json({
        success: false,
        message: "Invalid sequence number",
      });
      return;
    }

    const match = await Match.findOne({ matchId });

    if (!match) {
      res.status(404).json({
        success: false,
        message: "Match not found",
      });
      return;
    }

    const balls = await Ball.find({
      matchId,
      seq: { $gt: since },
    }).sort({ seq: 1 });

    res.status(200).json({
      success: true,
      count: balls.length,
      balls,
    });
  } catch (err) {
    next(err);
  }
};
