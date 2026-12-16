import React from "react";
import { Trophy, ArrowRight, BookMarked, Sparkles, Eye, Download } from "lucide-react";
import AchievementCard, { exportAchievementPng } from "../../achievement/AchievementCard";
import AchievementModal from "../../achievement/AchievementModal";

const StudentResultView = ({
  studentInfo,
  personalResult,
  myRank,
  ribbons,
  summaryReleased,
  cardsReleased,
  showAchievementModal,
  setShowAchievementModal,
  onShowLeaderboard,
  onOpenSummary,
  onRequestExit,
  exitModal,
  topic,
}) => {
  const cardData = {
    rank: personalResult.rank,
    studentName: studentInfo?.name || "Student",
    topic,
    scoreText: `${personalResult.score ?? 0}/${(personalResult.totalQuestions || 0) * 100}`,
    dateText: new Date().toLocaleDateString(),
  };

  return (
    <div className="min-h-screen bg-[#0c0524] flex flex-col relative overflow-x-hidden md:p-6">
      {exitModal}

      {/* Background Radial Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[150vw] h-[60vh] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/40 via-purple-900/10 to-transparent pointer-events-none" />

      {/* Ribbons */}
      {ribbons.map((r, i) => (
        <div
          key={i}
          className="ribbon-float pointer-events-none absolute rounded-sm opacity-90 shadow-lg"
          style={{
            top: r.top,
            left: r.left,
            right: r.right,
            width: r.w,
            height: r.h,
            background: r.color,
            "--rot": `${r.rotate}deg`,
            transform: `rotate(${r.rotate}deg)`,
            animationDelay: r.delay,
            borderRadius: "3px",
            zIndex: 1,
          }}
        />
      ))}

      {/* Centered Card on Big Screens */}
      <div className="relative z-10 flex-1 flex flex-col w-full md:flex-initial md:max-w-lg md:mx-auto md:my-auto md:rounded-3xl md:border md:border-white/15 md:bg-white/5 md:backdrop-blur-md md:p-6 md:shadow-2xl">
        {/* Header Content */}
        <div className="relative z-10 flex flex-col items-center pt-4 sm:pt-5 px-3 w-full">
          <h2 className="text-white font-black text-2xl sm:text-3xl leading-tight">Congratulations,</h2>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="text-yellow-400 text-2xl drop-shadow-md">›</span>
            <h3 className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 to-amber-500 font-black text-2xl sm:text-3xl italic drop-shadow-md">
              {studentInfo.name}!
            </h3>
            <span className="text-yellow-400 text-2xl drop-shadow-md">‹</span>
            <span className="text-xl ml-0.5 -rotate-12 drop-shadow-md">🎓</span>
          </div>
        </div>

        {/* Compact Trophy Area */}
        <div className="relative z-10 flex justify-center items-center mt-3 mb-3 min-h-[115px] sm:min-h-[130px]">
          <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-32 h-7 rounded-[100%] bg-purple-900/50 border border-purple-500/50 shadow-[0_0_20px_rgba(168,85,247,0.5)]" />
          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 w-24 h-6 rounded-[100%] bg-purple-800 border-2 border-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.7)]" />

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-36 h-36 border border-yellow-500/20 rounded-full ring-spin rotate-[60deg] scale-y-50" />
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 border border-indigo-400/30 rounded-full ring-spin rotate-[-30deg] scale-y-50"
            style={{ animationDirection: "reverse" }}
          />

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 bg-yellow-500/20 rounded-full blur-xl glow-pulse" />

          <div
            className="trophy-bounce text-[68px] sm:text-[76px] select-none leading-none relative z-10"
            style={{ filter: "drop-shadow(0 8px 18px rgba(251,191,36,0.55))" }}
          >
            🏆
          </div>

          <div className="absolute bottom-3 right-[calc(50%-38px)] w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-yellow-300 to-amber-600 p-[2px] shadow-xl z-20">
            <div className="w-full h-full rounded-full bg-gradient-to-b from-yellow-100 to-yellow-400 flex flex-col items-center justify-center shadow-inner">
              <span className="text-amber-900 font-black text-xs sm:text-sm leading-none tracking-tighter">#{myRank}</span>
            </div>
          </div>
        </div>

        {/* Bottom Card Area */}
        <div className="relative z-10 px-3 sm:px-4 w-full flex flex-col gap-2.5 pb-4">
          {/* Score Box */}
          <div className="bg-gradient-to-br from-[#2b175c]/95 via-[#211542]/95 to-[#160d33]/95 backdrop-blur-md border border-purple-500/40 shadow-[0_0_24px_rgba(139,43,226,0.25)] rounded-2xl py-3 px-4 flex flex-col items-center relative overflow-hidden">
            <div className="absolute top-0 w-full h-0.5 bg-gradient-to-r from-transparent via-purple-400/60 to-transparent" />

            <div className="flex items-center gap-1.5 mb-0.5 text-white/90">
              <span className="text-yellow-400 text-xs">👑</span>
              <span className="font-bold text-xs tracking-widest uppercase">Your Score</span>
            </div>

            <div className="flex items-center gap-6">
              <span className="text-yellow-300/40 text-4xl">🌿</span>
              <span className="text-white font-black text-5xl tracking-tight leading-none drop-shadow-[0_2px_10px_rgba(255,255,255,0.3)]">
                {personalResult.score}
              </span>
              <span className="text-yellow-300/40 text-4xl scale-x-[-1]">🌿</span>
            </div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white rounded-2xl p-3 flex items-center gap-3 shadow-lg">
              <div className="w-10 h-10 rounded-full bg-purple-600 flex items-center justify-center shrink-0">
                <span className="text-white text-lg">📋</span>
              </div>
              <div>
                <div className="text-gray-500 text-[10px] font-black uppercase tracking-wider leading-none mb-1">
                  Total
                  <br />
                  Questions
                </div>
                <div className="text-purple-700 font-black text-xl leading-none">{personalResult.totalQuestions}</div>
              </div>
            </div>

            <div className="bg-[#dcfce7] rounded-xl p-2.5 flex items-center gap-2.5 shadow-md">
              <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center shrink-0">
                <Trophy size={15} className="text-white" />
              </div>
              <div>
                <div className="text-gray-500 text-[9px] font-black uppercase tracking-wider leading-none mb-0.5">Completion</div>
                <div className="text-green-700 font-black text-base sm:text-lg leading-none">100%</div>
              </div>
            </div>
          </div>

          {/* Buttons */}
          <div className={`grid gap-2 ${summaryReleased ? "grid-cols-2" : "grid-cols-1"}`}>
            <button
              onClick={onShowLeaderboard}
              className="w-full py-2.5 sm:py-3 px-2.5 sm:px-4 rounded-xl bg-white text-blue-900 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 sm:gap-2 shadow-md active:scale-95 transition-transform"
            >
              <Trophy size={15} className="text-blue-600 shrink-0" />
              <span className="truncate">Leaderboard</span>
              <ArrowRight size={14} className="text-blue-600 shrink-0" />
            </button>

            {summaryReleased && (
              <button
                onClick={onOpenSummary}
                className="w-full py-2.5 sm:py-3 px-2.5 sm:px-4 rounded-xl bg-gradient-to-r from-yellow-300 to-amber-500 text-amber-950 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 sm:gap-2 shadow-md active:scale-95 transition-transform"
              >
                <BookMarked size={15} className="shrink-0" />
                <span className="truncate">Summary</span>
                <ArrowRight size={14} className="shrink-0" />
              </button>
            )}
          </div>

          {cardsReleased && (
            <div className="bg-[#1b1448]/90 border border-purple-500/40 rounded-2xl p-3.5 sm:p-4 shadow-xl space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Sparkles size={16} className="text-amber-300 shrink-0" />
                  <span className="text-white font-extrabold text-xs sm:text-sm truncate">Achievement Unlocked</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => setShowAchievementModal(true)}
                    className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] sm:text-xs font-bold flex items-center gap-1 transition-colors"
                  >
                    <Eye size={13} />
                    <span>Preview</span>
                  </button>
                  <button
                    onClick={() => exportAchievementPng(cardData)}
                    className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-amber-950 text-[11px] sm:text-xs font-extrabold flex items-center gap-1 transition-colors"
                  >
                    <Download size={13} />
                    <span>Download</span>
                  </button>
                </div>
              </div>
              <AchievementCard {...cardData} />
              <AchievementModal
                isOpen={showAchievementModal}
                onClose={() => setShowAchievementModal(false)}
                cardData={cardData}
              />
            </div>
          )}

          <button
            onClick={onRequestExit}
            className="w-full py-3 mt-1 flex items-center justify-center gap-2 text-white/60 font-bold hover:text-white transition-colors"
          >
            🏠 Close &amp; Return Home
          </button>
        </div>
      </div>
    </div>
  );
};

export default StudentResultView;
