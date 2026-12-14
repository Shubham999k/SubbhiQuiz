import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useQuiz } from "../../../app/providers/QuizContext";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Lightbulb,
  Info,
  CircleHelp,
  XCircle,
  X,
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

  const [questionElapsed, setQuestionElapsed] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("subbhi_questionElapsed") || "null",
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
      }),
    );
  }, [currentQuiz, currentQuestionIndex, questionElapsed]);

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
      Math.round(100 * (1 - questionElapsed / (totalQuestionTime || 30))),
    ),
  );
  const cumulativeScore = Object.values(questionScores || {}).reduce(
    (sum, pts) => sum + pts,
    0,
  );

  const navigate = useNavigate();
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [summaryData, setSummaryData] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAnswerLegend, setShowAnswerLegend] = useState(false);
  const [isAnswerLegendHovered, setIsAnswerLegendHovered] = useState(false);
  const answerLegendRef = useRef(null);
  const isAnswerLegendOpen = showAnswerLegend || isAnswerLegendHovered;

  useEffect(() => {
    if (!isAnswerLegendOpen) return undefined;

    const closeOnOutsideInteraction = (event) => {
      if (!answerLegendRef.current?.contains(event.target)) {
        setShowAnswerLegend(false);
        setIsAnswerLegendHovered(false);
      }
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setShowAnswerLegend(false);
        setIsAnswerLegendHovered(false);
      }
    };
    const closeOnScroll = () => {
      setShowAnswerLegend(false);
      setIsAnswerLegendHovered(false);
    };

    document.addEventListener("pointerdown", closeOnOutsideInteraction);
    document.addEventListener("focusin", closeOnOutsideInteraction);
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("scroll", closeOnScroll, true);

    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideInteraction);
      document.removeEventListener("focusin", closeOnOutsideInteraction);
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("scroll", closeOnScroll, true);
    };
  }, [isAnswerLegendOpen]);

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
    const isUnansweredAnswer = (answer) =>
      answer === undefined || answer === null || answer === "";
    const isCorrectAnswer = (question, answer) => {
      if (isUnansweredAnswer(answer)) return false;
      const correctOptText =
        typeof question.correctAnswer === "number" &&
        question.options?.[question.correctAnswer]
          ? question.options[question.correctAnswer]
          : question.correctAnswer;
      return answer === question.correctAnswer || answer === correctOptText;
    };
    const correct = qs.reduce((acc, q, idx) => {
      const qKey = q.id || q._id || String(idx);
      const chosen =
        activeAnswers?.[qKey] ??
        activeAnswers?.[q.id] ??
        activeAnswers?.[q._id] ??
        activeAnswers?.[String(idx)];
      return acc + (isCorrectAnswer(q, chosen) ? 1 : 0);
    }, 0);
    const incorrect = Math.max(0, total - correct);
    const scorePct = total > 0 ? Math.round((correct / total) * 100) : 0;
    const totalPoints = Object.values(questionScores || {}).reduce(
      (s, p) => s + p,
      0,
    );
    const maxPoints = total * 100;

    return (
      <div className="-mx-4 -my-4 h-[calc(100dvh-4rem)] sm:mx-0 sm:my-0 sm:h-[calc(100dvh-6rem)] min-w-0 min-h-0 overflow-hidden bg-base-100 flex flex-col">
        <div className="flex flex-col flex-1 min-h-0">
          <div className="sticky top-0 z-20 flex items-center justify-between gap-3 shrink-0 px-2 py-2 bg-base-100 border-b border-base-300">
            <div className="flex items-center gap-3 min-w-0">
              <div
                ref={answerLegendRef}
                onMouseEnter={() => setIsAnswerLegendHovered(true)}
                onMouseLeave={() => setIsAnswerLegendHovered(false)}
                className="relative shrink-0"
              >
                <button
                  type="button"
                  onClick={() =>
                    setShowAnswerLegend((open) => {
                      const nextOpen = !open;
                      if (!nextOpen) setIsAnswerLegendHovered(false);
                      return nextOpen;
                    })
                  }
                  aria-label="View answer icon details"
                  aria-expanded={isAnswerLegendOpen}
                  aria-controls="solo-answer-icon-legend"
                  title="Click to pin or close the icon guide; hover to preview"
                  className="p-2 rounded-full bg-primary text-primary-content shadow-md ring-2 ring-primary/20 hover:scale-105 hover:shadow-lg transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <Info className="w-5 h-5" aria-hidden="true" />
                </button>
                {isAnswerLegendOpen && (
                  <div
                    id="solo-answer-icon-legend"
                    className="absolute left-0 top-full z-30 mt-1 w-64 max-h-[min(70vh,28rem)] overflow-y-auto p-3 rounded-lg bg-base-100 border border-base-300 shadow-lg text-xs"
                  >
                    <div className="flex flex-col gap-1 pb-2">
                      <h4 className="flex items-center gap-2 font-bold text-success">
                        <CheckCircle2
                          className="w-4 h-4 shrink-0"
                          aria-hidden="true"
                        />
                        Correct
                      </h4>
                      <p className="text-base-content/70">
                        A green check marks a correct response or the correct
                        option.
                      </p>
                    </div>
                    <div className="border-t border-base-300 pt-2 flex flex-col gap-1">
                      <h4 className="flex items-center gap-2 font-bold text-warning">
                        <CircleHelp
                          className="w-4 h-4 shrink-0"
                          aria-hidden="true"
                        />
                        Unanswered
                      </h4>
                      <p className="text-base-content/70">
                        An amber question mark means no answer was submitted.
                      </p>
                    </div>
                    <div className="border-t border-base-300 pt-2 mt-2 flex flex-col gap-1">
                      <h4 className="flex items-center gap-2 font-bold text-error">
                        <XCircle
                          className="w-4 h-4 shrink-0"
                          aria-hidden="true"
                        />
                        Incorrect
                      </h4>
                      <p className="text-base-content/70">
                        A red cross marks an incorrect response or your selected
                        wrong option.
                      </p>
                    </div>
                    <div className="border-t border-base-300 pt-2 mt-2 flex flex-col gap-1">
                      <h4 className="flex items-center gap-2 font-bold text-primary">
                        <Lightbulb
                          className="w-4 h-4 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        Explanation
                      </h4>
                      <p className="text-base-content/70">
                        The lightbulb marks the explanation shown below the
                        answer options.
                      </p>
                    </div>
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-base-content">Answers Summary</h3>
                <p className="text-xs text-base-content/60">
                  Click the info button to view icon details
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate("/categories")}
              aria-label="Back to categories"
              title="Back to categories"
              className="sm:hidden shrink-0 inline-flex items-center gap-1 rounded-md border border-base-300 px-2 py-1 text-xs font-semibold text-base-content/80 hover:bg-base-200 hover:text-base-content transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back
            </button>
            <button
              type="button"
              onClick={() => navigate("/categories")}
              aria-label="Close summary and return to categories"
              title="Close summary"
              className="hidden sm:inline-flex shrink-0 p-2 rounded-full text-base-content/70 hover:bg-base-200 hover:text-base-content transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
          <div className="flex-1 min-h-0 min-w-0 overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch]">
            <div className="border-b border-base-300 pb-4 mb-4 sm:pb-6 sm:mb-6 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-3 sm:gap-4 px-2 pt-2">
              <div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-base-content">
                  Your Performance
                </h3>
              </div>
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-3 w-full xl:w-auto">
                <div className="min-w-0 bg-success/10 p-3 rounded-lg border border-success/20 text-center">
                  <p className="text-[10px] font-bold text-success uppercase">
                    Correct
                  </p>
                  <p className="text-xl font-black text-success">{correct}</p>
                </div>
                <div className="min-w-0 bg-error/10 p-3 rounded-lg border border-error/20 text-center">
                  <p className="text-[10px] font-bold text-error uppercase">
                    Incorrect
                  </p>
                  <p className="text-xl font-black text-error">{incorrect}</p>
                </div>
                <div className="min-w-0 bg-base-200 p-3 rounded-lg border border-base-300 text-center">
                  <p className="text-[10px] font-bold text-base-content/70 uppercase">
                    Total
                  </p>
                  <p className="text-xl font-black text-base-content">
                    {total}
                  </p>
                </div>
                <div className="min-w-0 bg-primary/10 p-3 rounded-lg border border-primary/20 text-center">
                  <p className="text-[10px] font-bold text-primary uppercase">
                    Score
                  </p>
                  <p className="text-xl font-black text-primary whitespace-nowrap">
                    {totalPoints}{" "}
                    <span className="text-xs font-semibold opacity-70">
                      / {maxPoints}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3 sm:space-y-4 px-2 sm:px-4 pb-2">
              {(summaryData.questions || questions || []).map((q, idx) => {
                const activeAnswers = summaryData.answers || answers || {};
                const chosen =
                  activeAnswers?.[q.id] ??
                  activeAnswers?.[q._id] ??
                  activeAnswers?.[String(idx)];
                const correctOptText =
                  typeof q.correctAnswer === "number" &&
                  q.options?.[q.correctAnswer]
                    ? q.options[q.correctAnswer]
                    : q.correctAnswer;
                const isUnanswered = isUnansweredAnswer(chosen);
                const isCorrect = isCorrectAnswer(q, chosen);
                const questionTheme = isCorrect
                  ? "border-success/30 bg-success/5"
                  : isUnanswered
                    ? "border-warning/30 bg-warning/5"
                    : "border-error/30 bg-error/5";
                const questionHeaderTheme = isCorrect
                  ? "border-success/20 bg-success/10"
                  : isUnanswered
                    ? "border-warning/20 bg-warning/10"
                    : "border-error/20 bg-error/10";
                const statusTheme = isCorrect
                  ? "bg-success/15 text-success"
                  : isUnanswered
                    ? "bg-warning/15 text-warning"
                    : "bg-error/15 text-error";
                const StatusIcon = isCorrect
                  ? CheckCircle2
                  : isUnanswered
                    ? CircleHelp
                    : XCircle;

                return (
                  <div
                    key={q.id || q._id || idx}
                    className={`min-w-0 rounded-xl shadow-sm border overflow-hidden ${questionTheme}`}
                  >
                    <div
                      className={`px-3 py-3 sm:px-5 sm:py-4 border-b flex items-start justify-between gap-2 ${questionHeaderTheme}`}
                    >
                      <div className="min-w-0 flex items-start">
                        <span className="flex-shrink-0 inline-flex min-w-8 h-8 px-1 items-center justify-center rounded-full bg-primary/15 text-primary text-base font-black tabular-nums leading-none mr-2 mt-0.5">
                          {idx + 1}
                        </span>
                        <p className="min-w-0 break-words font-bold text-sm sm:text-base text-base-content mt-1">
                          {q.question || q.text}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center justify-center p-1.5 rounded-full shrink-0 ${statusTheme}`}
                        aria-label={
                          isCorrect
                            ? "Correct"
                            : isUnanswered
                              ? "Unanswered"
                              : "Incorrect"
                        }
                        title={
                          isCorrect
                            ? "Correct"
                            : isUnanswered
                              ? "Unanswered"
                              : "Incorrect"
                        }
                      >
                        <StatusIcon className="w-4 h-4" aria-hidden="true" />
                      </span>
                    </div>

                    {q.options && (
                      <div className="p-2 sm:p-4 space-y-2 sm:space-y-3">
                        {q.options.map((opt, oIdx) => {
                          const isThisCorrect =
                            opt === correctOptText || oIdx === q.correctAnswer;
                          const isThisChosen =
                            chosen === opt || chosen === oIdx;
                          let optionClass =
                            "min-w-0 flex items-center p-1.5 sm:p-2 rounded-lg border-2 transition-colors text-sm ";
                          if (isThisCorrect) {
                            optionClass +=
                              "border-success bg-success/10 text-success font-medium";
                          } else if (isThisChosen && !isThisCorrect) {
                            optionClass +=
                              "border-error bg-error/10 text-error font-medium";
                          } else {
                            optionClass +=
                              "border-base-300 bg-base-200 text-base-content/70 opacity-60";
                          }
                          return (
                            <div key={oIdx} className={optionClass}>
                              <span className="flex-shrink-0 w-5 h-5 rounded-full border-2 border-current flex items-center justify-center mr-2 font-bold">
                                <span className="text-[10px]">
                                  {String.fromCharCode(65 + oIdx)}
                                </span>
                              </span>
                              <span className="min-w-0 break-words text-sm sm:text-base">
                                {opt}
                              </span>
                              {isThisCorrect && (
                                <span
                                  className="ml-auto flex items-center gap-1 text-success bg-success/20 p-1 rounded"
                                  aria-label="Correct answer"
                                  title="Correct answer"
                                >
                                  <CheckCircle2
                                    className="w-4 h-4"
                                    aria-hidden="true"
                                  />
                                </span>
                              )}
                              {isThisChosen && !isThisCorrect && (
                                <span
                                  className="ml-auto flex items-center gap-1 text-error bg-error/20 p-1 rounded"
                                  aria-label="Selected incorrect answer"
                                  title="Selected incorrect answer"
                                >
                                  <AlertCircle
                                    className="w-4 h-4"
                                    aria-hidden="true"
                                  />
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {q.explanation && (
                      <div className="px-2 pb-2 sm:px-4 sm:pb-4">
                        <p className="flex items-start gap-2 text-xs text-base-content/70 bg-primary/10 rounded-lg p-3 border border-primary/20">
                          <Lightbulb
                            className="w-4 h-4 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <span>
                            <span className="font-bold text-base-content">
                              Explanation:{" "}
                            </span>
                            {q.explanation}
                          </span>
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="sticky bottom-0 z-20 grid grid-cols-2 gap-2 sm:gap-3 p-2 bg-base-100 border-t border-base-300 shrink-0">
            <button
              type="button"
              onClick={() => navigate("/categories")}
              className="min-w-0 py-2.5 px-2 sm:px-4 rounded-xl border border-base-300 bg-base-200 text-xs sm:text-sm font-bold leading-tight text-center text-base-content hover:bg-base-300 transition-colors cursor-pointer"
            >
              Back to Categories
            </button>
            <button
              type="button"
              onClick={() => navigate("/history")}
              className="min-w-0 py-2.5 px-2 sm:px-4 rounded-xl bg-primary text-xs sm:text-sm font-bold leading-tight text-center text-primary-content hover:brightness-95 transition-all cursor-pointer"
            >
              View History
            </button>
          </div>
        </div>
      </div>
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
  const isQuestionAnswered = (question, index) => {
    const answer =
      answers?.[question.id] ??
      answers?.[question._id] ??
      answers?.[String(index)];
    return answer !== undefined && answer !== null && answer !== "";
  };
  const answeredCount = questions.reduce(
    (count, question, index) =>
      count + (isQuestionAnswered(question, index) ? 1 : 0),
    0,
  );
  const progress = (answeredCount / questions.length) * 100;
  const stepperProgress =
    questions.length > 1
      ? Math.max(
          0,
          Math.min(100, ((answeredCount - 1) / (questions.length - 1)) * 100),
        )
      : 0;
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

      <div
        className="w-full px-0 sm:px-6 pt-0 sm:pt-4 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:pb-[calc(1rem+env(safe-area-inset-bottom))] flex flex-col"
        style={{ position: "relative", zIndex: 1 }}
      >
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between bg-transparent p-0 sm:bg-base-100 sm:p-4 sm:rounded-xl sm:shadow-sm sm:border sm:border-base-300 mb-3 sm:mb-4 gap-3">
          <div className="flex items-center justify-between gap-2 lg:block">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-base-content capitalize">
                {currentQuiz.category} Quiz
              </h2>
              <div className="hidden sm:flex items-center text-sm text-base-content/70 mt-1">
                <span className="font-medium">
                  Question {currentQuestionIndex + 1} of {questions.length}
                </span>
                <span className="mx-2">•</span>
                <span className="capitalize">
                  {currentQuiz.difficulty} Difficulty
                </span>
              </div>
            </div>
            <div
              className={`lg:hidden flex shrink-0 items-center px-3 py-1.5 rounded-lg font-mono text-base font-bold ${
                isDangerTime
                  ? "bg-error/20 text-red-700 animate-pulse"
                  : isWarningTime
                    ? "bg-amber-100 text-warning"
                    : "bg-primary/10 text-primary"
              }`}
              aria-label={`Time remaining: ${formatTime(timeRemaining)}`}
            >
              <Clock className="w-4 h-4 mr-1.5" />
              {formatTime(timeRemaining)}
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {currentQuiz?.timerType !== "per_question" && (
              <div className="hidden lg:flex items-center gap-1.5">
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
            <div className="flex w-full sm:w-auto items-center justify-between sm:justify-normal gap-3 border-t border-base-300/70 px-0 pt-3 pb-1.5 sm:border sm:border-base-300 sm:border-t-0 sm:px-3 sm:py-1.5 sm:rounded-xl bg-transparent sm:bg-base-200/70">
              <div className="relative hidden sm:flex w-10 h-10 items-center justify-center shrink-0">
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
                    strokeDashoffset={
                      94.25 * (questionElapsed / (totalQuestionTime || 30))
                    }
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
              className={`hidden lg:flex items-center px-4 py-2 rounded-lg font-mono text-lg font-bold ${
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

        {/* Desktop answer progress */}
        <div
          className="hidden lg:block w-full bg-base-300 rounded-full h-2 mb-5"
          role="progressbar"
          aria-label="Questions answered"
          aria-valuemin={0}
          aria-valuemax={questions.length}
          aria-valuenow={answeredCount}
        >
          <div
            className="bg-primary h-2 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          ></div>
        </div>

        {/* Compact question stepper for smaller screens */}
        <div className="lg:hidden mb-4 border-b border-base-300/70 pb-3">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm font-bold text-base-content">
              Your progress
            </span>
            <span className="ml-auto text-xs font-semibold text-base-content/70">
              {answeredCount}/{questions.length} answered
            </span>
          </div>
          <div className="w-full min-w-0 max-w-full overflow-x-auto scrollbar-hide">
            <div
              className="relative flex items-start"
              style={{ width: `max(100%, ${questions.length * 40}px)` }}
            >
              {questions.length > 1 && (
                <span
                  className="absolute top-[14px] h-1 rounded-full bg-base-300"
                  style={{
                    left: `calc(${50 / questions.length}% + 12px)`,
                    right: `calc(${50 / questions.length}% + 12px)`,
                  }}
                  role="progressbar"
                  aria-label="Questions answered"
                  aria-valuemin={0}
                  aria-valuemax={questions.length}
                  aria-valuenow={answeredCount}
                >
                  <span
                    className="block h-full rounded-full bg-primary transition-[width] duration-300"
                    style={{ width: `${stepperProgress}%` }}
                  />
                </span>
              )}
              {questions.map((question, index) => {
                const isAnswered = isQuestionAnswered(question, index);
                const isCurrent = index === currentQuestionIndex;

                return (
                  <button
                    key={question.id || question._id || index}
                    type="button"
                    onClick={() => jumpToQuestion(index)}
                    aria-current={isCurrent ? "step" : undefined}
                    aria-label={`Question ${index + 1}, ${isAnswered ? "answered" : "not answered"}${isCurrent ? ", current question" : ""}`}
                    className="relative flex min-w-10 flex-1 flex-col items-center gap-1.5 py-1"
                  >
                    <span
                      className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs font-bold transition-all ${
                        isAnswered
                          ? "border-primary bg-primary text-primary-content"
                          : isCurrent
                            ? "border-primary bg-base-100 text-primary ring-2 ring-primary/20"
                            : "border-base-300 bg-base-100 text-base-content/70"
                      }`}
                    >
                      {isAnswered ? <CheckCircle2 className="h-4 w-4" /> : null}
                    </span>
                    <span
                      className={`relative z-10 rounded-md px-1.5 py-0.5 text-xs font-bold ${
                        isAnswered
                          ? "bg-primary/10 text-primary"
                          : isCurrent
                            ? "bg-base-200 text-base-content"
                            : "text-base-content/70"
                      }`}
                    >
                      {index + 1}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-4 flex-grow">
          {/* Main Question Area */}
          <div className="w-full lg:w-2/3 flex flex-col">
            <div className="bg-transparent rounded-none shadow-none border-0 p-0 sm:bg-base-100 sm:rounded-xl sm:shadow-sm sm:border sm:border-base-300 sm:p-6 flex-grow">
              <div className="sm:hidden mb-4 flex items-center justify-between gap-2 border-b border-base-300/70 pb-3">
                <button
                  type="button"
                  onClick={prevQuestion}
                  disabled={currentQuestionIndex === 0}
                  aria-label="Previous question"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-base-300 bg-base-200/70 text-base-content transition-all duration-150 hover:scale-105 hover:border-primary/50 hover:bg-primary/10 hover:text-primary active:scale-95 active:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100 disabled:active:scale-100"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <span className="text-sm font-bold text-base-content">
                  Question {currentQuestionIndex + 1} of {questions.length}
                </span>
                <button
                  type="button"
                  onClick={nextQuestion}
                  disabled={isLastQuestion}
                  aria-label="Next question"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-base-300 bg-base-200/70 text-base-content transition-all duration-150 hover:scale-105 hover:border-primary/50 hover:bg-primary/10 hover:text-primary active:scale-95 active:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100 disabled:active:scale-100"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
              <h3 className="text-lg sm:text-xl font-bold sm:font-medium text-base-content mb-4 sm:mb-6 border-b border-base-300/70 pb-4 sm:border-0 sm:pb-0 whitespace-pre-line break-words">
                {currentQuestion.question ||
                  currentQuestion.text ||
                  currentQuestion.description ||
                  "Question text not available"}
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
                      className={`w-full text-left p-3 sm:p-4 rounded-lg border-2 transition-all ${
                        isLocked
                          ? "cursor-not-allowed opacity-90"
                          : "cursor-pointer"
                      } ${
                        isSelected
                          ? "border-primary bg-primary/10"
                          : "border-base-300 hover:border-indigo-300 hover:bg-base-200"
                      }`}
                    >
                      <div className="flex min-w-0 items-center">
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
                          className={`min-w-0 break-words text-base ${isSelected ? "text-base-content font-medium" : "text-base-content"}`}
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
            <div className="hidden sm:flex items-center justify-between mt-6">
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
          <div className="hidden lg:block lg:w-1/3">
            <div className="bg-base-100 rounded-xl shadow-sm border border-base-300 p-4 sm:p-6 lg:sticky lg:top-6">
              <h4 className="text-sm font-bold text-base-content uppercase tracking-wider mb-4">
                Question Navigator
              </h4>

              <div className="grid grid-cols-5 gap-2 mb-6">
                {questions.map((q, idx) => {
                  const isAnswered = isQuestionAnswered(q, idx);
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

        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-base-300 bg-base-100/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur sm:hidden">
          <button
            type="button"
            onClick={() => setShowConfirmModal(true)}
            className="flex min-h-12 w-full items-center justify-center rounded-xl bg-primary px-4 text-base font-bold text-primary-content transition-opacity hover:opacity-90"
          >
            Submit Quiz
          </button>
        </div>

        {/* Confirmation Modal */}
        {showConfirmModal &&
          createPortal(
            <div
              className="fixed inset-0 z-[100] flex items-center justify-center p-4"
              style={{
                paddingTop: "max(1rem, env(safe-area-inset-top))",
                paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
              }}
              aria-labelledby="modal-title"
              role="dialog"
              aria-modal="true"
            >
              <div
                className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
                aria-hidden="true"
                onClick={() => setShowConfirmModal(false)}
              />
              <div
                className="relative z-10 w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto bg-base-100 rounded-lg px-4 pt-5 pb-4 text-left shadow-xl transform transition-all sm:p-6"
                style={{
                  maxHeight:
                    "calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom) - 2rem)",
                }}
              >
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
            </div>,
            document.body,
          )}
      </div>
    </div>
  );
};

export default QuizActive;
