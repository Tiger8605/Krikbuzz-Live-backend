import ai from "../config/ai.js";

interface CommentaryInput {
  matchId: string;
  batter: string;
  bowler: string;
  runs: number;
  wickets: number;
  extras: number;
  commentary?: string;
}

const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const generateCommentary = async (
  ball: CommentaryInput
): Promise<string> => {
  const prompt = `
You are a professional cricket commentator.

Generate one exciting cricket commentary sentence.

Batter: ${ball.batter}
Bowler: ${ball.bowler}
Runs: ${ball.runs}
Wickets: ${ball.wickets}
Extras: ${ball.extras}
Event details: ${ball.commentary || "None"}

Rules:
- Maximum 30 words.
- Be natural and engaging.
- Do not invent statistics.
- Return only the commentary sentence.
`;

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL!,
        contents: prompt,
      });

      return response.text?.trim() ||
        "An interesting delivery in the match!";
    } catch (error: any) {
      console.error(
        `Gemini attempt ${attempt} failed:`,
        error.message || error
      );

        // Do not retry when the free-tier quota is exhausted
  if (error.status === 429) {
    throw error;
  }

      if (attempt === 3) {
        throw error;
      }

      // Retry after 2 seconds, then 4 seconds
      await delay(2000 * attempt);
    }
  }

  throw new Error("Unable to generate AI commentary");
};