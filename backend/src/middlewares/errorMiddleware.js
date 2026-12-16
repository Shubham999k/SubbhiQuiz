import { getSafeErrorMessage } from "../utils/safeError.js";

/**
 * Global Express error-handling middleware.
 * Logs full error details server-side while returning sanitized messages to clients.
 */
export const errorHandler = (err, req, res, next) => {
  console.error("Unhandled error:", err);
  if (res.headersSent) {
    return next(err);
  }
  res.status(err.status || 500).json({ message: getSafeErrorMessage(err) });
};
