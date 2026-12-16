import React, { memo } from "react";
import { Lock, Sparkles, Loader2, XCircle, Clock } from "lucide-react";

const StudentLockedView = memo(function StudentLockedView({
  studentInfo,
  wildcardEnabled,
  pleadStatus,
  onPleadForWildcard,
}) {
  return (
    <div className="min-h-screen bg-base-200 flex items-center justify-center p-4">
      <style>{`
        @keyframes lock-card-scale-up {
          from { opacity: 0; transform: scale(0.72); }
          to { opacity: 1; transform: scale(1); }
        }
        @media (prefers-reduced-motion: reduce) {
          .lock-card-scale-up { animation: none !important; }
        }
      `}</style>
      <div
        className="lock-card-scale-up bg-base-100 rounded-2xl shadow-2xl max-w-sm w-full border border-base-300 p-5 space-y-4"
        style={{ animation: "lock-card-scale-up 380ms cubic-bezier(0.16, 1, 0.3, 1) both" }}
      >
        <div className="flex items-center gap-3 pb-3.5 border-b border-base-200">
          <div className="w-10 h-10 rounded-xl bg-error/15 border border-error/25 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5 text-error" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-base-content leading-tight">
              You are Locked
            </h2>
            <p className="text-xs text-base-content/60 truncate mt-0.5">
              {studentInfo?.name} • Roll: {studentInfo?.roll}
            </p>
          </div>
        </div>

        <p className="text-xs text-base-content/75 leading-relaxed">
          Locked due to integrity violations or teacher action. Wait for your teacher to unlock you or
          plead via wildcard.
        </p>

        {wildcardEnabled ? (
          <div className="space-y-2.5">
            {pleadStatus === "idle" && (
              <button
                onClick={onPleadForWildcard}
                className="w-full py-2.5 px-4 bg-primary hover:bg-primary/90 text-primary-content rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
              >
                <Sparkles size={15} /> Plead for Wildcard Entry
              </button>
            )}

            {pleadStatus === "pending" && (
              <div className="py-2.5 px-3 bg-primary/10 border border-primary/20 rounded-lg text-primary text-xs font-semibold flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                Waiting for teacher approval...
              </div>
            )}

            {pleadStatus === "rejected" && (
              <>
                <div className="py-2 px-3 bg-error/10 border border-error/20 rounded-lg text-error text-xs font-semibold flex items-center gap-2">
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>Request rejected. You remain locked.</span>
                </div>
                <button
                  onClick={onPleadForWildcard}
                  className="w-full py-2.5 px-4 bg-primary hover:bg-primary/90 text-primary-content rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
                >
                  <Sparkles size={15} /> Try Pleading Again
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-base-content/60">
            <Clock className="w-4 h-4 shrink-0 text-base-content/50" />
            <span>Wildcard disabled. Ask your teacher to unlock Roll {studentInfo?.roll}.</span>
          </div>
        )}
      </div>
    </div>
  );
});

export default StudentLockedView;
