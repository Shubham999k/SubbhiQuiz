import jwt from "jsonwebtoken";
import { calculateSpeedScore } from "../../utils/scoring.js";
import { computeRankedLeaderboard, ensureSession } from "../sessionStore.js";

/**
 * Registers classroom session join, state broadcast, student event,
 * status check, and teacher recovery socket handlers.
 */
export function registerSessionHandlers(io, socket) {
  socket.on("join_session", (data) => {
    const sessionCode = typeof data === "string" ? data : data?.sessionCode;
    const token = typeof data === "object" ? data?.token : null;
    if (!sessionCode) return;

    try {
      if (!token) throw new Error("No token provided");
      const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret");
      if (decoded.role === "student" && decoded.sessionCode !== sessionCode) {
        throw new Error("Student token does not match sessionCode");
      }
      if (decoded.role !== "student") {
        decoded.role = "teacher";
      }
      socket.user = decoded;
    } catch {
      socket.emit("error", { message: "Unauthorized to join this room" });
      return;
    }

    socket.join(sessionCode);
    socket.data.sessionCode = sessionCode;

    const session = ensureSession(sessionCode);
    if (session.latestState) {
      socket.emit("state_update", session.latestState);
    }

    console.log(`User ${socket.id} joined session ${sessionCode} as ${socket.user.role || "teacher"}`);
  });

  socket.on("broadcast_state", ({ sessionCode, state }) => {
    if (socket.user?.role === "student") return;
    const session = ensureSession(sessionCode);
    session.latestState = state;
    if (state?.wildcardEnabled !== undefined) {
      session.wildcardEnabled = !!state.wildcardEnabled;
    }
    socket.to(sessionCode).emit("state_update", state);
  });

  socket.on("student_event", ({ sessionCode, event }) => {
    if (socket.data?.sessionCode !== sessionCode && socket.user?.role !== "teacher") return;

    const session = ensureSession(sessionCode);
    const roll = event?.payload?.roll;

    if (roll) {
      if (session.rejectedWildcards.has(roll)) return;
      if (session.quizIntegrity[roll]?.locked) return;

      if (event.type === "STUDENT_JOIN") {
        session.activeStudentsMap[roll] = event.payload;
        if (!session.liveLeaderboard) session.liveLeaderboard = {};
        if (!session.liveLeaderboard[roll]) {
          session.liveLeaderboard[roll] = {
            roll,
            name: event.payload.name || `Student ${roll}`,
            avatar: event.payload.avatar || "",
            score: 0,
            attempted: 0,
            correctCount: 0,
            totalResponseTime: 0,
            avgResponseTime: 0,
            rank: Object.keys(session.liveLeaderboard).length + 1,
            prevRank: Object.keys(session.liveLeaderboard).length + 1,
            movement: "same",
            answeredCurrent: false,
          };
        }
        io.to(sessionCode).emit("live_leaderboard_update", {
          leaderboard: computeRankedLeaderboard(session),
        });
      }

      if (event.type === "STUDENT_ANSWER") {
        if (!session.liveLeaderboard) session.liveLeaderboard = {};
        if (!session.answeredQuestions) session.answeredQuestions = {};
        if (!session.answeredQuestions[roll]) session.answeredQuestions[roll] = new Set();

        const qKey = String(event.payload.questionId ?? event.payload.questionIndex ?? "");
        if (qKey && !session.answeredQuestions[roll].has(qKey)) {
          session.answeredQuestions[roll].add(qKey);

          const entry = session.liveLeaderboard[roll] || {
            roll,
            name: event.payload.name || session.activeStudentsMap[roll]?.name || `Student ${roll}`,
            avatar: event.payload.avatar || session.activeStudentsMap[roll]?.avatar || "",
            score: 0,
            attempted: 0,
            correctCount: 0,
            totalResponseTime: 0,
            avgResponseTime: 0,
            rank: 1,
            prevRank: 1,
            movement: "same",
            answeredCurrent: false,
          };

          const totalTime = Number(event.payload.totalTime) || 30;
          const timeRemaining = Number(event.payload.timeRemaining ?? 0);
          const timeTaken = Math.max(0, Math.min(totalTime, totalTime - timeRemaining));
          const isCorrect = Boolean(event.payload.isCorrect);
          const points = calculateSpeedScore(isCorrect, timeTaken, totalTime);

          entry.attempted += 1;
          if (isCorrect) entry.correctCount += 1;
          entry.score += points;
          entry.totalResponseTime += timeTaken;
          entry.avgResponseTime = Number((entry.totalResponseTime / entry.attempted).toFixed(1));
          entry.answeredCurrent = true;

          session.liveLeaderboard[roll] = entry;

          io.to(sessionCode).emit("live_leaderboard_update", {
            leaderboard: computeRankedLeaderboard(session),
          });
        }
      }
    }

    socket.to(sessionCode).emit("student_event", event);
  });

  socket.on("check_student_status", ({ sessionCode, roll }, callback) => {
    if (typeof callback !== "function") return;
    if (socket.data?.sessionCode !== sessionCode && socket.user?.role !== "teacher") {
      callback({ success: false, reason: "Unauthorized" });
      return;
    }
    if (!sessionCode || !roll) {
      callback({ success: false });
      return;
    }
    const session = ensureSession(sessionCode);
    const integrity = session.quizIntegrity[roll];

    callback({
      success: true,
      locked: integrity ? integrity.locked : false,
      violationCount: integrity ? integrity.violationCount : 0,
      wildcardEnabled: session.wildcardEnabled,
      rejected: session.rejectedWildcards.has(roll),
    });
  });

  socket.on("teacher_register", ({ sessionCode }) => {
    if (socket.user?.role !== "teacher") return;
    if (!sessionCode) return;
    const session = ensureSession(sessionCode);
    session.teacherSocketId = socket.id;

    session.wildcardRequests.forEach((request) => {
      socket.emit("teacher_wildcard_request", { sessionCode, request });
    });

    const students = Object.values(session.activeStudentsMap);
    if (students.length > 0) {
      socket.emit("teacher_recover_students", { students });
    }

    if (session.quizSnapshot) {
      socket.emit("teacher_recover_session", {
        snapshot: session.quizSnapshot,
        wildcardEnabled: session.wildcardEnabled,
      });
    }

    Object.entries(session.quizIntegrity).forEach(([roll, data]) => {
      if (data.locked || data.violationCount > 0) {
        socket.emit("student_violation_update", {
          roll,
          violationCount: data.violationCount,
          locked: data.locked,
          latestViolation: data.violations[data.violations.length - 1],
        });
      }
    });

    console.log(`Teacher registered for session ${sessionCode}: ${socket.id}`);
  });

  socket.on("teacher_state_snapshot", ({ sessionCode, snapshot }) => {
    if (socket.user?.role !== "teacher") return;
    if (!sessionCode || !snapshot) return;
    const session = ensureSession(sessionCode);
    session.quizSnapshot = snapshot;
  });
}
