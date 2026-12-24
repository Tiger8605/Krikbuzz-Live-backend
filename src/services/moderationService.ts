interface ModerationResult {
  isAllowed: boolean;
  reason: string;
}

const blockedWords = [
  "abuse",
  "idiot",
  "stupid",
  "hate speech",
];

export const moderateMessage = (
  message: string
): ModerationResult => {
  const normalizedMessage = message.toLowerCase();

  const containsBlockedWord = blockedWords.some((word) =>
    normalizedMessage.includes(word)
  );

  if (containsBlockedWord) {
    return {
      isAllowed: false,
      reason: "Message contains inappropriate language",
    };
  }

  return {
    isAllowed: true,
    reason: "Message approved",
  };
};