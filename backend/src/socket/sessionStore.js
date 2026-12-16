const activeSessions = {};

export const getActiveSession = (sessionCode) => activeSessions[sessionCode];

export function computeRankedLeaderboard(session) {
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

export function ensureSession(sessionCode) {
  if (!activeSessions[sessionCode]) {
    activeSessions[sessionCode] = {
      resultsReleased: false,
      releasedAt: null,
      students: {},
      leaderboard: [],
      totalQuestions: 0,
      summaryReleased: false,
      cardsReleased: false,
      wildcardEnabled: false,
      wildcardRequests: [],
      teacherSocketId: null,
      quizIntegrity: {},
      studentLifelines: {},
      quizSnapshot: null,
      studentSummaryData: null,
      latestState: null,
      rejectedWildcards: new Set(),
      activeStudentsMap: {},
    };
  }
  return activeSessions[sessionCode];
}

export function ensureIntegrity(session, roll) {
  if (!session.quizIntegrity[roll]) {
    session.quizIntegrity[roll] = {
      violations: [],
      violationCount: 0,
      locked: false,
    };
  }
  return session.quizIntegrity[roll];
}

export function ensureLifelines(session, roll) {
  if (!session.studentLifelines[roll]) {
    session.studentLifelines[roll] = {
      remaining: 2,
      usedOnQuestions: [],
    };
  }
  return session.studentLifelines[roll];
}
