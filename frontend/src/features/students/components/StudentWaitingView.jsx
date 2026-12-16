import React from "react";
import { CheckCircle2, Loader2, BookMarked, Trophy } from "lucide-react";

const StudentWaitingView = ({
  summaryReleased,
  cardsReleased,
  onOpenSummary,
  onOpenCardModal,
}) => (
  <div className="min-h-screen bg-primary/10 flex flex-col">
    <header className="bg-primary text-white p-4 shadow-md flex items-center justify-center">
      <h1 className="text-xl font-bold tracking-wider">SUBBHI-QUIZ CLASSROOM</h1>
    </header>
    <main className="flex-1 flex items-center justify-center p-4">
      <div className="bg-base-100 p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-xl max-w-md w-full">
        <div className="flex items-center gap-3 text-left pb-4 mb-4 border-b border-base-300">
          <div className="w-12 h-12 sm:w-14 sm:h-14 bg-primary/20 rounded-full flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6 sm:w-7 sm:h-7 text-primary" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl font-bold text-base-content leading-tight">Quiz Submitted!</h2>
            <p className="text-base-content/70 text-xs sm:text-sm mt-0.5">Your answers have been recorded safely.</p>
          </div>
        </div>
        <div className="bg-base-200 p-4 sm:p-5 rounded-2xl border border-base-300 text-center mb-4 last:mb-0">
          <Loader2 className="w-7 h-7 sm:w-8 sm:h-8 text-primary animate-spin mx-auto mb-3" />
          <p className="font-bold text-base-content text-sm sm:text-base mb-1">Waiting for instructor</p>
          <p className="text-xs sm:text-sm text-base-content/70">Please wait for the instructor to release the results.</p>
        </div>
        {summaryReleased && (
          <button
            onClick={onOpenSummary}
            className="w-full py-3 rounded-xl bg-amber-100 text-amber-800 font-bold border border-amber-300 flex items-center justify-center gap-2 hover:bg-amber-200 transition-colors"
          >
            <BookMarked size={18} /> View Answer Summary
          </button>
        )}
        {cardsReleased && (
          <button
            onClick={onOpenCardModal}
            className="w-full mt-2 py-3 rounded-xl bg-primary/15 text-primary font-bold border border-primary/30 flex items-center justify-center gap-2 hover:bg-primary/25 transition-colors"
          >
            <Trophy size={18} /> View Achievement Card
          </button>
        )}
      </div>
    </main>
  </div>
);

export default StudentWaitingView;
