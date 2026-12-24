
import { Request, Response, NextFunction } from "express";
import Chat from "../models/chatModel.js";
import Match from "../models/matchModel.js";
import { moderateMessage } from "../services/moderationService.js";
import { broadcastChatMessage } from "../websocket/wsServer.js";

export const sendMessage = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user?.id;
    const { matchId, message } = req.body;

    if (!userId) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    if (
      !matchId ||
      typeof message !== "string" ||
      !message.trim() ||
      message.trim().length > 500
    ) {
      return res.status(400).json({
        message: "Valid matchId and message are required",
      });
    }

    const match = await Match.findOne({ matchId });

    if (!match) {
      return res.status(404).json({
        message: "Match not found",
      });
    }

    // Check how many messages the user sent in the last 10 seconds.
    const tenSecondsAgo = new Date(Date.now() - 10 * 1000);

    const recentMessages = await Chat.countDocuments({
      userId,
      matchId,
      createdAt: { $gte: tenSecondsAgo },
    });

    if (recentMessages >= 5) {
      return res.status(429).json({
        message: "You can send only 5 messages every 10 seconds",
      });
    }

    // Check message before saving it
const moderation = moderateMessage(message);

if (!moderation.isAllowed) {
  return res.status(400).json({
    message: "Your message was blocked by moderation",
    reason: moderation.reason,
  });
}

if (!req.user) {
  return res.status(401).json({
    message: "Not authorized. Please login.",
  });
}

const newMessage = await Chat.create({
  userId: req.user.id,
  matchId,
  message,
});

// Prepare message for broadcasting
const populatedMessage = await Chat.findById(newMessage._id)
  .populate("userId", "name")
  .lean();

if (populatedMessage) {
  broadcastChatMessage(matchId, populatedMessage);
}

return res.status(201).json({
  message: "Message sent successfully",
  chat: populatedMessage,
});
  } catch (error) {
    next(error);
  }
};

export const getMatchMessages = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { matchId } = req.params;

    const match = await Match.findOne({ matchId });

    if (!match) {
      return res.status(404).json({
        message: "Match not found",
      });
    }

    const messages = await Chat.find({
      matchId,
      isBlocked: false,
    })
      .populate("userId", "name")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return res.status(200).json({
      matchId,
      totalMessages: messages.length,
      messages: messages.reverse(),
    });
  } catch (error) {
    next(error);
  }
};
