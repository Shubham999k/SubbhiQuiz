import React, { memo } from "react";
import toast from "react-hot-toast";
import { QRCodeSVG as QrCodeComponent } from "qrcode.react";
import { X, GraduationCap, Users, Copy, Link2 } from "lucide-react";

const TeacherQRModal = memo(function TeacherQRModal({
  isOpen,
  onClose,
  sessionCode,
  joinUrl,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/65 backdrop-blur-sm z-[150] flex items-center justify-center p-3 sm:p-4">
      <div className="relative max-w-[300px] min-[400px]:max-w-[330px] sm:max-w-[360px] lg:max-w-[430px] w-full animate-in zoom-in-95 duration-200">
        {/* Thick Animated Running Gradient Border */}
        <div className="relative rounded-md lg:rounded-xl p-[3px] sm:p-[3.5px] overflow-hidden shadow-2xl">
          <div
            aria-hidden="true"
            className="absolute inset-[-65%] animate-[spin_4s_linear_infinite] pointer-events-none"
            style={{
              background:
                "conic-gradient(from 0deg, var(--color-primary), var(--color-secondary), var(--color-accent), var(--color-primary))",
            }}
          />

          {/* Inner Modal Surface */}
          <div className="relative z-10 bg-base-100 rounded-[4px] lg:rounded-[9px] px-4 sm:px-5 lg:px-6 pt-6 sm:pt-7 lg:pt-8 pb-5 sm:pb-6 lg:pb-7 flex flex-col items-center overflow-hidden">
            {/* Subtle theme glow accents */}
            <div className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-40 rounded-full bg-primary/15 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-16 -right-12 w-48 h-32 rounded-full bg-secondary/15 blur-2xl" />

            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-3 right-3 sm:top-3.5 sm:right-3.5 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-base-200/90 hover:bg-base-300 border border-base-300 text-base-content/70 hover:text-base-content flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Close QR modal"
            >
              <X size={15} />
            </button>

            {/* Icon + Title */}
            <div className="relative z-10 flex items-center justify-center gap-2 sm:gap-3 pr-8">
              <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-md bg-gradient-to-br from-primary/20 via-secondary/15 to-accent/20 border border-primary/40 shadow-sm flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
              </div>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-base-content whitespace-nowrap">
                Join the <span className="text-primary">Class</span>
              </h2>
            </div>
            <div className="w-14 sm:w-16 h-0.5 rounded-full bg-gradient-to-r from-transparent via-primary to-transparent my-2" />
            <p className="relative z-10 text-[11px] sm:text-xs lg:text-sm text-base-content/70 text-center mb-4 sm:mb-5 lg:mb-6">
              Scan the QR code or use the class code / link to join.
            </p>

            {/* QR Container + Corner Brackets */}
            <div className="relative z-10 flex flex-col items-center mb-5 sm:mb-6">
              <div className="relative p-1.5 sm:p-2">
                <span className="pointer-events-none absolute top-0 left-0 w-4 h-4 sm:w-5 sm:h-5 border-t-[3px] border-l-[3px] border-primary rounded-tl-md" />
                <span className="pointer-events-none absolute top-0 right-0 w-4 h-4 sm:w-5 sm:h-5 border-t-[3px] border-r-[3px] border-primary rounded-tr-md" />
                <span className="pointer-events-none absolute bottom-0 left-0 w-4 h-4 sm:w-5 sm:h-5 border-b-[3px] border-l-[3px] border-primary rounded-bl-md" />
                <span className="pointer-events-none absolute bottom-0 right-0 w-4 h-4 sm:w-5 sm:h-5 border-b-[3px] border-r-[3px] border-primary rounded-br-md" />

                <div className="bg-white p-2.5 sm:p-3 lg:p-3.5 rounded-md shadow-lg border border-base-200 w-[184px] h-[184px] min-[400px]:w-[204px] min-[400px]:h-[204px] sm:w-[228px] sm:h-[228px] lg:w-[280px] lg:h-[280px] flex items-center justify-center">
                  <QrCodeComponent
                    value={joinUrl}
                    size={280}
                    style={{ width: "100%", height: "100%" }}
                    bgColor="#ffffff"
                    fgColor="#000000"
                    level="H"
                    includeMargin={false}
                  />
                </div>
              </div>
            </div>

            {/* Class Code & Class Link Pills */}
            <div className="relative z-10 w-full space-y-2 sm:space-y-2.5">
              {/* Class Code Row */}
              <div className="w-full rounded-md bg-base-200/80 border border-primary/25 px-2.5 sm:px-3 py-1.5 sm:py-2 flex items-center justify-between gap-2 shadow-sm">
                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-primary/15 border border-primary/25 flex items-center justify-center text-primary shrink-0">
                    <Users size={14} />
                  </div>
                  <span className="w-px h-4 sm:h-5 bg-base-content/15 shrink-0" />
                  <span className="text-xs sm:text-sm font-bold text-base-content whitespace-nowrap">
                    Class Code
                  </span>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <span
                    onClick={() => {
                      navigator.clipboard.writeText(sessionCode);
                      toast.success("Class code copied!");
                    }}
                    title="Click to copy class code"
                    className="px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-lg bg-primary text-primary-content font-black tracking-wider sm:tracking-widest text-xs sm:text-sm shadow-sm hover:brightness-110 transition-all cursor-pointer select-all"
                  >
                    {sessionCode}
                  </span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(sessionCode);
                      toast.success("Class code copied!");
                    }}
                    title="Copy class code"
                    className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-base-300/70 hover:bg-primary/20 border border-base-content/15 text-base-content/80 hover:text-primary flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  >
                    <Copy size={13} />
                  </button>
                </div>
              </div>

              {/* Class Link Row */}
              <div className="w-full rounded-md bg-base-200/80 border border-primary/25 px-2.5 sm:px-3 py-1.5 sm:py-2 flex items-center justify-between gap-2 shadow-sm overflow-hidden">
                <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-primary/15 border border-primary/25 flex items-center justify-center text-primary shrink-0">
                    <Link2 size={14} />
                  </div>
                  <span className="w-px h-4 sm:h-5 bg-base-content/15 shrink-0" />
                  <span className="text-xs sm:text-sm font-bold text-base-content whitespace-nowrap">
                    Class Link
                  </span>
                </div>
                <span className="text-[11px] truncate font-mono text-base-content/60 select-all flex-1 min-w-0">
                  {joinUrl}
                </span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(joinUrl);
                    toast.success("Link copied!");
                  }}
                  title="Copy class link"
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-base-300/70 hover:bg-primary/20 border border-base-content/15 text-base-content/80 hover:text-primary flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <Copy size={13} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

export default TeacherQRModal;
