
import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { askMatchQuestion } from "../services/aiService.js";

const askSchema = z.object({
  matchId: z.string().min(1, "Match ID is required"),
  question: z.string().trim().min(3).max(500),
});

export const askQuestion = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validation = askSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        success: false,
        message: "Invalid question or match ID",
        errors: validation.error.flatten(),
      });
      return;
    }

    const { matchId, question } = validation.data;

    const answer = await askMatchQuestion(matchId, question);

    res.status(200).json({
      success: true,
      matchId,
      question,
      answer,
    });
  } catch (error) {
    next(error);
  }
};
