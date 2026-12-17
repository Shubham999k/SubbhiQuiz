import { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useClassroomSync } from "../../classroom/hooks/useClassroomSync";
import { useQuizRestrictions } from "./useQuizRestrictions";

/**
 * Manages the student's active classroom quiz session, socket sync,
 * anti-cheat focus guard, lifelines, answer persistence, and result/summary state.
 */
export function useStudentActiveSession() {
  const [searchParams] = useSearchParams();
  const sessionCode = searchParams.get("session");
  const navigate = useNavigate();

  const [studentInfo] = useState(() => {
    if (!sessionCode) return null;
    try {
      const saved = localStorage.getItem(`student_session_${sessionCode}`);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [myAnswerData, setMyAnswerData] = useState({ index: -1, answer: null });
  const [localQIndex, setLocalQIndex] = useState(0);
  const [personalResult, setPersonalResult] = useState(() => {
    if (!sessionCode || !studentInfo?.roll) return null;
    try {
      const cached = sessionStorage.getItem(`student_result_cache_${sessionCode}_${studentInfo.roll}`);
      return cached ? JSON.parse(cached).result || null : null;
    } catch {
      return null;
    }
  });
  const [sanitizedLeaderboard, setSanitizedLeaderboard] = useState(() => {
    if (!sessionCode || !studentInfo?.roll) return null;
    try {
      const cached = sessionStorage.getItem(`student_result_cache_${sessionCode}_${studentInfo.roll}`);
      return cached ? JSON.parse(cached).leaderboard || null : null;
    } catch {
      return null;
    }
  });
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [summaryData, setSummaryData] = useState(() => {
    if (!sessionCode || !studentInfo?.roll) return null;
    try {
      const cached = sessionStorage.getItem(`student_summary_cache_${sessionCode}_${studentInfo.roll}`);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });

  const [lifelinesRemaining, setLifelinesRemaining] = useState(2);
  const [hintOption, setHintOption] = useState(null);
  const [isActivatingLifeline, setIsActivatingLifeline] = useState(false);

  const [pleadStatus, setPleadStatus] = useState("idle");
  const [showExitModal, setShowExitModal] = useState(false);
  const [summaryReleased, setSummaryReleased] = useState(() => Boolean(summaryData));
  const [cardsReleased, setCardsReleased] = useState(false);
  const [showAchievementModal, setShowAchievementModal] = useState(false);
  const [checkResultTrigger, setCheckResultTrigger] = useState(0);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape" && showExitModal) {
        setShowExitModal(false);
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [showExitModal]);

  const onSummaryReleasedCb = useCallback(() => {
    setSummaryReleased(true);
  }, []);

  const onLeaderboardReleasedCb = useCallback(() => {
    const saved = localStorage.getItem(`student_session_${sessionCode}`);
    const roll = saved ? JSON.parse(saved).roll : null;
    if (roll) {
      setCheckResultTrigger((prev) => prev + 1);
    }
  }, [sessionCode]);

  const {
    projectorState,
    broadcastEvent,
    socket,
    requestLifeline,
    requestWildcard,
    checkStudentStatus,
  } = useClassroomSync(sessionCode, "student", null, {
    onSummaryReleased: onSummaryReleasedCb,
    onCardsReleased: () => {
      setCardsReleased(true);
      toast.success("Your Achievement Card is unlocked!");
    },
    onLeaderboardReleased: onLeaderboardReleasedCb,
    onWildcardApproved: (data) => {
      if (data?.roll && studentInfo?.roll && String(data.roll) !== String(studentInfo.roll)) return;
      if (typeof window.unlockStudentFn === "function") window.unlockStudentFn();
      setPleadStatus("idle");
      toast.success("🎉 Wildcard entry approved! You are back in the quiz.");
    },
    onWildcardRejected: (data) => {
      if (data?.roll && studentInfo?.roll && String(data.roll) !== String(studentInfo.roll)) return;
      setPleadStatus("rejected");
      toast.error(data.reason || "Wildcard entry rejected");
    },
    onViolationUpdate: (data) => {
      if (data?.roll && studentInfo?.roll && String(data.roll) === String(studentInfo.roll)) {
        if (data.locked) {
          if (typeof window.lockStudentLocallyFn === "function") window.lockStudentLocallyFn();
        } else if (data.violationCount === 0) {
          if (typeof window.unlockStudentFn === "function") window.unlockStudentFn();
          setPleadStatus("idle");
          toast.success("✅ You have been unlocked by your teacher! You can continue.");
        }
      }
    },
  });

  const isOverallMode = projectorState?.currentQuiz?.timerType !== "per_question";
  const currentQIndex = isOverallMode ? localQIndex : projectorState?.currentQuestionIndex;

  // Restore answer from localStorage on refresh or question change
  useEffect(() => {
    if (currentQIndex !== undefined) {
      const savedAnswer = localStorage.getItem(`student_answer_${sessionCode}_${currentQIndex}`);
      if (savedAnswer) {
        setMyAnswerData({ index: currentQIndex, answer: savedAnswer });
      } else if (myAnswerData.index !== currentQIndex) {
        setMyAnswerData({ index: -1, answer: null });
      }
    }
  }, [currentQIndex, sessionCode, myAnswerData.index]);

  const myAnswer = myAnswerData.index === currentQIndex ? myAnswerData.answer : null;

  useEffect(() => {
    setHintOption(null);
  }, [currentQIndex]);

  // Restore lifeline count & status on reconnect
  useEffect(() => {
    if (!socket || !studentInfo) return;
    const roll = studentInfo.roll;

    broadcastEvent("STUDENT_JOIN", studentInfo);

    socket.emit("check_lifelines", { sessionCode, roll }, (res) => {
      if (res && typeof res.remaining === "number") {
        setLifelinesRemaining(res.remaining);
      }
    });

    checkStudentStatus(roll).then((res) => {
      if (res?.success) {
        if (res.locked && typeof window.lockStudentLocallyFn === "function") {
          window.lockStudentLocallyFn();
        }
        if (res.rejected) {
          setPleadStatus("rejected");
        }
      }
    });

    socket.emit("check_summary", { sessionCode, roll }, (res) => {
      if (res?.summaryReleased) {
        setSummaryReleased(true);
      }
    });
  }, [socket, sessionCode, studentInfo, checkStudentStatus, broadcastEvent]);

  // Fetch personal result & leaderboard
  useEffect(() => {
    if (!socket || !studentInfo) return;

    const fetchResult = () => {
      socket.emit("check_result", { sessionCode, roll: studentInfo.roll }, (res) => {
        if (res?.summaryReleased) setSummaryReleased(true);
        if (res?.cardsReleased) setCardsReleased(true);
        if (res?.success) {
          setPersonalResult(res.result);
          setSanitizedLeaderboard(res.leaderboard);
          try {
            sessionStorage.setItem(
              `student_result_cache_${sessionCode}_${studentInfo.roll}`,
              JSON.stringify({ result: res.result, leaderboard: res.leaderboard })
            );
          } catch {
            // ignore storage quota errors
          }
        }
      });
    };

    if (socket.connected) fetchResult();
    socket.on("connect", fetchResult);
    return () => socket.off("connect", fetchResult);
  }, [socket, sessionCode, studentInfo, checkResultTrigger]);

  // Prefetch & cache summary data as soon as summary is released so switching is instant
  const fetchSummaryData = useCallback(() => {
    if (!socket || !sessionCode || !studentInfo?.roll) return;
    socket.emit("check_summary", { sessionCode, roll: studentInfo.roll }, (res) => {
      if (res?.success) {
        const nextSummary = {
          myAnswers: res.myAnswers || {},
          questions: res.questions || [],
          studentInfo: res.studentInfo,
        };
        setSummaryData(nextSummary);
        try {
          sessionStorage.setItem(
            `student_summary_cache_${sessionCode}_${studentInfo.roll}`,
            JSON.stringify(nextSummary)
          );
        } catch {
          // ignore storage quota errors
        }
      }
    });
  }, [socket, sessionCode, studentInfo?.roll]);

  useEffect(() => {
    if (summaryReleased && !summaryData) {
      fetchSummaryData();
    }
  }, [summaryReleased, summaryData, fetchSummaryData]);

  // Anti-cheating restrictions
  const handleViolation = useCallback(
    (eventType, questionIndex) => {
      if (!socket || !studentInfo) return;
      socket.emit("student_focus_violation", {
        sessionCode,
        roll: studentInfo.roll,
        eventType,
        questionIndex,
        metadata: {},
      });
    },
    [socket, sessionCode, studentInfo]
  );

  const isQuizActive =
    projectorState?.quizStarted &&
    !projectorState?.quizCompleted &&
    !!projectorState?.questions;

  const {
    violations,
    warningLevel,
    isLocked,
    showWarning,
    dismissWarning,
    showFullscreenWarning,
    requestFullscreen,
    unlockStudent,
    lockStudentLocally,
  } = useQuizRestrictions({
    enabled: isQuizActive,
    onViolation: handleViolation,
    fullscreenRequired: projectorState?.fullscreenRequired ?? false,
    currentQuestionIndex: currentQIndex ?? 0,
  });

  useEffect(() => {
    window.unlockStudentFn = unlockStudent;
    window.lockStudentLocallyFn = lockStudentLocally;
  }, [unlockStudent, lockStudentLocally]);

  const handlePleadForWildcard = () => {
    if (!socket || !studentInfo || !projectorState?.wildcardEnabled) return;
    setPleadStatus("pending");
    requestWildcard(studentInfo.name, studentInfo.roll, studentInfo.batch || "");
  };

  const handleLifelineActivate = useCallback(async () => {
    if (!socket || !studentInfo || !projectorState?.questions) return { success: false };
    const qIndex = currentQIndex ?? 0;
    const question = projectorState.questions[qIndex];
    if (!question) return { success: false };

    const result = await requestLifeline(question.id, qIndex);
    if (result?.success) {
      setLifelinesRemaining(result.remaining);
    }
    return result;
  }, [socket, studentInfo, projectorState, currentQIndex, requestLifeline]);

  const handleHintReceived = useCallback(
    (answer) => {
      const options = projectorState?.questions?.[currentQIndex ?? 0]?.options || [];
      const answerIndex =
        typeof answer === "number"
          ? answer
          : typeof answer === "string" && /^\d+$/.test(answer)
            ? Number(answer)
            : -1;
      setHintOption(Number.isInteger(answerIndex) ? options[answerIndex] ?? answer : answer);
    },
    [projectorState?.questions, currentQIndex]
  );

  const handleBulbLifeline = async () => {
    if (
      isActivatingLifeline ||
      lifelinesRemaining <= 0 ||
      !!myAnswer ||
      projectorState?.isAnswerRevealed ||
      isLocked ||
      !isQuizActive
    ) {
      return;
    }
    setIsActivatingLifeline(true);
    try {
      const result = await handleLifelineActivate();
      if (result?.success) {
        handleHintReceived(result.hintOption);
      } else {
        toast.error(result?.reason || "Could not load the hint. Please try again.");
      }
    } finally {
      setIsActivatingLifeline(false);
    }
  };

  // Nav guard
  useEffect(() => {
    if (!sessionCode) {
      navigate("/");
      return;
    }
    if (!studentInfo) {
      navigate(`/student/join?session=${encodeURIComponent(sessionCode)}`);
    }
  }, [sessionCode, navigate, studentInfo]);

  const handleSelectOption = (option) => {
    if (
      isLocked ||
      projectorState?.isAnswerRevealed ||
      projectorState?.isTimerPaused ||
      myAnswer
    ) {
      return;
    }

    setMyAnswerData({ index: currentQIndex, answer: option });
    localStorage.setItem(`student_answer_${sessionCode}_${currentQIndex}`, option);

    broadcastEvent("STUDENT_ANSWER", {
      roll: studentInfo.roll,
      option,
      questionIndex: currentQIndex,
      timeRemaining: projectorState.timeRemaining || 0,
    });
  };

  // Result screen back guard
  useEffect(() => {
    if (!projectorState?.quizCompleted) return;
    if (!personalResult && !showSummary) return;

    if (!showLeaderboard && !showSummary) {
      window.history.pushState({ result: true }, "");
    }

    const handler = () => {
      if (showLeaderboard) {
        setShowLeaderboard(false);
      } else if (showSummary) {
        setShowSummary(false);
      } else if (showAchievementModal) {
        setShowAchievementModal(false);
      } else if (personalResult) {
        setShowExitModal(true);
        window.history.pushState({ result: true }, "");
      }
    };

    window.addEventListener("popstate", handler);
    return () => window.removeEventListener("popstate", handler);
  }, [projectorState?.quizCompleted, personalResult, showLeaderboard, showSummary, showAchievementModal]);

  return {
    sessionCode,
    navigate,
    studentInfo,
    projectorState,
    isOverallMode,
    currentQIndex,
    localQIndex,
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
  };
}
