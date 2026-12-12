/**
 * Calculates speed-based dynamic score for a single question.
 * Formula: Score = round(100 * (1 - Time Taken / Total Time))
 *
 * @param {boolean} isCorrect - Whether the selected answer is correct.
 * @param {number} timeTaken - Elapsed seconds before selecting an answer.
 * @param {number} totalTime - Maximum allowed seconds for the question.
 * @returns {number} Integer score between 0 and 100.
 */
export const calculateSpeedScore = (isCorrect, timeTaken, totalTime) => {
  if (!isCorrect) return 0;
  if (!totalTime || totalTime <= 0) return 100;

  const clampedTime = Math.max(0, Math.min(Number(timeTaken) || 0, totalTime));
  const rawScore = 100 * (1 - clampedTime / totalTime);
  return Math.max(0, Math.min(100, Math.round(rawScore)));
};
