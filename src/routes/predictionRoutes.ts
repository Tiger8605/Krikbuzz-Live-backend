
import express from "express";

import {
  submitPrediction,
  getMyPredictions,
} from "../controllers/predictionController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Submit a prediction for the next ball
router.post("/", protect, submitPrediction);

// Get logged-in user's predictions
router.get("/my", protect, getMyPredictions);

export default router;
