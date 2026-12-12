import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useQuiz } from "../../../app/providers/QuizContext";
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
} from "lucide-react";

const QuizActive = () => {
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

  const [questionElapsed, setQuestionElapsed] = useState(0);
  const totalQuestionTime =
    currentQuiz?.timerType === "per_question"
      ? currentQuiz.timeLimit || 30
      : 30;

  useEffect(() => {
    setQuestionElapsed(0);
  }, [currentQuestionIndex]);

  useEffect(() => {
    if (!isQuizActive) return;
    const q = questions?.[currentQuestionIndex];
    const qKey = q ? q.id || q._id || String(currentQuestionIndex) : "";
    if (qKey && lockedQuestions?.[qKey]) return;

    const interval = setInterval(() => {
      setQuestionElapsed((prev) =>
        prev < totalQuestionTime ? prev + 1 : totalQuestionTime,
      );
    }, 1000);
    return () => clearInterval(interval);
  }, [isQuizActive, currentQuestionIndex, questions, lockedQuestions, totalQuestionTime]);

  const livePotentialScore = Math.max(
    0,
    Math.min(100, Math.round(100 * (1 - questionElapsed / (totalQuestionTime || 30)))),
  );
  const cumulativeScore = Object.values(questionScores || {}).reduce(
    (sum, pts) => sum + pts,
    0,
  );

  const navigate = useNavigate();
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [summaryData, setSummaryData] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const buildFallbackSummary = React.useCallback(() => {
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

  const handleAutoSubmit = React.useCallback(async () => {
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
          if (currentQuiz.timerType === 'per_question') {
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
  }, [isQuizActive, handleAutoSubmit, setTimeRemaining, currentQuiz?.timerType, currentQuestionIndex, questions.length, nextQuestion]);

  // Reset timer on question change for per_question mode
  useEffect(() => {
    if (currentQuiz?.timerType === 'per_question') {
      setTimeRemaining(currentQuiz.timeLimit);
    }
  }, [currentQuestionIndex, currentQuiz?.timerType, currentQuiz?.timeLimit, setTimeRemaining]);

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

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60)
      .toString()
      .padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  if (summaryData) {
    const qs = summaryData.questions || questions || [];
    const activeAnswers = summaryData.answers || answers || {};
    const total = qs.length || summaryData.totalQuestions || 0;
    const correct = qs.reduce((acc, q, idx) => {
      const qKey = q.id || q._id || String(idx);
      const chosen = activeAnswers?.[qKey] ?? activeAnswers?.[q.id] ?? activeAnswers?.[q._id] ?? activeAnswers?.[String(idx)];
      const correctOptText =
        typeof q.correctAnswer === "number" && q.options?.[q.correctAnswer]
          ? q.options[q.correctAnswer]
          : q.correctAnswer;
      const isCorrect =
        chosen !== undefined &&
        (chosen === q.correctAnswer || chosen === correctOptText);
      return acc + (isCorrect ? 1 : 0);
    }, 0);
    const incorrect = Math.max(0, total - correct);
    const scorePct = total > 0 ? Math.round((correct / total) * 100) : 0;
    const totalPoints = Object.values(questionScores || {}).reduce((s, p) => s + p, 0);
    const maxPoints = total * 100;

    return createPortal(
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
      >
        <div className="relative z-10 w-full max-w-5xl max-h-[90vh] bg-base-100 border border-base-300 rounded-2xl shadow-2xl p-6 flex flex-col gap-5 overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-base-300 pb-4 shrink-0">
            <div>
              <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary mb-1.5 capitalize">
                {summaryData.category || currentQuiz?.category || "Quiz"} Summary
              </span>
              <h3 className="text-2xl font-extrabold text-base-content">
                Your Performance
              </h3>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="bg-success/10 border border-success/20 rounded-xl px-3.5 py-2 text-center">
                <p className="text-[10px] font-bold uppercase text-success">Correct</p>
                <p className="text-lg font-black text-success">{correct}</p>
              </div>
              <div className="bg-error/10 border border-error/20 rounded-xl px-3.5 py-2 text-center">
                <p className="text-[10px] font-bold uppercase text-error">Incorrect</p>
                <p className="text-lg font-black text-error">{incorrect}</p>
              </div>
              <div className="bg-base-200 border border-base-300 rounded-xl px-3.5 py-2 text-center">
                <p className="text-[10px] font-bold uppercase text-base-content/70">Total</p>
                <p className="text-lg font-black text-base-content">{total}</p>
              </div>
              <div className="bg-primary/10 border border-primary/20 rounded-xl px-3.5 py-2 text-center">
                <p className="text-[10px] font-bold uppercase text-primary">Score</p>
                <p className="text-lg font-black text-primary">
                  {totalPoints} <span className="text-xs font-semibold opacity-70">/ {maxPoints}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 pr-1">
            {(summaryData.questions || questions || []).map((q, idx) => {
              const activeAnswers = summaryData.answers || answers || {};
              const chosen = activeAnswers?.[q.id] ?? activeAnswers?.[q._id] ?? activeAnswers?.[String(idx)];
              const correctOptText =
                typeof q.correctAnswer === "number" && q.options?.[q.correctAnswer]
                  ? q.options[q.correctAnswer]
                  : q.correctAnswer;
              const isCorrect = chosen !== undefined && (chosen === q.correctAnswer || chosen === correctOptText);

              return (
                <div
                  key={q.id || q._id || idx}
                  className={`p-4 sm:p-5 rounded-xl border ${
                    isCorrect
                      ? "bg-success/5 border-success/30"
                      : "bg-error/5 border-error/30"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <p className="font-bold text-sm sm:text-base text-base-content">
                      {idx + 1}. {q.question || q.text}
                    </p>
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full shrink-0 ${
                        isCorrect
                          ? "bg-success/15 text-success"
                          : chosen === undefined
                            ? "bg-warning/15 text-warning"
                            : "bg-error/15 text-error"
                      }`}
                    >
                      {isCorrect ? "Correct" : chosen === undefined ? "Unanswered" : "Incorrect"}
                    </span>
                  </div>

                  {q.options && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                      {q.options.map((opt, oIdx) => {
                        const isThisCorrect = opt === correctOptText || oIdx === q.correctAnswer;
                        const isThisChosen = chosen === opt || chosen === oIdx;
                        let optClass = "bg-base-200/60 border-base-300 text-base-content/80";
                        if (isThisCorrect) {
                          optClass = "bg-success/15 border-success text-success font-semibold";
                        } else if (isThisChosen && !isThisCorrect) {
                          optClass = "bg-error/15 border-error text-error font-semibold";
                        }
                        return (
                          <div
                            key={oIdx}
                            className={`px-3 py-2 rounded-lg border text-xs sm:text-sm flex items-center gap-2 ${optClass}`}
                          >
                            <span className="font-bold">{String.fromCharCode(65 + oIdx)}.</span>
                            <span>{opt}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {q.explanation && (
                    <p className="text-xs text-base-content/70 bg-base-200/70 rounded-lg p-3 border border-base-300">
                      <span className="font-bold text-base-content">Explanation: </span>
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex gap-3 pt-2 border-t border-base-300 shrink-0">
            <button
              type="button"
              onClick={() => navigate("/categories")}
              className="flex-1 py-2.5 px-4 rounded-xl border border-base-300 bg-base-200 text-sm font-bold text-base-content hover:bg-base-300 transition-colors cursor-pointer"
            >
              Back to Categories
            </button>
            <button
              type="button"
              onClick={() => navigate("/history")}
              className="flex-1 py-2.5 px-4 rounded-xl bg-primary text-sm font-bold text-primary-content hover:brightness-95 transition-all cursor-pointer"
            >
              View History
            </button>
          </div>
        </div>
      </div>,
      document.body,
    );
  }

  if (isSubmitting) {
    return (
      <div className="flex-1 flex items-center justify-center p-12 text-base-content/70 font-semibold">
        Submitting Quiz...
      </div>
    );
  }

  if (!questions || questions.length === 0 || !currentQuiz) {
    return null;
  }

  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

  const answeredCount = Object.keys(answers).length;
  const isLastQuestion = currentQuestionIndex === questions.length - 1;

  // Visual warning for timer
  const isWarningTime = timeRemaining <= 300; // 5 mins
  const isDangerTime = timeRemaining <= 60; // 1 min
  const isCriticalTime = timeRemaining <= 10 && timeRemaining >= 0; // last 10 secs

  return (
    <div className="relative">
      {/* Critical-time red background overlay with waves */}
      {isCriticalTime && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 0,
            pointerEvents: "none",
            backgroundColor: `rgba(220, 38, 38, ${0.08 + (10 - timeRemaining) * 0.015})`,
            transition: "background-color 0.5s ease",
          }}
        >
          {/* Ripple waves */}
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                width: "60px",
                height: "60px",
                borderRadius: "50%",
                border: "3px solid rgba(220, 38, 38, 0.6)",
                animation: `quiz-critical-wave 1.8s ease-out infinite`,
                animationDelay: `${i * 0.45}s`,
                opacity: 0,
              }}
            />
          ))}
        </div>
      )}

      {/* Inline keyframes for the wave animation */}
      <style>{`
        @keyframes quiz-critical-wave {
          0%   { transform: translate(-50%, -50%) scale(1);  opacity: 0.7; }
          100% { transform: translate(-50%, -50%) scale(18); opacity: 0; }
        }
      `}</style>

      <div className="w-full px-4 sm:px-6 py-4 flex flex-col" style={{ position: "relative", zIndex: 1 }}>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between bg-base-100 p-4 rounded-xl shadow-sm border border-base-300 mb-4 gap-3">
        <div>
          <h2 className="text-xl font-bold text-base-content capitalize">
            {currentQuiz.category} Quiz
          </h2>
          <div className="flex items-center text-sm text-base-content/70 mt-1">
            <span className="font-medium">
              Question {currentQuestionIndex + 1} of {questions.length}
            </span>
            <span className="mx-2">•</span>
            <span className="capitalize">
              {currentQuiz.difficulty} Difficulty
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {currentQuiz?.timerType !== "per_question" && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={prevQuestion}
                disabled={currentQuestionIndex === 0}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-base-300 bg-base-200/70 text-xs font-bold text-base-content hover:border-primary/50 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                title="Previous question"
              >
                <ChevronLeft className="w-4 h-4" />
                Prev
              </button>
              <button
                type="button"
                onClick={nextQuestion}
                disabled={currentQuestionIndex === questions.length - 1}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-base-300 bg-base-200/70 text-xs font-bold text-base-content hover:border-primary/50 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                title="Next question"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Circular Question Timer & Live Potential Score */}
          <div className="flex items-center gap-3 px-3 py-1.5 rounded-xl bg-base-200/70 border border-base-300">
            <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
              <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  className="text-base-300"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeDasharray="94.25"
                  strokeDashoffset={94.25 * (questionElapsed / (totalQuestionTime || 30))}
                  strokeLinecap="round"
                  className="text-primary transition-all duration-500"
                />
              </svg>
              <span className="absolute text-[10px] font-black text-base-content">
                {Math.max(0, totalQuestionTime - questionElapsed)}s
              </span>
            </div>
            <div className="text-left leading-tight">
              <p className="text-[10px] font-bold uppercase text-base-content/60">
                Live Pts
              </p>
              <p className="text-sm font-black text-primary transition-all">
                {livePotentialScore}
              </p>
            </div>
            <div className="h-6 w-px bg-base-300" />
            <div className="text-left leading-tight">
              <p className="text-[10px] font-bold uppercase text-base-content/60">
                Total
              </p>
              <p className="text-sm font-black text-base-content">
                {cumulativeScore}
              </p>
            </div>
          </div>

          <div
            className={`flex items-center px-4 py-2 rounded-lg font-mono text-lg font-bold ${
            isDangerTime
              ? "bg-error/20 text-red-700 animate-pulse"
              : isWarningTime
                ? "bg-amber-100 text-warning"
                : "bg-primary/10 text-primary"
          }`}
        >
          <Clock className="w-5 h-5 mr-2" />
          {formatTime(timeRemaining)}
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-base-300 rounded-full h-2 mb-5">
        <div
          className="bg-primary h-2 rounded-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        ></div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 flex-grow">
        {/* Main Question Area */}
        <div className="lg:w-2/3 flex flex-col">
          <div className="bg-base-100 rounded-xl shadow-sm border border-base-300 p-6 flex-grow">
            <h3 className="text-xl font-medium text-base-content mb-6 whitespace-pre-line">
              {currentQuestion.question || currentQuestion.text || currentQuestion.description || "Question text not available"}
            </h3>

            <div className="space-y-3">
              {currentQuestion.options.map((option, idx) => {
                const qKey =
                  currentQuestion.id ||
                  currentQuestion._id ||
                  String(currentQuestionIndex);
                const isSelected = answers[qKey] === option;
                const isLocked = Boolean(lockedQuestions?.[qKey]);
                const correctOptText =
                  typeof currentQuestion.correctAnswer === "number" &&
                  currentQuestion.options?.[currentQuestion.correctAnswer]
                    ? currentQuestion.options[currentQuestion.correctAnswer]
                    : currentQuestion.correctAnswer;
                const isCorrectOption =
                  option === currentQuestion.correctAnswer ||
                  option === correctOptText;

                return (
                  <button
                    key={idx}
                    disabled={isLocked}
                    onClick={() =>
                      setAnswer(
                        qKey,
                        option,
                        questionElapsed,
                        totalQuestionTime,
                        isCorrectOption,
                      )
                    }
                    className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                      isLocked ? "cursor-not-allowed opacity-90" : "cursor-pointer"
                    } ${
                      isSelected
                        ? "border-primary bg-primary/10"
                        : "border-base-300 hover:border-indigo-300 hover:bg-base-200"
                    }`}
                  >
                    <div className="flex items-center">
                      <div
                        className={`flex-shrink-0 w-6 h-6 rounded-full border flex items-center justify-center mr-3 ${
                          isSelected
                            ? "border-primary bg-primary text-white"
                            : "border-base-300"
                        }`}
                      >
                        {isSelected ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <span className="text-xs">
                            {String.fromCharCode(65 + idx)}
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-base ${isSelected ? "text-indigo-900 font-medium" : "text-base-content"}`}
                      >
                        {option}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between mt-6">
            <button
              onClick={prevQuestion}
              disabled={currentQuestionIndex === 0}
              className="flex items-center px-4 py-2 border border-base-300 rounded-md shadow-sm text-sm font-medium text-base-content bg-base-100 hover:bg-base-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-5 h-5 mr-1" /> Previous
            </button>

            {isLastQuestion ? (
              <button
                onClick={() => setShowConfirmModal(true)}
                className="flex items-center px-6 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-success hover:bg-green-700"
              >
                Submit Quiz
              </button>
            ) : (
              <button
                onClick={nextQuestion}
                className="flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary hover:opacity-80"
              >
                Next <ChevronRight className="w-5 h-5 ml-1" />
              </button>
            )}
          </div>
        </div>

        {/* Question Navigator Sidebar */}
        <div className="lg:w-1/3">
          <div className="bg-base-100 rounded-xl shadow-sm border border-base-300 p-6 sticky top-6">
            <h4 className="text-sm font-bold text-base-content uppercase tracking-wider mb-4">
              Question Navigator
            </h4>

            <div className="grid grid-cols-5 gap-2 mb-6">
              {questions.map((q, idx) => {
                const ansVal = answers?.[q.id] ?? answers?.[q._id] ?? answers?.[String(idx)];
                const isAnswered = ansVal !== undefined && ansVal !== null && ansVal !== "";
                const isCurrent = idx === currentQuestionIndex;

                let btnClass =
                  "w-10 h-10 rounded-md flex items-center justify-center text-sm font-bold transition-all border cursor-pointer ";

                if (isCurrent) {
                  btnClass += isAnswered
                    ? "border-primary bg-primary text-primary-content ring-2 ring-primary ring-offset-1"
                    : "border-primary bg-primary/15 text-primary ring-2 ring-primary/50 ring-offset-1";
                } else if (isAnswered) {
                  btnClass +=
                    "border-primary bg-primary text-primary-content shadow-sm hover:opacity-90";
                } else {
                  btnClass +=
                    "border-base-300 bg-base-100 text-base-content/60 hover:bg-base-200";
                }

                return (
                  <button
                    key={q.id || q._id || idx}
                    onClick={() => jumpToQuestion(idx)}
                    className={btnClass}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="border-t border-base-300 pt-4 mb-6">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-base-content/70">Answered:</span>
                <span className="font-medium text-base-content">
                  {answeredCount}/{questions.length}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-base-content/70">Unanswered:</span>
                <span className="font-medium text-base-content">
                  {questions.length - answeredCount}
                </span>
              </div>
            </div>

            <button
              onClick={() => setShowConfirmModal(true)}
              className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-success hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
            >
              Submit Quiz
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal &&
        createPortal(
          <div
            className="fixed inset-0 z-50 overflow-y-auto"
          aria-labelledby="modal-title"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
              aria-hidden="true"
              onClick={() => setShowConfirmModal(false)}
            ></div>
            <span
              className="hidden sm:inline-block sm:align-middle sm:h-screen"
              aria-hidden="true"
            >
              &#8203;
            </span>
            <div className="relative z-10 inline-block align-bottom bg-base-100 rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6">
              <div className="sm:flex sm:items-start">
                <div
                  className={`mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full sm:mx-0 sm:h-10 sm:w-10 ${answeredCount < questions.length ? "bg-amber-100" : "bg-primary/20"}`}
                >
                  {answeredCount < questions.length ? (
                    <AlertTriangle className="h-6 w-6 text-warning" />
                  ) : (
                    <AlertCircle className="h-6 w-6 text-primary" />
                  )}
                </div>
                <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left">
                  <h3
                    className="text-lg leading-6 font-medium text-base-content"
                    id="modal-title"
                  >
                    Submit Quiz?
                  </h3>
                  <div className="mt-2">
                    <p className="text-sm text-base-content/70">
                      Are you sure you want to submit your quiz?
                      {answeredCount < questions.length && (
                        <span className="block mt-1 font-medium text-warning">
                          You still have {questions.length - answeredCount}{" "}
                          unanswered questions.
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              </div>
              <div className="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse">
                <button
                  type="button"
                  onClick={handleManualSubmit}
                  disabled={isSubmitting}
                  className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-primary text-base font-medium text-white hover:opacity-80 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-75"
                >
                  {isSubmitting ? "Submitting..." : "Yes, Submit"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(false)}
                  disabled={isSubmitting}
                  className="mt-3 w-full inline-flex justify-center rounded-md border border-base-300 shadow-sm px-4 py-2 bg-base-100 text-base font-medium text-base-content hover:bg-base-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary sm:mt-0 sm:w-auto sm:text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
        , document.body
      )}
      </div>
    </div>
  );
};

export default QuizActive;
