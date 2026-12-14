import React, { useState } from "react";
import { api } from "../../services/api";
import { QuizContext } from "./QuizContext";

const readStoredJson = (key, fallback) => {
  try {
    const stored = localStorage.getItem(key);
    return stored === null ? fallback : JSON.parse(stored);
  } catch {
    return fallback;
  }
};

const isRecord = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export const QuizProvider = ({ children }) => {
  const [currentQuiz, setCurrentQuiz] = useState(() =>
    readStoredJson("subbhi_currentQuiz", null),
  );
  const [questions, setQuestions] = useState(() => {
    const saved = readStoredJson("subbhi_questions", []);
    return Array.isArray(saved) ? saved : [];
  });
  const [storedProgress] = useState(() => {
    const saved = readStoredJson("subbhi_quizProgress", {});
    return isRecord(saved) ? saved : {};
  });
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(() => {
    const index = storedProgress.currentQuestionIndex;
    return Number.isInteger(index)
      ? Math.max(0, Math.min(index, Math.max(questions.length - 1, 0)))
      : 0;
  });
  const [answers, setAnswers] = useState(() =>
    isRecord(storedProgress.answers) ? storedProgress.answers : {},
  );
  const [questionTimings, setQuestionTimings] = useState(() =>
    isRecord(storedProgress.questionTimings)
      ? storedProgress.questionTimings
      : {},
  );
  const [questionScores, setQuestionScores] = useState(() =>
    isRecord(storedProgress.questionScores) ? storedProgress.questionScores : {},
  );
  const [lockedQuestions, setLockedQuestions] = useState(() =>
    isRecord(storedProgress.lockedQuestions)
      ? storedProgress.lockedQuestions
      : {},
  );
  const [isQuizActive, setIsQuizActive] = useState(() => {
    return readStoredJson("subbhi_isQuizActive", false) === true;
  });
  const [timeRemaining, setTimeRemaining] = useState(() => {
    const saved = storedProgress.timeRemaining;
    if (Number.isFinite(saved) && saved >= 0) return saved;
    return Number(currentQuiz?.timeLimit) || 0;
  });
  const [quizResult, setQuizResult] = useState(null);

  // Sync state to localStorage to survive refreshes
  React.useEffect(() => {
    if (currentQuiz) {
      localStorage.setItem("subbhi_currentQuiz", JSON.stringify(currentQuiz));
      localStorage.setItem("subbhi_questions", JSON.stringify(questions));
      localStorage.setItem("subbhi_isQuizActive", JSON.stringify(isQuizActive));
      localStorage.setItem(
        "subbhi_quizProgress",
        JSON.stringify({
          currentQuestionIndex,
          answers,
          questionTimings,
          questionScores,
          lockedQuestions,
          timeRemaining,
        }),
      );
    } else {
      localStorage.removeItem("subbhi_currentQuiz");
      localStorage.removeItem("subbhi_questions");
      localStorage.removeItem("subbhi_isQuizActive");
      localStorage.removeItem("subbhi_quizProgress");
    }
  }, [
    currentQuiz,
    questions,
    isQuizActive,
    currentQuestionIndex,
    answers,
    questionTimings,
    questionScores,
    lockedQuestions,
    timeRemaining,
  ]);

  const setupQuiz = async (category, difficulty, count, timeLimitSeconds = null, timerType = "overall") => {
    const fetchedQuestions = await api.getQuestions(
      category,
      difficulty,
      count,
    );
    setQuestions(fetchedQuestions);

    const resolvedTimeLimit = timeLimitSeconds !== null ? timeLimitSeconds : fetchedQuestions.length * 60;

    setCurrentQuiz({
      category,
      difficulty,
      count: fetchedQuestions.length,
      timeLimit: resolvedTimeLimit,
      timerType: timerType,
    });

    setAnswers({});
    setQuestionTimings({});
    setQuestionScores({});
    setLockedQuestions({});
    setCurrentQuestionIndex(0);
    setTimeRemaining(resolvedTimeLimit);
    setQuizResult(null);
    setIsQuizActive(true);
    localStorage.removeItem("subbhi_questionElapsed");
  };

  const setupCustomQuiz = (customQuestions, timeLimitSeconds, timerType = "overall", title = "Custom Quiz") => {
    setQuestions(customQuestions);

    setCurrentQuiz({
      category: title,
      difficulty: "mixed",
      count: customQuestions.length,
      timeLimit: timeLimitSeconds,
      timerType: timerType,
      isCustom: true,
    });

    setAnswers({});
    setQuestionTimings({});
    setQuestionScores({});
    setLockedQuestions({});
    setCurrentQuestionIndex(0);
    setTimeRemaining(timeLimitSeconds);
    setQuizResult(null);
    setIsQuizActive(true);
    localStorage.removeItem("subbhi_questionElapsed");
  };

  const submitQuiz = async () => {
    setIsQuizActive(false);

    let correct = 0;
    let incorrect = 0;
    let unanswered = 0;

    questions.forEach((q) => {
      const selected = answers[q.id];
      if (!selected) {
        unanswered++;
      } else if (
        selected === q.correctAnswer ||
        selected === q.options[q.correctAnswer]
      ) {
        correct++;
      } else {
        incorrect++;
      }
    });

    const accuracy =
      questions.length > 0 ? (correct / questions.length) * 100 : 0;
    const timeTaken = currentQuiz.timeLimit - timeRemaining;

    const currentUser = api.getCurrentUser();

    const result = {
      quizId: currentQuiz.category,
      category: currentQuiz.category,
      difficulty: currentQuiz.difficulty,
      score: Object.values(questionScores).reduce((sum, pts) => sum + pts, 0),
      maxScore: questions.length * 100,
      totalQuestions: questions.length,
      correctAnswers: correct,
      incorrectAnswers: incorrect,
      unanswered,
      accuracy,
      timeTaken,
      questionTimings: { ...questionTimings },
      timePerQuestion: currentQuiz.timerType === "per_question" ? currentQuiz.timeLimit : 30,
      answers: { ...answers },
      questions: [...questions],
      participants: [{
        name: currentUser ? currentUser.name : "Student",
        score: Object.values(questionScores).reduce((sum, pts) => sum + pts, 0),
        correctCount: correct,
        answers: { ...answers },
        rank: 1
      }]
    };

    const savedResult = await api.submitQuizResult(result);
    setQuizResult(savedResult);
    return savedResult;
  };

  const setAnswer = (questionId, answer, elapsedSeconds = 0, totalTime = 30, isCorrect = false) => {
    if (lockedQuestions[questionId]) return;
    const clampedElapsed = Math.max(0, Math.min(elapsedSeconds, totalTime));
    const earned = isCorrect
      ? Math.max(0, Math.min(100, Math.round(100 * (1 - clampedElapsed / (totalTime || 30)))))
      : 0;

    setAnswers((prev) => ({
      ...prev,
      [questionId]: answer,
    }));
    setQuestionTimings((prev) => ({
      ...prev,
      [questionId]: clampedElapsed,
    }));
    setQuestionScores((prev) => ({
      ...prev,
      [questionId]: earned,
    }));
    setLockedQuestions((prev) => ({
      ...prev,
      [questionId]: true,
    }));
  };

  const nextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
    }
  };

  const prevQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex((prev) => prev - 1);
    }
  };

  const jumpToQuestion = (index) => {
    if (index >= 0 && index < questions.length) {
      setCurrentQuestionIndex(index);
    }
  };

  const resetQuiz = () => {
    setCurrentQuiz(null);
    setQuestions([]);
    setCurrentQuestionIndex(0);
    setAnswers({});
    setQuestionTimings({});
    setQuestionScores({});
    setLockedQuestions({});
    setTimeRemaining(0);
    setIsQuizActive(false);
    setQuizResult(null);
    localStorage.removeItem("subbhi_questionElapsed");
  };

  const value = {
    currentQuiz,
    questions,
    currentQuestionIndex,
    answers,
    questionTimings,
    questionScores,
    lockedQuestions,
    timeRemaining,
    setTimeRemaining,
    isQuizActive,
    quizResult,
    setupQuiz,
    setupCustomQuiz,
    submitQuiz,
    setAnswer,
    nextQuestion,
    prevQuestion,
    jumpToQuestion,
    resetQuiz,
  };

  return <QuizContext.Provider value={value}>{children}</QuizContext.Provider>;
};
