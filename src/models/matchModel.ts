
import mongoose from "mongoose";

const matchSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    teamA: {
      name: {
        type: String,
        required: true,
      },
      shortName: {
        type: String,
        required: true,
      },
    },

    teamB: {
      name: {
        type: String,
        required: true,
      },
      shortName: {
        type: String,
        required: true,
      },
    },

    venue: {
      type: String,
      required: true,
    },

    status: {
      type: String,
      enum: ["upcoming", "live", "completed"],
      default: "upcoming",
    },

    currentInnings: {
      type: Number,
      default: 1,
    },

    score: {
      runs: {
        type: Number,
        default: 0,
      },
      wickets: {
        type: Number,
        default: 0,
      },
      overs: {
        type: String,
        default: "0.0",
      },
    },

    currentSeq: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

const Match = mongoose.model("Match", matchSchema);

export default Match;
