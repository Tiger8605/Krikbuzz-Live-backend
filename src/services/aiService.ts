
import ai from "../config/ai.js";
import Match from "../models/matchModel.js";
import Ball from "../models/ballModel.js";

// Test Gemini connection
export const testGemini = async (): Promise<string> => {
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
    contents: "Reply with: Krikbuzz AI connected successfully!",
  });

  return response.text || "No response received from Gemini";
};

// Ask a question using actual match data
export const askMatchQuestion = async (
  matchId: string,
  question: string
): Promise<string> => {
  // Fetch match information
  const match = await Match.findOne({ matchId });

  if (!match) {
    throw new Error("Match not found");
  }

  // Fetch the latest 30 deliveries
  const balls = await Ball.find({ matchId })
    .sort({ seq: -1 })
    .limit(30)
    .lean();

  // Restore chronological order
  balls.reverse();

  const matchContext = {
    matchId: match.matchId,
    teamA: match.teamA,
    teamB: match.teamB,
    venue: match.venue,
    status: match.status,
    currentInnings: match.currentInnings,
    score: match.score,
    currentSeq: match.currentSeq,
    recentBalls: balls.map((ball) => ({
      seq: ball.seq,
      over: ball.over,
      ball: ball.ball,
      batter: ball.batter,
      bowler: ball.bowler,
      runs: ball.runs,
      extras: ball.extras,
      wickets: ball.wickets,
      commentary: ball.commentary,
    })),
  };

  const prompt = `
You are KrikBuzz AI, a cricket match assistant.

Answer the user's question using ONLY the match information below.

Rules:
1. Do not invent scores, players, wickets, or match events.
2. If the information is unavailable, clearly say so.
3. Distinguish between the latest deliveries and the complete match.
4. Give short, clear and understandable answers.
5. Do not assume information that is not provided.

MATCH DATA:
${JSON.stringify(matchContext, null, 2)}

USER QUESTION:
${question}
`;

  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
    contents: prompt,
  });

  return response.text || "Sorry, I could not generate an answer.";
};
