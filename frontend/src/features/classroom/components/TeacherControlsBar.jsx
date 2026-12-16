import React, { memo } from "react";
import toast from "react-hot-toast";
import {
  UserPlus,
  Sparkles,
  Play,
  QrCode,
  Users,
  AlertTriangle,
  X,
  Lock,
  Square,
} from "lucide-react";
import Dropdown from "../../../components/ui/Dropdown";

const TeacherControlsBar = memo(function TeacherControlsBar({
  quizStarted,
  quizCompleted,
  joinMode,
  setJoinMode,
  wildcardEnabled,
  onToggleWildcard,
  autoNext,
  setAutoNext,
  showQR,
  onToggleQR,
  qrShownOnce,
  joinedCount,
  pendingCount,
  wildcardCount,
  removedCount,
  lockedCount,
  isSubmitting,
  onTogglePendingPanel,
  onToggleWildcardPanel,
  onToggleRemovedPanel,
  onToggleLockedPanel,
  onStartQuiz,
  onEndQuiz,
}) {
  return (
    <>
      {/* ── Controls Row (Unified Bar) ─────────────────────────────────── */}
      {!quizCompleted && (
        <div className="bg-base-100 rounded-2xl shadow-sm border border-base-300 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 xl:divide-x divide-base-300 mb-3">
          {/* Join Mode */}
          <div className="p-3 md:px-4 md:py-3 flex items-center justify-between gap-3 relative">
            {pendingCount > 0 && (
              <div
                onClick={onTogglePendingPanel}
                className="absolute -top-2 -right-2 bg-warning text-warning-content w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold shadow cursor-pointer animate-bounce z-10"
              >
                {pendingCount}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <UserPlus size={15} className="text-primary shrink-0" />
                <h3 className="font-bold text-base-content text-xs md:text-sm truncate">
                  Join Mode
                </h3>
              </div>
              <p className="text-[10px] md:text-xs text-base-content/60 font-medium truncate">
                Accept mode
              </p>
            </div>
            <Dropdown
              options={[
                { label: "Auto", value: "Auto Allow" },
                { label: "Manual", value: "Manual Allow" },
              ]}
              value={joinMode}
              onChange={(val) => {
                setJoinMode(val);
                toast.success(`Join mode set to ${val}`, { duration: 2000 });
              }}
              className="w-24 md:w-28 text-xs shrink-0"
            />
          </div>

          {/* Wildcard Entry */}
          <div className="p-3 md:px-4 md:py-3 flex items-center justify-between gap-3 relative">
            {wildcardCount > 0 && (
              <div
                onClick={onToggleWildcardPanel}
                className="absolute -top-2 -right-2 bg-secondary text-secondary-content w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold shadow cursor-pointer animate-bounce z-10"
              >
                {wildcardCount}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Sparkles size={15} className="text-primary shrink-0" />
                <h3 className="font-bold text-base-content text-xs md:text-sm truncate">
                  Wildcard
                </h3>
              </div>
              <p className="text-[10px] md:text-xs text-base-content/60 font-medium truncate">
                Late/rejoin requests
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={wildcardEnabled}
              onClick={onToggleWildcard}
              className={`w-12 h-6 rounded-full p-0.5 shrink-0 cursor-pointer border transition-all duration-200 ${
                wildcardEnabled
                  ? "bg-primary border-primary/80 shadow-[inset_0_2px_4px_rgba(0,0,0,0.25),0_2px_8px_rgba(0,0,0,0.2)]"
                  : "bg-base-300 border-base-content/15 shadow-[inset_0_2px_5px_rgba(0,0,0,0.45)]"
              }`}
            >
              <span
                className={`block w-[18px] h-[18px] rounded-full bg-gradient-to-b from-white via-white to-slate-200 border border-white/80 shadow-[0_2px_5px_rgba(0,0,0,0.45),0_1px_2px_rgba(0,0,0,0.3)] transition-transform duration-200 ${
                  wildcardEnabled ? "translate-x-6" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* Auto Next */}
          <div className="p-3 md:px-4 md:py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Play size={15} className="text-primary shrink-0" />
                <h3 className="font-bold text-base-content text-xs md:text-sm truncate">
                  Auto Next
                </h3>
              </div>
              <p className="text-[10px] md:text-xs text-base-content/60 font-medium truncate">
                Move next automatically
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoNext}
              onClick={() => {
                const newVal = !autoNext;
                setAutoNext(newVal);
                toast.success(newVal ? "Auto Next enabled" : "Auto Next disabled", {
                  duration: 2000,
                });
              }}
              className={`w-12 h-6 rounded-full p-0.5 shrink-0 cursor-pointer border transition-all duration-200 ${
                autoNext
                  ? "bg-primary border-primary/80 shadow-[inset_0_2px_4px_rgba(0,0,0,0.25),0_2px_8px_rgba(0,0,0,0.2)]"
                  : "bg-base-300 border-base-content/15 shadow-[inset_0_2px_5px_rgba(0,0,0,0.45)]"
              }`}
            >
              <span
                className={`block w-[18px] h-[18px] rounded-full bg-gradient-to-b from-white via-white to-slate-200 border border-white/80 shadow-[0_2px_5px_rgba(0,0,0,0.45),0_1px_2px_rgba(0,0,0,0.3)] transition-transform duration-200 ${
                  autoNext ? "translate-x-6" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* Show QR */}
          <div
            onClick={onToggleQR}
            className="p-3 md:px-4 md:py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-base-200/60 transition-colors rounded-b-2xl xl:rounded-b-none xl:rounded-r-2xl"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <QrCode size={15} className="text-primary shrink-0" />
                <h3 className="font-bold text-primary text-xs md:text-sm truncate">Show QR</h3>
              </div>
              <p className="text-[10px] md:text-xs text-base-content/60 font-medium truncate">
                Generate joining QR
              </p>
            </div>
            <div
              className={`w-12 h-6 rounded-full p-0.5 shrink-0 border transition-all duration-200 ${
                showQR
                  ? "bg-primary border-primary/80 shadow-[inset_0_2px_4px_rgba(0,0,0,0.25),0_2px_8px_rgba(0,0,0,0.2)]"
                  : "bg-base-300 border-base-content/15 shadow-[inset_0_2px_5px_rgba(0,0,0,0.45)]"
              }`}
            >
              <span
                className={`block w-[18px] h-[18px] rounded-full bg-gradient-to-b from-white via-white to-slate-200 border border-white/80 shadow-[0_2px_5px_rgba(0,0,0,0.45),0_1px_2px_rgba(0,0,0,0.3)] transition-transform duration-200 ${
                  showQR ? "translate-x-6" : "translate-x-0"
                }`}
              />
            </div>
          </div>
        </div>
      )}

      {/* ── Stats Row ────────────────────────────────────────────────── */}
      <div className="mb-3 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5">
        <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2.5 flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-lg bg-sky-500/15 text-sky-500 shrink-0">
            <Users size={18} />
          </div>
          <div className="min-w-0">
            <div className="text-xs text-base-content/70 font-semibold truncate">Joined</div>
            <div className="font-black text-lg leading-tight text-base-content">{joinedCount}</div>
          </div>
        </div>

        <div
          onClick={onTogglePendingPanel}
          className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 flex items-center gap-2.5 min-w-0 cursor-pointer hover:brightness-110 transition-all"
        >
          <div className="p-2 rounded-lg bg-amber-500/15 text-amber-500 shrink-0">
            <AlertTriangle size={18} />
          </div>
          <div className="min-w-0">
            <div className="text-xs text-base-content/70 font-semibold truncate">Pending</div>
            <div className="font-black text-lg leading-tight text-base-content">{pendingCount}</div>
          </div>
        </div>

        <div
          onClick={onToggleWildcardPanel}
          className="rounded-xl border border-primary/30 bg-primary/10 px-3 py-2.5 flex items-center gap-2.5 min-w-0 cursor-pointer hover:brightness-110 transition-all"
        >
          <div className="p-2 rounded-lg bg-primary/15 text-primary shrink-0">
            <Sparkles size={18} />
          </div>
          <div className="min-w-0">
            <div className="text-xs text-base-content/70 font-semibold truncate">Wildcard</div>
            <div className="font-black text-lg leading-tight text-base-content">
              {wildcardCount}
            </div>
          </div>
        </div>

        <div
          onClick={onToggleRemovedPanel}
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 flex items-center gap-2.5 min-w-0 cursor-pointer hover:brightness-110 transition-all"
          title="Click to view removed students"
        >
          <div className="p-2 rounded-lg bg-rose-500/15 text-rose-500 shrink-0">
            <X size={18} />
          </div>
          <div className="min-w-0">
            <div className="text-xs text-base-content/70 font-semibold truncate">Removed</div>
            <div className="font-black text-lg leading-tight text-base-content">{removedCount}</div>
          </div>
        </div>

        <div
          onClick={onToggleLockedPanel}
          className="rounded-xl border border-pink-500/30 bg-pink-500/10 px-3 py-2.5 flex items-center gap-2.5 min-w-0 cursor-pointer hover:brightness-110 transition-all"
          title="Click to view and unlock locked students"
        >
          <div className="p-2 rounded-lg bg-pink-500/15 text-pink-500 shrink-0">
            <Lock size={18} />
          </div>
          <div className="min-w-0">
            <div className="text-xs text-base-content/70 font-semibold truncate">Locked</div>
            <div className="font-black text-lg leading-tight text-base-content">{lockedCount}</div>
          </div>
        </div>

        {!quizStarted ? (
          <button
            onClick={onStartQuiz}
            className={`w-full h-full px-3 py-2.5 rounded-xl font-bold transition-colors flex items-center justify-center gap-2 text-sm shadow-sm border whitespace-nowrap ${
              !qrShownOnce
                ? "bg-base-200 text-base-content/40 border-base-300 cursor-not-allowed"
                : "bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-600 cursor-pointer"
            }`}
          >
            <Play size={16} fill="currentColor" /> Start Quiz
          </button>
        ) : !quizCompleted ? (
          <button
            onClick={!isSubmitting ? onEndQuiz : undefined}
            className={`w-full h-full bg-error hover:bg-error/90 text-error-content px-3 py-2.5 rounded-xl font-bold transition-colors flex items-center justify-center gap-2 text-sm shadow-sm whitespace-nowrap ${
              isSubmitting ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
            }`}
          >
            <Square size={16} fill="currentColor" /> End Quiz
          </button>
        ) : (
          <div />
        )}
      </div>
    </>
  );
});

export default TeacherControlsBar;
