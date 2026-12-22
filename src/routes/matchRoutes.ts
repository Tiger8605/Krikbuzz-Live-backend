
import express from "express";

import {
  getMatches,
  getMatchById,
  getMatchBalls,
} from "../controllers/matchController.js";

const router = express.Router();

router.get("/", getMatches);
router.get("/:id/balls", getMatchBalls);
router.get("/:id", getMatchById);

export default router;
