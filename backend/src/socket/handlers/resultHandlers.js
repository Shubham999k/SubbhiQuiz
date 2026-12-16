import {
  getActiveSession,
  resolveCorrectOption,
  ensureSession,
  ensureLifelines,
} from "../sessionStore.js";

/**
 * Registers lifeline, result release, summary release, and achievement card handlers.
 */
export function registerResultHandlers(io, socket) {
  socket.on("lifeline_request", ({ sessionCode, roll, questionIndex }, callback) => {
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

    if (lifelines.usedOnQuestions.includes(questionIndex)) {
      callback({ success: false, reason: "Lifeline already used on this question." });
      return;
    }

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

    lifelines.remaining -= 1;
    lifelines.usedOnQuestions.push(questionIndex);

    console.log(
      `Lifeline used by ${roll} on q${questionIndex} in session ${sessionCode}. Remaining: ${lifelines.remaining}`
    );

    callback({
      success: true,
      hintOption: correctHint,
      remaining: lifelines.remaining,
    });
  });

  socket.on("check_lifelines", ({ sessionCode, roll }, callback) => {
    if (typeof callback !== "function") return;
    if (socket.data?.sessionCode !== sessionCode && socket.user?.role !== "teacher") {
      callback({ remaining: 2 });
      return;
    }
    const session = getActiveSession(sessionCode);
    if (!session) {
      callback({ remaining: 2 });
      return;
    }
    const lifelines = ensureLifelines(session, roll);
    callback({ remaining: lifelines.remaining });
  });

  socket.on(
    "release_results",
    ({
      sessionCode,
      studentScores,
      joinedStudents,
      totalQuestions,
      questions,
      cumulativeAnswers,
      topic,
      releaseCardsToo,
    }) => {
      if (socket.user?.role !== "teacher") return;
      if (!sessionCode || !studentScores || !joinedStudents) return;

      const session = ensureSession(sessionCode);

      const leaderboard = joinedStudents.map((student) => ({
        ...student,
        score: studentScores[student.roll] || 0,
      }));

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

      if (questions) {
        session.studentSummaryData = {
          questions,
          cumulativeAnswers: cumulativeAnswers || {},
        };
      }

      io.to(sessionCode).emit("LEADERBOARD_RELEASED", {
        releasedAt: session.releasedAt,
        leaderboard: sanitizedLeaderboard,
      });
    }
  );

  socket.on("check_result", ({ sessionCode, roll }, callback) => {
    if (typeof callback !== "function") return;
    if (socket.data?.sessionCode !== sessionCode && socket.user?.role !== "teacher") {
      callback({ success: false, reason: "Unauthorized" });
      return;
    }
    const session = getActiveSession(sessionCode);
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

  socket.on("check_summary", ({ sessionCode, roll }, callback) => {
    if (typeof callback !== "function") return;
    if (socket.data?.sessionCode !== sessionCode && socket.user?.role !== "teacher") {
      callback({ success: false, reason: "Unauthorized" });
      return;
    }

    const session = getActiveSession(sessionCode);
    if (!session || !session.summaryReleased) {
      callback({ success: false, summaryReleased: false });
      return;
    }

    const summaryData = session.studentSummaryData;
    if (!summaryData) {
      callback({ success: false, summaryReleased: true, reason: "Summary data not available." });
      return;
    }

    const myAnswers = summaryData.cumulativeAnswers[roll] || {};

    callback({
      success: true,
      summaryReleased: true,
      myAnswers,
      questions: summaryData.questions,
      studentInfo: session.students[roll] || null,
    });
  });
}
