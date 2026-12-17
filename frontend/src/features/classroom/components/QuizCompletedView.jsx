import React, { useState, lazy, Suspense, memo } from "react";
import toast from "react-hot-toast";
import {
  Unlock,
  Lock,
  Sparkles,
  CheckCircle2,
  BookMarked,
  Trophy,
  Eye,
} from "lucide-react";

const CardsPreviewModal = lazy(() => import("./CardsPreviewModal"));
const AchievementModal = lazy(() => import("../../achievement/AchievementModal"));

const QuizCompletedView = memo(function QuizCompletedView({
  joinedStudents,
  studentScores,
  studentCorrectCount,
  studentViolations,
  endedAtQuestionCount,
  questions,
  cumulativeStudentAnswers,
  currentQuiz,
  sessionCode,
  resultsReleased,
  setResultsReleased,
  summaryReleased,
  setSummaryReleased,
  cardsReleased,
  setCardsReleased,
  releaseResults,
  releaseSummary,
  releaseCards,
  handleReleaseResults,
  handleReleaseSummary,
  saveSessionResult,
}) {
  const [showCardsPreviewModal, setShowCardsPreviewModal] = useState(false);
  const [previewCardData, setPreviewCardData] = useState(null);

  const effectiveTotalQuestions = endedAtQuestionCount ?? questions.length;
  const sortedStudents = [...joinedStudents].sort(
    (a, b) => (studentScores[b.roll] || 0) - (studentScores[a.roll] || 0)
  );

  const handleReleaseOverall = () => {
    const resultPayload = {
      studentScores,
      joinedStudents,
      totalQuestions: effectiveTotalQuestions,
      topic: currentQuiz?.category || sessionCode,
      releaseCardsToo: true,
      questions: questions.slice(0, effectiveTotalQuestions).map((q) => ({
        id: q.id,
        question: q.question,
        options: q.options,
        correctAnswer: q.correctAnswer || q.correctOption,
        explanation: q.explanation,
      })),
      cumulativeAnswers: cumulativeStudentAnswers,
    };
    setResultsReleased(true);
    releaseResults(resultPayload);
    setSummaryReleased(true);
    releaseSummary();
    setCardsReleased(true);
    releaseCards();
    saveSessionResult?.();
    toast.success("Ranks, Summary & Achievement Cards sent!");
  };

  return (
    <div className="flex-1 bg-base-100 rounded-2xl shadow-sm border border-base-200 flex flex-col p-8">
      <div className="flex justify-between items-center mb-8 border-b border-base-200 pb-4">
        <div>
          <h2 className="text-xl font-bold text-base-content">Leaderboard Management</h2>
          <p className="text-base-content/60 mt-1 font-medium">
            Submissions: {joinedStudents.length}
          </p>
        </div>
        <div
          className={`px-4 py-2 rounded-full font-bold flex items-center gap-2 ${
            resultsReleased
              ? "bg-success/10 text-success border border-success/20"
              : "bg-warning/10 text-warning border border-warning/20"
          }`}
        >
          {resultsReleased ? (
            <>
              <Unlock size={18} /> Results: Released
            </>
          ) : (
            <>
              <Lock size={18} /> Results: Hidden
            </>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-base-200 text-base-content/70 uppercase text-xs tracking-wider font-bold">
            <tr>
              <th className="p-4 rounded-tl-lg">Student</th>
              <th className="p-4">Roll No</th>
              <th className="p-4 text-center">Score</th>
              <th className="p-4 text-center">Correct</th>
              <th className="p-4 text-center">Violations</th>
              <th className="p-4 rounded-tr-lg" />
            </tr>
          </thead>
          <tbody className="divide-y divide-base-200/50">
            {sortedStudents.map((student, index) => {
              const vData = studentViolations[student.roll];
              return (
                <tr key={student.roll} className="hover:bg-base-200/50 transition-colors">
                  <td className="p-4 flex items-center gap-3">
                    <span className="font-bold text-base-content/40 w-6">#{index + 1}</span>
                    <div>
                      <span className="font-bold text-base-content">{student.name}</span>
                      {student.isWildcard && (
                        <span className="ml-2 text-[10px] bg-purple-500/20 text-purple-400 px-1.5 py-0.5 rounded uppercase font-bold tracking-wider border border-purple-500/30">
                          WC
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="p-4 text-base-content/60 font-mono text-sm">{student.roll}</td>
                  <td className="p-4 text-center font-bold text-primary text-lg">
                    {studentScores[student.roll] || 0}
                  </td>
                  <td className="p-4 text-center text-base-content/70 font-medium">
                    {studentCorrectCount[student.roll] || 0} / {effectiveTotalQuestions}
                  </td>
                  <td className="p-4 text-center">
                    {vData ? (
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                          vData.locked
                            ? "bg-error/10 text-error border-error/20"
                            : vData.count >= 2
                              ? "bg-warning/10 text-warning border-warning/20"
                              : "bg-success/10 text-success border-success/20"
                        }`}
                      >
                        {vData.locked ? "🔒 Locked" : `⚠️ ${vData.count}`}
                      </span>
                    ) : (
                      <span className="text-base-content/20">—</span>
                    )}
                  </td>
                  <td className="p-4" />
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-6 pt-5 border-t border-base-200">
        <div className="bg-base-200/40 border border-base-300 rounded-2xl p-3 sm:p-4 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          <button
            onClick={handleReleaseOverall}
            className="px-4 sm:px-5 py-2.5 rounded-xl bg-gradient-to-r from-primary to-secondary text-white font-bold text-xs sm:text-sm shadow-md hover:opacity-95 active:scale-95 transition-all flex items-center gap-2"
          >
            <Sparkles size={16} />{" "}
            {resultsReleased && summaryReleased && cardsReleased
              ? "Re-release Overall"
              : "Release Overall"}
          </button>

          <button
            onClick={handleReleaseResults}
            className="px-4 sm:px-5 py-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-bold text-xs sm:text-sm transition-all active:scale-95 flex items-center gap-2"
          >
            <CheckCircle2 size={16} /> {resultsReleased ? "Re-release Rank" : "Release Rank"}
          </button>

          <button
            onClick={handleReleaseSummary}
            className="px-4 sm:px-5 py-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/40 font-bold text-xs sm:text-sm transition-all active:scale-95 flex items-center gap-2"
          >
            <BookMarked size={16} /> {summaryReleased ? "Re-release Summary" : "Release Summary"}
          </button>

          <button
            onClick={() => {
              setCardsReleased(true);
              releaseCards();
              toast.success("Achievement cards sent to all students!");
            }}
            className="px-4 sm:px-5 py-2.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 font-bold text-xs sm:text-sm transition-all active:scale-95 flex items-center gap-2"
          >
            <Trophy size={16} /> {cardsReleased ? "Re-release Card" : "Release Card"}
          </button>

          <div className="hidden sm:block w-px h-7 bg-base-300 mx-1" />

          <button
            onClick={() => setShowCardsPreviewModal(true)}
            className="px-4 sm:px-5 py-2.5 rounded-xl bg-base-100 hover:bg-base-300 text-base-content border border-base-300 font-bold text-xs sm:text-sm transition-all active:scale-95 flex items-center gap-2"
          >
            <Eye size={16} /> Preview Card
          </button>
        </div>
      </div>

      <Suspense fallback={null}>
        <CardsPreviewModal
          isOpen={showCardsPreviewModal}
          onClose={() => setShowCardsPreviewModal(false)}
          joinedStudents={joinedStudents}
          studentScores={studentScores}
          totalQuestions={effectiveTotalQuestions}
          topic={currentQuiz?.category || sessionCode}
        />
        <AchievementModal
          isOpen={!!previewCardData}
          onClose={() => setPreviewCardData(null)}
          cardData={previewCardData}
        />
      </Suspense>
    </div>
  );
});

export default QuizCompletedView;
