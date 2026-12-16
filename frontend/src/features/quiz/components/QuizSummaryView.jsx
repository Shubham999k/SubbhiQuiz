import React, { useEffect, useRef, useState, memo } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  Info,
  CircleHelp,
  XCircle,
  X,
} from "lucide-react";

const QuizSummaryView = memo(function QuizSummaryView({
  summaryData,
  questions,
  answers,
  questionScores,
  onNavigate,
}) {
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
  const totalPoints = Object.values(questionScores || {}).reduce(
    (s, p) => s + p,
    0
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
                      The lightbulb marks the explanation shown below the answer
                      options.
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
            onClick={() => onNavigate("/categories")}
            aria-label="Back to categories"
            title="Back to categories"
            className="sm:hidden shrink-0 inline-flex items-center gap-1 rounded-md border border-base-300 px-2 py-1 text-xs font-semibold text-base-content/80 hover:bg-base-200 hover:text-base-content transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back
          </button>
          <button
            type="button"
            onClick={() => onNavigate("/categories")}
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
                <p className="text-xl font-black text-base-content">{total}</p>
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
            {qs.map((q, idx) => {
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
                        const isThisChosen = chosen === opt || chosen === oIdx;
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
            onClick={() => onNavigate("/categories")}
            className="min-w-0 py-2.5 px-2 sm:px-4 rounded-xl border border-base-300 bg-base-200 text-xs sm:text-sm font-bold leading-tight text-center text-base-content hover:bg-base-300 transition-colors cursor-pointer"
          >
            Back to Categories
          </button>
          <button
            type="button"
            onClick={() => onNavigate("/history")}
            className="min-w-0 py-2.5 px-2 sm:px-4 rounded-xl bg-primary text-xs sm:text-sm font-bold leading-tight text-center text-primary-content hover:brightness-95 transition-all cursor-pointer"
          >
            View History
          </button>
        </div>
      </div>
    </div>
  );
});

export default QuizSummaryView;
