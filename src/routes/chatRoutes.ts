
import express from "express";

import {
  sendMessage,
  getMatchMessages,
} from "../controllers/chatController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Send a message (login required)
router.post("/", protect, sendMessage);

// Get match chat history
router.get("/:matchId", getMatchMessages);

export default router;
