
import express from "express";

import authRoutes from "./authRoutes.js";
import matchRoutes from "./matchRoutes.js";


const router = express.Router();

router.use("/auth", authRoutes);
router.use("/matches", matchRoutes);


export default router;
