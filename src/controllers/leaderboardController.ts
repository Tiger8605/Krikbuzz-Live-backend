
import { Request, Response, NextFunction } from "express";
import Prediction from "../models/predictionModel.js";

export const getLeaderboard = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const matchId = req.query.matchId as string | undefined;

    const matchFilter = matchId ? { matchId } : {};

    const leaderboard = await Prediction.aggregate([
      {
        $match: {
          ...matchFilter,
          isScored: true,
        },
      },
      {
        $group: {
          _id: "$userId",
          totalPoints: { $sum: "$points" },
          totalPredictions: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      {
        $unwind: "$user",
      },
      {
        $project: {
          _id: 0,
          userId: "$_id",
          name: "$user.name",
          totalPoints: 1,
          totalPredictions: 1,
        },
      },
      {
        $sort: {
          totalPoints: -1,
          totalPredictions: -1,
          name: 1,
        },
      },
    ]);

    const rankedLeaderboard = leaderboard.map((user, index) => ({
      rank: index + 1,
      ...user,
    }));

    return res.status(200).json({
      message: "Leaderboard fetched successfully",
      matchId: matchId || "all",
      totalUsers: rankedLeaderboard.length,
      leaderboard: rankedLeaderboard,
    });
  } catch (error) {
    next(error);
  }
};
