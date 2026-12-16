import React, { useState } from "react";
import { Trophy, Eye, Download, X } from "lucide-react";
import AchievementCard, { exportAchievementPng } from "../../achievement/AchievementCard";

const CardsPreviewModal = ({
  isOpen,
  onClose,
  joinedStudents,
  studentScores,
  totalQuestions,
  topic,
}) => {
  const [expandedCardRoll, setExpandedCardRoll] = useState(null);
  const [cardsPage, setCardsPage] = useState(1);

  if (!isOpen) return null;

  const perPage = 10;
  const sortedStudents = [...joinedStudents].sort(
    (a, b) => (studentScores[b.roll] || 0) - (studentScores[a.roll] || 0)
  );
  const totalPages = Math.ceil(sortedStudents.length / perPage);
  const startIdx = (cardsPage - 1) * perPage;
  const pageStudents = sortedStudents.slice(startIdx, startIdx + perPage);

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-6 animate-in fade-in">
      <div
        className="bg-base-100 border border-base-200 rounded-3xl shadow-2xl w-full max-w-5xl flex flex-col overflow-hidden"
        style={{ height: "80vh" }}
      >
        <div className="px-5 py-4 border-b border-base-300 flex items-center justify-between bg-base-200/50">
          <div className="flex items-center gap-2.5">
            <Trophy className="text-primary" size={20} />
            <h3 className="font-bold text-base sm:text-lg text-base-content">
              All Participants Achievement Cards ({joinedStudents.length})
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-base-300 text-base-content/70 transition-colors"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto scroll-smooth space-y-2.5 flex-1">
          {joinedStudents.length === 0 ? (
            <div className="py-16 text-center text-base-content/50 text-sm font-medium">
              No participants yet.
            </div>
          ) : (
            pageStudents.map((student, idx) => {
              const rank = startIdx + idx + 1;
              const isExpanded = expandedCardRoll === student.roll;
              const scoreVal = studentScores[student.roll] || 0;
              const cardData = {
                rank,
                studentName: student.name,
                topic,
                scoreText: `${scoreVal}/${totalQuestions * 100}`,
                dateText: new Date().toLocaleDateString(),
              };

              const rankRowClass =
                rank === 1
                  ? "bg-amber-500/10 border-amber-500/40"
                  : rank === 2
                    ? "bg-cyan-500/10 border-cyan-500/40"
                    : rank === 3
                      ? "bg-purple-500/10 border-purple-500/40"
                      : "bg-base-200/40 border-base-300";

              const rankBadgeClass =
                rank === 1
                  ? "bg-amber-500 text-amber-950"
                  : rank === 2
                    ? "bg-cyan-400 text-slate-950"
                    : rank === 3
                      ? "bg-purple-500 text-white"
                      : "bg-primary/15 text-primary";

              return (
                <div
                  key={student.roll}
                  ref={(el) => {
                    if (isExpanded && el) {
                      setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 320);
                    }
                  }}
                  className={`border rounded-xl overflow-hidden ${rankRowClass}`}
                >
                  <div
                    onClick={() => setExpandedCardRoll(isExpanded ? null : student.roll)}
                    className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 cursor-pointer hover:bg-base-200/50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-full font-black text-xs flex items-center justify-center shrink-0 ${rankBadgeClass}`}
                      >
                        #{rank}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-base-content truncate">{student.name}</p>
                        <p className="text-xs text-base-content/60 truncate">
                          Roll: {student.roll} • Score: {cardData.scoreText}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => setExpandedCardRoll(isExpanded ? null : student.roll)}
                        className="px-2.5 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 text-xs font-bold flex items-center gap-1"
                      >
                        <Eye size={13} /> {isExpanded ? "Hide" : "Preview"}
                      </button>
                      <button
                        onClick={() => exportAchievementPng(cardData)}
                        className="px-2.5 py-1.5 rounded-lg bg-secondary/10 text-secondary hover:bg-secondary/20 text-xs font-bold flex items-center gap-1"
                      >
                        <Download size={13} /> Download
                      </button>
                    </div>
                  </div>
                  <div
                    className={`grid transition-all duration-500 ease-out ${
                      isExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="p-3 sm:p-4 border-t border-base-300 bg-base-100/60">
                        <div className="max-w-2xl mx-auto w-full">
                          <AchievementCard {...cardData} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {totalPages > 1 && (
          <div className="px-5 py-3 border-t border-base-300 bg-base-200/40 flex items-center justify-center gap-1.5 flex-wrap">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => {
                  setCardsPage(page);
                  setExpandedCardRoll(null);
                }}
                className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
                  cardsPage === page
                    ? "bg-primary text-primary-content shadow-sm"
                    : "bg-base-100 text-base-content/70 hover:bg-base-300 border border-base-300"
                }`}
              >
                {page}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CardsPreviewModal;
