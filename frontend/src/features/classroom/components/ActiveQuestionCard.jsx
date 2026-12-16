import React, { memo } from "react";
import {
  Clock,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import AutoScrollText from "../../../components/common/AutoScrollText";
import { formatTime } from "../../../utils/formatTime";

const ActiveQuestionCard = memo(function ActiveQuestionCard({
  currentQuestionIndex,
  totalQuestions,
  category,
  timeRemaining,
  isTimerPaused,
  onToggleTimerPause,
  onPrev,
  onNext,
  isLastQuestion,
  currentQuestion,
  isAnswerRevealed,
  classResponses,
  onRevealAnswer,
}) {
  return (
    <div className="bg-transparent border-0 shadow-none p-0 sm:bg-base-100 sm:rounded-2xl sm:shadow-sm sm:border sm:border-base-200 sm:p-4 lg:p-5 flex flex-col h-full">
      {/* Question Header */}
      <div className="flex flex-wrap md:flex-nowrap justify-between items-center gap-2 pb-3 sm:pb-4 mb-3 sm:mb-4 border-b border-base-200">
        <div className="flex items-center gap-2 min-w-0 w-full md:w-auto md:flex-1">
          <h2 className="text-sm sm:text-base lg:text-lg font-extrabold text-base-content shrink-0 whitespace-nowrap">
            Q{currentQuestionIndex + 1} of {totalQuestions}
          </h2>
          <div
            title={category || "General"}
            className="h-7 sm:h-8 flex-initial max-w-full md:max-w-[14rem] lg:max-w-[16rem] bg-primary/10 text-primary px-2.5 rounded-sm flex items-center overflow-hidden min-w-0"
          >
            <AutoScrollText
              as="span"
              text={category || "General"}
              className="text-[11px] sm:text-xs font-bold tracking-wide"
              containerClassName="w-full min-w-0"
            />
          </div>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-2 w-full md:w-auto shrink-0">
          {/* Fixed-size Timer Capsule */}
          <div className="h-7 sm:h-8 flex items-center gap-1.5 bg-base-200/80 border border-base-300 rounded-sm px-2 sm:px-2.5 shrink-0">
            <Clock size={13} className="text-primary shrink-0" />
            <span className="font-mono font-black text-xs sm:text-sm text-base-content w-10 sm:w-11 text-center">
              {formatTime(timeRemaining)}
            </span>
            <button
              onClick={onToggleTimerPause}
              className="h-5 sm:h-6 px-1.5 sm:px-2 rounded-sm bg-amber-500/15 hover:bg-amber-500/25 text-amber-500 text-[11px] sm:text-xs font-bold flex items-center gap-1 transition-colors border border-amber-500/25 cursor-pointer shrink-0 whitespace-nowrap"
            >
              {isTimerPaused ? (
                <>
                  <Play size={10} fill="currentColor" /> Resume
                </>
              ) : (
                <>
                  <Pause size={10} fill="currentColor" /> Pause
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={onPrev}
              disabled={currentQuestionIndex === 0}
              className="h-7 sm:h-8 flex items-center gap-1 px-2 sm:px-2.5 border border-base-200 rounded-sm text-base-content/70 font-bold text-xs hover:bg-base-200 disabled:opacity-30 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft size={14} /> Prev
            </button>
            <button
              onClick={onNext}
              disabled={isLastQuestion}
              className="h-7 sm:h-8 flex items-center gap-1 px-2 sm:px-2.5 border border-base-200 rounded-sm text-base-content/70 font-bold text-xs hover:bg-base-200 disabled:opacity-30 transition-colors cursor-pointer whitespace-nowrap"
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {currentQuestion ? (
        <>
          {/* Question Text */}
          <h3 className="text-base sm:text-xl lg:text-2xl font-bold text-base-content mb-3 sm:mb-5 leading-snug whitespace-pre-line">
            {currentQuestion.question ||
              currentQuestion.text ||
              currentQuestion.questionText ||
              currentQuestion.description ||
              "Question text not available"}
          </h3>

          {/* Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 mb-3 sm:mb-5">
            {currentQuestion.options.map((option, idx) => {
              const label = String.fromCharCode(65 + idx);
              const correctOption =
                currentQuestion.correctAnswer || currentQuestion.correctOption;
              const isCorrect = isAnswerRevealed && option === correctOption;

              let cardClass = "bg-base-100 border-base-200 text-base-content";
              let circleClass = "border-base-200 text-base-content/50 font-bold";

              if (isCorrect) {
                cardClass = "bg-success/10 border-success text-success shadow-sm ring-1 ring-success";
                circleClass = "bg-success border-success text-success-content";
              } else if (isAnswerRevealed) {
                cardClass = "bg-base-200 border-base-200 text-base-content/40 opacity-60";
                circleClass = "border-base-200 text-base-content/40";
              }

              return (
                <div
                  key={idx}
                  className={`p-2.5 sm:p-3 rounded-xl border-2 flex items-center gap-2.5 sm:gap-3 transition-all ${cardClass}`}
                >
                  <div
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 flex items-center justify-center text-xs shrink-0 ${circleClass}`}
                  >
                    {label}
                  </div>
                  <span className="text-sm sm:text-base font-semibold flex-1 break-words">
                    {option}
                  </span>
                  {classResponses[label] > 0 && (
                    <span className="bg-primary/10 text-primary px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-xs sm:text-sm font-bold shadow-sm shrink-0">
                      {classResponses[label]}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Explanation if revealed */}
          {isAnswerRevealed && currentQuestion.explanation && (
            <div className="mb-4 sm:mb-6 bg-info/10 border border-info/30 rounded-xl p-3 sm:p-4 text-xs sm:text-sm">
              <h4 className="font-bold text-info mb-1 flex items-center gap-2">
                <Sparkles size={15} /> Explanation
              </h4>
              <p className="text-base-content/90">{currentQuestion.explanation}</p>
            </div>
          )}
        </>
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <span className="loading loading-spinner loading-lg text-primary"></span>
        </div>
      )}

      <div className="mt-auto"></div>

      {/* Bottom Actions Row: Reveal Answer + Next Question */}
      <div className="grid grid-cols-2 gap-2 sm:gap-3 pt-3 sm:pt-4 border-t border-base-200">
        <button
          onClick={onRevealAnswer}
          disabled={isAnswerRevealed || !currentQuestion}
          className="bg-[#d9663b] hover:bg-[#c25a34] disabled:bg-base-200 disabled:text-base-content/40 text-white rounded-xl flex flex-col items-center justify-center p-2.5 sm:p-3 shadow-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <div className="flex items-center gap-1.5 sm:gap-2 font-bold text-xs sm:text-base sm:mb-0.5">
            <CheckCircle2 size={16} /> Reveal Answer
          </div>
          <div className="hidden sm:block text-xs opacity-80">
            Show correct answer to all students
          </div>
        </button>

        <button
          onClick={onNext}
          disabled={isLastQuestion}
          className="bg-base-200 hover:bg-base-300 border border-base-300 disabled:opacity-40 text-base-content rounded-xl flex flex-col items-center justify-center p-2.5 sm:p-3 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <div className="flex items-center gap-1 sm:gap-2 font-bold text-xs sm:text-base sm:mb-0.5">
            Next Question <ChevronRight size={16} />
          </div>
          <div className="hidden sm:block text-xs text-base-content/60">
            Move to the next question
          </div>
        </button>
      </div>
    </div>
  );
});

export default ActiveQuestionCard;
