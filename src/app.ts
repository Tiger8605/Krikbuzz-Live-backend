
import express, {
  type Request,
  type Response
} from "express";

import cors from "cors";

const app = express();

// CORS configuration
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true
  })
);

// Parse JSON request bodies
app.use(express.json({ limit: "1mb" }));

// Parse URL-encoded request bodies
app.use(express.urlencoded({ extended: true }));

// Health check API
app.get(
  "/api/health",
  (_req: Request, res: Response) => {
    res.status(200).json({
      status: "ok"
    });
  }
);

export default app;

