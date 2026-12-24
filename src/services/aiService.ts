import ai from "../config/ai.js";

export const testGemini = async (): Promise<string> => {
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
    contents: "Reply with: Krikbuzz AI connected successfully!",
  });

  return response.text || "No response received from Gemini";
};