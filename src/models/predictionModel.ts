
import mongoose, { Schema, Document } from "mongoose";

export interface IPrediction extends Document {
  userId: mongoose.Types.ObjectId;
  matchId: string;
  targetSeq: number;
  predictedRuns: number;
  predictedWicket: boolean;
  points: number;
  isScored: boolean;
}

const predictionSchema = new Schema<IPrediction>(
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

    targetSeq: {
      type: Number,
      required: true,
    },

    predictedRuns: {
      type: Number,
      required: true,
      min: 0,
      max: 6,
    },

    predictedWicket: {
      type: Boolean,
      default: false,
    },

    points: {
      type: Number,
      default: 0,
    },

    isScored: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// A user can make only one prediction for a particular ball.
predictionSchema.index(
  { userId: 1, matchId: 1, targetSeq: 1 },
  { unique: true }
);

const Prediction = mongoose.model<IPrediction>(
  "Prediction",
  predictionSchema
);

export default Prediction;
