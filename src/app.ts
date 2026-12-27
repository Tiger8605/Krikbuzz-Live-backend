
import express from "express";
import cors from "cors";

import apiRoutes from "./routes/index.js";
import { errorHandler } from "./middleware/errorMiddleware.js";

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || "https://krikbuzz-live-frontend-m0ne.onrender.com",
    credentials: true,
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
  });
});

app.use("/api", apiRoutes);

// Keep error middleware after all routes.
app.use(errorHandler);

export default app;
