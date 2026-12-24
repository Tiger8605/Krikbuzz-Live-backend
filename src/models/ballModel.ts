
import mongoose from "mongoose";

const ballSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      index: true,
    },

    seq: {
      type: Number,
      required: true,
    },

    innings: {
      type: Number,
      required: true,
    },

    over: {
      type: Number,
      required: true,
    },

    ball: {
      type: Number,
      required: true,
    },

    batter: {
      type: String,
      required: true,
    },

    bowler: {
      type: String,
      required: true,
    },

    runs: {
      type: Number,
      required: true,
      default: 0,
    },

    extras: {
      type: Number,
      default: 0,
    },

    wickets: {
      type: Number,
      default: 0,
    },

    commentary: {
      type: String,
      default: "",
    },

        aiCommentary: {
      type: String,
      default: "",
    },

    eventType: {
      type: String,
      enum: [
        "normal",
        "four",
        "six",
        "wide",
        "no-ball",
        "wicket",
      ],
      default: "normal",
    },

    isLegalDelivery: {
  type: Boolean,
  default: true,
},

  },
  {
    timestamps: true,
  }
);

// Every sequence number must be unique within a match.
ballSchema.index(
  { matchId: 1, seq: 1 },
  { unique: true }
);

const Ball = mongoose.model("Ball", ballSchema);

export default Ball;
