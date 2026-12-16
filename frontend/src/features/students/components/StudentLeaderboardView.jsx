import React, { memo } from "react";
import { Trophy, ArrowRight, Crown } from "lucide-react";

const getAvatar = (name) => {
  const colors = [
    "#6366f1",
    "#8b5cf6",
    "#ec4899",
    "#f59e0b",
    "#10b981",
    "#3b82f6",
    "#ef4444",
    "#14b8a6",
  ];
  const idx = name ? name.charCodeAt(0) % colors.length : 0;
  const bg = colors[idx];
  const initials = name
    ? name
        .split(" ")
        .map((p) => p[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "?";
  return { bg, initials };
};

const StudentLeaderboardView = memo(function StudentLeaderboardView({
  sanitizedLeaderboard,
  studentRoll,
}) {
  const top3 = sanitizedLeaderboard.slice(0, 3);
  const podiumSlots = [
    {
      rank: 2,
      student: top3[1] || null,
      heightClass: "h-36 sm:h-40",
      cardBg:
        "bg-gradient-to-br from-slate-900 via-blue-950 to-slate-800 border-blue-400/65 shadow-[0_14px_30px_-8px_rgba(59,130,246,0.4)]",
      crownColor: "text-slate-200",
      badgeBg:
        "bg-gradient-to-br from-slate-100 via-slate-300 to-slate-500 text-slate-950 border-white/60",
      pillBg: "bg-blue-400/20 border-blue-300/50 text-blue-100",
    },
    {
      rank: 1,
      student: top3[0] || null,
      heightClass: "h-44 sm:h-48",
      cardBg:
        "bg-gradient-to-br from-amber-500/95 via-yellow-600/90 to-amber-800 border-amber-300/85 shadow-[0_18px_38px_-8px_rgba(251,191,36,0.5)]",
      crownColor: "text-amber-200",
      badgeBg:
        "bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-600 text-amber-950 border-amber-100",
      pillBg: "bg-amber-950/35 border-amber-200/60 text-amber-100",
    },
    {
      rank: 3,
      student: top3[2] || null,
      heightClass: "h-32 sm:h-36",
      cardBg:
        "bg-gradient-to-br from-orange-950 via-amber-900/90 to-stone-900 border-orange-400/65 shadow-[0_14px_30px_-8px_rgba(249,115,22,0.4)]",
      crownColor: "text-orange-300",
      badgeBg:
        "bg-gradient-to-br from-orange-300 via-amber-500 to-orange-700 text-white border-orange-200/60",
      pillBg: "bg-orange-400/20 border-orange-300/50 text-orange-100",
    },
  ];

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        background: "linear-gradient(160deg,#0d1b3e 0%,#1a2a5e 50%,#0d2240 100%)",
      }}
    >
      <header className="flex justify-between items-center px-4 py-3 shrink-0">
        <div className="flex items-center gap-2">
          <Trophy className="w-6 h-6 text-yellow-400" />
          <div>
            <div className="text-white font-bold text-lg leading-tight">Leaderboard</div>
            <div className="text-blue-300 text-xs">Top Performers of This Quiz</div>
          </div>
        </div>
        <button
          onClick={() => window.history.back()}
          className="flex items-center gap-1.5 bg-blue-600/70 text-white text-sm font-semibold px-3 py-2 rounded-xl hover:bg-blue-600 transition-colors cursor-pointer"
        >
          <ArrowRight size={14} className="rotate-180" /> Back to Result
        </button>
      </header>

      <div className="grid grid-cols-3 items-end gap-2.5 sm:gap-4 px-3 sm:px-6 pt-8 pb-4 max-w-2xl mx-auto w-full">
        {podiumSlots.map(
          ({ rank, student, heightClass, cardBg, crownColor, badgeBg, pillBg }) => {
            const isMe = student && student.roll === studentRoll;
            const isEmpty = !student;
            return (
              <div
                key={rank}
                className={`${heightClass} ${cardBg} ${
                  isEmpty ? "opacity-35 grayscale pointer-events-none" : ""
                } relative rounded-[20px] border-2 p-2.5 sm:p-3.5 flex flex-col items-center justify-center gap-1.5 text-center ring-1 ring-inset ring-white/20`}
              >
                <div className="pointer-events-none absolute inset-0 rounded-[18px] bg-gradient-to-br from-white/20 via-transparent to-black/25" />

                <div className="absolute -top-6 left-1/2 -translate-x-1/2 flex flex-col items-center z-20">
                  <Crown
                    size={rank === 1 ? 20 : 16}
                    className={`${crownColor} drop-shadow`}
                    fill="currentColor"
                  />
                  <div
                    className={`-mt-1 w-7 h-7 rounded-full border ${badgeBg} font-black text-xs flex items-center justify-center shadow-md`}
                  >
                    {rank}
                  </div>
                </div>

                <div
                  className={`relative z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-b from-slate-800 via-slate-900 to-black border-2 ${
                    isMe ? "border-yellow-300" : "border-white/30"
                  } flex items-center justify-center text-white font-black text-base sm:text-xl mt-2 shadow-[inset_0_2px_4px_rgba(255,255,255,0.2),0_4px_10px_rgba(0,0,0,0.45)]`}
                >
                  {student ? student.name.charAt(0).toUpperCase() : "—"}
                </div>

                <div
                  className={`relative z-10 text-xs sm:text-sm font-extrabold truncate max-w-full px-1 ${
                    isMe ? "text-yellow-200" : "text-white"
                  }`}
                >
                  {student ? `${student.name}${isMe ? " (You)" : ""}` : "—"}
                </div>

                <span
                  className={`relative z-10 inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] sm:text-xs font-extrabold ${pillBg}`}
                >
                  {student ? `${student.score} pts` : "—"}
                </span>
              </div>
            );
          }
        )}
      </div>

      <div className="flex-1 bg-white rounded-t-3xl overflow-y-auto">
        <table className="w-full text-left">
          <thead className="text-gray-400 text-xs font-bold uppercase tracking-wider border-b border-gray-100">
            <tr>
              <th className="px-4 py-3">Rank</th>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3 text-right">Score</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {sanitizedLeaderboard.map((student) => {
              const isMe = student.roll === studentRoll;
              const av = getAvatar(student.name);
              let rankEl;
              if (student.rank === 1) {
                rankEl = (
                  <div className="w-7 h-7 rounded-full bg-yellow-400 flex items-center justify-center text-white text-xs font-black">
                    1
                  </div>
                );
              } else if (student.rank === 2) {
                rankEl = (
                  <div className="w-7 h-7 rounded-full bg-gray-400 flex items-center justify-center text-white text-xs font-black">
                    2
                  </div>
                );
              } else if (student.rank === 3) {
                rankEl = (
                  <div className="w-7 h-7 rounded-full bg-amber-600 flex items-center justify-center text-white text-xs font-black">
                    3
                  </div>
                );
              } else {
                rankEl = <span className="text-gray-400 font-bold text-sm">{student.rank}</span>;
              }

              return (
                <tr key={student.roll} className={isMe ? "bg-indigo-50" : "hover:bg-gray-50"}>
                  <td className="px-4 py-3">{rankEl}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0 shadow"
                        style={{ background: av.bg }}
                      >
                        {av.initials}
                      </div>
                      <span
                        className={`font-semibold text-sm ${
                          isMe ? "text-indigo-700" : "text-gray-800"
                        }`}
                      >
                        {student.name}
                        {isMe ? " (You)" : ""}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="font-bold text-gray-800">{student.score}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
});

export default StudentLeaderboardView;
