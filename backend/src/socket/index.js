// In-memory store for classroom sessions
// Structure: {
//   [sessionCode]: {
//     resultsReleased, releasedAt, students, leaderboard, totalQuestions,  // EXISTING
//     summaryReleased,      // NEW — separate from leaderboard release
//     wildcardEnabled,      // NEW — teacher toggle
//     wildcardRequests,     // NEW — pending wildcard requests
//     teacherSocketId,      // NEW — to send targeted events to teacher
//     quizIntegrity,        // NEW — { [roll]: { violations: [], violationCount: 0, locked: false } }
//     studentLifelines,     // NEW — { [roll]: { remaining: 2, usedOnQuestions: [] } }
//     quizSnapshot,         // NEW — current state snapshot for wildcard joins (set by teacher)
//     studentSummaryData,   // NEW — full summary data (set at release_results time)
//   }
import jwt from "jsonwebtoken";
import { calculateSpeedScore } from "../utils/scoring.js";

function computeRankedLeaderboard(session) {
  const entries = Object.values(session.liveLeaderboard || {});
  entries.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (a.avgResponseTime || 0) - (b.avgResponseTime || 0);
  });

  return entries.map((entry, idx) => {
    const newRank = idx + 1;
    const prevRank = entry.rank || newRank;
    let movement = "same";
    if (newRank < prevRank) movement = "up";
    else if (newRank > prevRank) movement = "down";

    entry.prevRank = prevRank;
    entry.rank = newRank;
    entry.movement = movement;
    return { ...entry };
  });
}

const activeSessions = {};

export const getActiveSession = (sessionCode) => activeSessions[sessionCode];

export function resolveCorrectOption(question) {
  const answer = question?.correctAnswer ?? question?.correctOption;
  const options = question?.options;
  if (typeof answer === "string" && options?.includes(answer)) {
    return answer;
  }
  const answerIndex =
    typeof answer === "number"
      ? answer
      : typeof answer === "string" && /^\d+$/.test(answer)
        ? Number(answer)
        : -1;
  if (Number.isInteger(answerIndex) && answerIndex >= 0) {
    return Array.isArray(options) ? options[answerIndex] ?? null : null;
  }
  return typeof answer === "string" && answer.length > 0 ? answer : null;
}

// Helper: ensure session exists in memory
function ensureSession(sessionCode) {
  if (!activeSessions[sessionCode]) {
    activeSessions[sessionCode] = {
      // existing fields
      resultsReleased: false,
      releasedAt: null,
      students: {},
      leaderboard: [],
      totalQuestions: 0,
      // new fields
      summaryReleased: false,
      wildcardEnabled: false,
      wildcardRequests: [],
      teacherSocketId: null,
      quizIntegrity: {},
      studentLifelines: {},
      quizSnapshot: null,
      studentSummaryData: null,
      latestState: null, // NEW: Cache latest state for reconnections
      rejectedWildcards: new Set(),
      activeStudentsMap: {},
    };
  }
  return activeSessions[sessionCode];
}

// Helper: initialize per-student integrity record
function ensureIntegrity(session, roll) {
  if (!session.quizIntegrity[roll]) {
    session.quizIntegrity[roll] = {
      violations: [],
      violationCount: 0,
      locked: false,
    };
  }
  return session.quizIntegrity[roll];
}

// Helper: initialize per-student lifelines
function ensureLifelines(session, roll) {
  if (!session.studentLifelines[roll]) {
    session.studentLifelines[roll] = {
      remaining: 2,
      usedOnQuestions: [],
    };
  }
  return session.studentLifelines[roll];
}

export const setupSocket = (io) => {
  io.on("connection", (socket) => {
    console.log("A user connected:", socket.id);
    
    // Emit current server version to client
    socket.emit("app_version", process.env.APP_VERSION || "1.0.0");

    // ─────────────────────────────────────────────────────────────
    // EXISTING: Students/projector join a session room
    // ─────────────────────────────────────────────────────────────
    socket.on("join_session", (data) => {
      const sessionCode = typeof data === "string" ? data : data.sessionCode;
      const token = typeof data === "object" ? data.token : null;
      if (!sessionCode) return;
      
      // Verify authorization
      try {
        if (!token) throw new Error("No token provided");
        const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret");
        if (decoded.role === "student" && decoded.sessionCode !== sessionCode) {
          throw new Error("Student token does not match sessionCode");
        }
        if (decoded.role !== "student") {
          decoded.role = "teacher";
        }
        socket.user = decoded; // Cache user context on socket
      } catch (err) {
        socket.emit("error", { message: "Unauthorized to join this room" });
        return; // Deny join
      }

      socket.join(sessionCode);
      socket.data.sessionCode = sessionCode; // Track room for later events
      
      // If a student refreshes, instantly send them the latest state
      const session = ensureSession(sessionCode);
      if (session.latestState) {
        socket.emit("state_update", session.latestState);
      }
      
      console.log(`User ${socket.id} joined session ${sessionCode} as ${socket.user.role || 'teacher'}`);
    });

    // EXISTING: Teacher broadcasts full state to everyone in room
    socket.on("broadcast_state", ({ sessionCode, state }) => {
      if (socket.user?.role === "student") return; // Students cannot broadcast state
      const session = ensureSession(sessionCode);
      session.latestState = state; // Cache it
      if (state?.wildcardEnabled !== undefined) {
        session.wildcardEnabled = !!state.wildcardEnabled;
      }
      socket.to(sessionCode).emit("state_update", state);
    });

    // EXISTING: Students send events like STUDENT_JOIN or STUDENT_ANSWER
    socket.on("student_event", ({ sessionCode, event }) => {
      if (socket.data?.sessionCode !== sessionCode && socket.user?.role !== "teacher") return; // Verify boundary
      
      const session = ensureSession(sessionCode);
      const roll = event?.payload?.roll;

      if (roll) {
        // Enforce locked/rejected status
        if (session.rejectedWildcards.has(roll)) return; // Block rejected
        if (session.quizIntegrity[roll]?.locked) return; // Block locked
        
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

    // ─────────────────────────────────────────────────────────────
    // NEW: Student checks their current locked/rejected status on reconnect
    // ─────────────────────────────────────────────────────────────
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

    // ─────────────────────────────────────────────────────────────
    // NEW: Teacher registers as teacher for this session (to receive targeted events)
    // ─────────────────────────────────────────────────────────────
    socket.on("teacher_register", ({ sessionCode }) => {
      if (socket.user?.role !== "teacher") return;
      if (!sessionCode) return;
      const session = ensureSession(sessionCode);
      session.teacherSocketId = socket.id;

      // Resend pending wildcard requests to reconnecting teacher
      session.wildcardRequests.forEach((request) => {
        socket.emit("teacher_wildcard_request", { sessionCode, request });
      });

      // Send active students to recover joined list if teacher refreshed
      const students = Object.values(session.activeStudentsMap);
      if (students.length > 0) {
        socket.emit("teacher_recover_students", { students });
      }

      // Resend snapshot to reconnecting teacher
      if (session.quizSnapshot) {
        socket.emit("teacher_recover_session", {
          snapshot: session.quizSnapshot,
          wildcardEnabled: session.wildcardEnabled,
        });
      }

      // Resend violations for locked students
      Object.entries(session.quizIntegrity).forEach(([roll, data]) => {
         if (data.locked || data.violationCount > 0) {
           socket.emit("student_violation_update", {
             roll,
             violationCount: data.violationCount,
             locked: data.locked,
             latestViolation: data.violations[data.violations.length - 1]
           });
         }
      });

      console.log(`Teacher registered for session ${sessionCode}: ${socket.id}`);
    });

    // ─────────────────────────────────────────────────────────────
    // NEW: Teacher saves quiz snapshot so wildcard students can join mid-quiz
    // Payload: { sessionCode, snapshot: { questions, currentQuestionIndex, timeRemaining, quizStarted, currentQuiz } }
    // ─────────────────────────────────────────────────────────────
    socket.on("teacher_state_snapshot", ({ sessionCode, snapshot }) => {
      if (socket.user?.role !== "teacher") return;
      if (!sessionCode || !snapshot) return;
      const session = ensureSession(sessionCode);
      session.quizSnapshot = snapshot;
    });

    // ─────────────────────────────────────────────────────────────
    // NEW: Teacher toggles wildcard entry
    // Payload: { sessionCode, enabled: boolean }
    // ─────────────────────────────────────────────────────────────
    socket.on("teacher_set_wildcard", ({ sessionCode, enabled }) => {
      if (socket.user?.role !== "teacher") return;
      if (!sessionCode) return;
      const session = ensureSession(sessionCode);
      session.wildcardEnabled = !!enabled;
      if (session.latestState) {
        session.latestState.wildcardEnabled = session.wildcardEnabled;
      }
      io.to(sessionCode).emit("wildcard_status_update", { enabled: session.wildcardEnabled });
      if (session.latestState) {
        io.to(sessionCode).emit("state_update", session.latestState);
      }
      console.log(`Wildcard entry ${enabled ? "enabled" : "disabled"} for session ${sessionCode}`);
    });

    // ─────────────────────────────────────────────────────────────
    // NEW: Student requests wildcard entry
    // Payload: { sessionCode, name, roll, batch }
    // ─────────────────────────────────────────────────────────────
    socket.on("wildcard_request", ({ sessionCode, name, roll, batch }) => {
      console.log(`Received wildcard_request from ${roll} for ${sessionCode}. socket.data.sessionCode:`, socket.data?.sessionCode);
      // Removed strict sessionCode check to prevent race conditions during join
      if (!sessionCode || !roll) return;
      const session = ensureSession(sessionCode);

      const isWildcardEnabled = session.wildcardEnabled || !!session.latestState?.wildcardEnabled;
      if (!isWildcardEnabled) {
        socket.emit("student_wildcard_rejected", { reason: "Wildcard entry is not enabled." });
        return;
      }

      // Allow previously rejected/removed students to plead again when wildcard is enabled
      session.rejectedWildcards.delete(roll);

      // Prevent duplicate requests
      const existing = session.wildcardRequests.find((r) => r.roll === roll);
      if (existing) {
        socket.emit("student_wildcard_pending", { message: "Your request is already pending." });
        return;
      }

      const request = {
        socketId: socket.id,
        name,
        roll,
        batch: batch || "",
        requestedAt: new Date(),
      };
      session.wildcardRequests.push(request);

      // Notify teacher
      io.to(sessionCode).emit("teacher_wildcard_request", {
        sessionCode,
        request,
      });

      console.log(`Wildcard request from ${roll} for session ${sessionCode}`);
    });

    // ─────────────────────────────────────────────────────────────
    // NEW: Teacher approves a wildcard request
    // Payload: { sessionCode, roll }
    // ─────────────────────────────────────────────────────────────
    socket.on("teacher_approve_wildcard", ({ sessionCode, roll }) => {
      if (socket.user?.role !== "teacher") return;
      if (!sessionCode || !roll) return;
      const session = ensureSession(sessionCode);

      const reqIdx = session.wildcardRequests.findIndex((r) => r.roll === roll);
      if (reqIdx !== -1) {
        session.wildcardRequests.splice(reqIdx, 1);
      }

      // Initialize lifelines for this student
      ensureLifelines(session, roll);
      
      // RESET integrity (unlock them) on wildcard approval!
      session.quizIntegrity[roll] = {
        violations: [],
        violationCount: 0,
        locked: false,
      };
      session.rejectedWildcards.delete(roll);

      // Send approval + current quiz snapshot to the student room with their roll
      io.to(sessionCode).emit("student_wildcard_approved", {
        roll,
        snapshot: session.quizSnapshot,
      });

      io.to(sessionCode).emit("student_violation_update", {
        roll,
        violationCount: 0,
        locked: false,
        latestViolation: {
          eventType: "wildcard_approved",
          timestamp: new Date(),
        },
      });

      console.log(`Wildcard approved for ${roll} in session ${sessionCode}`);
    });

    // ─────────────────────────────────────────────────────────────
    // NEW: Teacher rejects a wildcard request
    // Payload: { sessionCode, roll }
    // ─────────────────────────────────────────────────────────────
    socket.on("teacher_reject_wildcard", ({ sessionCode, roll }) => {
      if (socket.user?.role !== "teacher") return;
      if (!sessionCode || !roll) return;
      const session = ensureSession(sessionCode);

      const reqIdx = session.wildcardRequests.findIndex((r) => r.roll === roll);
      if (reqIdx !== -1) {
        session.wildcardRequests.splice(reqIdx, 1);
      }

      session.rejectedWildcards.add(roll);

      io.to(sessionCode).emit("student_wildcard_rejected", {
        roll,
        reason: "Your wildcard request was rejected by the teacher.",
      });

      console.log(`Wildcard rejected for ${roll} in session ${sessionCode}`);
    });

    // ─────────────────────────────────────────────────────────────
    // NEW: Teacher forcefully locks a student
    // Payload: { sessionCode, roll }
    // ─────────────────────────────────────────────────────────────
    socket.on("teacher_lock_student", ({ sessionCode, roll }) => {
      if (socket.user?.role !== "teacher") return;
      if (!sessionCode || !roll) return;
      const session = ensureSession(sessionCode);
      const integrity = ensureIntegrity(session, roll);

      integrity.locked = true;
      integrity.violationCount = Math.max(integrity.violationCount, 3);

      io.to(sessionCode).emit("student_violation_update", {
        roll,
        violationCount: integrity.violationCount,
        locked: true,
        latestViolation: {
          eventType: "teacher_forced_lock",
          timestamp: new Date(),
        },
      });

      console.log(`Teacher forcefully locked ${roll} in session ${sessionCode}`);
    });

    // NEW: Teacher forcefully unlocks a student
    socket.on("teacher_unlock_student", ({ sessionCode, roll }) => {
      if (socket.user?.role !== "teacher") return;
      if (!sessionCode || !roll) return;
      const session = ensureSession(sessionCode);
      const integrity = ensureIntegrity(session, roll);

      integrity.locked = false;
      integrity.violationCount = 0; // Reset violations on unlock
      session.rejectedWildcards.delete(roll);

      io.to(sessionCode).emit("student_violation_update", {
        roll,
        violationCount: 0,
        locked: false,
        latestViolation: {
          eventType: "teacher_forced_unlock",
          timestamp: new Date(),
        },
      });

      console.log(`Teacher forcefully unlocked ${roll} in session ${sessionCode}`);
    });
    // ─────────────────────────────────────────────────────────────
    // NEW: Student reports a focus/integrity violation
    // Payload: { sessionCode, roll, eventType, questionIndex, metadata }
    // ─────────────────────────────────────────────────────────────
    socket.on("student_focus_violation", ({ sessionCode, roll, eventType, questionIndex, metadata }) => {
      if (socket.data?.sessionCode !== sessionCode) return;
      if (!sessionCode || !roll || !eventType) return;
      const session = ensureSession(sessionCode);
      const integrity = ensureIntegrity(session, roll);

      const violation = {
        eventType,
        questionIndex: questionIndex ?? null,
        metadata: metadata ?? {},
        timestamp: new Date(),
      };
      integrity.violations.push(violation);
      integrity.violationCount = integrity.violations.length;

      // Lock student after 3 violations (configurable threshold)
      const MAX_VIOLATIONS = 3;
      if (integrity.violationCount >= MAX_VIOLATIONS && !integrity.locked) {
        integrity.locked = true;
      }

      // Notify teacher (using room to ensure delivery even if teacher reconnects and socketId changes)
      io.to(sessionCode).emit("student_violation_update", {
        roll,
        violationCount: integrity.violationCount,
        locked: integrity.locked,
        latestViolation: violation,
      });

      // Confirm to student (inform if locked)
      socket.emit("violation_recorded", {
        violationCount: integrity.violationCount,
        locked: integrity.locked,
        maxViolations: MAX_VIOLATIONS,
      });
    });

    // ─────────────────────────────────────────────────────────────
    // NEW: Student requests a lifeline
    // Payload: { sessionCode, roll, questionId, questionIndex }
    // Callback: { success, hintOption, remaining, reason? }
    // ─────────────────────────────────────────────────────────────
    socket.on("lifeline_request", ({ sessionCode, roll, questionId, questionIndex }, callback) => {
      if (typeof callback !== "function") return;
      if (socket.data?.sessionCode !== sessionCode) {
        callback({ success: false, reason: "Unauthorized" });
        return;
      }
      if (!sessionCode || !roll) {
        callback({ success: false, reason: "Invalid request." });
        return;
      }

      const session = ensureSession(sessionCode);
      const lifelines = ensureLifelines(session, roll);

      if (lifelines.remaining <= 0) {
        callback({ success: false, reason: "No lifelines remaining." });
        return;
      }

      // Prevent using a lifeline on the same question twice
      if (lifelines.usedOnQuestions.includes(questionIndex)) {
        callback({ success: false, reason: "Lifeline already used on this question." });
        return;
      }

      // Get correct answer from quiz snapshot
      const snapshot = session.quizSnapshot;
      if (!snapshot || !snapshot.questions) {
        callback({ success: false, reason: "Quiz data not available." });
        return;
      }

      const question = snapshot.questions[questionIndex];
      if (!question) {
        callback({ success: false, reason: "Question not found." });
        return;
      }
      const correctHint = resolveCorrectOption(question);
      if (correctHint === null) {
        callback({ success: false, reason: "Correct answer missing." });
        return;
      }

      // Consume lifeline
      lifelines.remaining -= 1;
      lifelines.usedOnQuestions.push(questionIndex);

      console.log(`Lifeline used by ${roll} on q${questionIndex} in session ${sessionCode}. Remaining: ${lifelines.remaining}`);

      callback({
        success: true,
        hintOption: correctHint,
        remaining: lifelines.remaining,
      });
    });

    // ─────────────────────────────────────────────────────────────
    // NEW: Student checks their current lifeline status (for reconnect)
    // Payload: { sessionCode, roll }
    // Callback: { remaining }
    // ─────────────────────────────────────────────────────────────
    socket.on("check_lifelines", ({ sessionCode, roll }, callback) => {
      if (typeof callback !== "function") return;
      if (socket.data?.sessionCode !== sessionCode && socket.user?.role !== "teacher") {
        callback({ remaining: 2 });
        return;
      }
      const session = activeSessions[sessionCode];
      if (!session) {
        callback({ remaining: 2 }); // default for new sessions
        return;
      }
      const lifelines = ensureLifelines(session, roll);
      callback({ remaining: lifelines.remaining });
    });

    // ─────────────────────────────────────────────────────────────
    // EXISTING: Teacher releases leaderboard results
    // Extended to also store questions + participant answers for summary
    // ─────────────────────────────────────────────────────────────
    socket.on("release_results", ({ sessionCode, studentScores, joinedStudents, totalQuestions, questions, cumulativeAnswers, topic, releaseCardsToo }) => {
      if (socket.user?.role !== "teacher") return;
      if (!sessionCode || !studentScores || !joinedStudents) return;

      const session = ensureSession(sessionCode);

      // Calculate ranks (existing logic)
      const leaderboard = joinedStudents.map((student) => {
        const score = studentScores[student.roll] || 0;
        return { ...student, score };
      });

      leaderboard.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return (a.timestamp || 0) - (b.timestamp || 0);
      });

      let currentRank = 1;
      for (let i = 0; i < leaderboard.length; i++) {
        if (i > 0 && leaderboard[i].score === leaderboard[i - 1].score) {
          leaderboard[i].rank = leaderboard[i - 1].rank;
        } else {
          leaderboard[i].rank = currentRank;
        }
        currentRank++;
      }

      const studentsMap = {};
      leaderboard.forEach((student) => {
        studentsMap[student.roll] = student;
      });

      const sanitizedLeaderboard = leaderboard.map((s) => ({
        rank: s.rank,
        name: s.name,
        score: s.score,
        roll: s.roll,
      }));

      session.resultsReleased = true;
      session.releasedAt = new Date();
      session.students = studentsMap;
      session.leaderboard = sanitizedLeaderboard;
      session.totalQuestions = totalQuestions;
      if (topic) session.topic = topic;
      if (releaseCardsToo) session.cardsReleased = true;

      // NEW: store questions + cumulative answers for summary feature
      if (questions) {
        session.studentSummaryData = {
          questions,         // full questions with correctAnswer + explanation
          cumulativeAnswers: cumulativeAnswers || {}, // { roll: { questionId: option } }
        };
      }

      io.to(sessionCode).emit("LEADERBOARD_RELEASED", {
        releasedAt: session.releasedAt,
        leaderboard: sanitizedLeaderboard,
      });
    });

    // ─────────────────────────────────────────────────────────────
    // EXISTING: Student requests their personal result
    // ─────────────────────────────────────────────────────────────
    socket.on("check_result", ({ sessionCode, roll }, callback) => {
      if (socket.data?.sessionCode !== sessionCode && socket.user?.role !== "teacher") {
        callback({ success: false, reason: "Unauthorized" });
        return;
      }
      const session = activeSessions[sessionCode];
      if (session && session.resultsReleased) {
        const personalResult = session.students[roll];
        if (personalResult) {
          callback({
            success: true,
            result: {
              ...personalResult,
              totalQuestions: session.totalQuestions,
              topic: session.topic,
            },
            leaderboard: session.leaderboard,
            summaryReleased: !!session.summaryReleased,
            cardsReleased: !!session.cardsReleased,
          });
          return;
        }
      }
      callback({
        success: false,
        summaryReleased: !!session?.summaryReleased,
        cardsReleased: !!session?.cardsReleased,
      });
    });

    // ─────────────────────────────────────────────────────────────
    // NEW: Teacher releases answer summary (separate from leaderboard)
    // Payload: { sessionCode }
    // ─────────────────────────────────────────────────────────────
    socket.on("release_summary", ({ sessionCode }) => {
      if (socket.user?.role !== "teacher") return;
      if (!sessionCode) return;
      const session = ensureSession(sessionCode);
      session.summaryReleased = true;

      io.to(sessionCode).emit("SUMMARY_RELEASED", {
        releasedAt: new Date(),
      });

      console.log(`Answer summary released for session ${sessionCode}`);
    });

    // ─────────────────────────────────────────────────────────────
    // NEW: Teacher releases achievement cards
    // ─────────────────────────────────────────────────────────────
    socket.on("release_cards", ({ sessionCode }) => {
      if (socket.user?.role !== "teacher") return;
      if (!sessionCode) return;
      const session = ensureSession(sessionCode);
      session.cardsReleased = true;

      io.to(sessionCode).emit("CARDS_RELEASED", {
        releasedAt: new Date(),
      });

      console.log(`Achievement cards released for session ${sessionCode}`);
    });

    // ─────────────────────────────────────────────────────────────
    // NEW: Student checks if summary is available + fetches their data
    // Payload: { sessionCode, roll }
    // Callback: { success, summaryReleased, myAnswers, questions }
    // ─────────────────────────────────────────────────────────────
    socket.on("check_summary", ({ sessionCode, roll }, callback) => {
      if (typeof callback !== "function") return;
      if (socket.data?.sessionCode !== sessionCode && socket.user?.role !== "teacher") {
        callback({ success: false, reason: "Unauthorized" });
        return;
      }

      const session = activeSessions[sessionCode];
      if (!session || !session.summaryReleased) {
        callback({ success: false, summaryReleased: false });
        return;
      }

      const summaryData = session.studentSummaryData;
      if (!summaryData) {
        callback({ success: false, summaryReleased: true, reason: "Summary data not available." });
        return;
      }

      // Only return this student's answers (privacy)
      const myAnswers = summaryData.cumulativeAnswers[roll] || {};

      callback({
        success: true,
        summaryReleased: true,
        myAnswers,
        questions: summaryData.questions,
        studentInfo: session.students[roll] || null,
      });
    });

    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.id);
    });
  });
};
