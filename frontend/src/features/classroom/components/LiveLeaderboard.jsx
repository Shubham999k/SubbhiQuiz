import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trophy, Zap, ArrowUp, ArrowDown, Minus, CheckCircle2, Clock } from "lucide-react";

const LiveLeaderboard = ({ leaderboard = [], currentRoll = null, totalQuestions = 0 }) => {
  const top3 = leaderboard.slice(0, 3);
  const fastestRoll =
    leaderboard.length > 0
      ? [...leaderboard]
          .filter((s) => s.attempted > 0)
          .sort((a, b) => a.avgResponseTime - b.avgResponseTime)[0]?.roll
      : null;

  return (
    <div className="bg-base-100 border border-base-300 rounded-2xl shadow-sm p-4 sm:p-6 space-y-6">
      {/* Header with LIVE indicator */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-primary/10 text-primary">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-base sm:text-lg text-base-content">
              Live Leaderboard
            </h3>
            <p className="text-xs text-base-content/60">
              {leaderboard.length} participant{leaderboard.length === 1 ? "" : "s"} ranked in real time
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
          LIVE
        </span>
      </div>

      {/* Top 3 Podium */}
      {top3.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {top3.map((student, idx) => {
            const isMe = currentRoll && student.roll === currentRoll;
            const medalColors = [
              "border-amber-400/50 bg-amber-500/10 text-amber-500",
              "border-slate-400/50 bg-slate-500/10 text-slate-400",
              "border-orange-400/50 bg-orange-500/10 text-orange-500",
            ];
            return (
              <motion.div
                key={student.roll}
                layout
                className={`rounded-2xl border p-4 flex flex-col items-center text-center gap-2 ${
                  medalColors[idx] || "border-base-300 bg-base-200/50"
                } ${isMe ? "ring-2 ring-primary" : ""}`}
              >
                <span className="text-xs font-black uppercase tracking-wider">
                  #{student.rank}
                </span>
                <div className="w-11 h-11 rounded-full bg-base-100 border border-base-300 flex items-center justify-center font-extrabold text-sm text-base-content overflow-hidden">
                  {student.avatar ? (
                    <img
                      src={student.avatar}
                      alt={student.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    (student.name || "S").charAt(0).toUpperCase()
                  )}
                </div>
                <p className="font-bold text-sm text-base-content truncate max-w-full">
                  {student.name} {isMe && "(You)"}
                </p>
                <p className="text-xl font-black text-primary">
                  {student.score} <span className="text-[11px] font-semibold opacity-70">pts</span>
                </p>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Ranked List */}
      <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
        <AnimatePresence>
          {leaderboard.map((student) => {
            const isMe = currentRoll && student.roll === currentRoll;
            const isFastest = fastestRoll && student.roll === fastestRoll;
            return (
              <motion.div
                key={student.roll}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ type: "spring", stiffness: 350, damping: 28 }}
                className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition-colors ${
                  isMe
                    ? "bg-primary/10 border-primary"
                    : "bg-base-200/60 border-base-300"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-base-100 border border-base-300 flex items-center justify-center text-xs font-black shrink-0">
                    #{student.rank}
                  </span>

                  {/* Rank Movement */}
                  <span className="shrink-0" title="Rank movement">
                    {student.movement === "up" ? (
                      <ArrowUp className="w-4 h-4 text-emerald-500" />
                    ) : student.movement === "down" ? (
                      <ArrowDown className="w-4 h-4 text-rose-500" />
                    ) : (
                      <Minus className="w-3.5 h-3.5 text-base-content/40" />
                    )}
                  </span>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="font-bold text-sm text-base-content truncate">
                        {student.name} {isMe && "(You)"}
                      </p>
                      {isFastest && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-500 text-[10px] font-bold shrink-0">
                          <Zap className="w-3 h-3" /> Fastest
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-base-content/60">
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                        {student.correctCount}/{totalQuestions || student.attempted}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {student.avgResponseTime}s avg
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-base font-black text-primary">{student.score}</p>
                  <p className="text-[10px] text-base-content/50 font-semibold">pts</p>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default LiveLeaderboard;
