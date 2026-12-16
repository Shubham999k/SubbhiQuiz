/**
 * Formats seconds into MM:SS string (e.g., 65 -> "01:05").
 */
export const formatTime = (secs) => {
  const safeSecs = Math.max(0, Number(secs) || 0);
  const mins = Math.floor(safeSecs / 60);
  const rem = safeSecs % 60;
  return `${mins < 10 ? "0" : ""}${mins}:${rem < 10 ? "0" : ""}${rem}`;
};
