import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  BookOpen,
  Users,
  User,
  CreditCard,
  Building,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  QrCode,
  Sparkles,
  Clock,
  X,
  KeyRound,
  Upload,
  Link2,
  GraduationCap,
  BarChart3,
  Trophy,
  Bell,
} from "lucide-react";
import { useClassroomSync } from "../../../features/classroom/hooks/useClassroomSync";
import ThemeSelector from "../../../components/common/ThemeSelector";
import { api } from "../../../services/api";

const DelayedMarquee = ({ children, className }) => {
  const [startAnimation, setStartAnimation] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setStartAnimation(true);
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      className={`overflow-hidden whitespace-nowrap relative ${className}`}
      style={{
        maskImage:
          "linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)",
        WebkitMaskImage:
          "linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)",
      }}
    >
      <style>
        {`
          @keyframes custom-marquee {
            0% { transform: translateX(100%); opacity: 0.25; filter: blur(2px); }
            8% { opacity: 1; filter: blur(0px); }
            92% { opacity: 1; filter: blur(0px); }
            100% { transform: translateX(-100%); opacity: 0.25; filter: blur(2px); }
          }
        `}
      </style>
      <div
        className="inline-block"
        style={{
          minWidth: '100%',
          animation: startAnimation ? 'custom-marquee 22s linear infinite' : 'none',
          transform: startAnimation ? 'translateX(100%)' : 'translateX(0)',
          willChange: 'transform, opacity, filter'
        }}
      >
        {children}
      </div>
    </div>
  );
};

const StudentJoin = () => {
  const [searchParams] = useSearchParams();
  const sessionCode = searchParams.get("session");
  const joinVia = searchParams.get("via");
  const navigate = useNavigate();

  const [name, setName] = useState(() => {
    try {
      const saved = localStorage.getItem(`student_session_${sessionCode}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.name) return parsed.name;
      }
    } catch (e) { }
    return "";
  });
  const [roll, setRoll] = useState(() => {
    try {
      const saved = localStorage.getItem(`student_session_${sessionCode}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.roll) return parsed.roll;
      }
    } catch (e) { }
    return "";
  });
  const [batch, setBatch] = useState("");
  const [error, setError] = useState("");
  const [isWaitingForTeacher, setIsWaitingForTeacher] = useState(false);

  // ── Wildcard state ─────────────────────────────────────────────
  const [wildcardMode, setWildcardMode] = useState(false); // quiz started and wildcard available
  const [wildcardPending, setWildcardPending] = useState(false);
  const [wildcardRejected, setWildcardRejected] = useState(false);
  const [wildcardRejectedReason, setWildcardRejectedReason] = useState("");

  // ── Callbacks for wildcard socket events ──────────────────────
  const handleWildcardApproved = (data) => {
    // Save student info to localStorage (for reconnect in StudentActive)
    localStorage.setItem(
      `student_session_${sessionCode}`,
      JSON.stringify({ name: name.trim(), roll: roll.trim(), batch: batch.trim() })
    );
    // Navigate to active quiz — they'll receive current state via projectorState
    navigate(`/student/active?session=${sessionCode}`);
  };

  const handleWildcardRejected = (data) => {
    setWildcardPending(false);
    setWildcardRejected(true);
    setWildcardRejectedReason(data?.reason || "Your request was rejected.");
  };

  const { projectorState, broadcastEvent, requestWildcard, checkStudentStatus, reauthenticateAndJoin } = useClassroomSync(
    sessionCode,
    "student",
    null,
    {
      onWildcardApproved: handleWildcardApproved,
      onWildcardRejected: handleWildcardRejected,
      onViolationUpdate: (data) => {
        if (data?.roll && roll && String(data.roll) === String(roll.trim())) {
          if (!data.locked && data.violationCount === 0) {
            setWildcardRejected(false);
            setWildcardRejectedReason("");
          }
        }
      },
    }
  );

  // Check student status immediately to prevent bypass
  useEffect(() => {
    if (roll && checkStudentStatus) {
      checkStudentStatus(roll).then((res) => {
        if (res?.success && res.rejected) {
          handleWildcardRejected({ reason: "Your wildcard request was previously rejected by the teacher." });
        }
      });
    }
  }, [roll, checkStudentStatus]);

  // ── Determine if quiz started & wildcard available ────────────
  useEffect(() => {
    if (!projectorState) return;

    if (projectorState.quizStarted && !projectorState.quizCompleted) {
      // Quiz is running
      if (projectorState.wildcardEnabled) {
        setWildcardMode(true);
      }
    } else {
      setWildcardMode(false);
    }
  }, [projectorState]);

  const isApprovedStudent = projectorState?.joinedStudents?.some(
    (s) => String(s.roll) === String(roll.trim())
  );
  const isPendingApproval =
    isWaitingForTeacher &&
    projectorState?.joinMode === "Manual Allow" &&
    !isApprovedStudent;

  // ── Auto-navigate once teacher starts (normal join) ────────────
  useEffect(() => {
    if (isWaitingForTeacher && projectorState) {
      if (projectorState.quizCompleted) {
        setError("This classroom quiz has ended.");
        setIsWaitingForTeacher(false);
        return;
      }

      if (projectorState.joinMode !== "Manual Allow" || isApprovedStudent) {
        broadcastEvent("STUDENT_JOIN", {
          name: name.trim(),
          roll: roll.trim(),
          batch: batch.trim(),
        });

        if (projectorState.quizStarted) {
          navigate(`/student/active?session=${sessionCode}`);
        }
      }
    }
  }, [projectorState, isWaitingForTeacher, isApprovedStudent, name, roll, batch, sessionCode, navigate, broadcastEvent]);

  // ── Normal join handler ────────────────────────────────────────
  const handleJoin = async (e) => {
    e.preventDefault();
    if (!name.trim() || !roll.trim() || !batch.trim()) {
      setError("Please enter Name, Roll Number, and Batch.");
      return;
    }
    if (projectorState?.quizCompleted) {
      setError("This classroom quiz has ended.");
      return;
    }

    try {
      const data = await api.studentJoinQuiz(sessionCode, name.trim(), roll.trim(), batch.trim());
      localStorage.setItem(`student_token_${sessionCode}`, data.token);
      localStorage.setItem(`student_session_${sessionCode}`, JSON.stringify(data.studentInfo));

      reauthenticateAndJoin(data.token);
      setIsWaitingForTeacher(true);

      if (projectorState) {
        broadcastEvent("STUDENT_JOIN", data.studentInfo);
      }
    } catch (err) {
      setError(err.message || "Failed to join session.");
    }
  };

  // ── Wildcard request handler ───────────────────────────────────
  const handleWildcardRequest = async () => {
    if (!name.trim() || !roll.trim() || !batch.trim()) {
      setError("Please enter Name, Roll Number, and Batch before requesting wildcard entry.");
      return;
    }
    setError("");
    setWildcardPending(true);

    try {
      const data = await api.studentJoinQuiz(sessionCode, name.trim(), roll.trim(), batch.trim());
      localStorage.setItem(`student_token_${sessionCode}`, data.token);
      localStorage.setItem(`student_session_${sessionCode}`, JSON.stringify(data.studentInfo));

      reauthenticateAndJoin(data.token);
      requestWildcard(name.trim(), roll.trim(), batch.trim());
    } catch (err) {
      setError(err.message || "Failed to request wildcard.");
      setWildcardPending(false);
    }
  };

  if (!sessionCode) {
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center p-4">
        <div className="bg-base-100 p-8 rounded-2xl shadow-md text-center max-w-md w-full">
          <h2 className="text-2xl font-bold text-error mb-4">Invalid Link</h2>
          <p className="text-base-content/70 mb-6">No session code provided in the URL.</p>
          <button onClick={() => navigate("/")} className="px-6 py-2 bg-primary text-white rounded-lg font-medium">
            Return Home
          </button>
        </div>
      </div>
    );
  }

  const isSessionEnded = projectorState?.quizCompleted;
  const isSessionLocked = projectorState?.quizStarted && !projectorState?.wildcardEnabled;

  return (
    <div className="min-h-screen bg-gradient-to-br from-base-200 via-base-100 to-primary/10 flex flex-col relative font-sans overflow-x-hidden">
      {/* Ambient theme-aware animated background glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <motion.div
          animate={{ scale: [1, 1.08, 1], opacity: [0.65, 0.9, 0.65] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-28 -left-24 w-72 h-72 sm:w-96 sm:h-96 bg-primary/20 rounded-full blur-3xl"
        />
        <motion.div
          animate={{ scale: [1, 1.1, 1], opacity: [0.6, 0.85, 0.6] }}
          transition={{ duration: 8.5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          className="absolute -bottom-28 -right-24 w-72 h-72 sm:w-96 sm:h-96 bg-secondary/20 rounded-full blur-3xl"
        />
        <div className="absolute bottom-0 inset-x-0 h-28 bg-gradient-to-r from-primary/15 via-secondary/20 to-accent/15 blur-2xl" />
      </div>

      {/* ── Wildcard Pending Overlay ───────────────────────────────── */}
      {wildcardPending && (
        <div className="fixed inset-0 bg-base-200/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="relative bg-base-100/95 p-7 sm:p-9 rounded-md shadow-2xl shadow-primary/15 max-w-sm w-full text-center border border-base-300 overflow-hidden"
          >
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-primary via-secondary to-accent" />
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
              className="w-16 h-16 bg-gradient-to-br from-primary/20 to-secondary/20 border border-primary/30 rounded-md flex items-center justify-center mx-auto mb-5 text-3xl"
            >
              🧞‍♂️
            </motion.div>
            <h3 className="text-xl sm:text-2xl font-extrabold text-base-content mb-2">
              Wildcard Request Sent!
            </h3>
            <p className="text-base-content/65 text-sm mb-5">
              Waiting for your teacher to approve your request...
            </p>
            <div className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-md bg-primary/10 border border-primary/20 text-primary">
              <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
              <span className="text-xs font-bold uppercase tracking-wider">Pending approval</span>
            </div>
            <div>
              <button
                onClick={() => setWildcardPending(false)}
                className="mt-5 text-xs font-semibold text-base-content/50 hover:text-base-content transition-colors cursor-pointer"
              >
                Cancel request
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* ── Normal Waiting Overlay ─────────────────────────────────── */}
      {isWaitingForTeacher && (
        <div className="fixed inset-0 bg-base-200/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="relative bg-base-100/95 p-7 sm:p-9 rounded-md shadow-2xl shadow-primary/15 max-w-sm w-full text-center border border-base-300 overflow-hidden"
          >
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-primary via-secondary to-accent" />
            <div className="relative w-20 h-20 mx-auto mb-6">
              <div className="absolute inset-0 border-[5px] border-base-200 rounded-full" />
              <div className="absolute inset-0 border-[5px] border-primary border-r-secondary border-b-transparent rounded-full animate-spin" />
              <div className="absolute inset-3 rounded-full bg-gradient-to-br from-primary/15 to-secondary/15 flex items-center justify-center text-primary">
                <GraduationCap size={24} />
              </div>
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold text-base-content mb-2">
              {isPendingApproval ? "Approval Pending" : "Successfully Joined!"}
            </h3>
            <p className="text-base-content/65 text-sm leading-relaxed">
              {isPendingApproval ? (
                <>Waiting for teacher to approve<br />your join request...</>
              ) : (
                <>Waiting for teacher to start<br />the quiz...</>
              )}
            </p>
          </motion.div>
        </div>
      )}

      <div className="sticky top-0 z-30 flex flex-col w-full">
        {/* ── Header ────────────────────────────────────────────────── */}
        <header className="bg-base-100/85 backdrop-blur-md px-3 sm:px-6 py-2.5 flex items-center justify-between gap-3 border-b border-base-300/70 shadow-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="bg-gradient-to-br from-primary to-secondary p-2 rounded-md text-primary-content shadow-md shadow-primary/25 shrink-0"
            >
              <BookOpen size={20} strokeWidth={2.5} />
            </motion.div>
            <div className="min-w-0">
              <h1 className="text-lg font-extrabold tracking-tight text-base-content leading-tight truncate">
                Quizzz-
                <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                  Zone
                </span>
              </h1>
              <p className="text-[10px] font-semibold text-base-content/60 uppercase tracking-widest mt-0.5 truncate">
                Learn • Compete • Grow
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Desktop compact attention pill */}
            <div className="hidden lg:flex items-center gap-2 max-w-xs xl:max-w-sm bg-error/15 border border-error/35 text-error px-3 py-1.5 rounded-md text-xs font-bold overflow-hidden shadow-sm">
              <Bell size={13} className="shrink-0 animate-pulse" />
              <DelayedMarquee className="flex-1 min-w-0">
                Attention: Please fill in your details quickly to join the quiz!
              </DelayedMarquee>
            </div>
            <ThemeSelector forceTheme="perplexity" />
          </div>
        </header>

        {/* ── Mobile / Tablet Marquee ───────────────────────────────── */}
        <div className="lg:hidden bg-gradient-to-r from-error via-error/90 to-warning/90 text-error-content font-bold py-1.5 px-3 text-[11px] sm:text-xs uppercase tracking-wider flex items-center justify-between gap-2 overflow-hidden shadow-sm">
          <Bell size={13} className="shrink-0 animate-pulse" />
          <DelayedMarquee className="flex-1 w-full min-w-0">
            Attention: Please fill in your details quickly to join the quiz!
          </DelayedMarquee>
          <Bell size={13} className="shrink-0 animate-pulse" />
        </div>
      </div>

      <main className="flex-1 flex items-start lg:items-center justify-center px-2.5 pt-3.5 pb-6 sm:px-6 sm:py-8 lg:py-10 relative z-10 w-full">
        <div className="w-full max-w-[460px] lg:max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-10 items-center">
          {/* ── Desktop Left Showcase ────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="hidden lg:flex lg:col-span-5 flex-col gap-6 pr-2"
          >
            <div>
              <h2 className="text-4xl xl:text-5xl font-extrabold text-base-content tracking-tight leading-[1.12]">
                Join Your
                <span className="block bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
                  Classroom
                </span>
              </h2>
              <div className="w-16 h-1.5 rounded-md bg-gradient-to-r from-primary to-secondary mt-4" />
            </div>

            <div className="flex flex-col gap-3.5">
              {[
                { icon: Sparkles, text: "Attempt live quizzes in real time" },
                { icon: BarChart3, text: "Track your accuracy & performance" },
                { icon: Trophy, text: "Compete with classmates and grow" },
              ].map(({ icon: FeatureIcon, text }, idx) => (
                <motion.div
                  key={text}
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: 0.15 + idx * 0.1 }}
                  className="flex items-center gap-3 text-base-content/85 font-medium text-sm xl:text-base"
                >
                  <div className="w-9 h-9 rounded-md bg-primary/15 border border-primary/20 text-primary flex items-center justify-center shrink-0 shadow-sm">
                    <FeatureIcon size={17} />
                  </div>
                  <span>{text}</span>
                </motion.div>
              ))}
            </div>

            {/* Animated Floating Illustration Card */}
            <motion.div
              animate={{ y: [0, -7, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="mt-2 relative rounded-md bg-base-100/85 backdrop-blur-md border border-base-300/80 p-5 shadow-xl shadow-primary/10 flex items-center gap-4 overflow-hidden"
            >
              <div className="absolute -right-6 -bottom-6 w-28 h-28 bg-secondary/15 rounded-full blur-2xl pointer-events-none" />
              <div className="w-16 h-16 rounded-md bg-gradient-to-br from-primary to-secondary text-primary-content flex items-center justify-center shadow-lg shadow-primary/30 shrink-0">
                <GraduationCap size={34} strokeWidth={1.9} />
              </div>
              <div className="flex-1 min-w-0 space-y-1.5 relative z-10">
                <p className="text-xs font-bold uppercase tracking-wider text-primary">
                  Live Quiz Ready
                </p>
                <div className="flex flex-col gap-1">
                  {["Instant Room Sync", "Fair Live Leaderboard"].map((item) => (
                    <div key={item} className="flex items-center gap-1.5 text-xs text-base-content/75 font-medium">
                      <CheckCircle2 size={14} className="text-success shrink-0" />
                      <span className="truncate">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>

          {/* ── Right / Mobile Wrapper Card ─────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="lg:col-span-7 w-full"
          >
            <div className="w-full relative flex flex-col gap-3 sm:gap-4 bg-base-100/90 backdrop-blur-xl p-3.5 sm:p-6 lg:p-7 rounded-md shadow-2xl shadow-primary/15 border border-base-300/80 overflow-hidden">
              {/* Top gradient accent bar */}
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-primary via-secondary to-accent" />
              <div className="pointer-events-none absolute -top-14 left-1/2 -translate-x-1/2 w-56 h-32 bg-primary/10 rounded-full blur-3xl" />

              {/* Join Method Banner */}
              {(() => {
                const joinBanner =
                  joinVia === "code"
                    ? { icon: KeyRound, label: "You joined via class code" }
                    : joinVia === "upload"
                      ? { icon: Upload, label: "You joined via uploaded QR image" }
                      : joinVia === "qr"
                        ? { icon: QrCode, label: "You joined via classroom QR" }
                        : { icon: Link2, label: "You joined via classroom link" };
                const BannerIcon = joinBanner.icon;
                return (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.3, delay: 0.1 }}
                    className="relative z-10 w-full bg-success/10 border border-success/25 rounded-md p-2.5 flex items-center gap-2.5 shadow-sm shadow-success/5"
                  >
                    <div className="bg-success/20 p-1.5 sm:p-2 rounded-md text-success flex-shrink-0">
                      <BannerIcon size={18} strokeWidth={2.2} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-success truncate">
                        {joinBanner.label}
                      </p>
                    </div>
                    <div className="text-success flex-shrink-0">
                      <CheckCircle2 size={18} fill="currentColor" className="text-success/20 stroke-success" />
                    </div>
                  </motion.div>
                );
              })()}

              {/* Mobile / Tablet Hero Header */}
              <div className="text-center relative z-10 lg:hidden pt-1">
                <motion.div
                  animate={{ y: [0, -5, 0] }}
                  transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
                  className="w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-br from-primary to-secondary rounded-md flex items-center justify-center mx-auto mb-2.5 text-primary-content shadow-lg shadow-primary/25"
                >
                  <GraduationCap size={26} strokeWidth={1.9} />
                </motion.div>
                <h2 className="text-2xl font-extrabold text-base-content tracking-tight mb-1">
                  Join{" "}
                  <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                    Classroom
                  </span>
                </h2>
                <p className="text-base-content/65 text-xs sm:text-sm">
                  Enter your details to join the live quiz.
                </p>
              </div>

              {/* Quiz Category Badge */}
              {projectorState && !isSessionEnded && projectorState.currentQuiz && (
                <div className="relative z-10 flex justify-center lg:justify-start">
                  <span className="text-primary text-[11px] font-bold uppercase tracking-wider bg-primary/10 inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-primary/20">
                    <Sparkles size={12} />
                    {projectorState.currentQuiz?.category} Quiz
                  </span>
                </div>
              )}

          {/* ── Session Ended ─────────────────────────────────────── */}
          {isSessionEnded ? (
            <div className="text-center bg-base-200/60 p-5 rounded-md border border-base-300 relative z-10">
              <h3 className="text-lg font-bold text-base-content mb-2">Quiz Ended</h3>
              <p className="text-base-content/60 mb-5 text-sm">This classroom session has been ended by the teacher.</p>
              <button
                onClick={() => navigate("/")}
                className="w-full py-3 bg-base-100 text-base-content font-bold rounded-md border border-base-300 hover:bg-base-200 transition-colors text-sm"
              >
                Return Home
              </button>
            </div>

            /* ── Quiz started but wildcard available ────────────────── */
          ) : wildcardMode ? (
            <div className="relative z-10">
              {/* Wildcard rejected message */}
              {wildcardRejected && (
                <div className="bg-error/10 border border-error/20 rounded-md p-3.5 mb-4 flex items-start gap-3">
                  <X size={18} className="text-error flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-error font-bold text-sm">Request Rejected</p>
                    <p className="text-error/80 text-xs mt-1">{wildcardRejectedReason}</p>
                  </div>
                </div>
              )}

              {/* Wildcard notice */}
              <div className="bg-secondary/10 border border-secondary/25 rounded-md p-4 mb-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="text-2xl animate-bounce">🧞‍♂️</div>
                  <div>
                    <h3 className="font-bold text-base-content">Quiz Already Started</h3>
                    <p className="text-secondary text-xs font-semibold mt-0.5">Wildcard Entry is available</p>
                  </div>
                </div>
                <p className="text-base-content/75 text-sm">
                  The quiz is in progress. Fill your details and request wildcard entry. Your teacher must approve before you can join.
                </p>
                <div className="flex items-center gap-2 mt-3 text-secondary text-xs font-medium">
                  <Clock size={13} />
                  You'll join at the current question with remaining time.
                </div>
              </div>

              {/* Details form */}
              {error && (
                <div className="bg-error/10 text-error p-2.5 rounded-md text-xs font-medium border border-error/20 text-center mb-2">
                  {error}
                </div>
              )}
              <div className="flex flex-col gap-2.5 mb-3">
                {[
                  { label: "Full Name", value: name, setter: setName, icon: User, placeholder: "Your name" },
                  { label: "Roll Number", value: roll, setter: setRoll, icon: CreditCard, placeholder: "e.g. 84431" },
                  { label: "Batch / Class", value: batch, setter: setBatch, icon: Building, placeholder: "e.g. 10th A" },
                ].map(({ label, value, setter, icon: Icon, placeholder }) => (
                  <div key={label}>
                    <label className="block text-xs font-bold text-base-content mb-1 ml-0.5">{label}</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-base-content/45">
                        <Icon size={16} />
                      </div>
                      <input
                        type="text"
                        autoComplete="off"
                        value={value}
                        onChange={(e) => setter(e.target.value)}
                        placeholder={placeholder}
                        className="w-full pl-9 pr-3 py-2.5 bg-base-100 border border-base-300 rounded-md focus:ring-2 focus:ring-primary/25 focus:border-primary outline-none transition-all text-sm placeholder:text-base-content/35 shadow-sm touch-manipulation"
                        maxLength={50}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <motion.button
                whileTap={{ scale: 0.98 }}
                onClick={handleWildcardRequest}
                disabled={!name.trim() || !roll.trim() || !batch.trim() || wildcardPending}
                className={`w-full font-bold py-3 rounded-md transition-all flex items-center justify-center gap-2 text-sm touch-manipulation ${
                  !name.trim() || !roll.trim() || !batch.trim() || wildcardPending
                    ? "bg-base-200 text-base-content/40 cursor-not-allowed"
                    : "bg-gradient-to-r from-primary to-secondary hover:opacity-95 text-primary-content shadow-lg shadow-primary/25 hover:-translate-y-0.5 active:translate-y-0"
                }`}
              >
                <Sparkles size={16} />
                Request Wildcard Entry
              </motion.button>
              <p className="text-center text-xs text-base-content/45 mt-3">
                Your teacher will receive your request instantly.
              </p>
            </div>

            /* ── Quiz locked (started, no wildcard) ─────────────────── */
          ) : isSessionLocked ? (
            <div className="text-center bg-warning/10 p-5 rounded-md border border-warning/20 relative z-10">
              <h3 className="text-lg font-bold text-warning mb-2">Classroom Locked</h3>
              <p className="text-warning mb-5 text-sm">
                This session has already started. Please try again later.
              </p>
              <button
                onClick={() => window.location.reload()}
                className="w-full py-3 bg-base-100 text-warning font-bold rounded-md border border-warning/30 hover:bg-base-200 transition-colors text-sm"
              >
                Check Again
              </button>
            </div>

            /* ── Normal join form ───────────────────────────────────── */
          ) : (
            <form onSubmit={handleJoin} autoComplete="off" className="flex flex-col gap-3 relative z-10">
              {error && (
                <div className="bg-error/10 text-error p-2.5 rounded-md text-xs font-medium border border-error/20 text-center">
                  {error}
                </div>
              )}

              <div className="flex flex-col gap-2.5">
                <div>
                  <label className="block text-[13px] font-bold text-base-content mb-1 ml-0.5">
                    Full Name <span className="text-error">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-base-content/45">
                      <User size={16} />
                    </div>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Subbhi"
                      className="w-full pl-9 pr-3 py-2.5 bg-base-100 border border-base-300 rounded-md focus:ring-2 focus:ring-primary/25 focus:border-primary outline-none transition-all text-sm placeholder:text-base-content/35 shadow-sm touch-manipulation"
                      required
                      maxLength={50}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[13px] font-bold text-base-content mb-1 ml-0.5">
                    Roll Number <span className="text-error">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-base-content/45">
                      <CreditCard size={16} />
                    </div>
                    <input
                      type="text"
                      value={roll}
                      onChange={(e) => setRoll(e.target.value)}
                      placeholder="e.g. 84431"
                      className="w-full pl-9 pr-3 py-2.5 bg-base-100 border border-base-300 rounded-md focus:ring-2 focus:ring-primary/25 focus:border-primary outline-none transition-all text-sm placeholder:text-base-content/35 shadow-sm touch-manipulation"
                      required
                      maxLength={30}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[13px] font-bold text-base-content mb-1 ml-0.5">
                    Batch / Class <span className="text-error">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-base-content/45">
                      <Building size={16} />
                    </div>
                    <input
                      type="text"
                      value={batch}
                      onChange={(e) => setBatch(e.target.value)}
                      placeholder="e.g. DS / FSD"
                      className="w-full pl-9 pr-3 py-2.5 bg-base-100 border border-base-300 rounded-md focus:ring-2 focus:ring-primary/25 focus:border-primary outline-none transition-all text-sm placeholder:text-base-content/35 shadow-sm touch-manipulation"
                      required
                      maxLength={30}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-1">
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={!name.trim() || !roll.trim() || !batch.trim() || isWaitingForTeacher}
                  className={`w-full font-bold py-2.5 rounded-md transition-all flex items-center justify-center gap-2 text-sm touch-manipulation ${
                    !name.trim() || !roll.trim() || !batch.trim() || isWaitingForTeacher
                      ? "bg-base-200 text-base-content/40 cursor-not-allowed"
                      : "bg-gradient-to-r from-primary to-secondary hover:opacity-95 text-primary-content shadow-lg shadow-primary/25 hover:-translate-y-0.5 active:translate-y-0"
                  }`}
                >
                  {isWaitingForTeacher ? (
                    <>
                      <div className="w-5 h-5 border-[3px] border-primary-content/30 border-t-primary-content rounded-full animate-spin" />
                      Joining...
                    </>
                  ) : (
                    <>
                      Join Quiz <ArrowRight size={18} className="ml-0.5" />
                    </>
                  )}
                </motion.button>
              </div>

              <div className="bg-base-200/75 border border-base-300/70 rounded-md p-2.5 flex items-center justify-center gap-2 text-center mt-0.5">
                <ShieldCheck size={16} className="text-primary flex-shrink-0" />
                <p className="text-[12px] text-base-content/65 leading-snug">
                  Your information is safe and only used to join this quiz session.
                </p>
              </div>
            </form>
          )}
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
};

export default StudentJoin;
