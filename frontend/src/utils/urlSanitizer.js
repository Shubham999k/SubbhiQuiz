/**
 * Sanitizes a classroom session code to alphanumeric, underscore, and hyphen characters.
 * @param {string} rawCode
 * @returns {string}
 */
export function sanitizeSessionCode(rawCode) {
  if (typeof rawCode !== "string") return "";
  return rawCode.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32);
}

/**
 * Validates and extracts a safe session code from a scanned QR string or URL.
 * Rejects non-HTTP(S) protocols (e.g. javascript:, data:) and unsafe characters.
 * @param {string} rawInput
 * @returns {string}
 */
export function extractSafeSessionFromUrl(rawInput) {
  const raw = typeof rawInput === "string" ? rawInput.trim() : "";
  if (!raw) return "";

  if (/^[A-Za-z0-9]{6}$/.test(raw)) {
    return raw.toUpperCase();
  }

  try {
    const urlObj = new URL(raw);
    if (urlObj.protocol !== "http:" && urlObj.protocol !== "https:") {
      return "";
    }
    const sessionParam = urlObj.searchParams.get("session");
    return sanitizeSessionCode(sessionParam || "").toUpperCase();
  } catch {
    const sessionMatch = raw.match(/[?&]session=([A-Za-z0-9_-]+)/i);
    return sessionMatch?.[1] ? sanitizeSessionCode(sessionMatch[1]).toUpperCase() : "";
  }
}

/**
 * Builds a safe classroom student join URL for QR codes and sharing.
 * @param {string} sessionCode
 * @returns {string}
 */
export function buildSafeJoinUrl(sessionCode) {
  const safeCode = encodeURIComponent(sanitizeSessionCode(sessionCode));
  const isLocal =
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  const host =
    import.meta.env.DEV && isLocal && typeof __LOCAL_IP__ !== "undefined"
      ? __LOCAL_IP__
      : window.location.hostname;

  return import.meta.env.DEV
    ? `${window.location.protocol}//${host}:${window.location.port}/student/join?session=${safeCode}`
    : `${window.location.origin}/student/join?session=${safeCode}`;
}
