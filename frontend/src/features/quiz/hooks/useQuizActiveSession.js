import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useQuiz } from "../../../app/providers/QuizContext";

/**
 * Manages solo quiz active session timers, elapsed score calculation,
 * auto/manual submission, and route protection.
 */
export function useQuizActiveSession() {
  const {
    currentQuiz,
    questions,
    currentQuestionIndex,
    answers,
    questionScores,
    lockedQuestions,
    timeRemaining,
    setTimeRemaining,
    isQuizActive,
    setAnswer,
    nextQuestion,
    prevQuestion,
    jumpToQuestion,
    submitQuiz,
  } = useQuiz();

  const navigate = useNavigate();
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [summaryData, setSummaryData] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [questionElapsed, setQuestionElapsed] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("subbhi_questionElapsed") || "null"
      );
      if (
        saved?.questionIndex === currentQuestionIndex &&
        saved?.quizCategory === currentQuiz?.category &&
        Number.isFinite(saved.elapsed)
      ) {
        return Math.max(0, saved.elapsed);
      }
    } catch {
      // Ignore an invalid saved elapsed time and restore from the quiz timer.
    }

    return currentQuiz?.timerType === "per_question"
      ? Math.max(0, (currentQuiz.timeLimit || 30) - timeRemaining)
      : 0;
  });

  const previousQuestionIndexRef = useRef(currentQuestionIndex);
  const totalQuestionTime =
    currentQuiz?.timerType === "per_question"
      ? currentQuiz.timeLimit || 30
      : 30;

  useEffect(() => {
    if (previousQuestionIndexRef.current === currentQuestionIndex) return;
    previousQuestionIndexRef.current = currentQuestionIndex;
    setQuestionElapsed(0);
    if (currentQuiz?.timerType === "per_question") {
      setTimeRemaining(currentQuiz.timeLimit);
    }
  }, [
    currentQuestionIndex,
    currentQuiz?.timerType,
    currentQuiz?.timeLimit,
    setTimeRemaining,
  ]);

  useEffect(() => {
    if (!currentQuiz) return;
    localStorage.setItem(
      "subbhi_questionElapsed",
      JSON.stringify({
        quizCategory: currentQuiz.category,
        questionIndex: currentQuestionIndex,
        elapsed: questionElapsed,
      })
    );
  }, [currentQuiz, currentQuestionIndex, questionElapsed]);

  useEffect(() => {
    if (!isQuizActive) return;
    const q = questions?.[currentQuestionIndex];
    const qKey = q ? q.id || q._id || String(currentQuestionIndex) : "";
    if (qKey && lockedQuestions?.[qKey]) return;

    const interval = setInterval(() => {
      setQuestionElapsed((prev) =>
        prev < totalQuestionTime ? prev + 1 : totalQuestionTime
      );
    }, 1000);
    return () => clearInterval(interval);
  }, [
    isQuizActive,
    currentQuestionIndex,
    questions,
    lockedQuestions,
    totalQuestionTime,
  ]);

  const livePotentialScore = Math.max(
    0,
    Math.min(
      100,
      Math.round(100 * (1 - questionElapsed / (totalQuestionTime || 30)))
    )
  );
  const cumulativeScore = Object.values(questionScores || {}).reduce(
    (sum, pts) => sum + pts,
    0
  );

  const buildFallbackSummary = useCallback(() => {
    const total = questions?.length || 0;
    let correct = 0;
    (questions || []).forEach((q) => {
      if (answers?.[q.id] === q.correctAnswer) correct += 1;
    });
    const score = total > 0 ? Math.round((correct / total) * 100) : 0;
    return {
      score,
      correctCount: correct,
      incorrectCount: total - correct,
      totalQuestions: total,
      category: currentQuiz?.category || "Quiz",
    };
  }, [questions, answers, currentQuiz]);

  const handleAutoSubmit = useCallback(async () => {
    const snapshotQuestions = [...(questions || [])];
    const snapshotAnswers = { ...(answers || {}) };
    setIsSubmitting(true);
    try {
      const result = await submitQuiz();
      setSummaryData({
        ...(result || buildFallbackSummary()),
        questions: snapshotQuestions,
        answers: snapshotAnswers,
      });
    } catch {
      setSummaryData({
        ...buildFallbackSummary(),
        questions: snapshotQuestions,
        answers: snapshotAnswers,
      });
    }
  }, [submitQuiz, buildFallbackSummary, questions, answers]);

  // Timer Effect
  useEffect(() => {
    if (!isQuizActive) return;

    const timerId = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timerId);
          if (currentQuiz.timerType === "per_question") {
            setTimeout(() => {
              if (currentQuestionIndex === questions.length - 1) {
                handleAutoSubmit();
              } else {
                nextQuestion();
              }
            }, 0);
          } else {
            setTimeout(handleAutoSubmit, 0);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerId);
  }, [
    isQuizActive,
    handleAutoSubmit,
    setTimeRemaining,
    currentQuiz?.timerType,
    currentQuestionIndex,
    questions.length,
    nextQuestion,
  ]);

  // Protect against direct access without quiz setup
  useEffect(() => {
    if (!isQuizActive && !isSubmitting && !showConfirmModal) {
      navigate("/dashboard");
    }
  }, [isQuizActive, navigate, isSubmitting, showConfirmModal]);

  const handleManualSubmit = async () => {
    const snapshotQuestions = [...(questions || [])];
    const snapshotAnswers = { ...(answers || {}) };
    setShowConfirmModal(false);
    setIsSubmitting(true);
    try {
      const result = await submitQuiz();
      setSummaryData({
        ...(result || buildFallbackSummary()),
        questions: snapshotQuestions,
        answers: snapshotAnswers,
      });
    } catch {
      setSummaryData({
        ...buildFallbackSummary(),
        questions: snapshotQuestions,
        answers: snapshotAnswers,
      });
    }
  };

  return {
    currentQuiz,
    questions,
    currentQuestionIndex,
    answers,
    questionScores,
    lockedQuestions,
    timeRemaining,
    setAnswer,
    nextQuestion,
    prevQuestion,
    jumpToQuestion,
    livePotentialScore,
    cumulativeScore,
    showConfirmModal,
    setShowConfirmModal,
    summaryData,
    isSubmitting,
    handleManualSubmit,
    navigate,
  };
}
