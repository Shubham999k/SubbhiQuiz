import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import toast from "react-hot-toast";
import { useQuiz } from "../../../app/providers/QuizContext";
import { useClassroomSync } from "./useClassroomSync";
import { buildSafeJoinUrl } from "../../../utils/urlSanitizer";

/**
 * Manages the full teacher classroom session state, localStorage persistence,
 * socket synchronization, countdown timer, and question navigation.
 *
 * @param {{ sessionCode: string, quizId: string, navigate: Function, showQR: boolean }} params
 */
export function useTeacherSession({ sessionCode, quizId, navigate, showQR }) {
  const savedSession = useMemo(() => {
    try {
      const data = localStorage.getItem(`teacher_session_${sessionCode}`);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }, [sessionCode]);

  const { currentQuiz, questions: contextQuestions } = useQuiz();

  const [questions, setQuestionsState] = useState(() => {
    if (contextQuestions && contextQuestions.length > 0) return contextQuestions;
    if (savedSession?.questions && savedSession.questions.length > 0) return savedSession.questions;
    return [];
  });

  const [activeQuizMeta, setActiveQuizMeta] = useState(() => {
    if (currentQuiz) return currentQuiz;
    if (savedSession?.currentQuiz) return savedSession.currentQuiz;
    return null;
  });

  useEffect(() => {
    if (contextQuestions && contextQuestions.length > 0) {
      setQuestionsState(contextQuestions);
    }
  }, [contextQuestions]);

  useEffect(() => {
    if (currentQuiz) {
      setActiveQuizMeta(currentQuiz);
    }
  }, [currentQuiz]);

  // ── Core quiz state ──────────────────────────────────────────────
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(() => {
    return savedSession?.currentQuestionIndex ?? 0;
  });
  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswerRevealed, setIsAnswerRevealed] = useState(() => {
    return savedSession?.isAnswerRevealed ?? false;
  });
  const [timeRemaining, setTimeRemaining] = useState(() => {
    if (savedSession?.timeRemaining !== undefined) {
      if (!savedSession.isTimerPaused && savedSession.lastSavedTime) {
        const elapsed = Math.floor((Date.now() - savedSession.lastSavedTime) / 1000);
        return Math.max(0, savedSession.timeRemaining - elapsed);
      }
      return savedSession.timeRemaining;
    }
    return currentQuiz?.timerType === "per-question"
      ? currentQuiz?.timePerQuestion || 30
      : currentQuiz?.timeLimit || 60;
  });
  const [isTimerPaused, setIsTimerPaused] = useState(() => {
    return savedSession?.isTimerPaused ?? true;
  });
  const [quizCompleted, setQuizCompleted] = useState(() => {
    return savedSession?.quizCompleted ?? false;
  });
  const [quizStarted, setQuizStarted] = useState(() => {
    return savedSession?.quizStarted ?? false;
  });
  const [qrShownOnce, setQrShownOnce] = useState(() => {
    return savedSession?.qrShownOnce ?? (savedSession?.quizStarted ?? false);
  });

  // ── Student tracking ─────────────────────────────────────────────
  const [joinedStudents, setJoinedStudents] = useState(() => {
    return savedSession?.joinedStudents ?? [];
  });
  const [removedStudents, setRemovedStudents] = useState(() => {
    return savedSession?.removedStudents ?? [];
  });
  const [studentAnswers, setStudentAnswers] = useState(() => {
    return savedSession?.studentAnswers ?? {};
  });
  const [cumulativeStudentAnswers, setCumulativeStudentAnswers] = useState(() => {
    return savedSession?.cumulativeStudentAnswers ?? {};
  });
  const [endedAtQuestionCount, setEndedAtQuestionCount] = useState(null);
  const [cardsReleased, setCardsReleased] = useState(savedSession?.cardsReleased ?? false);
  const [studentScores, setStudentScores] = useState(() => {
    return savedSession?.studentScores ?? {};
  });
  const [studentCorrectCount, setStudentCorrectCount] = useState(() => {
    return savedSession?.studentCorrectCount ?? {};
  });
  const [resultsReleased, setResultsReleased] = useState(() => {
    return savedSession?.resultsReleased ?? false;
  });
  const [summaryReleased, setSummaryReleased] = useState(false);

  const quizCompletedRef = useRef(quizCompleted);
  useEffect(() => {
    quizCompletedRef.current = quizCompleted;
  }, [quizCompleted]);

  useEffect(() => {
    return () => {
      if (!quizCompletedRef.current) {
        toast("Session is running in the background. You can resume it from the notification bell.", {
          icon: "🔔",
          duration: 5000,
        });
      }
    };
  }, []);

  // ── Wildcard, Pending, Violations & Mode state ───────────────────
  const [wildcardEnabled, setWildcardEnabledState] = useState(() => {
    return savedSession?.wildcardEnabled ?? false;
  });
  const [wildcardRequests, setWildcardRequests] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [studentViolations, setStudentViolations] = useState(() => {
    return savedSession?.studentViolations ?? {};
  });
  const [autoNext, setAutoNext] = useState(() => {
    return savedSession?.autoNext ?? false;
  });
  const [joinMode, setJoinMode] = useState("Auto Allow");

  // ── Persist session state to localStorage ────────────────────────
  useEffect(() => {
    if (!sessionCode) return;
    const sessionData = {
      sessionCode,
      quizId,
      quizStarted,
      currentQuestionIndex,
      timeRemaining,
      isTimerPaused,
      isAnswerRevealed,
      quizCompleted,
      resultsReleased,
      qrShownOnce,
      wildcardEnabled,
      studentViolations,
      studentScores,
      studentCorrectCount,
      studentAnswers,
      cumulativeStudentAnswers,
      joinedStudents,
      removedStudents,
      questions,
      autoNext,
      currentQuiz: activeQuizMeta,
      lastSavedTime: Date.now(),
    };
    try {
      localStorage.setItem(`teacher_session_${sessionCode}`, JSON.stringify(sessionData));
      localStorage.setItem(
        "active_teacher_session",
        JSON.stringify({
          sessionCode,
          quizId,
          quizTitle: activeQuizMeta?.category || quizId,
          quizStarted,
        })
      );
    } catch (e) {
      console.error("Failed to save teacher session to localStorage", e);
    }
  }, [
    sessionCode,
    quizId,
    quizStarted,
    currentQuestionIndex,
    timeRemaining,
    isTimerPaused,
    isAnswerRevealed,
    quizCompleted,
    resultsReleased,
    qrShownOnce,
    wildcardEnabled,
    studentViolations,
    studentScores,
    studentCorrectCount,
    studentAnswers,
    cumulativeStudentAnswers,
    joinedStudents,
    removedStudents,
    questions,
    activeQuizMeta,
    autoNext,
  ]);

  // ── Socket callbacks ─────────────────────────────────────────────
  const handleWildcardRequest = useCallback((data) => {
    console.log("Teacher received wildcard request:", data);
    const { request } = data;
    setWildcardRequests((prev) => {
      if (prev.find((r) => r.roll === request.roll)) return prev;
      setTimeout(() => {
        toast.success(`Wildcard request from ${request.name} (${request.roll})`, {
          duration: 5000,
          icon: "🧞‍♂️",
        });
      }, 0);
      return [...prev, request];
    });
  }, []);

  const handleViolationUpdate = useCallback((data) => {
    const { roll, violationCount, locked, latestViolation } = data;
    setStudentViolations((prev) => ({
      ...prev,
      [roll]: { count: violationCount, locked, latest: latestViolation },
    }));
  }, []);

  const handleReceiveEvent = useCallback(
    (event) => {
      if (event.type === "STUDENT_JOIN") {
        const { name, roll, batch } = event.payload;
        if (joinMode === "Manual Allow") {
          setJoinedStudents((currentJoined) => {
            const isAlreadyJoined = currentJoined.some((s) => s.roll === roll);
            if (!isAlreadyJoined) {
              setPendingRequests((prev) => {
                if (!prev.find((s) => s.roll === roll)) {
                  setTimeout(() => {
                    toast.success(`Join request from ${name} (${roll})`, {
                      duration: 5000,
                      icon: "👋",
                    });
                  }, 0);
                  return [...prev, { name, roll, batch: batch || "", timestamp: Date.now() }];
                }
                return prev;
              });
            }
            return currentJoined;
          });
        } else {
          setJoinedStudents((prev) => {
            if (!prev.find((s) => s.roll === roll)) {
              return [...prev, { name, roll, batch: batch || "", timestamp: Date.now() }];
            }
            return prev;
          });
        }
      } else if (event.type === "STUDENT_ANSWER") {
        const { roll, option, timeRemaining: answerTime } = event.payload;
        setStudentAnswers((prev) => ({ ...prev, [roll]: { option, timeRemaining: answerTime } }));

        if (questions && questions[currentQuestionIndex]) {
          const questionId = questions[currentQuestionIndex].id;
          setCumulativeStudentAnswers((prev) => {
            const studentHistory = prev[roll] || {};
            return { ...prev, [roll]: { ...studentHistory, [questionId]: option } };
          });
        }
      }
    },
    [questions, currentQuestionIndex, joinMode]
  );

  const {
    broadcastState,
    releaseResults,
    saveStateSnapshot,
    setWildcardEnabled,
    approveWildcard,
    rejectWildcard,
    lockStudent,
    unlockStudent,
    releaseSummary,
    releaseCards,
  } = useClassroomSync(sessionCode, "teacher", handleReceiveEvent, {
    onWildcardRequest: handleWildcardRequest,
    onViolationUpdate: handleViolationUpdate,
    onRecoverStudents: (data) => {
      const studentsList = Array.isArray(data) ? data : data?.students || [];
      setJoinedStudents((prev) => {
        const map = new Map(prev.map((s) => [String(s.roll), s]));
        studentsList.forEach((s) => map.set(String(s.roll), s));
        return Array.from(map.values());
      });
    },
    onRecoverSession: (data) => {
      if (data?.snapshot) {
        const snap = data.snapshot;
        if (snap.quizStarted) setQuizStarted(true);
        if (typeof snap.currentQuestionIndex === "number") {
          setCurrentQuestionIndex(snap.currentQuestionIndex);
        }
        if (snap.questions?.length && (!questions || questions.length === 0)) {
          setQuestionsState(snap.questions);
        }
        if (snap.currentQuiz && !activeQuizMeta) {
          setActiveQuizMeta(snap.currentQuiz);
        }
      }
      if (data?.wildcardEnabled !== undefined) {
        setWildcardEnabledState(data.wildcardEnabled);
      }
    },
  });

  // ── Class response tallies ───────────────────────────────────────
  const classResponses = useMemo(() => {
    const responses = { A: 0, B: 0, C: 0, D: 0 };
    if (!questions?.length) return responses;
    const currentQuestion = questions[currentQuestionIndex];
    if (!currentQuestion) return responses;
    Object.values(studentAnswers).forEach(({ option }) => {
      const optIdx = currentQuestion.options.indexOf(option);
      if (optIdx !== -1) {
        const label = String.fromCharCode(65 + optIdx);
        responses[label] = (responses[label] || 0) + 1;
      }
    });
    return responses;
  }, [studentAnswers, currentQuestionIndex, questions]);

  // ── Broadcast state on any change ───────────────────────────────
  useEffect(() => {
    const safeQuestions = questions
      ? questions.map((q, idx) => {
          const isCurrentAndRevealed = idx === currentQuestionIndex && isAnswerRevealed;
          return {
            id: q.id,
            question: q.question || q.text || q.questionText || q.description,
            options: q.options,
            ...(isCurrentAndRevealed
              ? { correctAnswer: q.correctAnswer || q.correctOption, explanation: q.explanation }
              : {}),
          };
        })
      : [];

    broadcastState({
      questions: safeQuestions,
      currentQuiz: activeQuizMeta || currentQuiz,
      currentQuestionIndex,
      selectedOption,
      isAnswerRevealed,
      classResponses,
      timeRemaining,
      isTimerPaused,
      quizCompleted,
      resultsReleased,
      sessionCode,
      showQR,
      quizStarted,
      joinedCount: joinedStudents.length,
      studentScores,
      joinedStudents,
      wildcardEnabled,
      joinMode,
    });
  }, [
    questions,
    currentQuiz,
    activeQuizMeta,
    currentQuestionIndex,
    selectedOption,
    isAnswerRevealed,
    classResponses,
    timeRemaining,
    isTimerPaused,
    quizCompleted,
    resultsReleased,
    sessionCode,
    showQR,
    quizStarted,
    joinedStudents.length,
    studentScores,
    joinedStudents,
    wildcardEnabled,
    joinMode,
    broadcastState,
  ]);

  // ── Save quiz snapshot on question change (for wildcard joins) ───
  useEffect(() => {
    if (!quizStarted || !questions?.length) return;
    saveStateSnapshot({
      questions,
      currentQuestionIndex,
      timeRemaining,
      quizStarted,
      currentQuiz: activeQuizMeta || currentQuiz,
    });
  }, [quizStarted, currentQuestionIndex, questions, timeRemaining, currentQuiz, activeQuizMeta, saveStateSnapshot]);

  // ── Timer logic ──────────────────────────────────────────────────
  useEffect(() => {
    if (isTimerPaused || quizCompleted || timeRemaining <= 0 || !quizStarted) return;
    const timerId = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timerId);
          setIsTimerPaused(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerId);
  }, [isTimerPaused, timeRemaining, quizCompleted, quizStarted]);

  // ── Nav guard ────────────────────────────────────────────────────
  useEffect(() => {
    const hasQuestions =
      (questions && questions.length > 0) ||
      (savedSession?.questions && savedSession.questions.length > 0);
    if (!hasQuestions) navigate("/dashboard");
  }, [questions, navigate, savedSession]);

  // ── Question navigation & reveal ─────────────────────────────────
  const resetQuestionState = useCallback(() => {
    setSelectedOption(null);
    setIsAnswerRevealed(false);
    setStudentAnswers({});
    if (currentQuiz?.timerType !== "overall") {
      setTimeRemaining(
        currentQuiz?.timerType === "per-question"
          ? currentQuiz?.timePerQuestion || 30
          : currentQuiz?.timeLimit || 60
      );
      setIsTimerPaused(true);
    }
  }, [currentQuiz]);

  const handleNext = useCallback(() => {
    if (currentQuestionIndex < (questions?.length || 0) - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      resetQuestionState();
    }
  }, [currentQuestionIndex, questions, resetQuestionState]);

  const handlePrev = useCallback(() => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex((prev) => prev - 1);
      resetQuestionState();
    }
  }, [currentQuestionIndex, resetQuestionState]);

  const revealAnswer = useCallback(() => {
    if (isAnswerRevealed) return;
    const currentQuestion = questions[currentQuestionIndex];
    setIsAnswerRevealed(true);
    setStudentScores((prev) => {
      const next = { ...prev };
      Object.entries(studentAnswers).forEach(([roll, answerData]) => {
        const correctOption = currentQuestion.correctAnswer || currentQuestion.correctOption;
        if (answerData.option === correctOption) {
          next[roll] = (next[roll] || 0) + 100 + (answerData.timeRemaining || 0);
        }
      });
      return next;
    });
    setStudentCorrectCount((prev) => {
      const next = { ...prev };
      Object.entries(studentAnswers).forEach(([roll, answerData]) => {
        const correctOption = currentQuestion.correctAnswer || currentQuestion.correctOption;
        if (answerData.option === correctOption) {
          next[roll] = (next[roll] || 0) + 1;
        }
      });
      return next;
    });
    setIsTimerPaused(true);
  }, [isAnswerRevealed, questions, currentQuestionIndex, studentAnswers]);

  const currentQuestion = questions?.[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === (questions?.length || 0) - 1;

  // ── Auto Next logic ──────────────────────────────────────────────
  useEffect(() => {
    if (timeRemaining === 0 && autoNext && quizStarted && !quizCompleted) {
      if (!isAnswerRevealed) {
        revealAnswer();
      }
      if (!isLastQuestion) {
        const t = setTimeout(() => {
          handleNext();
          setIsTimerPaused(false);
        }, 4000);
        return () => clearTimeout(t);
      }
    }
  }, [timeRemaining, autoNext, isLastQuestion, isAnswerRevealed, handleNext, revealAnswer, quizStarted, quizCompleted]);

  // ── Computed Stats ──────────────────────────────────────────────
  const pendingCount = pendingRequests.length;
  const removedCount = removedStudents.length;
  const { lockedCount, unfocusedCount, focusedCount } = useMemo(() => {
    let locked = 0;
    let unfocused = 0;
    for (const s of joinedStudents) {
      const v = studentViolations[s.roll];
      if (v?.locked) locked++;
      else if (v?.count > 0) unfocused++;
    }
    return {
      lockedCount: locked,
      unfocusedCount: unfocused,
      focusedCount: joinedStudents.length - unfocused - locked,
    };
  }, [joinedStudents, studentViolations]);

  const joinUrl = buildSafeJoinUrl(sessionCode);

  return {
    currentQuiz,
    questions,
    currentQuestion,
    isLastQuestion,
    currentQuestionIndex,
    isAnswerRevealed,
    timeRemaining,
    setTimeRemaining,
    isTimerPaused,
    setIsTimerPaused,
    quizCompleted,
    setQuizCompleted,
    quizStarted,
    setQuizStarted,
    qrShownOnce,
    setQrShownOnce,
    joinedStudents,
    setJoinedStudents,
    removedStudents,
    setRemovedStudents,
    cumulativeStudentAnswers,
    endedAtQuestionCount,
    setEndedAtQuestionCount,
    cardsReleased,
    setCardsReleased,
    studentScores,
    setStudentScores,
    studentCorrectCount,
    setStudentCorrectCount,
    resultsReleased,
    setResultsReleased,
    summaryReleased,
    setSummaryReleased,
    wildcardEnabled,
    setWildcardEnabledState,
    wildcardRequests,
    setWildcardRequests,
    pendingRequests,
    setPendingRequests,
    studentViolations,
    setStudentViolations,
    autoNext,
    setAutoNext,
    joinMode,
    setJoinMode,
    classResponses,
    pendingCount,
    removedCount,
    lockedCount,
    unfocusedCount,
    focusedCount,
    joinUrl,
    handleNext,
    handlePrev,
    revealAnswer,
    releaseResults,
    setWildcardEnabled,
    approveWildcard,
    rejectWildcard,
    lockStudent,
    unlockStudent,
    releaseSummary,
    releaseCards,
  };
}
