import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import compression from "compression";
import connectDB from "./config/db.js";
import { getSafeErrorMessage } from "./utils/safeError.js";

// Load env vars
dotenv.config();

// Connect to database (will log error if MONGODB_URI is not set, but won't crash)
connectDB();

const app = express();
app.disable("x-powered-by");

// Security headers
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

// Lightweight in-memory rate limiter for auth endpoints (brute-force protection)
const authRateMap = new Map();
const authRateLimiter = (req, res, next) => {
  const ip = req.ip || req.socket?.remoteAddress || "unknown";
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const maxAttempts = 30;
  const entry = authRateMap.get(ip);
  if (!entry || now - entry.start > windowMs) {
    authRateMap.set(ip, { start: now, count: 1 });
    return next();
  }
  entry.count += 1;
  if (entry.count > maxAttempts) {
    return res.status(429).json({ message: "Too many requests. Please try again later." });
  }
  next();
};

// Middleware
// gzip-compresses all responses — reduces JSON payload transfer size by 70-80%
app.use(compression());
app.use(cors({
  origin: process.env.CLIENT_URL || "*"
}));
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true, limit: "5mb" }));

// Disable caching for all API responses to prevent data leakage between accounts
// when users log in and out on the same browser.
app.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  next();
});
import authRoutes from "./routes/authRoutes.js";
import quizRoutes from "./routes/quizRoutes.js";
import historyRoutes from "./routes/historyRoutes.js";
import leaderboardRoutes from "./routes/leaderboardRoutes.js";
import activityRoutes from "./routes/activityRoutes.js";

// Routes
app.use("/api/auth", authRateLimiter, authRoutes);
app.use("/api/quiz", quizRoutes);
app.use("/api/history", historyRoutes);
app.use("/api/leaderboard", leaderboardRoutes);
app.use("/api/activity", activityRoutes);

app.get("/api/health", (req, res) => {
  res.json({ status: "API is running" });
});

// Global error handler — never leak stack traces or raw DB errors
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res.status(err.status || 500).json({ message: getSafeErrorMessage(err) });
});

export default app;
