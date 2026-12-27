
import express from "express";

import authRoutes from "./authRoutes.js";
import matchRoutes from "./matchRoutes.js";
import predictionRoutes from "./predictionRoutes.js";
import leaderboardRoutes from "./leaderboardRoutes.js";
import chatRoutes from "./chatRoutes.js";
import askRoutes from "./askRoutes.js";


const router = express.Router();

router.use("/auth", authRoutes);
router.use("/matches", matchRoutes);
router.use("/predictions", predictionRoutes);
router.use("/leaderboard", leaderboardRoutes);
router.use("/chat", chatRoutes);
router.use("/ask", askRoutes);

export default router;
