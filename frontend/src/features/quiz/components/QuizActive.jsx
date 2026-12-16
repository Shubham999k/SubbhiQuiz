import React from "react";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";
import { useQuizActiveSession } from "../hooks/useQuizActiveSession";
import { formatTime } from "../../../utils/formatTime";
import QuizSummaryView from "./QuizSummaryView";
import QuizSubmitModal from "./QuizSubmitModal";

const QuizActive = () => {
  const {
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
  } = useQuizActiveSession();

  if (summaryData) {
    return (
      <QuizSummaryView
        summaryData={summaryData}
        questions={questions}
        answers={answers}
        questionScores={questionScores}
        onNavigate={navigate}
      />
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
        <QuizSubmitModal
          isOpen={showConfirmModal}
          onClose={() => setShowConfirmModal(false)}
          onSubmit={handleManualSubmit}
          isSubmitting={isSubmitting}
          answeredCount={answeredCount}
          totalQuestions={questions.length}
        />
      </div>
    </div>
  );
};

export default QuizActive;
