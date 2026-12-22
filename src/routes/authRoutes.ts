
import express from "express";

const router = express.Router();

import {
  registerUser,
  loginUser,
  getUserProfile,
} from "../controllers/authController.js";

import { protect } from "../middleware/authMiddleware.js";

// Authentication routes
router.post("/signup", registerUser);
router.post("/login", loginUser);

// Protected routes
router.get("/me", protect, getUserProfile);

export default router;
