import React, { memo } from "react";
import toast from "react-hot-toast";
import { QRCodeSVG as QrCodeComponent } from "qrcode.react";
import {
  Copy,
  Link2,
  BookOpen,
  Clock,
  QrCode,
  EyeOff,
  Sparkles,
  Trophy,
} from "lucide-react";

const TeacherLobbyCard = memo(function TeacherLobbyCard({
  sessionCode,
  joinUrl,
  currentQuiz,
  questionsCount,
  qrShownOnce,
  joinedStudentsCount,
  onOpenQR,
}) {
  return (
    <div className="bg-base-100 rounded-xl shadow-sm border border-base-200 flex flex-col justify-between p-4 sm:p-6 relative overflow-hidden flex-1 min-h-0 gap-5">
      {/* ── Top Aligned Bar ──────────────────────────────────── */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-base-200/80">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-primary/10 text-primary border border-primary/20">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            Lobby Open
          </span>
          {currentQuiz?.category && (
            <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-base-200 text-base-content/75 border border-base-300 truncate max-w-[160px] sm:max-w-[220px]">
              {currentQuiz.category}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(sessionCode);
              toast.success("Room code copied!");
            }}
            title="Copy room code"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-base-200 hover:bg-primary/10 text-base-content hover:text-primary border border-base-300 hover:border-primary/30 transition-colors cursor-pointer"
          >
            <span className="text-base-content/60 font-medium">Room:</span>
            <span className="font-mono tracking-wider text-primary">{sessionCode}</span>
            <Copy size={12} className="opacity-70" />
          </button>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(joinUrl);
              toast.success("Join link copied!");
            }}
            title="Copy join link"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-base-200 hover:bg-primary/10 text-base-content/80 hover:text-primary border border-base-300 hover:border-primary/30 transition-colors cursor-pointer"
          >
            <Link2 size={12} />
            <span className="hidden sm:inline">Copy Link</span>
          </button>
        </div>
      </div>

      {/* ── Center Content Wrapper ── */}
      <div className="relative z-10 flex-1 flex flex-col justify-evenly gap-5 py-1">
        <div className="w-full grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-6 items-center">
          <div className="md:col-span-7 flex flex-col items-center md:items-start text-center md:text-left gap-4">
            <div className="space-y-2">
              <h2 className="text-3xl sm:text-4xl lg:text-[2.5rem] font-black tracking-tight text-base-content leading-tight">
                Ready to{" "}
                <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                  begin?
                </span>
              </h2>
              <p className="text-sm text-base-content/70 leading-relaxed max-w-md">
                Share the QR code or room code so students can join. Once everyone is in, click Start Quiz.
              </p>
            </div>

            {/* Aligned Quiz Stats Pills */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-base-200/80 border border-base-300 text-xs font-semibold text-base-content/80">
                <BookOpen size={13} className="text-primary" />
                <span>{questionsCount || 0} Questions</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-base-200/80 border border-base-300 text-xs font-semibold text-base-content/80">
                <Clock size={13} className="text-secondary" />
                <span>{currentQuiz?.timePerQuestion || 30}s / Q</span>
              </div>
            </div>
          </div>

          {/* Right QR Showcase Card */}
          <div className="md:col-span-5 flex flex-col items-center justify-center">
            <div className="w-full max-w-[235px] rounded-md bg-base-200/70 border border-primary/25 p-3.5 flex flex-col items-center gap-3 shadow-inner">
              <div
                onClick={onOpenQR}
                className="relative p-2 cursor-pointer group"
                title="Click to enlarge QR"
              >
                <span className="absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 border-primary rounded-tl-sm transition-transform group-hover:-translate-x-0.5 group-hover:-translate-y-0.5" />
                <span className="absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 border-primary rounded-tr-sm transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                <span className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 border-primary rounded-bl-sm transition-transform group-hover:-translate-x-0.5 group-hover:translate-y-0.5" />
                <span className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 border-primary rounded-br-sm transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
                <div className="p-2 bg-white rounded-md shadow-sm">
                  <QrCodeComponent
                    value={joinUrl}
                    size={144}
                    bgColor="#ffffff"
                    fgColor="#000000"
                    level="M"
                    includeMargin={false}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenQR}
                className="w-full px-3 py-2 rounded-md border border-primary/30 bg-base-100 hover:bg-primary/10 text-xs font-bold text-base-content hover:text-primary flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-sm"
              >
                <QrCode className="w-3.5 h-3.5 text-primary" />
                Show / Share QR
              </button>
            </div>
          </div>
        </div>

        {/* Session Highlights & Security Rules */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {[
            {
              icon: QrCode,
              title: "Quick Entry",
              desc: "Scan QR, enter room code, or open link",
            },
            {
              icon: EyeOff,
              title: "Focus Guard • 3 Warnings",
              desc: "3 tab-switch warnings before auto-lock",
            },
            {
              icon: Sparkles,
              title: "2 Lifelines",
              desc: "Each student gets 2 quiz lifelines",
            },
            {
              icon: Trophy,
              title: "Live Ranking",
              desc: "Real-time score & top scorers tracking",
            },
          ].map(({ icon: CardIcon, title, desc }) => (
            <div
              key={title}
              className="rounded-md bg-base-200/55 border border-base-200 px-3 py-2.5 flex items-center gap-2.5"
            >
              <div className="w-8 h-8 rounded-md bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
                <CardIcon size={15} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-base-content truncate">{title}</p>
                <p className="text-[11px] text-base-content/60 leading-snug">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Bottom Aligned Steps Bar ─────────────────────────── */}
      <div className="relative z-10 grid grid-cols-3 gap-2 pt-3 mt-auto border-t border-base-200 text-center">
        {[
          { step: "1", label: "Share QR or Code", active: !qrShownOnce },
          { step: "2", label: "Students Join", active: qrShownOnce && joinedStudentsCount === 0 },
          { step: "3", label: "Start Quiz", active: qrShownOnce && joinedStudentsCount > 0 },
        ].map(({ step, label, active }) => (
          <div
            key={step}
            className={`px-2 py-1.5 rounded-md border text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              active
                ? "bg-primary/10 border-primary/30 text-primary"
                : "bg-base-200/50 border-base-200 text-base-content/60"
            }`}
          >
            <span
              className={`w-4 h-4 rounded-full text-[10px] font-black flex items-center justify-center shrink-0 ${
                active ? "bg-primary text-primary-content" : "bg-base-300 text-base-content/70"
              }`}
            >
              {step}
            </span>
            <span className="truncate">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
});

export default TeacherLobbyCard;
