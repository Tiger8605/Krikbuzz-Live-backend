
import mongoose, { Schema, Document } from "mongoose";

export interface IChat extends Document {
  userId: mongoose.Types.ObjectId;
  matchId: string;
  message: string;
  isModerated: boolean;
  isBlocked: boolean;
  moderationReason?: string;
}

const chatSchema = new Schema<IChat>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    matchId: {
      type: String,
      required: true,
      index: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    isModerated: {
      type: Boolean,
      default: false,
    },

    isBlocked: {
      type: Boolean,
      default: false,
    },

    moderationReason: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Retrieve messages in chronological order.
chatSchema.index({ matchId: 1, createdAt: -1 });

const Chat = mongoose.model<IChat>("Chat", chatSchema);

export default Chat;
