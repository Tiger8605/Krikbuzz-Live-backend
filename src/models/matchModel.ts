
import mongoose from "mongoose";

const inningsScoreSchema = new mongoose.Schema(
  {
    innings: {
      type: Number,
      required: true,
    },

    battingTeam: {
      type: String,
      enum: ["teamA", "teamB"],
      required: true,
    },

    runs: {
      type: Number,
      default: 0,
    },

    wickets: {
      type: Number,
      default: 0,
    },

    legalBalls: {
      type: Number,
      default: 0,
    },

    overs: {
      type: String,
      default: "0.0",
    },

    completed: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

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

    format: {
      type: String,
      enum: ["T20"],
      default: "T20",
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

    battingTeam: {
      type: String,
      enum: ["teamA", "teamB"],
      default: "teamA",
    },

    target: {
      type: Number,
      default: null,
    },

    inningsScores: {
      type: [inningsScoreSchema],
      default: [],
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

    winner: {
      type: String,
      default: null,
    },

    result: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

const Match = mongoose.model("Match", matchSchema);

export default Match;
