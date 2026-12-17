import React from "react";
import {
  BookOpen,
  CheckCircle2,
  XCircle,
  Trophy,
  ArrowRight,
  AlertTriangle,
  Maximize2,
  BookMarked,
  Clock,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  Eye,
  Download,
} from "lucide-react";
import { useStudentActiveSession } from "../hooks/useStudentActiveSession";
import { formatTime } from "../../../utils/formatTime";
import AchievementCard, { exportAchievementPng } from "../../achievement/AchievementCard";
import AchievementModal from "../../achievement/AchievementModal";
import StudentWaitingView from "./StudentWaitingView";
import StudentLeaderboardView from "./StudentLeaderboardView";
import StudentLockedView from "./StudentLockedView";
import StudentSummary from "./StudentSummary";
import "./StudentActive.css";

const StudentActive = () => {
  const {
    sessionCode,
    navigate,
    studentInfo,
    projectorState,
    isOverallMode,
    currentQIndex,
    setLocalQIndex,
    myAnswer,
    personalResult,
    sanitizedLeaderboard,
    showLeaderboard,
    setShowLeaderboard,
    showSummary,
    setShowSummary,
    summaryData,
    fetchSummaryData,
    lifelinesRemaining,
    hintOption,
    isActivatingLifeline,
    pleadStatus,
    showExitModal,
    setShowExitModal,
    summaryReleased,
    cardsReleased,
    showAchievementModal,
    setShowAchievementModal,
    isQuizActive,
    violations,
    warningLevel,
    isLocked,
    showWarning,
    dismissWarning,
    showFullscreenWarning,
    requestFullscreen,
    handlePleadForWildcard,
    handleBulbLifeline,
    handleSelectOption,
  } = useStudentActiveSession();

  // ─── Loading state ───────────────────────────────────────────────
  if (!studentInfo || !projectorState) {
    return (
      <div className="min-h-screen bg-primary/10 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-primary font-medium">Connecting to Classroom...</p>
        </div>
      </div>
    );
  }

  const { questions, isAnswerRevealed, quizCompleted, quizStarted } = projectorState;

  // ─── Quiz Completed views ─────────────────────────────────────────
  if (quizCompleted) {
    const handleShowSummary = () => {
      if (!summaryData) fetchSummaryData();
      window.history.pushState({ view: "summary" }, "");
      setShowSummary(true);
    };

    if (showSummary) {
      return (
        <StudentSummary
          embedded
          initialSummaryData={summaryData}
          initialStudentInfo={studentInfo}
          onBack={() => window.history.back()}
        />
      );
    }

    if (showLeaderboard && sanitizedLeaderboard) {
      return (
        <StudentLeaderboardView
          sanitizedLeaderboard={sanitizedLeaderboard}
          studentRoll={studentInfo.roll}
        />
      );
    }

    if (personalResult) {
      // Confetti ribbons
      const ribbons = [
        {top:"8%",left:"5%",rotate:-30,color:"#ffd700",delay:"0s",w:8,h:32},
        {top:"12%",right:"8%",rotate:25,color:"#3b82f6",delay:"0.3s",w:6,h:24},
        {top:"20%",left:"15%",rotate:15,color:"#ef4444",delay:"0.6s",w:7,h:28},
        {top:"5%",right:"20%",rotate:-20,color:"#ffd700",delay:"0.1s",w:9,h:20},
        {top:"30%",right:"5%",rotate:40,color:"#8b5cf6",delay:"0.4s",w:6,h:30},
        {top:"40%",left:"3%",rotate:-15,color:"#ef4444",delay:"0.7s",w:8,h:22},
        {top:"15%",left:"40%",rotate:60,color:"#3b82f6",delay:"0.2s",w:5,h:18},
        {top:"25%",right:"35%",rotate:-45,color:"#ffd700",delay:"0.5s",w:7,h:26},
      ];
      const myRank = personalResult.rank;

      const handleExitQuiz = () => {
        localStorage.removeItem(`student_session_${sessionCode}`);
        navigate("/");
      };

      const handleShowLeaderboard = () => {
        window.history.pushState({ view: 'leaderboard' }, "");
        setShowLeaderboard(true);
      };

      return (
        <div className="min-h-[100dvh] w-full flex flex-col overflow-hidden relative"
          style={{background:"#0a0127"}}
        >
          {/* Exit Confirmation Modal */}
          {showExitModal && (
            <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
              <div className="bg-[#1a0b40] border border-purple-500/30 rounded-3xl shadow-[0_0_40px_rgba(139,92,246,0.3)] max-w-xs w-full p-6 text-center animate-in zoom-in-95 duration-200">
                <div className="w-14 h-14 rounded-full bg-red-500/20 border border-red-500/50 flex items-center justify-center mx-auto mb-4">
                  <span className="text-3xl">🏠</span>
                </div>
                <h3 className="text-white font-black text-xl mb-2">Exit Quiz?</h3>
                <p className="text-white/60 text-sm mb-6">Are you sure you want to leave and return to the home page?</p>
                <div className="flex flex-col gap-3">
                  <button
                    onClick={() => setShowExitModal(false)}
                    className="w-full py-3 rounded-2xl border-2 border-white/20 text-white font-bold text-base hover:bg-white/10 active:scale-95 transition-all"
                  >
                    Cancel — Stay Here
                  </button>
                  <button
                    onClick={handleExitQuiz}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-red-600 to-pink-600 text-white font-bold text-base hover:opacity-90 shadow-lg active:scale-95 transition-all"
                  >
                    Yes, Exit Quiz
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Animations */}
          <style>{`
            @keyframes floatRibbon {
              0%   { transform: translateY(0px) rotate(var(--rot)); opacity:1; }
              50%  { transform: translateY(18px) rotate(calc(var(--rot) + 10deg)); opacity:0.9; }
              100% { transform: translateY(0px) rotate(var(--rot)); opacity:1; }
            }
            @keyframes bounceTrophy {
              0%,100% { transform: translateY(0) scale(1) rotate(0deg); }
              25%     { transform: translateY(-5px) scale(1.02) rotate(-2deg); }
              50%     { transform: translateY(-10px) scale(1.05) rotate(0deg); }
              75%     { transform: translateY(-5px) scale(1.02) rotate(2deg); }
            }
            @keyframes glowPulse {
              0%,100% { opacity: 0.5; transform: scale(1); }
              50%     { opacity: 0.8; transform: scale(1.2); }
            }
            @keyframes spinSlow {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
            .ribbon-float { animation: floatRibbon 3s ease-in-out infinite; }
            .trophy-bounce { animation: bounceTrophy 3s ease-in-out infinite; }
            .glow-pulse { animation: glowPulse 3s ease-in-out infinite; }
            .ring-spin { animation: spinSlow 10s linear infinite; }
          `}</style>

          {/* Background Radial Glow */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[150vw] h-[60vh] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/40 via-purple-900/10 to-transparent pointer-events-none" />

          {/* Ribbons */}
          {ribbons.map((r, i) => (
            <div key={i} className="ribbon-float pointer-events-none absolute rounded-sm opacity-90 shadow-lg"
              style={{
                top:r.top, left:r.left, right:r.right,
                width:r.w, height:r.h,
                background:r.color,
                '--rot':`${r.rotate}deg`,
                transform:`rotate(${r.rotate}deg)`,
                animationDelay:r.delay,
                borderRadius:"3px",
                zIndex:1
              }}
            />
          ))}

          {/* Centered Card on Big Screens */}
          <div className="relative z-10 flex-1 flex flex-col w-full md:flex-initial md:max-w-lg md:mx-auto md:my-auto md:rounded-3xl md:border md:border-white/15 md:bg-white/5 md:backdrop-blur-md md:p-6 md:shadow-2xl">
          {/* Header Content */}
          <div className="relative z-10 flex flex-col items-center pt-4 sm:pt-5 px-3 w-full">
            {/* Title */}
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
            {/* Pedestal Base */}
            <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-32 h-7 rounded-[100%] bg-purple-900/50 border border-purple-500/50 shadow-[0_0_20px_rgba(168,85,247,0.5)]" />
            <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 w-24 h-6 rounded-[100%] bg-purple-800 border-2 border-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.7)]" />

            {/* Rotating Rings */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-36 h-36 border border-yellow-500/20 rounded-full ring-spin rotate-[60deg] scale-y-50" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 border border-indigo-400/30 rounded-full ring-spin rotate-[-30deg] scale-y-50" style={{animationDirection: "reverse"}} />

            {/* Glowing Backdrop */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 bg-yellow-500/20 rounded-full blur-xl glow-pulse" />

            {/* Trophy Icon */}
            <div className="trophy-bounce text-[68px] sm:text-[76px] select-none leading-none relative z-10" style={{filter:"drop-shadow(0 8px 18px rgba(251,191,36,0.55))"}}>
              🏆
            </div>

            {/* Rank Badge attached to Trophy */}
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
              {/* Internal glow */}
              <div className="absolute top-0 w-full h-0.5 bg-gradient-to-r from-transparent via-purple-400/60 to-transparent" />

              <div className="flex items-center gap-1.5 mb-0.5 text-white/90">
                <span className="text-yellow-400 text-xs">👑</span>
                <span className="font-bold text-xs tracking-widest uppercase">Your Score</span>
              </div>
              
              <div className="flex items-center gap-6">
                <span className="text-yellow-300/40 text-4xl">🌿</span>
                <span className="text-white font-black text-6xl italic drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)]">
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
                  <div className="text-gray-500 text-[10px] font-black uppercase tracking-wider leading-none mb-1">Total<br/>Questions</div>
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
                onClick={handleShowLeaderboard}
                className="w-full py-2.5 sm:py-3 px-2.5 sm:px-4 rounded-xl bg-white text-blue-900 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 sm:gap-2 shadow-md active:scale-95 transition-transform"
              >
                <Trophy size={15} className="text-blue-600 shrink-0" />
                <span className="truncate">Leaderboard</span>
                <ArrowRight size={14} className="text-blue-600 shrink-0" />
              </button>

              {summaryReleased && (
                <button
                  onClick={handleShowSummary}
                  className="w-full py-2.5 sm:py-3 px-2.5 sm:px-4 rounded-xl bg-gradient-to-r from-yellow-300 to-amber-500 text-amber-950 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 sm:gap-2 shadow-md active:scale-95 transition-transform"
                >
                  <BookMarked size={15} className="shrink-0" />
                  <span className="truncate">Summary</span>
                  <ArrowRight size={14} className="shrink-0" />
                </button>
              )}
            </div>

            {cardsReleased && (() => {
              const cardData = {
                rank: personalResult.rank,
                studentName: studentInfo?.name || "Student",
                topic: personalResult.topic || projectorState?.quizTitle || projectorState?.category || studentInfo?.category || questions?.[0]?.category || "Quiz",
                scoreText: `${personalResult.score ?? 0}/${(personalResult.totalQuestions || 0) * 100}`,
                dateText: new Date().toLocaleDateString(),
              };
              return (
                <div className="bg-[#1b1448]/90 border border-purple-500/40 rounded-2xl p-3.5 sm:p-4 shadow-xl space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Sparkles size={16} className="text-amber-300 shrink-0" />
                      <span className="text-white font-extrabold text-xs sm:text-sm truncate">
                        Achievement Unlocked
                      </span>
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
              );
            })()}

            <button
              onClick={() => setShowExitModal(true)}
              className="w-full py-3 mt-1 flex items-center justify-center gap-2 text-white/60 font-bold hover:text-white transition-colors"
            >
              🏠 Close &amp; Return Home
            </button>
          </div>
          </div>
        </div>
      );
    }

    // Quiz done, waiting for teacher to release results
    return (
      <StudentWaitingView
        summaryReleased={summaryReleased}
        cardsReleased={cardsReleased}
        onOpenSummary={handleShowSummary}
        onOpenCardModal={() => setShowAchievementModal(true)}
      />
    );
  }

  // ─── Locked State (freeze everything in background) ───────────────
  if (isLocked) {
    return (
      <StudentLockedView
        studentInfo={studentInfo}
        wildcardEnabled={projectorState?.wildcardEnabled}
        pleadStatus={pleadStatus}
        onPleadForWildcard={handlePleadForWildcard}
      />
    );
  }

  // ─── Waiting for quiz to start ───────────────────────────────────
  if (!quizStarted) {
    return (
      <div className="min-h-screen bg-base-200 flex flex-col">
        <header className="bg-primary text-white p-4 shadow-md flex justify-between items-center">
          <div className="font-bold">{studentInfo.name}</div>
          <div className="bg-primary px-3 py-1 rounded text-sm">Roll: {studentInfo.roll}</div>
        </header>
        <main className="flex-1 flex flex-col items-center justify-center p-4">
          <div className="w-20 h-20 bg-primary/20 rounded-full flex items-center justify-center mb-6">
            <BookOpen className="w-10 h-10 text-primary" />
          </div>
          <h2 className="text-2xl font-bold text-base-content mb-2">Successfully Joined!</h2>
          <p className="text-base-content/70 text-lg animate-pulse text-center">Waiting for teacher to start...</p>
        </main>
      </div>
    );
  }

  const activeQuestionIndex = currentQIndex ?? 0;
  const currentQuestion = questions ? questions[activeQuestionIndex] : null;

  // ─── Active Quiz UI ───────────────────────────────────────────────
  if (quizStarted && !currentQuestion) {
    return (
      <div className="min-h-screen bg-base-200 flex flex-col items-center justify-center p-4 text-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
        <h2 className="text-xl font-bold mb-2 text-base-content">Loading Question...</h2>
        <p className="text-base-content/70">Please wait while the quiz data syncs.</p>
      </div>
    );
  }

  return (
    <div className="quiz-active-screen h-[100dvh] overflow-hidden bg-base-200 flex flex-col relative">

      {/* ── Watermark ─────────────────────────────────────────────── */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          pointerEvents: "none",
          zIndex: 5,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: 0.055,
          transform: "rotate(-25deg)",
          fontSize: "clamp(10px, 2vw, 16px)",
          fontWeight: "900",
          color: "#1e1b4b",
          letterSpacing: "0.08em",
          whiteSpace: "nowrap",
          userSelect: "none",
        }}
      >
        SubbhiQuiz • {studentInfo.name} • {studentInfo.roll} • {sessionCode}
      </div>

      {/* ── Persistent Violation Warning Modal (Warning 1 & 2) ────────────────── */}
      {showWarning && !isLocked && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="bg-base-100 rounded-3xl shadow-2xl max-w-md w-full border-2 border-warning overflow-hidden animate-in zoom-in-95 duration-200">
            <div className={`p-5 ${warningLevel >= 2 ? "bg-amber-600" : "bg-amber-500"} text-white flex items-center gap-3`}>
              <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-7 h-7 text-white" />
              </div>
              <div>
                <h3 className="text-white font-extrabold text-xl leading-tight">
                  {warningLevel >= 2 ? "⚠️ Second Warning!" : "⚠️ Quiz Warning!"}
                </h3>
                <p className="text-white/90 text-xs font-bold mt-0.5">
                  Warning {warningLevel} of 3
                </p>
              </div>
            </div>
            
            <div className="p-6 text-center">
              <div className="bg-warning/10 border border-warning/30 rounded-2xl p-4 mb-5 text-left">
                <p className="text-base-content text-sm leading-relaxed font-medium">
                  {warningLevel >= 2
                    ? "Attention! You switched away from the quiz or violated focus guidelines. If you leave the screen one more time (3rd violation), you will be locked out of the quiz."
                    : "You switched tabs, minimized the window, or lost screen focus. Please remain strictly on this screen to take your quiz."}
                </p>
              </div>

              <p className="text-xs text-base-content/60 mb-5 font-semibold">
                You must click below to confirm and return to your questions.
              </p>

              <button
                onClick={dismissWarning}
                className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-xl font-bold shadow-md hover:shadow-lg transition-all active:scale-95 text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 size={18} />
                I Understand — Stay on Quiz
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Persistent Locked Screen Popup ────────────────── */}
      {/* ── Fullscreen Warning ─────────────────────────────────────── */}
      {showFullscreenWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="bg-base-100 rounded-2xl shadow-2xl max-w-sm w-full border border-base-300 p-6 text-center">
            <Maximize2 className="w-12 h-12 text-warning mx-auto mb-3" />
            <h3 className="text-xl font-bold text-base-content mb-2">⚠️ Fullscreen Required</h3>
            <p className="text-base-content/70 mb-6">Please return to fullscreen mode to continue the quiz.</p>
            <button
              onClick={requestFullscreen}
              className="w-full py-3 bg-primary text-white rounded-xl font-bold hover:opacity-80 transition-colors"
            >
              Re-enter Fullscreen
            </button>
          </div>
        </div>
      )}

      <header className="bg-primary text-white p-2 sm:p-4 shadow-md flex justify-between items-center shrink-0 relative z-10 gap-1 sm:gap-4">
        <div className="relative inline-flex pr-3 items-center shrink-0">
          <div className="font-bold truncate max-w-[55px] sm:max-w-[140px] text-sm sm:text-base">{studentInfo.name}</div>
          {violations > 0 && (
            <div className="absolute -top-1.5 right-0 bg-red-600 text-white text-[10px] w-[18px] h-[18px] flex items-center justify-center rounded-full font-bold shadow border border-red-400">
              {violations}
            </div>
          )}
        </div>
        <div className="flex items-center gap-1.5 sm:gap-4 shrink-0">
          <div className="font-bold text-primary-content text-xs sm:text-base whitespace-nowrap">Q {activeQuestionIndex + 1}/{questions.length}</div>
          <div className="relative">
            {projectorState?.timeRemaining <= 10 && projectorState?.timeRemaining >= 0 && (
              <div className="absolute inset-0 bg-red-400 rounded-md animate-ping opacity-75 z-0" />
            )}
            <div className={`relative z-10 px-2 sm:px-3 py-1 rounded-md text-xs sm:text-sm shrink-0 flex items-center gap-1 sm:gap-1.5 font-mono font-bold shadow-inner border transition-colors ${
              projectorState?.timeRemaining <= 10 && projectorState?.timeRemaining >= 0
                ? "bg-red-500 animate-[pulse_0.5s_ease-in-out_infinite] border-red-400 text-white shadow-red-900/50"
                : "bg-green-600 border-green-500 text-white shadow-green-900/50"
            }`}>
              <Clock size={12} className="sm:w-3.5 sm:h-3.5" />
              {formatTime(projectorState?.timeRemaining || 0)}
            </div>
          </div>
        </div>
        <div className="bg-white/20 px-2 sm:px-3 py-1 rounded text-xs sm:text-sm shrink-0 truncate max-w-[90px] sm:max-w-none">
          Roll: {studentInfo.roll}
        </div>
      </header>

      {/* ── Main content ──────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col p-2 overflow-y-auto relative z-10">
        {/* Question card */}
        <div className="bg-base-100 rounded-md shadow-sm border border-base-300 p-3 mb-2">
          <h2 className="text-lg font-bold text-base-content leading-snug whitespace-pre-wrap">
            {currentQuestion.question || currentQuestion.text || currentQuestion.questionText || currentQuestion.description || "Question text not available"}
          </h2>
        </div>

        {/* Options */}
        <div className="flex flex-col gap-2 flex-1">
          {(currentQuestion.options || []).map((option, idx) => {
            const label = String.fromCharCode(65 + idx);
            const isSelected = myAnswer === option;
            const correctOption = currentQuestion.correctAnswer || currentQuestion.correctOption;
            const isCorrectAnswer = isAnswerRevealed && option === correctOption;
            const isIncorrectSelected = isAnswerRevealed && isSelected && !isCorrectAnswer;
            const isHinted = hintOption === option && !isAnswerRevealed;

            let btnClass = "bg-base-100 border-base-300 text-base-content hover:bg-base-200";
            let labelClass = "bg-base-200 text-base-content/70 border-base-300";

            if (isCorrectAnswer) {
              btnClass = "bg-success/10 border-success text-success shadow-md";
              labelClass = "bg-success text-white border-success";
            } else if (isIncorrectSelected) {
              btnClass = "bg-error/10 border-error text-error shadow-md";
              labelClass = "bg-error text-white border-error";
            } else if (isHinted) {
              btnClass = "bg-warning/15 border-warning text-warning shadow-md ring-2 ring-warning/50 animate-pulse";
              labelClass = "bg-warning text-warning-content border-warning";
            } else if (isSelected) {
              btnClass = "bg-primary/10 border-primary text-primary shadow-md";
              labelClass = "bg-indigo-500 text-white border-primary";
            } else if (isAnswerRevealed || myAnswer) {
              btnClass = "bg-base-200 border-base-300 text-base-content/50 opacity-60";
            }

            return (
              <button
                key={idx}
                onClick={() => handleSelectOption(option)}
                disabled={isAnswerRevealed || myAnswer !== null || isLocked}
                className={`w-full p-2 rounded-md border-2 text-left flex items-center gap-2 transition-all ${btnClass}`}
                style={isHinted ? {
                  boxShadow: "0 0 0 2px var(--color-warning), 0 0 22px 6px color-mix(in srgb, var(--color-warning) 45%, transparent)",
                } : undefined}
              >
                <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center font-bold shrink-0 text-sm ${labelClass}`}>
                  {isCorrectAnswer ? <CheckCircle2 size={20} /> : isIncorrectSelected ? <XCircle size={20} /> : isHinted ? "✨" : label}
                </div>
                <span className="font-medium text-lg flex-1">{option}</span>
              </button>
            );
          })}

          {/* Explanation moved below options */}
          {isAnswerRevealed && currentQuestion.explanation && (
            <div className="mt-2 animate-in fade-in zoom-in-95 duration-300">
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-sm shadow-sm">
                <h4 className="font-bold text-blue-800 mb-1.5 flex items-center gap-1.5">
                  <BookOpen size={16} /> Explanation
                </h4>
                <p className="text-blue-900 whitespace-pre-wrap leading-relaxed">{currentQuestion.explanation}</p>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ── Fixed Bottom Bar: Prev • Bulb Lifeline • Next ───────────── */}
      <div className="shrink-0 bg-base-100 border-t border-base-300 relative z-10">
        {myAnswer && !isAnswerRevealed && (
          <div className="px-4 pt-2 pb-0 text-primary text-xs font-semibold animate-pulse flex items-center justify-center gap-1">
            <CheckCircle2 size={13} /> Answer submitted. Waiting for results...
          </div>
        )}

        <div className="px-3 sm:px-4 py-2.5 grid grid-cols-3 items-center gap-2">
          {/* Left: Prev button */}
          <div className="justify-self-start">
            {isOverallMode && (
              <button
                type="button"
                onClick={() => setLocalQIndex((prev) => Math.max(0, prev - 1))}
                disabled={activeQuestionIndex <= 0}
                className="px-3 sm:px-4 py-2 rounded-md border border-base-300 bg-base-200 hover:bg-base-300 disabled:opacity-40 disabled:cursor-not-allowed text-xs sm:text-sm font-bold text-base-content flex items-center gap-1 transition-colors cursor-pointer"
              >
                <ChevronLeft size={16} /> Prev
              </button>
            )}
          </div>

          {/* Center: Bulb Lifeline button */}
          <div className="justify-self-center">
            {(() => {
              const bulbDisabled = isActivatingLifeline || lifelinesRemaining <= 0 || !!myAnswer || isAnswerRevealed || isLocked || !isQuizActive;
              return (
                <button
                  type="button"
                  onClick={handleBulbLifeline}
                  disabled={bulbDisabled}
                  title={
                    lifelinesRemaining <= 0
                      ? "No Jinni hints remaining"
                      : `Click for a hint — ${lifelinesRemaining} remaining`
                  }
                  aria-label={`Hint — ${lifelinesRemaining} remaining`}
                  className={`relative w-11 h-11 rounded-full border-2 flex items-center justify-center transition-all ${
                    bulbDisabled
                      ? "bg-base-200 border-base-300 text-base-content/35 cursor-not-allowed"
                      : "bg-warning/15 border-warning/50 text-warning hover:bg-warning/25 hover:scale-105 active:scale-95 shadow-md shadow-warning/15 cursor-pointer"
                  }`}
                >
                  <Lightbulb size={20} className={isActivatingLifeline ? "animate-pulse" : ""} />
                  <span
                    className={`absolute -top-1 -right-1 w-5 h-5 rounded-full text-[10px] font-black flex items-center justify-center border border-base-100 shadow-sm ${
                      lifelinesRemaining <= 0
                        ? "bg-base-300 text-base-content/60"
                        : "bg-success text-success-content"
                    }`}
                  >
                    {lifelinesRemaining}
                  </span>
                </button>
              );
            })()}
          </div>

          {/* Right: Next button */}
          <div className="justify-self-end">
            {isOverallMode && (
              <button
                type="button"
                onClick={() => setLocalQIndex((prev) => Math.min((questions?.length || 1) - 1, prev + 1))}
                disabled={activeQuestionIndex >= (questions?.length || 1) - 1}
                className="px-3 sm:px-4 py-2 rounded-md bg-primary hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed text-xs sm:text-sm font-bold text-primary-content flex items-center gap-1 transition-colors cursor-pointer"
              >
                Next <ChevronRight size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentActive;
