/**
 * Sanitizes internal/database errors so raw Mongoose/MongoDB messages
 * (e.g. "Operation `users.findOne()` buffering timed out after 10000ms")
 * are never exposed to the client.
 */
export const getSafeErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
  const msg = error?.message || "";
  if (
    /buffering timed out|ECONNREFUSED|ETIMEDOUT|ENOTFOUND|Mongo|Mongoose|findOne|findById|CastError|Topology|ServerSelectionError/i.test(
      msg
    )
  ) {
    return "Service temporarily unavailable. Please try again in a moment.";
  }
  return msg || fallback;
};
