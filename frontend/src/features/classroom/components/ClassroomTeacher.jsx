import React, { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuiz } from "../../../app/providers/QuizContext";
import { useClassroomSync } from "../../../features/classroom/hooks/useClassroomSync";
import AchievementCard, { exportAchievementPng } from "../../achievement/AchievementCard";
import AchievementModal from "../../achievement/AchievementModal";
import { api } from "../../../services/api";
import LiveLeaderboard from "./LiveLeaderboard";
import {
  CheckCircle2,
  Play,
  Pause,
  Square,
  QrCode,
  Users,
  Lock,
  Unlock,
  GraduationCap,
  Copy,
  BookMarked,
  BookOpen,
  AlertTriangle,
  Check,
  X,
  Sparkles,
  Bell,
  ChevronLeft,
  ChevronRight,
  Search,
  Trash2,
  UserPlus,
  Clock,
  MoreVertical,
  Eye,
  EyeOff,
  Download,
  Link2,
  Trophy,
} from "lucide-react";
import { QRCodeSVG as QrCodeComponent } from "qrcode.react";
import toast from "react-hot-toast";
import Dropdown from "../../../components/ui/Dropdown";
import AutoScrollText from "../../../components/common/AutoScrollText";

const ClassroomTeacher = () => {
  const { quizId } = useParams();
  const [searchParams] = useSearchParams();
  const sessionCode = searchParams.get("session") || quizId.toUpperCase();
  const navigate = useNavigate();

  const savedSession = React.useMemo(() => {
    try {
      const data = localStorage.getItem(`teacher_session_${sessionCode}`);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }, [sessionCode]);

  const { currentQuiz, questions: contextQuestions, submitQuiz, setAnswer } = useQuiz();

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
  const [confirmModal, setConfirmModal] = useState(null);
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
      ? (currentQuiz?.timePerQuestion || 30)
      : (currentQuiz?.timeLimit || 60);
  });
  const [isTimerPaused, setIsTimerPaused] = useState(() => {
    return savedSession?.isTimerPaused ?? true;
  });
  const [quizCompleted, setQuizCompleted] = useState(() => {
    return savedSession?.quizCompleted ?? false;
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [quizStarted, setQuizStarted] = useState(() => {
    return savedSession?.quizStarted ?? false;
  });
  const [showQR, setShowQR] = useState(false);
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
  const [showRemovedPanel, setShowRemovedPanel] = useState(false);
  const [studentAnswers, setStudentAnswers] = useState(() => {
    return savedSession?.studentAnswers ?? {};
  });
  const [cumulativeStudentAnswers, setCumulativeStudentAnswers] = useState(() => {
    return savedSession?.cumulativeStudentAnswers ?? {};
  });
  const [endedAtQuestionCount, setEndedAtQuestionCount] = useState(null);
  const [cardsReleased, setCardsReleased] = useState(savedSession?.cardsReleased ?? false);
  const [showCardsPreviewModal, setShowCardsPreviewModal] = useState(false);
  const [previewCardData, setPreviewCardData] = useState(null);
  const [expandedCardRoll, setExpandedCardRoll] = useState(null);
  const [cardsPage, setCardsPage] = useState(1);
  const [studentScores, setStudentScores] = useState(() => {
    return savedSession?.studentScores ?? {};
  });
  const [studentCorrectCount, setStudentCorrectCount] = useState(() => {
    return savedSession?.studentCorrectCount ?? {};
  });
  const liveLeaderboard = React.useMemo(() => {
    const totalQ = endedAtQuestionCount ?? questions.length;
    return [...joinedStudents]
      .map((s) => ({
        roll: s.roll,
        name: s.name,
        avatar: s.avatar || "",
        score: studentScores[s.roll] || 0,
        attempted: totalQ,
        correctCount: studentCorrectCount[s.roll] || 0,
        avgResponseTime: 0,
        movement: "same",
      }))
      .sort((a, b) => b.score - a.score)
      .map((s, idx) => ({ ...s, rank: idx + 1 }));
  }, [joinedStudents, studentScores, studentCorrectCount, endedAtQuestionCount, questions.length]);
  const [resultsReleased, setResultsReleased] = useState(() => {
    return savedSession?.resultsReleased ?? false;
  });

  const quizCompletedRef = useRef(quizCompleted);
  useEffect(() => {
    quizCompletedRef.current = quizCompleted;
  }, [quizCompleted]);

  useEffect(() => {
    return () => {
      if (!quizCompletedRef.current) {
        toast("Session is running in the background. You can resume it from the notification bell.", { icon: "🔔", duration: 5000 });
      }
    };
  }, []);

  // ── NEW: Wildcard state ──────────────────────────────────────────
  const [wildcardEnabled, setWildcardEnabledState] = useState(() => {
    return savedSession?.wildcardEnabled ?? false;
  });
  const [wildcardRequests, setWildcardRequests] = useState([]);
  const [showWildcardPanel, setShowWildcardPanel] = useState(false);
  const [wildcardSearchQuery, setWildcardSearchQuery] = useState("");

  // ── NEW: Pending Join state ──────────────────────────────────────
  const [pendingRequests, setPendingRequests] = useState([]);
  const [showPendingPanel, setShowPendingPanel] = useState(false);
  const [pendingSearchQuery, setPendingSearchQuery] = useState("");
  const [removedSearchQuery, setRemovedSearchQuery] = useState("");
  const [showLockedPanel, setShowLockedPanel] = useState(false);
  const [lockedSearchQuery, setLockedSearchQuery] = useState("");

  // ── NEW: Integrity / violations state ────────────────────────────
  const [studentViolations, setStudentViolations] = useState(() => {
    return savedSession?.studentViolations ?? {};
  });
  const [activeDropdown, setActiveDropdown] = useState(null);

  const [autoNext, setAutoNext] = useState(() => {
    return savedSession?.autoNext ?? false;
  });

  // ── Save session state to localStorage so background / tab switch keeps everything ──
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
      localStorage.setItem("active_teacher_session", JSON.stringify({
        sessionCode,
        quizId,
        quizTitle: activeQuizMeta?.category || quizId,
        quizStarted,
      }));
    } catch (e) {
      console.error("Failed to save teacher session to localStorage", e);
    }
  }, [
    sessionCode, quizId, quizStarted, currentQuestionIndex, timeRemaining,
    isTimerPaused, isAnswerRevealed, quizCompleted, resultsReleased, qrShownOnce,
    wildcardEnabled, studentViolations, studentScores, studentCorrectCount,
    studentAnswers, cumulativeStudentAnswers, joinedStudents, removedStudents, questions, activeQuizMeta,
    autoNext
  ]);

  // ── NEW: Summary release state ───────────────────────────────────
  const [summaryReleased, setSummaryReleased] = useState(false);

  // ── NEW: UI Redesign State ───────────────────────────────────────
  const [studentFilter, setStudentFilter] = useState("all"); // 'all', 'focused', 'unfocused', 'locked'
  const filterTabsRef = useRef(null);
  const filterTabBtnRefs = useRef({});
  const [tabSliderStyle, setTabSliderStyle] = useState({ left: 4, width: 0, opacity: 0 });
  const [showViewAllModal, setShowViewAllModal] = useState(false);
  const [viewAllTab, setViewAllTab] = useState("all");
  const viewAllTabsRef = useRef(null);
  const viewAllTabBtnRefs = useRef({});
  const [viewAllSliderStyle, setViewAllSliderStyle] = useState({ left: 4, width: 0, opacity: 0 });
  const [viewAllSearchQuery, setViewAllSearchQuery] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [joinMode, setJoinMode] = useState("Auto Allow");
  const [showLeaderboard, setShowLeaderboard] = useState(true);
  const [fullscreenEnabled, setFullscreenEnabled] = useState(false);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape") {
        if (showWildcardPanel) setShowWildcardPanel(false);
        if (showPendingPanel) setShowPendingPanel(false);
        if (showRemovedPanel) setShowRemovedPanel(false);
        if (showLockedPanel) setShowLockedPanel(false);
        if (showViewAllModal) setShowViewAllModal(false);
        if (showQR) setShowQR(false);
        if (confirmModal) setConfirmModal(null);
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [showWildcardPanel, showPendingPanel, showRemovedPanel, showLockedPanel, showViewAllModal, showQR, confirmModal]);

  // Show confirm modal helper
  const showConfirm = (opts) =>
    new Promise((resolve) => {
      setConfirmModal({ ...opts, onConfirm: resolve });
    });

  // ── Socket callbacks ─────────────────────────────────────────────
  const handleWildcardRequest = useCallback((data) => {
    console.log("Teacher received wildcard request:", data);
    const { request } = data;
    setWildcardRequests((prev) => {
      if (prev.find((r) => r.roll === request.roll)) return prev;
      setTimeout(() => {
        toast.success(`Wildcard request from ${request.name} (${request.roll})`, { duration: 5000, icon: '🧞‍♂️' });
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

  // ── Student event handler (answers + joins) ──────────────────────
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
                    toast.success(`Join request from ${name} (${roll})`, { duration: 5000, icon: '👋' });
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
        const { roll, option, timeRemaining } = event.payload;
        setStudentAnswers((prev) => ({ ...prev, [roll]: { option, timeRemaining } }));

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
      const studentsList = Array.isArray(data) ? data : (data?.students || []);
      setJoinedStudents((prev) => {
        const map = new Map(prev.map(s => [String(s.roll), s]));
        studentsList.forEach(s => map.set(String(s.roll), s));
        return Array.from(map.values());
      });
    },
    onRecoverSession: (data) => {
      if (data?.snapshot) {
        const snap = data.snapshot;
        if (snap.quizStarted) setQuizStarted(true);
        if (typeof snap.currentQuestionIndex === "number") setCurrentQuestionIndex(snap.currentQuestionIndex);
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
  const classResponses = React.useMemo(() => {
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
          ...(isCurrentAndRevealed ? { correctAnswer: q.correctAnswer || q.correctOption, explanation: q.explanation } : {}),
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
    questions, currentQuiz, activeQuizMeta, currentQuestionIndex, selectedOption, isAnswerRevealed,
    classResponses, timeRemaining, isTimerPaused, quizCompleted, resultsReleased,
    sessionCode, showQR, quizStarted, joinedStudents.length, studentScores, joinedStudents,
    wildcardEnabled, joinMode, broadcastState,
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
        if (prev <= 1) { clearInterval(timerId); setIsTimerPaused(true); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerId);
  }, [isTimerPaused, timeRemaining, quizCompleted, quizStarted]);


  // ── Nav guard ────────────────────────────────────────────────────
  useEffect(() => {
    const hasQuestions = (questions && questions.length > 0) || (savedSession?.questions && savedSession.questions.length > 0);
    if (!hasQuestions) navigate("/dashboard");
  }, [questions, navigate, savedSession]);

  // ── Keyboard shortcuts ───────────────────────────────────────────
  const resetQuestionState = useCallback(() => {
    setSelectedOption(null);
    setIsAnswerRevealed(false);
    setStudentAnswers({});
    if (currentQuiz?.timerType !== "overall") {
      setTimeRemaining(
        currentQuiz?.timerType === "per-question"
          ? (currentQuiz?.timePerQuestion || 30)
          : (currentQuiz?.timeLimit || 60)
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

  // ── Handle quiz end ──────────────────────────────────────────────
  const handleEndQuiz = async () => {
    const ok = await showConfirm({
      title: "End Quiz",
      message: "Are you sure you want to end the quiz? Students will no longer be able to answer.",
      confirmLabel: "End Quiz",
      confirmClass: "bg-error hover:bg-red-600 text-white",
    });
    if (!ok) return;
    setConfirmModal(null);

    if (!isAnswerRevealed && questions[currentQuestionIndex]) {
      revealAnswer();
    }
    const isInstructorPaced = (currentQuiz?.mode || currentQuiz?.quizMode) === "instructor-paced";
    setEndedAtQuestionCount(isInstructorPaced ? currentQuestionIndex + 1 : null);
    setQuizCompleted(true);
    setIsTimerPaused(true);
    localStorage.removeItem("active_teacher_session");
    if (sessionCode) {
      localStorage.removeItem(`teacher_session_${sessionCode}`);
    }
  };

  const handleReleaseResults = async () => {
    const ok = await showConfirm({
      title: "Release Results",
      message: "Students will be able to see the final leaderboard and their scores.",
      confirmLabel: "Release Results",
      confirmClass: "bg-indigo-600 hover:opacity-90 text-white",
    });
    setConfirmModal(null);
    if (!ok) return;

    const effectiveTotalQuestions = endedAtQuestionCount ?? questions.length;
    const resultPayload = {
      studentScores,
      joinedStudents,
      totalQuestions: effectiveTotalQuestions,
      topic: currentQuiz?.category || sessionCode,
      questions: questions.slice(0, effectiveTotalQuestions).map((q) => ({
        id: q.id,
        question: q.question,
        options: q.options,
        correctAnswer: q.correctAnswer || q.correctOption,
        explanation: q.explanation,
      })),
      cumulativeAnswers: cumulativeStudentAnswers,
    };

    setResultsReleased(true);
    releaseResults(resultPayload);

    // Save to history & leaderboard
    try {
      let totalCorrect = 0;
      let totalMax = 0;
      const participants = joinedStudents.map(student => {
        const pScore = studentScores[student.roll] || 0;
        const pCorrect = studentCorrectCount[student.roll] || 0;
        totalCorrect += pCorrect;
        totalMax += effectiveTotalQuestions;
        return {
          name: student.name,
          roll: student.roll,
          score: pScore,
          correctCount: pCorrect,
          answers: cumulativeStudentAnswers[student.roll] || {},
          rank: 1 // rank calculation is done in socket, but this satisfies schema
        };
      });

      const avgScore = participants.length ? participants.reduce((a, b) => a + b.score, 0) / participants.length : 0;
      const avgAccuracy = totalMax > 0 ? (totalCorrect / totalMax) * 100 : 0;

      await api.submitQuizResult({
        category: currentQuiz?.category || sessionCode,
        difficulty: currentQuiz?.difficulty || "mixed",
        score: avgScore,
        totalQuestions: effectiveTotalQuestions,
        topic: currentQuiz?.category || sessionCode,
        accuracy: avgAccuracy,
        timeTaken: (currentQuiz?.timeLimit || 0) - timeRemaining,
        questions: resultPayload.questions,
        participants: participants,
      });
      toast.success("Quiz results saved to history!");
    } catch (e) {
      console.error("Failed to save classroom session", e);
    }
  };

  const handleReleaseSummary = async () => {
    const ok = await showConfirm({
      title: "Release Answer Summary",
      message: "Students will be able to see their answers, correct answers, and explanations for each question.",
      confirmLabel: "Release Summary",
      confirmClass: "bg-amber-500 hover:bg-amber-600 text-white",
    });
    setConfirmModal(null);
    if (!ok) return;

    setSummaryReleased(true);
    releaseSummary();
    toast.success("📖 Answer summary released to students!");
  };

  const handleToggleWildcard = () => {
    const newVal = !wildcardEnabled;
    setWildcardEnabledState(newVal);
    setWildcardEnabled(newVal);
    toast(newVal ? "🌟 Wildcard entry enabled" : "Wildcard entry disabled", { duration: 2000 });
  };

  const handleApproveWildcard = (roll) => {
    approveWildcard(roll);
    setWildcardRequests((prev) => prev.filter((r) => String(r.roll) !== String(roll)));
    setStudentViolations((prev) => {
      const copy = { ...prev };
      delete copy[roll];
      return copy;
    });
    const req = wildcardRequests.find((r) => String(r.roll) === String(roll));
    if (req) {
      setJoinedStudents((prev) => {
        if (!prev.find((s) => String(s.roll) === String(req.roll))) {
          return [...prev, { name: req.name, roll: req.roll, batch: req.batch || "", timestamp: Date.now(), isWildcard: true }];
        }
        return prev;
      });
      toast.success(`✅ Wildcard approved for ${req.name}`);
    } else {
      toast.success(`✅ Wildcard approved for ${roll}`);
    }
    if (wildcardRequests.length <= 1) {
      setShowWildcardPanel(false);
    }
  };

  const handleApproveAllWildcard = () => {
    if (wildcardRequests.length === 0) return;
    wildcardRequests.forEach((req) => approveWildcard(req.roll));
    setStudentViolations((prev) => {
      const copy = { ...prev };
      wildcardRequests.forEach((req) => delete copy[req.roll]);
      return copy;
    });
    setJoinedStudents((prev) => {
      const existingRolls = new Set(prev.map((s) => String(s.roll)));
      const additions = wildcardRequests
        .filter((req) => !existingRolls.has(String(req.roll)))
        .map((req) => ({
          name: req.name,
          roll: req.roll,
          batch: req.batch || "",
          timestamp: Date.now(),
          isWildcard: true,
        }));
      return [...prev, ...additions];
    });
    const count = wildcardRequests.length;
    setWildcardRequests([]);
    setShowWildcardPanel(false);
    toast.success(`✅ Approved all ${count} wildcard request${count > 1 ? "s" : ""}`);
  };

  const handleLockStudent = (roll) => {
    lockStudent(roll);
    setStudentViolations((prev) => ({
      ...prev,
      [roll]: {
        count: Math.max(prev[roll]?.count || 0, 3),
        locked: true,
      }
    }));
    toast.error(`🔒 Student ${roll} has been locked.`);
  };

  const handleUnlockStudent = (roll) => {
    unlockStudent(roll);
    setStudentViolations((prev) => ({
      ...prev,
      [roll]: { count: 0, locked: false }
    }));
    toast.success(`✅ Student ${roll} has been unlocked.`);
  };

  const handleUnlockAllStudents = () => {
    const lockedList = joinedStudents.filter((s) => studentViolations[s.roll]?.locked);
    if (lockedList.length === 0) return;
    lockedList.forEach((s) => unlockStudent(s.roll));
    setStudentViolations((prev) => {
      const copy = { ...prev };
      lockedList.forEach((s) => {
        copy[s.roll] = { count: 0, locked: false };
      });
      return copy;
    });
    setShowLockedPanel(false);
    toast.success(`✅ Unlocked all ${lockedList.length} student${lockedList.length > 1 ? "s" : ""}`);
  };

  const handleRejectWildcard = (roll) => {
    rejectWildcard(roll);
    setWildcardRequests((prev) => prev.filter((r) => String(r.roll) !== String(roll)));
    toast(`❌ Wildcard rejected for ${roll}`, { duration: 2000 });
    if (wildcardRequests.length <= 1) {
      setShowWildcardPanel(false);
    }
  };

  const handleRejectAllWildcard = () => {
    if (wildcardRequests.length === 0) return;
    wildcardRequests.forEach((req) => rejectWildcard(req.roll));
    const count = wildcardRequests.length;
    setWildcardRequests([]);
    setShowWildcardPanel(false);
    toast(`❌ Rejected all ${count} wildcard request${count > 1 ? "s" : ""}`, { duration: 2000 });
  };

  const handleRemoveStudent = (roll) => {
    const target = joinedStudents.find((s) => String(s.roll) === String(roll));
    lockStudent(roll);
    rejectWildcard(roll);
    setJoinedStudents((prev) => prev.filter((s) => String(s.roll) !== String(roll)));
    if (target) {
      setRemovedStudents((prev) => {
        if (prev.some((s) => String(s.roll) === String(roll))) return prev;
        return [
          ...prev,
          {
            ...target,
            removedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          },
        ];
      });
    }
    toast.error(`Student ${target?.name || roll} removed from session.`);
  };

  const handleRestoreRemoved = (roll) => {
    const target = removedStudents.find((s) => String(s.roll) === String(roll));
    unlockStudent(roll);
    approveWildcard(roll);
    setStudentViolations((prev) => ({
      ...prev,
      [roll]: { count: 0, locked: false },
    }));
    setRemovedStudents((prev) => prev.filter((s) => String(s.roll) !== String(roll)));
    if (target) {
      const { removedAt, ...studentData } = target;
      setJoinedStudents((prev) => {
        if (prev.some((s) => String(s.roll) === String(roll))) return prev;
        return [...prev, studentData];
      });
    }
    toast.success(`✅ ${target?.name || roll} restored to session.`);
  };

  const handleRestoreAllRemoved = () => {
    if (removedStudents.length === 0) return;
    removedStudents.forEach((student) => {
      unlockStudent(student.roll);
      approveWildcard(student.roll);
    });
    setStudentViolations((prev) => {
      const copy = { ...prev };
      removedStudents.forEach((s) => {
        copy[s.roll] = { count: 0, locked: false };
      });
      return copy;
    });
    setJoinedStudents((prev) => {
      const existingRolls = new Set(prev.map((s) => String(s.roll)));
      const additions = removedStudents
        .filter((s) => !existingRolls.has(String(s.roll)))
        .map(({ removedAt, ...studentData }) => studentData);
      return [...prev, ...additions];
    });
    const count = removedStudents.length;
    setRemovedStudents([]);
    setShowRemovedPanel(false);
    toast.success(`✅ Restored all ${count} removed student${count > 1 ? "s" : ""}`);
  };

  const handleApprovePending = (roll) => {
    setPendingRequests((prev) => prev.filter((r) => String(r.roll) !== String(roll)));
    const req = pendingRequests.find((r) => String(r.roll) === String(roll));
    if (req) {
      setJoinedStudents((prev) => {
        if (!prev.find((s) => String(s.roll) === String(req.roll))) {
          return [...prev, req];
        }
        return prev;
      });
      toast.success(`✅ Join request approved for ${req.name}`);
    }
    if (pendingRequests.length <= 1) {
      setShowPendingPanel(false);
    }
  };

  const handleRejectPending = (roll) => {
    setPendingRequests((prev) => prev.filter((r) => String(r.roll) !== String(roll)));
    toast(`❌ Join request rejected for ${roll}`, { duration: 2000 });
    if (pendingRequests.length <= 1) {
      setShowPendingPanel(false);
    }
  };

  const handleApproveAllPending = () => {
    if (pendingRequests.length === 0) return;
    setJoinedStudents((prev) => {
      const existingRolls = new Set(prev.map((s) => String(s.roll)));
      const additions = pendingRequests.filter((r) => !existingRolls.has(String(r.roll)));
      return [...prev, ...additions];
    });
    const count = pendingRequests.length;
    setPendingRequests([]);
    setShowPendingPanel(false);
    toast.success(`✅ Approved all ${count} join request${count > 1 ? "s" : ""}`);
  };

  const handleRejectAllPending = () => {
    if (pendingRequests.length === 0) return;
    const count = pendingRequests.length;
    setPendingRequests([]);
    setShowPendingPanel(false);
    toast(`❌ Rejected all ${count} join request${count > 1 ? "s" : ""}`, { duration: 2000 });
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const joinUrl = import.meta.env.DEV
    ? `${window.location.protocol}//${window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
      ? typeof __LOCAL_IP__ !== "undefined" ? __LOCAL_IP__ : window.location.hostname
      : window.location.hostname}:${window.location.port}/student/join?session=${sessionCode}`
    : `${window.location.origin}/student/join?session=${sessionCode}`;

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
  const lockedCount = joinedStudents.filter(s => studentViolations[s.roll]?.locked).length;
  const unfocusedCount = joinedStudents.filter(s => studentViolations[s.roll]?.count > 0 && !studentViolations[s.roll]?.locked).length;
  const focusedCount = joinedStudents.length - unfocusedCount - lockedCount;

  const [studentPage, setStudentPage] = useState(1);

  useEffect(() => {
    const updateSlider = () => {
      const activeKey = studentFilter || "all";
      const btn = filterTabBtnRefs.current[activeKey];
      const container = filterTabsRef.current;
      if (btn && container) {
        setTabSliderStyle({
          left: btn.offsetLeft,
          width: btn.offsetWidth,
          opacity: 1,
        });
      }
    };
    const raf = requestAnimationFrame(updateSlider);
    let ro = null;
    if (typeof ResizeObserver !== "undefined" && filterTabsRef.current) {
      ro = new ResizeObserver(updateSlider);
      ro.observe(filterTabsRef.current);
    }
    window.addEventListener("resize", updateSlider);
    return () => {
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      window.removeEventListener("resize", updateSlider);
    };
  }, [studentFilter, joinedStudents.length, focusedCount, unfocusedCount, lockedCount, quizStarted, quizCompleted]);

  useEffect(() => {
    if (!showViewAllModal) return;
    const updateViewAllSlider = () => {
      const activeKey = viewAllTab || "all";
      const btn = viewAllTabBtnRefs.current[activeKey];
      const container = viewAllTabsRef.current;
      if (btn && container) {
        setViewAllSliderStyle({
          left: btn.offsetLeft,
          width: btn.offsetWidth,
          opacity: 1,
        });
      }
    };
    const raf = requestAnimationFrame(updateViewAllSlider);
    let ro = null;
    if (typeof ResizeObserver !== "undefined" && viewAllTabsRef.current) {
      ro = new ResizeObserver(updateViewAllSlider);
      ro.observe(viewAllTabsRef.current);
    }
    window.addEventListener("resize", updateViewAllSlider);
    return () => {
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      window.removeEventListener("resize", updateViewAllSlider);
    };
  }, [showViewAllModal, viewAllTab, joinedStudents.length, focusedCount, unfocusedCount, lockedCount]);
  const filteredStudents = joinedStudents.filter(s => {
    const vData = studentViolations[s.roll];
    const isUnfocused = vData && vData.count > 0;
    const isLocked = vData && vData.locked;

    if (studentFilter === "locked" && !isLocked) return false;
    if (studentFilter === "unfocused" && (!isUnfocused || isLocked)) return false;
    if (studentFilter === "focused" && (isUnfocused || isLocked)) return false;

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      if (!String(s.name).toLowerCase().includes(query) && !String(s.roll).toLowerCase().includes(query)) {
        return false;
      }
    }
    return true;
  });

  return (
    <div className="flex flex-col font-sans min-h-[calc(100vh-6.25rem)] pb-2">

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 min-h-0">



        {/* ── Wildcard Panel Modal ──────────────────────────────────── */}
        {showWildcardPanel && (
          <div className="fixed inset-0 bg-base-300/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
            <div className="bg-base-100 p-6 rounded-3xl shadow-2xl relative w-full max-w-5xl flex flex-col border border-base-200 animate-in zoom-in-95 duration-200" style={{ height: "80vh" }}>
              <button onClick={() => setShowWildcardPanel(false)} className="absolute top-4 right-4 text-base-content/40 hover:text-base-content/70 p-2 rounded-full hover:bg-base-200 transition-colors cursor-pointer">
                <X size={20} />
              </button>
              <h3 className="font-bold text-base-content text-2xl pb-4 flex items-center gap-3">
                <Sparkles size={26} className="text-primary" /> Wildcard Requests
                <span className="bg-primary/10 text-primary text-sm px-3 py-1 rounded-full font-black">
                  {wildcardRequests.length}
                </span>
              </h3>

              {/* Search & Bulk Actions */}
              <div className="flex flex-col sm:flex-row gap-4 pt-4 mb-5 border-t border-base-200 justify-between items-stretch sm:items-center">
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-base-content/50" size={16} />
                  <input
                    type="text"
                    placeholder="Search..."
                    value={wildcardSearchQuery}
                    onChange={(e) => setWildcardSearchQuery(e.target.value)}
                    className="w-full bg-base-200 border border-base-300 rounded-xl pl-10 pr-4 py-2 text-sm font-medium focus:outline-none focus:border-primary transition-all text-base-content"
                  />
                </div>

                <div className="flex items-center gap-2.5 flex-wrap justify-end">
                  <button
                    onClick={handleApproveAllWildcard}
                    disabled={wildcardRequests.length === 0}
                    className="px-4 py-2 rounded-xl font-bold text-sm bg-success/15 text-success hover:bg-success/25 border border-success/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <Check size={16} /> Accept All ({wildcardRequests.length})
                  </button>
                  <button
                    onClick={handleRejectAllWildcard}
                    disabled={wildcardRequests.length === 0}
                    className="px-4 py-2 rounded-xl font-bold text-sm bg-error/15 text-error hover:bg-error/25 border border-error/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <X size={16} /> Reject All
                  </button>
                </div>
              </div>

              {/* Table */}
              <div className="flex-1 overflow-y-auto border border-base-200 rounded-2xl">
                <table className="w-full text-left">
                  <thead className="sticky top-0 bg-base-200/80 backdrop-blur-sm border-b border-base-200 text-xs font-bold text-base-content/50 uppercase tracking-wider">
                    <tr>
                      <th className="py-3.5 pl-4 w-12">#</th>
                      <th className="py-3.5">Name</th>
                      <th className="py-3.5">Roll No.</th>
                      <th className="py-3.5">Batch</th>
                      <th className="py-3.5 pr-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-base-200">
                    {(() => {
                      const q = wildcardSearchQuery.trim().toLowerCase();
                      const filtered = wildcardRequests.filter(
                        (r) =>
                          !q ||
                          r.name?.toLowerCase().includes(q) ||
                          String(r.roll)?.toLowerCase().includes(q) ||
                          r.batch?.toLowerCase().includes(q)
                      );
                      if (filtered.length === 0) {
                        return (
                          <tr>
                            <td colSpan="5" className="py-16 text-center text-base-content/50 text-sm font-medium">
                              {wildcardRequests.length === 0
                                ? "No pending wildcard requests."
                                : "No wildcard requests match your search."}
                            </td>
                          </tr>
                        );
                      }
                      return filtered.map((req, idx) => (
                        <tr key={req.roll} className="hover:bg-base-200/50 transition-colors">
                          <td className="py-3.5 pl-4 text-base-content/50 font-bold text-xs">{idx + 1}</td>
                          <td className="py-3.5 font-bold text-base-content text-sm">{req.name}</td>
                          <td className="py-3.5 text-base-content/70 font-mono text-xs">{req.roll}</td>
                          <td className="py-3.5 text-base-content/60 text-xs">{req.batch || "—"}</td>
                          <td className="py-3.5 pr-4">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleApproveWildcard(req.roll)}
                                className="px-3 py-1.5 bg-success/15 text-success hover:bg-success/25 border border-success/30 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <Check size={14} /> Accept
                              </button>
                              <button
                                onClick={() => handleRejectWildcard(req.roll)}
                                className="px-3 py-1.5 bg-error/15 text-error hover:bg-error/25 border border-error/30 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <X size={14} /> Reject
                              </button>
                            </div>
                          </td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── Pending Panel Modal ──────────────────────────────────── */}
        {showPendingPanel && (
          <div className="fixed inset-0 bg-base-300/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
            <div className="bg-base-100 p-6 rounded-3xl shadow-2xl relative w-full max-w-5xl flex flex-col border border-base-200 animate-in zoom-in-95 duration-200" style={{ height: "80vh" }}>
              <button onClick={() => setShowPendingPanel(false)} className="absolute top-4 right-4 text-base-content/40 hover:text-base-content/70 p-2 rounded-full hover:bg-base-200 transition-colors cursor-pointer">
                <X size={20} />
              </button>
              <h3 className="font-bold text-base-content text-2xl pb-4 flex items-center gap-3">
                <UserPlus size={26} className="text-amber-500" /> Join Requests
                <span className="bg-amber-500/15 text-amber-500 text-sm px-3 py-1 rounded-full font-black">
                  {pendingRequests.length}
                </span>
              </h3>

              {/* Search & Bulk Actions */}
              <div className="flex flex-col sm:flex-row gap-4 pt-4 mb-5 border-t border-base-200 justify-between items-stretch sm:items-center">
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-base-content/50" size={16} />
                  <input
                    type="text"
                    placeholder="Search..."
                    value={pendingSearchQuery}
                    onChange={(e) => setPendingSearchQuery(e.target.value)}
                    className="w-full bg-base-200 border border-base-300 rounded-xl pl-10 pr-4 py-2 text-sm font-medium focus:outline-none focus:border-primary transition-all text-base-content"
                  />
                </div>

                <div className="flex items-center gap-2.5 flex-wrap justify-end">
                  <button
                    onClick={handleApproveAllPending}
                    disabled={pendingRequests.length === 0}
                    className="px-4 py-2 rounded-xl font-bold text-sm bg-success/15 text-success hover:bg-success/25 border border-success/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <Check size={16} /> Accept All ({pendingRequests.length})
                  </button>
                  <button
                    onClick={handleRejectAllPending}
                    disabled={pendingRequests.length === 0}
                    className="px-4 py-2 rounded-xl font-bold text-sm bg-error/15 text-error hover:bg-error/25 border border-error/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <X size={16} /> Reject All
                  </button>
                </div>
              </div>

              {/* Table */}
              <div className="flex-1 overflow-y-auto border border-base-200 rounded-2xl">
                <table className="w-full text-left">
                  <thead className="sticky top-0 bg-base-200/80 backdrop-blur-sm border-b border-base-200 text-xs font-bold text-base-content/50 uppercase tracking-wider">
                    <tr>
                      <th className="py-3.5 pl-4 w-12">#</th>
                      <th className="py-3.5">Name</th>
                      <th className="py-3.5">Roll No.</th>
                      <th className="py-3.5">Batch</th>
                      <th className="py-3.5 pr-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-base-200">
                    {(() => {
                      const q = pendingSearchQuery.trim().toLowerCase();
                      const filtered = pendingRequests.filter(
                        (r) =>
                          !q ||
                          r.name?.toLowerCase().includes(q) ||
                          String(r.roll)?.toLowerCase().includes(q) ||
                          r.batch?.toLowerCase().includes(q)
                      );
                      if (filtered.length === 0) {
                        return (
                          <tr>
                            <td colSpan="5" className="py-16 text-center text-base-content/50 text-sm font-medium">
                              {pendingRequests.length === 0
                                ? "No pending join requests."
                                : "No join requests match your search."}
                            </td>
                          </tr>
                        );
                      }
                      return filtered.map((req, idx) => (
                        <tr key={req.roll} className="hover:bg-base-200/50 transition-colors">
                          <td className="py-3.5 pl-4 text-base-content/50 font-bold text-xs">{idx + 1}</td>
                          <td className="py-3.5 font-bold text-base-content text-sm">{req.name}</td>
                          <td className="py-3.5 text-base-content/70 font-mono text-xs">{req.roll}</td>
                          <td className="py-3.5 text-base-content/60 text-xs">{req.batch || "—"}</td>
                          <td className="py-3.5 pr-4">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleApprovePending(req.roll)}
                                className="px-3 py-1.5 bg-success/15 text-success hover:bg-success/25 border border-success/30 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <Check size={14} /> Accept
                              </button>
                              <button
                                onClick={() => handleRejectPending(req.roll)}
                                className="px-3 py-1.5 bg-error/15 text-error hover:bg-error/25 border border-error/30 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <X size={14} /> Reject
                              </button>
                            </div>
                          </td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── Removed Students Modal ─────────────────────────────────── */}
        {showRemovedPanel && (
          <div className="fixed inset-0 bg-base-300/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
            <div className="bg-base-100 p-6 rounded-3xl shadow-2xl relative w-full max-w-5xl flex flex-col border border-base-200 animate-in zoom-in-95 duration-200" style={{ height: "80vh" }}>
              <button onClick={() => setShowRemovedPanel(false)} className="absolute top-4 right-4 text-base-content/40 hover:text-base-content/70 p-2 rounded-full hover:bg-base-200 transition-colors cursor-pointer">
                <X size={20} />
              </button>
              <h3 className="font-bold text-base-content text-2xl pb-4 flex items-center gap-3">
                <X size={26} className="text-rose-500" /> Removed Students
                <span className="bg-rose-500/15 text-rose-500 text-sm px-3 py-1 rounded-full font-black">
                  {removedStudents.length}
                </span>
              </h3>

              {/* Search & Bulk Actions */}
              <div className="flex flex-col sm:flex-row gap-4 pt-4 mb-5 border-t border-base-200 justify-between items-stretch sm:items-center">
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-base-content/50" size={16} />
                  <input
                    type="text"
                    placeholder="Search..."
                    value={removedSearchQuery}
                    onChange={(e) => setRemovedSearchQuery(e.target.value)}
                    className="w-full bg-base-200 border border-base-300 rounded-xl pl-10 pr-4 py-2 text-sm font-medium focus:outline-none focus:border-primary transition-all text-base-content"
                  />
                </div>

                <div className="flex items-center gap-2.5 flex-wrap justify-end">
                  <button
                    onClick={handleRestoreAllRemoved}
                    disabled={removedStudents.length === 0}
                    className="px-4 py-2 rounded-xl font-bold text-sm bg-success/15 text-success hover:bg-success/25 border border-success/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <Check size={16} /> Restore All ({removedStudents.length})
                  </button>
                </div>
              </div>

              {/* Table */}
              <div className="flex-1 overflow-y-auto border border-base-200 rounded-2xl">
                <table className="w-full text-left">
                  <thead className="sticky top-0 bg-base-200/80 backdrop-blur-sm border-b border-base-200 text-xs font-bold text-base-content/50 uppercase tracking-wider">
                    <tr>
                      <th className="py-3.5 pl-4 w-12">#</th>
                      <th className="py-3.5">Name</th>
                      <th className="py-3.5">Roll No.</th>
                      <th className="py-3.5">Removed At</th>
                      <th className="py-3.5 pr-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-base-200">
                    {(() => {
                      const q = removedSearchQuery.trim().toLowerCase();
                      const filtered = removedStudents.filter(
                        (s) =>
                          !q ||
                          s.name?.toLowerCase().includes(q) ||
                          String(s.roll)?.toLowerCase().includes(q) ||
                          s.batch?.toLowerCase().includes(q)
                      );
                      if (filtered.length === 0) {
                        return (
                          <tr>
                            <td colSpan="5" className="py-16 text-center text-base-content/50 text-sm font-medium">
                              {removedStudents.length === 0
                                ? "No students have been removed from this session."
                                : "No removed students match your search."}
                            </td>
                          </tr>
                        );
                      }
                      return filtered.map((student, idx) => (
                        <tr key={student.roll} className="hover:bg-base-200/50 transition-colors">
                          <td className="py-3.5 pl-4 text-base-content/50 font-bold text-xs">{idx + 1}</td>
                          <td className="py-3.5 font-bold text-base-content text-sm">{student.name}</td>
                          <td className="py-3.5 text-base-content/70 font-mono text-xs">
                            {student.roll} {student.batch && `• ${student.batch}`}
                          </td>
                          <td className="py-3.5 text-rose-500/80 text-xs font-medium">{student.removedAt || "—"}</td>
                          <td className="py-3.5 pr-4 text-right">
                            <button
                              onClick={() => handleRestoreRemoved(student.roll)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-success/15 text-success hover:bg-success/25 border border-success/30 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                            >
                              <Check size={14} /> Restore
                            </button>
                          </td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── Locked Students Modal ─────────────────────────────────── */}
        {showLockedPanel && (
          <div className="fixed inset-0 bg-base-300/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
            <div className="bg-base-100 p-6 rounded-3xl shadow-2xl relative w-full max-w-5xl flex flex-col border border-base-200 animate-in zoom-in-95 duration-200" style={{ height: "80vh" }}>
              <button onClick={() => setShowLockedPanel(false)} className="absolute top-4 right-4 text-base-content/40 hover:text-base-content/70 p-2 rounded-full hover:bg-base-200 transition-colors cursor-pointer">
                <X size={20} />
              </button>
              <h3 className="font-bold text-base-content text-2xl pb-4 flex items-center gap-3">
                <Lock size={24} className="text-pink-500" /> Locked Students
                <span className="bg-pink-500/15 text-pink-500 text-sm px-3 py-1 rounded-full font-black">
                  {lockedCount}
                </span>
              </h3>

              {/* Search & Bulk Actions */}
              <div className="flex flex-col sm:flex-row gap-4 pt-4 mb-5 border-t border-base-200 justify-between items-stretch sm:items-center">
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-base-content/50" size={16} />
                  <input
                    type="text"
                    placeholder="Search..."
                    value={lockedSearchQuery}
                    onChange={(e) => setLockedSearchQuery(e.target.value)}
                    className="w-full bg-base-200 border border-base-300 rounded-xl pl-10 pr-4 py-2 text-sm font-medium focus:outline-none focus:border-primary transition-all text-base-content"
                  />
                </div>

                <div className="flex items-center gap-2.5 flex-wrap justify-end">
                  <button
                    onClick={handleUnlockAllStudents}
                    disabled={lockedCount === 0}
                    className="px-4 py-2 rounded-xl font-bold text-sm bg-success/15 text-success hover:bg-success/25 border border-success/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <Unlock size={16} /> Unlock All ({lockedCount})
                  </button>
                </div>
              </div>

              {/* Table */}
              <div className="flex-1 overflow-y-auto border border-base-200 rounded-2xl">
                <table className="w-full text-left">
                  <thead className="sticky top-0 bg-base-200/80 backdrop-blur-sm border-b border-base-200 text-xs font-bold text-base-content/50 uppercase tracking-wider">
                    <tr>
                      <th className="py-3.5 pl-4 w-12">#</th>
                      <th className="py-3.5">Name</th>
                      <th className="py-3.5">Roll No.</th>
                      <th className="py-3.5">Batch</th>
                      <th className="py-3.5 pr-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-base-200">
                    {(() => {
                      const q = lockedSearchQuery.trim().toLowerCase();
                      const lockedList = joinedStudents.filter((s) => studentViolations[s.roll]?.locked);
                      const filtered = lockedList.filter(
                        (s) =>
                          !q ||
                          s.name?.toLowerCase().includes(q) ||
                          String(s.roll)?.toLowerCase().includes(q) ||
                          s.batch?.toLowerCase().includes(q)
                      );
                      if (filtered.length === 0) {
                        return (
                          <tr>
                            <td colSpan="5" className="py-16 text-center text-base-content/50 text-sm font-medium">
                              {lockedList.length === 0
                                ? "No students are currently locked."
                                : "No locked students match your search."}
                            </td>
                          </tr>
                        );
                      }
                      return filtered.map((student, idx) => (
                        <tr key={student.roll} className="hover:bg-base-200/50 transition-colors">
                          <td className="py-3.5 pl-4 text-base-content/50 font-bold text-xs">{idx + 1}</td>
                          <td className="py-3.5 font-bold text-base-content text-sm">{student.name}</td>
                          <td className="py-3.5 text-base-content/70 font-mono text-xs">{student.roll}</td>
                          <td className="py-3.5 text-base-content/60 text-xs">{student.batch || "—"}</td>
                          <td className="py-3.5 pr-4 text-right">
                            <button
                              onClick={() => handleUnlockStudent(student.roll)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-success/15 text-success hover:bg-success/25 border border-success/30 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                            >
                              <Unlock size={14} /> Unlock
                            </button>
                          </td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── View All Students Modal ──────────────────────────────────── */}
        {showViewAllModal && (
          <div className="fixed inset-0 bg-base-300/40 backdrop-blur-sm z-[200] flex items-center justify-center p-2 sm:p-4">
            <div className="bg-base-100 p-3 sm:p-6 rounded-xl sm:rounded-3xl shadow-2xl relative w-full max-w-5xl flex flex-col border border-base-200 animate-in zoom-in-95 duration-200" style={{ height: "85vh", maxHeight: "88dvh" }}>
              <button onClick={() => setShowViewAllModal(false)} className="absolute top-3 right-3 sm:top-4 sm:right-4 text-base-content/40 hover:text-base-content/70 p-2 rounded-full hover:bg-base-200 transition-colors cursor-pointer">
                <X size={18} />
              </button>
              <h3 className="font-bold text-base-content text-lg sm:text-2xl pb-3 sm:pb-4 flex items-center gap-2.5 sm:gap-3 pr-8">
                <Users className="w-5 h-5 sm:w-7 sm:h-7 text-primary shrink-0" /> Live Students
                <span className="bg-primary/10 text-primary text-xs sm:text-sm px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full font-black">
                  {joinedStudents.length}
                </span>
              </h3>

              {/* Search & Tabs */}
              <div className="flex flex-col lg:flex-row gap-2.5 sm:gap-3 pt-3 sm:pt-4 mb-3 sm:mb-5 border-t border-base-200 justify-between items-stretch lg:items-center">
                <div className="relative w-full lg:w-56 shrink-0">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-base-content/50" size={16} />
                  <input
                    type="text"
                    placeholder="Search..."
                    value={viewAllSearchQuery}
                    onChange={(e) => setViewAllSearchQuery(e.target.value)}
                    className="w-full bg-base-200 border border-base-300 rounded-xl pl-10 pr-4 py-2 text-sm font-medium focus:outline-none focus:border-primary transition-all text-base-content"
                  />
                </div>

                <div
                  ref={viewAllTabsRef}
                  className="relative flex flex-row flex-nowrap items-center justify-between md:justify-start bg-base-200 p-0.5 sm:p-1 rounded-xl gap-0.5 sm:gap-1 w-full lg:w-auto"
                >
                  <span
                    aria-hidden="true"
                    className="absolute top-1 bottom-1 rounded-lg bg-primary shadow-sm transition-all duration-300 ease-out pointer-events-none"
                    style={{
                      left: `${viewAllSliderStyle.left}px`,
                      width: `${viewAllSliderStyle.width}px`,
                      opacity: viewAllSliderStyle.opacity,
                    }}
                  />
                  {[
                    {
                      id: "all",
                      label: "All",
                      icon: Users,
                      count: joinedStudents.length,
                      badgeClass: "bg-base-300 text-base-content",
                      textClass: "text-base-content/70 hover:text-base-content",
                    },
                    {
                      id: "focused",
                      label: "Focused",
                      icon: CheckCircle2,
                      count: focusedCount,
                      badgeClass: "bg-emerald-500/20 text-emerald-500",
                      textClass: "text-emerald-500/80 hover:text-emerald-500",
                    },
                    {
                      id: "unfocused",
                      label: "Unfocused",
                      icon: EyeOff,
                      count: unfocusedCount,
                      badgeClass: "bg-amber-500/20 text-amber-500",
                      textClass: "text-amber-500/80 hover:text-amber-500",
                    },
                    {
                      id: "locked",
                      label: "Locked",
                      icon: Lock,
                      count: lockedCount,
                      badgeClass: "bg-error/20 text-error",
                      textClass: "text-error/80 hover:text-error",
                    },
                    {
                      id: "top_scorers",
                      label: "Top Scorers",
                      icon: Trophy,
                      count: joinedStudents.length,
                      badgeClass: "bg-primary/20 text-primary",
                      textClass: "text-primary/80 hover:text-primary",
                    },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const isActive = viewAllTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        ref={(el) => {
                          viewAllTabBtnRefs.current[tab.id] = el;
                        }}
                        onClick={() => setViewAllTab(tab.id)}
                        title={tab.label}
                        className={`relative z-10 py-1.5 sm:py-2 rounded-lg font-bold text-[11px] sm:text-sm transition-colors duration-200 flex items-center justify-center md:justify-start gap-1 sm:gap-1.5 md:flex-auto lg:flex-initial cursor-pointer whitespace-nowrap shrink-0 ${isActive
                            ? "px-2 sm:px-3 text-primary-content"
                            : `px-1.5 sm:px-3 ${tab.textClass}`
                          }`}
                      >
                        <Icon size={13} className="sm:w-3.5 sm:h-3.5 shrink-0" />
                        <span className={isActive ? "inline" : "hidden md:inline"}>
                          {tab.label}
                        </span>
                        <span
                          className={`text-[10px] sm:text-xs px-1 sm:px-1.5 py-0.5 rounded-full font-extrabold shrink-0 ${isActive
                            ? "bg-black/15 text-primary-content"
                            : tab.badgeClass
                            }`}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Responsive List / Table */}
              {(() => {
                const baseFiltered = joinedStudents
                  .filter((s) => {
                    const v = studentViolations[s.roll];
                    if (viewAllTab === "locked") return v?.locked;
                    if (viewAllTab === "focused") return !v?.count && !v?.locked;
                    if (viewAllTab === "unfocused") return v?.count > 0 && !v?.locked;
                    return true;
                  })
                  .filter((s) => {
                    if (!viewAllSearchQuery) return true;
                    const q = viewAllSearchQuery.toLowerCase();
                    return (
                      s.name.toLowerCase().includes(q) ||
                      s.roll.toLowerCase().includes(q) ||
                      (s.batch && s.batch.toLowerCase().includes(q))
                    );
                  });

                const viewAllFiltered =
                  viewAllTab === "top_scorers"
                    ? [...baseFiltered].sort((a, b) => {
                      const scoreDiff = (studentScores[b.roll] || 0) - (studentScores[a.roll] || 0);
                      if (scoreDiff !== 0) return scoreDiff;
                      return (studentCorrectCount[b.roll] || 0) - (studentCorrectCount[a.roll] || 0);
                    })
                    : baseFiltered;

                return (
                  <div className="flex-1 overflow-y-auto rounded-xl border border-base-200 bg-base-100">
                    {/* Mobile Card List (< sm) */}
                    <div className="sm:hidden divide-y divide-base-200">
                      {viewAllFiltered.length === 0 ? (
                        <div className="py-12 text-center text-base-content/50 text-sm font-medium px-4">
                          No students match your criteria.
                        </div>
                      ) : (
                        viewAllFiltered.map((student, idx) => {
                          const vData = studentViolations[student.roll];
                          const isUnfocused = vData && vData.count > 0;
                          const score = studentScores[student.roll] || 0;
                          const correct = studentCorrectCount[student.roll] || 0;
                          return (
                            <div key={student.roll} className="p-3 flex items-center justify-between gap-2.5">
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <span
                                  className={`inline-flex items-center justify-center w-6 h-6 rounded-md text-xs font-black shrink-0 ${viewAllTab === "top_scorers" && idx === 0
                                      ? "bg-amber-500/20 text-amber-500 border border-amber-500/30"
                                      : viewAllTab === "top_scorers" && idx === 1
                                        ? "bg-slate-400/20 text-slate-300 border border-slate-400/30"
                                        : viewAllTab === "top_scorers" && idx === 2
                                          ? "bg-orange-500/20 text-orange-400 border border-orange-500/30"
                                          : "bg-base-200 text-base-content/65"
                                    }`}
                                >
                                  {viewAllTab === "top_scorers" ? `#${idx + 1}` : idx + 1}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="font-bold text-sm text-base-content truncate">{student.name}</p>
                                  <p className="text-[11px] text-base-content/60 font-mono truncate">
                                    {student.roll} • {student.batch || "—"}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {viewAllTab === "top_scorers" ? (
                                  <span className="px-2 py-0.5 rounded bg-primary/15 text-primary font-black text-[11px] border border-primary/25">
                                    {score} pts ({correct}✓)
                                  </span>
                                ) : vData?.locked ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-error text-white text-[11px] font-bold">
                                    <Lock size={10} /> Locked
                                  </span>
                                ) : isUnfocused ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-error/10 text-error text-[11px] font-bold border border-error/20">
                                    Unfocused
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-emerald-500 text-[11px] font-bold px-1.5">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Focused
                                  </span>
                                )}

                                {vData?.locked ? (
                                  <button
                                    onClick={() => handleUnlockStudent(student.roll)}
                                    className="p-1.5 text-success bg-success/15 hover:bg-success/25 rounded-sm border border-success/30 cursor-pointer"
                                    aria-label="Unlock"
                                  >
                                    <Unlock size={13} />
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => handleLockStudent(student.roll)}
                                    className="p-1.5 text-error bg-error/15 hover:bg-error/25 rounded-sm border border-error/30 cursor-pointer"
                                    aria-label="Lock"
                                  >
                                    <Lock size={13} />
                                  </button>
                                )}
                                <button
                                  onClick={() => handleRemoveStudent(student.roll)}
                                  className="p-1.5 text-rose-500 bg-rose-500/15 hover:bg-rose-500/25 rounded-sm border border-rose-500/30 cursor-pointer"
                                  aria-label="Remove"
                                >
                                  <X size={13} />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Tablet / Desktop Table (sm+) */}
                    <table className="hidden sm:table w-full table-fixed text-left relative">
                      <thead className="sticky top-0 bg-base-200/90 backdrop-blur-md text-xs font-bold text-base-content/50 uppercase tracking-wider z-10">
                        <tr>
                          <th className="py-4 pl-6 w-16">{viewAllTab === "top_scorers" ? "Rank" : "#"}</th>
                          <th className="py-4 w-[26%]">Name</th>
                          <th className="py-4 w-[18%]">Roll No.</th>
                          <th className="py-4 w-[16%]">Batch</th>
                          <th className="py-4 w-[20%] text-center">
                            {viewAllTab === "top_scorers" ? "Score" : "Status"}
                          </th>
                          <th className="py-4 w-28 text-center pr-6">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-base-200 bg-base-100">
                        {viewAllFiltered.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-12 text-center text-base-content/50 font-medium">
                              No students match your criteria.
                            </td>
                          </tr>
                        ) : (
                          viewAllFiltered.map((student, idx) => {
                            const vData = studentViolations[student.roll];
                            const isUnfocused = vData && vData.count > 0;
                            const score = studentScores[student.roll] || 0;
                            const correct = studentCorrectCount[student.roll] || 0;
                            return (
                              <tr key={student.roll} className="hover:bg-base-200/50 transition-colors">
                                <td className="py-4 pl-6 text-base-content/50 font-bold text-sm">
                                  {viewAllTab === "top_scorers" ? (
                                    <span
                                      className={`inline-flex items-center justify-center w-7 h-7 rounded-md text-xs font-black ${idx === 0
                                          ? "bg-amber-500/20 text-amber-500 border border-amber-500/30"
                                          : idx === 1
                                            ? "bg-slate-400/20 text-slate-300 border border-slate-400/30"
                                            : idx === 2
                                              ? "bg-orange-500/20 text-orange-400 border border-orange-500/30"
                                              : "bg-base-200 text-base-content/70"
                                        }`}
                                    >
                                      #{idx + 1}
                                    </span>
                                  ) : (
                                    idx + 1
                                  )}
                                </td>
                                <td className="py-4 font-bold text-base-content truncate">{student.name}</td>
                                <td className="py-4 text-base-content/60 font-mono text-sm truncate">{student.roll}</td>
                                <td className="py-4 text-base-content/60 text-sm truncate">{student.batch || "—"}</td>
                                <td className="py-4 text-center">
                                  {viewAllTab === "top_scorers" ? (
                                    <div className="inline-flex items-center gap-2">
                                      <span className="px-2.5 py-1 rounded-md bg-primary/15 text-primary font-black text-xs border border-primary/25">
                                        {score} pts
                                      </span>
                                      <span className="text-[11px] font-semibold text-base-content/55">
                                        {correct}✓
                                      </span>
                                    </div>
                                  ) : vData?.locked ? (
                                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-error text-white text-xs font-bold shadow-sm">
                                      <Lock size={12} /> Locked
                                    </div>
                                  ) : isUnfocused ? (
                                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-error/10 text-error text-xs font-bold border border-error/20">
                                      <div className="w-1.5 h-1.5 rounded-full bg-error animate-pulse"></div> Unfocused
                                    </div>
                                  ) : (
                                    <div className="inline-flex items-center gap-1.5 text-base-content/60 text-xs font-bold px-2.5 py-1">
                                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div> Focused
                                    </div>
                                  )}
                                </td>
                                <td className="py-4 pr-6">
                                  <div className="flex items-center justify-center gap-2">
                                    {vData?.locked ? (
                                      <button
                                        onClick={() => handleUnlockStudent(student.roll)}
                                        className="group/lock relative p-1.5 text-success bg-success/15 hover:bg-success/25 rounded-sm transition-colors border border-success/30 flex items-center justify-center cursor-pointer"
                                        aria-label="Unlock"
                                      >
                                        <Unlock size={14} />
                                        <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 bg-base-100 text-base-content text-xs font-medium rounded-md opacity-0 group-hover/lock:opacity-100 transition-opacity whitespace-nowrap shadow-xl border-2 border-primary z-50">
                                          Unlock
                                        </span>
                                      </button>
                                    ) : (
                                      <button
                                        onClick={() => handleLockStudent(student.roll)}
                                        className="group/lock relative p-1.5 text-error bg-error/15 hover:bg-error/25 rounded-sm transition-colors border border-error/30 flex items-center justify-center cursor-pointer"
                                        aria-label="Lock"
                                      >
                                        <Lock size={14} />
                                        <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 bg-base-100 text-base-content text-xs font-medium rounded-md opacity-0 group-hover/lock:opacity-100 transition-opacity whitespace-nowrap shadow-xl border-2 border-primary z-50">
                                          Lock
                                        </span>
                                      </button>
                                    )}
                                    <button
                                      onClick={() => handleRemoveStudent(student.roll)}
                                      className="group/remove relative p-1.5 text-rose-500 bg-rose-500/15 hover:bg-rose-500/25 rounded-sm transition-colors border border-rose-500/30 flex items-center justify-center cursor-pointer"
                                      aria-label="Remove"
                                    >
                                      <X size={14} />
                                      <span className="pointer-events-none absolute bottom-full right-0 mb-2 px-2.5 py-1 bg-base-100 text-base-content text-xs font-medium rounded-md opacity-0 group-hover/remove:opacity-100 transition-opacity whitespace-nowrap shadow-xl border-2 border-error z-50">
                                        Remove
                                      </span>
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                );
              })()}

            </div>
          </div>
        )}

        {/* ── Controls Row (Unified Bar) ─────────────────────────────────── */}
        {!quizCompleted && (
          <div className="bg-base-100 rounded-2xl shadow-sm border border-base-300 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 xl:divide-x divide-base-300 mb-3">
            {/* Join Mode */}
            <div className="p-3 md:px-4 md:py-3 flex items-center justify-between gap-3 relative">
              {pendingRequests.length > 0 && (
                <div
                  onClick={() => setShowPendingPanel((p) => !p)}
                  className="absolute -top-2 -right-2 bg-warning text-warning-content w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold shadow cursor-pointer animate-bounce z-10"
                >
                  {pendingRequests.length}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <UserPlus size={15} className="text-primary shrink-0" />
                  <h3 className="font-bold text-base-content text-xs md:text-sm truncate">Join Mode</h3>
                </div>
                <p className="text-[10px] md:text-xs text-base-content/60 font-medium truncate">Accept mode</p>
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
              {wildcardRequests.length > 0 && (
                <div
                  onClick={() => setShowWildcardPanel((p) => !p)}
                  className="absolute -top-2 -right-2 bg-secondary text-secondary-content w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold shadow cursor-pointer animate-bounce z-10"
                >
                  {wildcardRequests.length}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Sparkles size={15} className="text-primary shrink-0" />
                  <h3 className="font-bold text-base-content text-xs md:text-sm truncate">Wildcard</h3>
                </div>
                <p className="text-[10px] md:text-xs text-base-content/60 font-medium truncate">Late/rejoin requests</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={wildcardEnabled}
                onClick={handleToggleWildcard}
                className={`w-12 h-6 rounded-full p-0.5 shrink-0 cursor-pointer border transition-all duration-200 ${wildcardEnabled
                  ? "bg-primary border-primary/80 shadow-[inset_0_2px_4px_rgba(0,0,0,0.25),0_2px_8px_rgba(0,0,0,0.2)]"
                  : "bg-base-300 border-base-content/15 shadow-[inset_0_2px_5px_rgba(0,0,0,0.45)]"
                  }`}
              >
                <span
                  className={`block w-[18px] h-[18px] rounded-full bg-gradient-to-b from-white via-white to-slate-200 border border-white/80 shadow-[0_2px_5px_rgba(0,0,0,0.45),0_1px_2px_rgba(0,0,0,0.3)] transition-transform duration-200 ${wildcardEnabled ? "translate-x-6" : "translate-x-0"
                    }`}
                />
              </button>
            </div>

            {/* Auto Next */}
            <div className="p-3 md:px-4 md:py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Play size={15} className="text-primary shrink-0" />
                  <h3 className="font-bold text-base-content text-xs md:text-sm truncate">Auto Next</h3>
                </div>
                <p className="text-[10px] md:text-xs text-base-content/60 font-medium truncate">Move next automatically</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autoNext}
                onClick={() => {
                  const newVal = !autoNext;
                  setAutoNext(newVal);
                  toast.success(newVal ? "Auto Next enabled" : "Auto Next disabled", { duration: 2000 });
                }}
                className={`w-12 h-6 rounded-full p-0.5 shrink-0 cursor-pointer border transition-all duration-200 ${autoNext
                  ? "bg-primary border-primary/80 shadow-[inset_0_2px_4px_rgba(0,0,0,0.25),0_2px_8px_rgba(0,0,0,0.2)]"
                  : "bg-base-300 border-base-content/15 shadow-[inset_0_2px_5px_rgba(0,0,0,0.45)]"
                  }`}
              >
                <span
                  className={`block w-[18px] h-[18px] rounded-full bg-gradient-to-b from-white via-white to-slate-200 border border-white/80 shadow-[0_2px_5px_rgba(0,0,0,0.45),0_1px_2px_rgba(0,0,0,0.3)] transition-transform duration-200 ${autoNext ? "translate-x-6" : "translate-x-0"
                    }`}
                />
              </button>
            </div>

            {/* Show QR */}
            <div
              onClick={() => {
                setShowQR((prev) => {
                  const next = !prev;
                  if (next) setQrShownOnce(true);
                  return next;
                });
              }}
              className="p-3 md:px-4 md:py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-base-200/60 transition-colors rounded-b-2xl xl:rounded-b-none xl:rounded-r-2xl"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <QrCode size={15} className="text-primary shrink-0" />
                  <h3 className="font-bold text-primary text-xs md:text-sm truncate">Show QR</h3>
                </div>
                <p className="text-[10px] md:text-xs text-base-content/60 font-medium truncate">Generate joining QR</p>
              </div>
              <div
                className={`w-12 h-6 rounded-full p-0.5 shrink-0 border transition-all duration-200 ${showQR
                  ? "bg-primary border-primary/80 shadow-[inset_0_2px_4px_rgba(0,0,0,0.25),0_2px_8px_rgba(0,0,0,0.2)]"
                  : "bg-base-300 border-base-content/15 shadow-[inset_0_2px_5px_rgba(0,0,0,0.45)]"
                  }`}
              >
                <span
                  className={`block w-[18px] h-[18px] rounded-full bg-gradient-to-b from-white via-white to-slate-200 border border-white/80 shadow-[0_2px_5px_rgba(0,0,0,0.45),0_1px_2px_rgba(0,0,0,0.3)] transition-transform duration-200 ${showQR ? "translate-x-6" : "translate-x-0"
                    }`}
                />
              </div>
            </div>
          </div>
        )}
        {/* ── 3. Stats Row ────────────────────────────────────────────────── */}
        <div className="mb-3 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5">
          <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2.5 flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-lg bg-sky-500/15 text-sky-500 shrink-0">
              <Users size={18} />
            </div>
            <div className="min-w-0">
              <div className="text-xs text-base-content/70 font-semibold truncate">Joined</div>
              <div className="font-black text-lg leading-tight text-base-content">{joinedStudents.length}</div>
            </div>
          </div>

          <div
            onClick={() => setShowPendingPanel((p) => !p)}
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
            onClick={() => setShowWildcardPanel((p) => !p)}
            className="rounded-xl border border-primary/30 bg-primary/10 px-3 py-2.5 flex items-center gap-2.5 min-w-0 cursor-pointer hover:brightness-110 transition-all"
          >
            <div className="p-2 rounded-lg bg-primary/15 text-primary shrink-0">
              <Sparkles size={18} />
            </div>
            <div className="min-w-0">
              <div className="text-xs text-base-content/70 font-semibold truncate">Wildcard</div>
              <div className="font-black text-lg leading-tight text-base-content">{wildcardRequests.length}</div>
            </div>
          </div>

          <div
            onClick={() => setShowRemovedPanel((p) => !p)}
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
            onClick={() => setShowLockedPanel((p) => !p)}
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
              onClick={() => {
                if (!qrShownOnce) {
                  toast.error("Please show the QR Code first so students can join!");
                  return;
                }
                setQuizStarted(true);
                setShowQR(false);
                setIsTimerPaused(false);
              }}
              className={`w-full h-full px-3 py-2.5 rounded-xl font-bold transition-colors flex items-center justify-center gap-2 text-sm shadow-sm border whitespace-nowrap ${!qrShownOnce ? 'bg-base-200 text-base-content/40 border-base-300 cursor-not-allowed' : 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-600 cursor-pointer'}`}
            >
              <Play size={16} fill="currentColor" /> Start Quiz
            </button>
          ) : !quizCompleted ? (
            <button
              onClick={!isSubmitting ? handleEndQuiz : undefined}
              className={`w-full h-full bg-error hover:bg-error/90 text-error-content px-3 py-2.5 rounded-xl font-bold transition-colors flex items-center justify-center gap-2 text-sm shadow-sm whitespace-nowrap ${isSubmitting ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
            >
              <Square size={16} fill="currentColor" /> End Quiz
            </button>
          ) : (
            <div />
          )}
        </div>

        {/* ── 4. Main Content (Two Columns) ─────────────────────────────── */}
        {quizCompleted ? (
          <div className="flex-1 bg-base-100 rounded-2xl shadow-sm border border-base-200 flex flex-col p-8">
            <div className="flex justify-between items-center mb-8 border-b border-base-200 pb-4">
              <div>
                <h2 className="text-xl font-bold text-base-content">Leaderboard Management</h2>
                <p className="text-base-content/60 mt-1 font-medium">Submissions: {joinedStudents.length}</p>
              </div>
              <div className={`px-4 py-2 rounded-full font-bold flex items-center gap-2 ${resultsReleased ? "bg-success/10 text-success border border-success/20" : "bg-warning/10 text-warning border border-warning/20"}`}>
                {resultsReleased ? <><Unlock size={18} /> Results: Released</> : <><Lock size={18} /> Results: Hidden</>}
              </div>
            </div>

            <div className="flex-1 overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-base-200 text-base-content/70 uppercase text-xs tracking-wider font-bold">
                  <tr>
                    <th className="p-4 rounded-tl-lg">Student</th>
                    <th className="p-4">Roll No</th>
                    <th className="p-4 text-center">Score</th>
                    <th className="p-4 text-center">Correct</th>
                    <th className="p-4 text-center">Violations</th>
                    <th className="p-4 rounded-tr-lg" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-base-200/50">
                  {[...joinedStudents]
                    .sort((a, b) => (studentScores[b.roll] || 0) - (studentScores[a.roll] || 0))
                    .map((student, index) => {
                      const vData = studentViolations[student.roll];
                      return (
                        <tr key={student.roll} className="hover:bg-base-200/50 transition-colors">
                          <td className="p-4 flex items-center gap-3">
                            <span className="font-bold text-base-content/40 w-6">#{index + 1}</span>
                            <div>
                              <span className="font-bold text-base-content">{student.name}</span>
                              {student.isWildcard && <span className="ml-2 text-[10px] bg-purple-500/20 text-purple-400 px-1.5 py-0.5 rounded uppercase font-bold tracking-wider border border-purple-500/30">WC</span>}
                            </div>
                          </td>
                          <td className="p-4 text-base-content/60 font-mono text-sm">{student.roll}</td>
                          <td className="p-4 text-center font-bold text-primary text-lg">{studentScores[student.roll] || 0}</td>
                          <td className="p-4 text-center text-base-content/70 font-medium">{studentCorrectCount[student.roll] || 0} / {endedAtQuestionCount ?? questions.length}</td>
                          <td className="p-4 text-center">
                            {vData ? (
                              <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${vData.locked ? "bg-error/10 text-error border-error/20" : vData.count >= 2 ? "bg-warning/10 text-warning border-warning/20" : "bg-success/10 text-success border-success/20"}`}>
                                {vData.locked ? "🔒 Locked" : `⚠️ ${vData.count}`}
                              </span>
                            ) : (
                              <span className="text-base-content/20">—</span>
                            )}
                          </td>
                          <td className="p-4" />
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

            <div className="mt-6 pt-5 border-t border-base-200">
              <div className="bg-base-200/40 border border-base-300 rounded-2xl p-3 sm:p-4 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                <button
                  onClick={() => {
                    const effectiveTotalQuestions = endedAtQuestionCount ?? questions.length;
                    const resultPayload = {
                      studentScores,
                      joinedStudents,
                      totalQuestions: effectiveTotalQuestions,
                      topic: currentQuiz?.category || sessionCode,
                      releaseCardsToo: true,
                      questions: questions.slice(0, effectiveTotalQuestions).map((q) => ({
                        id: q.id,
                        question: q.question,
                        options: q.options,
                        correctAnswer: q.correctAnswer || q.correctOption,
                        explanation: q.explanation,
                      })),
                      cumulativeAnswers: cumulativeStudentAnswers,
                    };
                    setResultsReleased(true);
                    releaseResults(resultPayload);
                    setSummaryReleased(true);
                    releaseSummary();
                    setCardsReleased(true);
                    releaseCards();
                    toast.success("Ranks, Summary & Achievement Cards sent!");
                  }}
                  className="px-4 sm:px-5 py-2.5 rounded-xl bg-gradient-to-r from-primary to-secondary text-white font-bold text-xs sm:text-sm shadow-md hover:opacity-95 active:scale-95 transition-all flex items-center gap-2"
                >
                  <Sparkles size={16} /> {(resultsReleased && summaryReleased && cardsReleased) ? "Re-release Overall" : "Release Overall"}
                </button>

                <button
                  onClick={handleReleaseResults}
                  className="px-4 sm:px-5 py-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-bold text-xs sm:text-sm transition-all active:scale-95 flex items-center gap-2"
                >
                  <CheckCircle2 size={16} /> {resultsReleased ? "Re-release Rank" : "Release Rank"}
                </button>

                <button
                  onClick={handleReleaseSummary}
                  className="px-4 sm:px-5 py-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/40 font-bold text-xs sm:text-sm transition-all active:scale-95 flex items-center gap-2"
                >
                  <BookMarked size={16} /> {summaryReleased ? "Re-release Summary" : "Release Summary"}
                </button>

                <button
                  onClick={() => {
                    setCardsReleased(true);
                    releaseCards();
                    toast.success("Achievement cards sent to all students!");
                  }}
                  className="px-4 sm:px-5 py-2.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 font-bold text-xs sm:text-sm transition-all active:scale-95 flex items-center gap-2"
                >
                  <Trophy size={16} /> {cardsReleased ? "Re-release Card" : "Release Card"}
                </button>

                <div className="hidden sm:block w-px h-7 bg-base-300 mx-1" />

                <button
                  onClick={() => setShowCardsPreviewModal(true)}
                  className="px-4 sm:px-5 py-2.5 rounded-xl bg-base-100 hover:bg-base-300 text-base-content border border-base-300 font-bold text-xs sm:text-sm transition-all active:scale-95 flex items-center gap-2"
                >
                  <Eye size={16} /> Preview Card
                </button>
              </div>
            </div>

            {/* All Participants Achievement Cards Preview Modal */}
            {showCardsPreviewModal && (
              <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-6 animate-in fade-in">
                <div className="bg-base-100 border border-base-200 rounded-3xl shadow-2xl w-full max-w-5xl flex flex-col overflow-hidden" style={{ height: "80vh" }}>
                  <div className="px-5 py-4 border-b border-base-300 flex items-center justify-between bg-base-200/50">
                    <div className="flex items-center gap-2.5">
                      <Trophy className="text-primary" size={20} />
                      <h3 className="font-bold text-base sm:text-lg text-base-content">
                        All Participants Achievement Cards ({joinedStudents.length})
                      </h3>
                    </div>
                    <button
                      onClick={() => setShowCardsPreviewModal(false)}
                      className="p-1.5 rounded-lg hover:bg-base-300 text-base-content/70 transition-colors"
                    >
                      <X size={20} />
                    </button>
                  </div>
                  <div className="p-4 sm:p-5 overflow-y-auto scroll-smooth space-y-2.5 flex-1">
                    {joinedStudents.length === 0 ? (
                      <div className="py-16 text-center text-base-content/50 text-sm font-medium">
                        No participants yet.
                      </div>
                    ) : (() => {
                      const allList = [...joinedStudents].sort((a, b) => (studentScores[b.roll] || 0) - (studentScores[a.roll] || 0));
                      const perPage = 10;
                      const startIdx = (cardsPage - 1) * perPage;
                      return allList.slice(startIdx, startIdx + perPage).map((student, idx) => {
                      const rank = startIdx + idx + 1;
                      const totalQ = endedAtQuestionCount ?? questions.length;
                      const isExpanded = expandedCardRoll === student.roll;
                      const scoreVal = studentScores[student.roll] || 0;
                      const cardData = {
                        rank,
                        studentName: student.name,
                        topic: currentQuiz?.category || sessionCode,
                        scoreText: `${scoreVal}/${totalQ * 100}`,
                        dateText: new Date().toLocaleDateString(),
                      };
                      const rankRowClass =
                        rank === 1
                          ? "bg-amber-500/10 border-amber-500/40"
                          : rank === 2
                          ? "bg-cyan-500/10 border-cyan-500/40"
                          : rank === 3
                          ? "bg-purple-500/10 border-purple-500/40"
                          : "bg-base-200/40 border-base-300";
                      const rankBadgeClass =
                        rank === 1
                          ? "bg-amber-500 text-amber-950"
                          : rank === 2
                          ? "bg-cyan-400 text-slate-950"
                          : rank === 3
                          ? "bg-purple-500 text-white"
                          : "bg-primary/15 text-primary";
                      return (
                        <div
                          key={student.roll}
                          ref={(el) => {
                            if (isExpanded && el) {
                              setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 320);
                            }
                          }}
                          className={`border rounded-xl overflow-hidden ${rankRowClass}`}
                        >
                          <div
                            onClick={() => setExpandedCardRoll(isExpanded ? null : student.roll)}
                            className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 cursor-pointer hover:bg-base-200/50 transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className={`w-7 h-7 rounded-full font-black text-xs flex items-center justify-center shrink-0 ${rankBadgeClass}`}>
                                #{rank}
                              </span>
                              <div className="min-w-0">
                                <p className="font-bold text-sm text-base-content truncate">{student.name}</p>
                                <p className="text-xs text-base-content/60 truncate">
                                  Roll: {student.roll} • Score: {cardData.scoreText}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                              <button
                                onClick={() => setExpandedCardRoll(isExpanded ? null : student.roll)}
                                className="px-2.5 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 text-xs font-bold flex items-center gap-1"
                              >
                                <Eye size={13} /> {isExpanded ? "Hide" : "Preview"}
                              </button>
                              <button
                                onClick={() => exportAchievementPng(cardData)}
                                className="px-2.5 py-1.5 rounded-lg bg-secondary/10 text-secondary hover:bg-secondary/20 text-xs font-bold flex items-center gap-1"
                              >
                                <Download size={13} /> Download
                              </button>
                            </div>
                          </div>
                          <div className={`grid transition-all duration-500 ease-out ${isExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                            <div className="overflow-hidden">
                              <div className="p-3 sm:p-4 border-t border-base-300 bg-base-100/60">
                                <div className="max-w-2xl mx-auto w-full">
                                  <AchievementCard {...cardData} />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    });
                    })()}
                  </div>
                  {Math.ceil((joinedStudents.length || 10) / 10) > 1 && (
                    <div className="px-5 py-3 border-t border-base-300 bg-base-200/40 flex items-center justify-center gap-1.5 flex-wrap">
                      {Array.from({ length: Math.ceil(joinedStudents.length / 10) }, (_, i) => i + 1).map((page) => (
                        <button
                          key={page}
                          onClick={() => {
                            setCardsPage(page);
                            setExpandedCardRoll(null);
                          }}
                          className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
                            cardsPage === page
                              ? "bg-primary text-primary-content shadow-sm"
                              : "bg-base-100 text-base-content/70 hover:bg-base-300 border border-base-300"
                          }`}
                        >
                          {page}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
            <AchievementModal
              isOpen={!!previewCardData}
              onClose={() => setPreviewCardData(null)}
              cardData={previewCardData}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0 items-stretch">
            {/* ── Left Column: Question Area / Waiting State ──────────────── */}
            <div className="lg:col-span-7 flex flex-col gap-4 min-h-0 h-full">
              {!quizStarted ? (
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

                  {/* ── Center Content Wrapper (fills vertical space cleanly) ── */}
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
                            <span>{questions?.length || 0} Questions</span>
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
                            onClick={() => {
                              setShowQR(true);
                              setQrShownOnce(true);
                            }}
                            className="relative p-2 cursor-pointer group"
                            title="Click to enlarge QR"
                          >
                            <span className="absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 border-primary rounded-tl-sm transition-transform group-hover:-translate-x-0.5 group-hover:-translate-y-0.5" />
                            <span className="absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 border-primary rounded-tr-sm transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                            <span className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 border-primary rounded-bl-sm transition-transform group-hover:-translate-x-0.5 group-hover:translate-y-0.5" />
                            <span className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 border-primary rounded-br-sm transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
                            <div className="p-2 bg-white rounded-md shadow-sm">
                              <QrCodeComponent value={joinUrl} size={144} bgColor="#ffffff" fgColor="#000000" level="M" includeMargin={false} />
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setShowQR(true);
                              setQrShownOnce(true);
                            }}
                            className="w-full px-3 py-2 rounded-md border border-primary/30 bg-base-100 hover:bg-primary/10 text-xs font-bold text-base-content hover:text-primary flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                          >
                            <QrCode className="w-3.5 h-3.5 text-primary" />
                            Show / Share QR
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Session Highlights & Security Rules (2x2 grid fills space cleanly) */}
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
                      { step: "2", label: "Students Join", active: qrShownOnce && joinedStudents.length === 0 },
                      { step: "3", label: "Start Quiz", active: qrShownOnce && joinedStudents.length > 0 },
                    ].map(({ step, label, active }) => (
                      <div
                        key={step}
                        className={`px-2 py-1.5 rounded-md border text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${active
                            ? "bg-primary/10 border-primary/30 text-primary"
                            : "bg-base-200/50 border-base-200 text-base-content/60"
                          }`}
                      >
                        <span
                          className={`w-4 h-4 rounded-full text-[10px] font-black flex items-center justify-center shrink-0 ${active ? "bg-primary text-primary-content" : "bg-base-300 text-base-content/70"
                            }`}
                        >
                          {step}
                        </span>
                        <span className="truncate">{label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-transparent border-0 shadow-none p-0 sm:bg-base-100 sm:rounded-2xl sm:shadow-sm sm:border sm:border-base-200 sm:p-4 lg:p-5 flex flex-col h-full">

                  {/* Question Header */}
                  <div className="flex flex-wrap md:flex-nowrap justify-between items-center gap-2 pb-3 sm:pb-4 mb-3 sm:mb-4 border-b border-base-200">
                    <div className="flex items-center gap-2 min-w-0 w-full md:w-auto md:flex-1">
                      <h2 className="text-sm sm:text-base lg:text-lg font-extrabold text-base-content shrink-0 whitespace-nowrap">
                        Q{currentQuestionIndex + 1} of {questions?.length || 0}
                      </h2>
                      <div
                        title={currentQuiz?.category || "General"}
                        className="h-7 sm:h-8 flex-initial max-w-full md:max-w-[14rem] lg:max-w-[16rem] bg-primary/10 text-primary px-2.5 rounded-sm flex items-center overflow-hidden min-w-0"
                      >
                        <AutoScrollText
                          as="span"
                          text={currentQuiz?.category || "General"}
                          className="text-[11px] sm:text-xs font-bold tracking-wide"
                          containerClassName="w-full min-w-0"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between md:justify-end gap-2 w-full md:w-auto shrink-0">
                      {/* Fixed-size Timer Capsule */}
                      <div className="h-7 sm:h-8 flex items-center gap-1.5 bg-base-200/80 border border-base-300 rounded-sm px-2 sm:px-2.5 shrink-0">
                        <Clock size={13} className="text-primary shrink-0" />
                        <span className="font-mono font-black text-xs sm:text-sm text-base-content w-10 sm:w-11 text-center">
                          {formatTime(timeRemaining)}
                        </span>
                        <button
                          onClick={() => {
                            if (timeRemaining <= 0) {
                              setTimeRemaining(
                                currentQuiz?.timerType === "per-question"
                                  ? (currentQuiz?.timePerQuestion || 30)
                                  : (currentQuiz?.timeLimit || 60)
                              );
                            }
                            setIsTimerPaused(!isTimerPaused);
                          }}
                          className="h-5 sm:h-6 px-1.5 sm:px-2 rounded-sm bg-amber-500/15 hover:bg-amber-500/25 text-amber-500 text-[11px] sm:text-xs font-bold flex items-center gap-1 transition-colors border border-amber-500/25 cursor-pointer shrink-0 whitespace-nowrap"
                        >
                          {isTimerPaused ? <><Play size={10} fill="currentColor" /> Resume</> : <><Pause size={10} fill="currentColor" /> Pause</>}
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button onClick={handlePrev} disabled={currentQuestionIndex === 0} className="h-7 sm:h-8 flex items-center gap-1 px-2 sm:px-2.5 border border-base-200 rounded-sm text-base-content/70 font-bold text-xs hover:bg-base-200 disabled:opacity-30 transition-colors cursor-pointer whitespace-nowrap">
                          <ChevronLeft size={14} /> Prev
                        </button>
                        <button onClick={handleNext} disabled={isLastQuestion} className="h-7 sm:h-8 flex items-center gap-1 px-2 sm:px-2.5 border border-base-200 rounded-sm text-base-content/70 font-bold text-xs hover:bg-base-200 disabled:opacity-30 transition-colors cursor-pointer whitespace-nowrap">
                          Next <ChevronRight size={14} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {currentQuestion ? (
                    <>
                      {/* Question Text */}
                      <h3 className="text-base sm:text-xl lg:text-2xl font-bold text-base-content mb-3 sm:mb-5 leading-snug whitespace-pre-line">
                        {currentQuestion.question || currentQuestion.text || currentQuestion.questionText || currentQuestion.description || "Question text not available"}
                      </h3>

                      {/* Options Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 mb-3 sm:mb-5">
                        {currentQuestion.options.map((option, idx) => {
                          const label = String.fromCharCode(65 + idx);
                          const correctOption = currentQuestion.correctAnswer || currentQuestion.correctOption;
                          const isCorrect = isAnswerRevealed && option === correctOption;

                          let cardClass = "bg-base-100 border-base-200 text-base-content";
                          let circleClass = "border-base-200 text-base-content/50 font-bold";

                          if (isCorrect) {
                            cardClass = "bg-success/10 border-success text-success shadow-sm ring-1 ring-success";
                            circleClass = "bg-success border-success text-success-content";
                          } else if (isAnswerRevealed) {
                            cardClass = "bg-base-200 border-base-200 text-base-content/40 opacity-60";
                            circleClass = "border-base-200 text-base-content/40";
                          }

                          return (
                            <div key={idx} className={`p-2.5 sm:p-3 rounded-xl border-2 flex items-center gap-2.5 sm:gap-3 transition-all ${cardClass}`}>
                              <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 flex items-center justify-center text-xs shrink-0 ${circleClass}`}>
                                {label}
                              </div>
                              <span className="text-sm sm:text-base font-semibold flex-1 break-words">{option}</span>
                              {classResponses[label] > 0 && (
                                <span className="bg-primary/10 text-primary px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-xs sm:text-sm font-bold shadow-sm shrink-0">
                                  {classResponses[label]}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Explanation if revealed */}
                      {isAnswerRevealed && currentQuestion.explanation && (
                        <div className="mb-4 sm:mb-6 bg-info/10 border border-info/30 rounded-xl p-3 sm:p-4 text-xs sm:text-sm">
                          <h4 className="font-bold text-info mb-1 flex items-center gap-2"><Sparkles size={15} /> Explanation</h4>
                          <p className="text-base-content/90">{currentQuestion.explanation}</p>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex-1 flex items-center justify-center">
                      <span className="loading loading-spinner loading-lg text-primary"></span>
                    </div>
                  )}

                  <div className="mt-auto"></div>

                  {/* Bottom Actions Row: Reveal Answer + Next Question */}
                  <div className="grid grid-cols-2 gap-2 sm:gap-3 pt-3 sm:pt-4 border-t border-base-200">
                    {/* Reveal Answer */}
                    <button
                      onClick={revealAnswer}
                      disabled={isAnswerRevealed || !currentQuestion}
                      className="bg-[#d9663b] hover:bg-[#c25a34] disabled:bg-base-200 disabled:text-base-content/40 text-white rounded-xl flex flex-col items-center justify-center p-2.5 sm:p-3 shadow-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      <div className="flex items-center gap-1.5 sm:gap-2 font-bold text-xs sm:text-base sm:mb-0.5">
                        <CheckCircle2 size={16} /> Reveal Answer
                      </div>
                      <div className="hidden sm:block text-xs opacity-80">Show correct answer to all students</div>
                    </button>

                    {/* Next Question */}
                    <button
                      onClick={handleNext}
                      disabled={isLastQuestion}
                      className="bg-base-200 hover:bg-base-300 border border-base-300 disabled:opacity-40 text-base-content rounded-xl flex flex-col items-center justify-center p-2.5 sm:p-3 transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      <div className="flex items-center gap-1 sm:gap-2 font-bold text-xs sm:text-base sm:mb-0.5">
                        Next Question <ChevronRight size={16} />
                      </div>
                      <div className="hidden sm:block text-xs text-base-content/60">Move to the next question</div>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* ── Right Column: Live Tracker ──────────────────────────────── */}
            <div className="lg:col-span-5 flex flex-col gap-4 min-h-0 h-full">

              <div className="bg-base-100 rounded-md sm:rounded-2xl shadow-sm border border-base-200 p-3.5 sm:p-4 lg:p-5 relative overflow-hidden flex flex-col flex-1 min-h-0 h-auto lg:h-full">

                <div className="relative z-10 flex justify-between items-center pb-3 sm:pb-3.5 mb-3 sm:mb-3.5 border-b border-base-200/80 min-h-[2rem]">
                  <h3 className="text-base sm:text-lg font-bold text-base-content flex items-center gap-2 sm:h-8">
                    <Users size={18} className="text-primary shrink-0" />
                    Live Students ({joinedStudents.length})
                  </h3>
                  <button
                    onClick={() => setShowViewAllModal(true)}
                    className="text-primary font-bold text-xs sm:text-sm flex items-center gap-1 hover:text-primary-focus transition-colors cursor-pointer sm:h-8"
                  >
                    View All Scorers <ChevronRight size={16} />
                  </button>
                </div>

                {/* Status Filters */}
                <div
                  ref={filterTabsRef}
                  className="relative flex flex-row justify-between bg-base-200 p-1 rounded-xl mb-3 sm:mb-4 w-full gap-1"
                >
                  <span
                    aria-hidden="true"
                    className="absolute top-1 bottom-1 rounded-lg bg-primary shadow-sm transition-all duration-300 ease-out pointer-events-none"
                    style={{
                      left: `${tabSliderStyle.left}px`,
                      width: `${tabSliderStyle.width}px`,
                      opacity: tabSliderStyle.opacity,
                    }}
                  />
                  {[
                    {
                      id: "all",
                      label: "All",
                      icon: Users,
                      count: joinedStudents.length,
                      badgeClass: "bg-base-300 text-base-content",
                      textClass: "text-base-content/70 hover:text-base-content",
                    },
                    {
                      id: "focused",
                      label: "Focused",
                      icon: CheckCircle2,
                      count: focusedCount,
                      badgeClass: "bg-emerald-500/20 text-emerald-500",
                      textClass: "text-emerald-500/80 hover:text-emerald-500",
                    },
                    {
                      id: "unfocused",
                      label: "Unfocused",
                      icon: EyeOff,
                      count: unfocusedCount,
                      badgeClass: "bg-amber-500/20 text-amber-500",
                      textClass: "text-amber-500/80 hover:text-amber-500",
                    },
                    {
                      id: "locked",
                      label: "Locked",
                      icon: Lock,
                      count: lockedCount,
                      badgeClass: "bg-error/20 text-error",
                      textClass: "text-error/80 hover:text-error",
                    },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const isActive =
                      tab.id === "all"
                        ? studentFilter === "all" || !studentFilter
                        : studentFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        ref={(el) => {
                          filterTabBtnRefs.current[tab.id] = el;
                        }}
                        onClick={() => setStudentFilter(tab.id)}
                        title={tab.label}
                        className={`relative z-10 px-2.5 min-[440px]:px-2 py-1.5 sm:py-2 rounded-lg font-bold text-[11px] xl:text-xs transition-colors duration-200 flex items-center justify-center min-[440px]:justify-start gap-1.5 min-[440px]:flex-auto cursor-pointer min-w-0 ${isActive
                          ? "text-primary-content"
                          : tab.textClass
                          }`}
                      >
                        <Icon size={13} className="shrink-0" />
                        <span className={`${isActive ? "inline whitespace-nowrap" : "hidden min-[440px]:inline whitespace-nowrap"}`}>
                          {tab.label}
                        </span>
                        <span
                          className={`text-[10px] xl:text-[11px] px-1.5 py-0.5 rounded-full font-extrabold shrink-0 min-[440px]:ml-auto ${isActive
                            ? "bg-black/15 text-primary-content"
                            : tab.badgeClass
                            }`}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Search Bar */}
                <div className="relative mb-3 sm:mb-4">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-base-content/50" size={16} />
                  <input
                    type="text"
                    placeholder="Search by name or roll number..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-base-200 border border-base-300 rounded-lg pl-9 sm:pl-10 pr-4 py-2 sm:py-2.5 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-base-content placeholder:text-base-content/40"
                  />
                </div>

                {/* Mobile Student List (< sm, full width without card wrappers) */}
                <div className="sm:hidden divide-y divide-base-200 border-t border-base-200">
                  {filteredStudents.length > 0 ? filteredStudents.slice((studentPage - 1) * 10, studentPage * 10).map((student, idx) => {
                    const vData = studentViolations[student.roll];
                    const isUnfocused = vData && vData.count > 0;
                    return (
                      <div key={student.roll} className="flex items-center justify-between gap-2 py-2.5">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-bold text-base-content/40">#{(studentPage - 1) * 10 + idx + 1}</span>
                            <span className="font-bold text-sm text-base-content truncate">{student.name}</span>
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-base-content/60 font-mono truncate">
                            <span>{student.roll}</span>
                            {student.batch && <span>• {student.batch}</span>}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 ml-auto xl:ml-0">
                          {vData?.locked ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-error text-white text-[10px] font-bold">
                              <Lock size={9} /> Locked
                            </span>
                          ) : isUnfocused ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-error/10 text-error text-[10px] font-bold border border-error/20">
                              Unfocused
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-base-content/50 text-[10px] font-bold">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Focused
                            </span>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              vData?.locked ? handleUnlockStudent(student.roll) : handleLockStudent(student.roll);
                            }}
                            className={`p-1.5 rounded-sm border cursor-pointer ${vData?.locked ? "text-success bg-success/15 border-success/30" : "text-error bg-error/15 border-error/30"}`}
                            aria-label={vData?.locked ? "Unlock" : "Lock"}
                          >
                            {vData?.locked ? <Unlock size={13} /> : <Lock size={13} />}
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveStudent(student.roll);
                            }}
                            className="p-1.5 text-rose-500 bg-rose-500/15 rounded-sm border border-rose-500/30 cursor-pointer"
                            aria-label="Remove"
                          >
                            <X size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  }) : (
                    <div className="py-8 text-center flex flex-col items-center justify-center gap-1.5 text-base-content/60">
                      <Users className="w-9 h-9 text-primary/70 mb-1" />
                      <p className="font-bold text-sm text-base-content">
                        {joinedStudents.length === 0 ? "No students yet" : "No students match your criteria."}
                      </p>
                      <p className="text-xs text-base-content/60">
                        {joinedStudents.length === 0 ? "Students will appear here once they join the quiz." : "Try adjusting your search or filter."}
                      </p>
                      {joinedStudents.length === 0 && (
                        <button
                          onClick={() => {
                            const firstNames = ["Aarav", "Priya", "Rohan", "Sneha", "Kabir", "Ananya", "Vikram", "Meera", "Arjun", "Diya", "Ishaan", "Kavya", "Aditya", "Nisha", "Siddharth"];
                            const lastNames = ["Sharma", "Verma", "Mehta", "Patel", "Singh", "Gupta", "Joshi", "Nair", "Reddy", "Kapoor"];
                            const demos = Array.from({ length: 45 }, (_, i) => ({
                              name: `${firstNames[i % firstNames.length]} ${lastNames[Math.floor(i / firstNames.length) % lastNames.length]}`,
                              roll: `DEMO-${String(i + 1).padStart(2, "0")}`,
                              batch: i % 2 === 0 ? "CS-A" : "CS-B",
                              score: Math.max(100, 980 - i * 18),
                              correct: Math.max(1, 10 - Math.floor(i / 5)),
                            }));
                            setJoinedStudents(demos.map(({ name, roll, batch }) => ({ name, roll, batch, isFocused: true, violations: 0 })));
                            setStudentScores(Object.fromEntries(demos.map((d) => [d.roll, d.score])));
                            setStudentCorrectCount(Object.fromEntries(demos.map((d) => [d.roll, d.correct])));
                            toast.success("Loaded 45 demo students!");
                          }}
                          className="mt-3 px-3.5 py-1.5 rounded-lg bg-primary/15 hover:bg-primary/25 text-primary border border-primary/30 text-xs font-bold transition-colors"
                        >
                          Load 45 Demo Students
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Desktop/Tablet Table (sm+) */}
                <div className="hidden sm:block flex-1 min-h-[300px] overflow-visible">
                  <div className="min-h-[395px] overflow-x-auto">
                    <table className="w-full table-fixed text-left">
                    <thead className="sticky top-0 z-10 bg-base-100 border-b border-base-200 text-xs font-bold text-base-content/50 uppercase tracking-wider">
                      <tr>
                        <th className="pb-3 pl-2 w-7">#</th>
                        <th className="pb-3 w-[42%]">Name</th>
                        <th className="pb-3 w-[16%]">Roll No.</th>
                        <th className="pb-3 w-[22%] text-center">Status</th>
                        <th className="pb-3 w-20 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-base-200">
                      {filteredStudents.length > 0 ? filteredStudents.slice((studentPage - 1) * 7, studentPage * 7).map((student, idx) => {
                        const vData = studentViolations[student.roll];
                        const isUnfocused = vData && vData.count > 0;
                        return (
                          <tr key={student.roll} className="hover:bg-base-200 transition-colors">
                            <td className="py-1.5 pl-2 align-middle text-base-content/50 font-bold text-xs">{(studentPage - 1) * 7 + idx + 1}</td>
                            <td className="py-1.5 pr-2 align-middle max-w-[200px]" title={`${student.name} (${student.roll})`}>
                              <div className="font-bold text-base-content text-sm leading-tight">
                                <AutoScrollText hoverOnly>{student.name}</AutoScrollText>
                              </div>
                              <div className="text-[10px] text-base-content/50 font-mono truncate leading-tight mt-0.5">
                                {student.batch || "—"}
                              </div>
                            </td>
                            <td className="py-1.5 align-middle text-base-content/60 font-mono text-xs truncate pr-2" title={student.roll}>{student.roll}</td>
                            <td className="py-1.5 align-middle text-center">
                              {vData?.locked ? (
                                <span className="inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded-sm bg-error text-white text-[11px] font-bold shadow-sm">
                                  <Lock size={10} /> Locked
                                </span>
                              ) : isUnfocused ? (
                                <span className="inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded-sm bg-warning/15 text-warning text-[11px] font-bold border border-warning/30">
                                  <span className="w-1.5 h-1.5 rounded-full bg-warning shrink-0" /> Unfocused
                                </span>
                              ) : (
                                <span className="inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded-sm bg-success/15 text-success text-[11px] font-bold border border-success/30">
                                  <span className="w-1.5 h-1.5 rounded-full bg-success shrink-0" /> Focused
                                </span>
                              )}
                            </td>
                            <td className="py-3 text-center">
                              <div className="flex items-center justify-center gap-2">
                                {vData?.locked ? (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleUnlockStudent(student.roll);
                                    }}
                                    className="group/lock relative p-1.5 text-success bg-success/15 hover:bg-success/25 rounded-sm transition-colors border border-success/30 flex items-center justify-center cursor-pointer"
                                    aria-label="Unlock"
                                  >
                                    <Unlock size={14} />
                                    <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 bg-base-100 text-base-content text-xs font-medium rounded-md opacity-0 group-hover/lock:opacity-100 transition-opacity whitespace-nowrap shadow-xl border-2 border-primary z-50">
                                      Unlock
                                    </span>
                                  </button>
                                ) : (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleLockStudent(student.roll);
                                    }}
                                    className="group/lock relative p-1.5 text-error bg-error/15 hover:bg-error/25 rounded-sm transition-colors border border-error/30 flex items-center justify-center cursor-pointer"
                                    aria-label="Lock"
                                  >
                                    <Lock size={14} />
                                    <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 bg-base-100 text-base-content text-xs font-medium rounded-md opacity-0 group-hover/lock:opacity-100 transition-opacity whitespace-nowrap shadow-xl border-2 border-primary z-50">
                                      Lock
                                    </span>
                                  </button>
                                )}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRemoveStudent(student.roll);
                                  }}
                                  className="group/remove relative p-1.5 text-rose-500 bg-rose-500/15 hover:bg-rose-500/25 rounded-sm transition-colors border border-rose-500/30 flex items-center justify-center cursor-pointer"
                                  aria-label="Remove"
                                >
                                  <X size={14} />
                                  <span className="pointer-events-none absolute bottom-full right-0 mb-2 px-2.5 py-1 bg-base-100 text-base-content text-xs font-medium rounded-md opacity-0 group-hover/remove:opacity-100 transition-opacity whitespace-nowrap shadow-xl border-2 border-error z-50">
                                    Remove
                                  </span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      }) : (
                        <tr>
                          <td colSpan="6" className="py-12 text-center">
                            <div className="flex flex-col items-center justify-center gap-2 text-base-content/60">
                              <Users className="w-11 h-11 text-primary/70 mb-1" />
                              <p className="font-bold text-base text-base-content">
                                {joinedStudents.length === 0 ? "No students yet" : "No students match your criteria."}
                              </p>
                              <p className="text-xs text-base-content/60">
                                {joinedStudents.length === 0
                                  ? "Students will appear here once they join the quiz."
                                  : "Try adjusting your search or filter."}
                              </p>
                              {joinedStudents.length === 0 && (
                                <button
                                  onClick={() => {
                                    const firstNames = ["Aarav", "Priya", "Rohan", "Sneha", "Kabir", "Ananya", "Vikram", "Meera", "Arjun", "Diya", "Ishaan", "Kavya", "Aditya", "Nisha", "Siddharth"];
                                    const lastNames = ["Sharma", "Verma", "Mehta", "Patel", "Singh", "Gupta", "Joshi", "Nair", "Reddy", "Kapoor"];
                                    const demos = Array.from({ length: 45 }, (_, i) => ({
                                      name: `${firstNames[i % firstNames.length]} ${lastNames[Math.floor(i / firstNames.length) % lastNames.length]}`,
                                      roll: `DEMO-${String(i + 1).padStart(2, "0")}`,
                                      batch: i % 2 === 0 ? "CS-A" : "CS-B",
                                      score: Math.max(100, 980 - i * 18),
                                      correct: Math.max(1, 10 - Math.floor(i / 5)),
                                    }));
                                    setJoinedStudents(demos.map(({ name, roll, batch }) => ({ name, roll, batch, isFocused: true, violations: 0 })));
                                    setStudentScores(Object.fromEntries(demos.map((d) => [d.roll, d.score])));
                                    setStudentCorrectCount(Object.fromEntries(demos.map((d) => [d.roll, d.correct])));
                                    toast.success("Loaded 45 demo students!");
                                  }}
                                  className="mt-3 px-3.5 py-1.5 rounded-lg bg-primary/15 hover:bg-primary/25 text-primary border border-primary/30 text-xs font-bold transition-colors"
                                >
                                  Load 10 Demo Students
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                    </table>
                  </div>
                </div>
                <div className="pt-3 mt-auto border-t border-base-200 flex items-center justify-between text-xs font-bold text-base-content/70 shrink-0">
                  {(() => {
                    const totalPages = Math.max(1, Math.ceil(filteredStudents.length / 7));
                    const pages = [];
                    if (totalPages <= 5) {
                      for (let i = 1; i <= totalPages; i++) pages.push(i);
                    } else {
                      pages.push(1);
                      if (studentPage > 3) pages.push("...");
                      const start = Math.max(2, studentPage - 1);
                      const end = Math.min(totalPages - 1, studentPage + 1);
                      for (let i = start; i <= end; i++) pages.push(i);
                      if (studentPage < totalPages - 2) pages.push("...");
                      pages.push(totalPages);
                    }
                    return (
                      <div className="flex items-center justify-between gap-2 w-full">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-base-content/60">
                            Page {studentPage} of {totalPages}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-[11px] font-bold">
                            {filteredStudents.length} Students
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setStudentPage((p) => Math.max(1, p - 1))}
                            disabled={studentPage === 1}
                            className="w-7 h-7 rounded-full border border-base-300 flex items-center justify-center hover:bg-base-200 disabled:opacity-40 cursor-pointer"
                            aria-label="Previous page"
                          >
                            <ChevronLeft size={14} />
                          </button>
                          {pages.map((page, i) =>
                            page === "..." ? (
                              <span key={`ellipsis-${i}`} className="px-1 text-base-content/40 select-none">...</span>
                            ) : (
                              <button
                                key={page}
                                type="button"
                                onClick={() => setStudentPage(page)}
                                className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center transition-all cursor-pointer ${
                                  studentPage === page
                                    ? "bg-primary text-primary-content shadow-sm"
                                    : "border border-base-300 text-base-content/70 hover:bg-base-200"
                                }`}
                              >
                                {page}
                              </button>
                            )
                          )}
                          <button
                            type="button"
                            onClick={() => setStudentPage((p) => Math.min(totalPages, p + 1))}
                            disabled={studentPage >= totalPages}
                            className="w-7 h-7 rounded-full border border-base-300 flex items-center justify-center hover:bg-base-200 disabled:opacity-40 cursor-pointer"
                            aria-label="Next page"
                          >
                            <ChevronRight size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

            </div>
          </div>
        )}

      </div>

      {/* ── QR Modal ────────────────────────────────────────────── */}
      {showQR && (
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
                  onClick={() => setShowQR(false)}
                  className="absolute top-3 right-3 sm:top-3.5 sm:right-3.5 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-base-200/90 hover:bg-base-300 border border-base-300 text-base-content/70 hover:text-base-content flex items-center justify-center transition-colors cursor-pointer"
                  aria-label="Close QR modal"
                >
                  <X size={15} />
                </button>

                {/* Icon + Title inside on the left */}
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
                    {/* Scanner Corner Brackets */}
                    <span className="pointer-events-none absolute top-0 left-0 w-4 h-4 sm:w-5 sm:h-5 border-t-[3px] border-l-[3px] border-primary rounded-tl-md" />
                    <span className="pointer-events-none absolute top-0 right-0 w-4 h-4 sm:w-5 sm:h-5 border-t-[3px] border-r-[3px] border-primary rounded-tr-md" />
                    <span className="pointer-events-none absolute bottom-0 left-0 w-4 h-4 sm:w-5 sm:h-5 border-b-[3px] border-l-[3px] border-primary rounded-bl-md" />
                    <span className="pointer-events-none absolute bottom-0 right-0 w-4 h-4 sm:w-5 sm:h-5 border-b-[3px] border-r-[3px] border-primary rounded-br-md" />

                    <div className="bg-white p-2.5 sm:p-3 lg:p-3.5 rounded-md shadow-lg border border-base-200 w-[184px] h-[184px] min-[400px]:w-[204px] min-[400px]:h-[204px] sm:w-[228px] sm:h-[228px] lg:w-[280px] lg:h-[280px] flex items-center justify-center">
                      {/* Kept QR container white to ensure high contrast scanning in all themes */}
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
      )}

      {/* ── Confirm Modal ─────────────────────────────────────────── */}
      {confirmModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-base-300/40 backdrop-blur-sm p-4">
          <div className="bg-base-100 rounded-2xl shadow-2xl max-w-md w-full border border-base-200 animate-in zoom-in-95 duration-200">
            <div className="p-6">
              <div className="flex items-start justify-between pb-3 mb-4 border-b border-base-300">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5 text-amber-500" />
                  </div>
                  <h3 className="text-lg font-bold text-base-content">{confirmModal.title}</h3>
                </div>
                <button
                  onClick={() => { setConfirmModal(null); confirmModal.onConfirm(false); }}
                  className="text-base-content/40 hover:text-base-content/70 p-1.5 rounded-lg hover:bg-base-200 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
              <p className="text-base-content/60 text-sm leading-relaxed mb-6">{confirmModal.message}</p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => { setConfirmModal(null); confirmModal.onConfirm(false); }}
                  className="px-4 py-2.5 rounded-lg border border-base-200 text-base-content/70 hover:bg-base-200 transition-colors font-bold text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={() => confirmModal.onConfirm(true)}
                  className={`px-6 py-2.5 rounded-lg font-bold text-sm transition-all shadow-sm ${confirmModal.confirmClass}`}
                >
                  {confirmModal.confirmLabel}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClassroomTeacher;
