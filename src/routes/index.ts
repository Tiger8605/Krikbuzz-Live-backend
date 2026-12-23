
import express from "express";

import authRoutes from "./authRoutes.js";
import matchRoutes from "./matchRoutes.js";
import predictionRoutes from "./predictionRoutes.js";
import leaderboardRoutes from "./leaderboardRoutes.js";


const router = express.Router();

router.use("/auth", authRoutes);
router.use("/matches", matchRoutes);
router.use("/predictions", predictionRoutes);
router.use("/leaderboard", leaderboardRoutes);

export default router;
