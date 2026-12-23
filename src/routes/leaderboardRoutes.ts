
import express from "express";
import { getLeaderboard } from "../controllers/leaderboardController.js";

const router = express.Router();

// Get global or match-wise leaderboard
router.get("/", getLeaderboard);

export default router;
