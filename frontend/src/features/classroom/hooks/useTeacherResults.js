import { useCallback, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import { api } from "../../../services/api";

/**
 * Encapsulates quiz completion and result/summary release workflows for the teacher.
 */
export function useTeacherResults({
  sessionCode,
  currentQuiz,
  questions,
  currentQuestionIndex,
  isAnswerRevealed,
  revealAnswer,
  timeRemaining,
  joinedStudents,
  studentScores,
  studentCorrectCount,
  cumulativeStudentAnswers,
  endedAtQuestionCount,
  setEndedAtQuestionCount,
  quizCompleted,
  setQuizCompleted,
  setIsTimerPaused,
  setResultsReleased,
  setSummaryReleased,
  releaseResults,
  releaseSummary,
  showConfirm,
  setConfirmModal,
}) {
  const hasSavedResultRef = useRef(false);
  const isSavingResultRef = useRef(false);

  const saveSessionResult = useCallback(async () => {
    const storageKey = sessionCode ? `saved_quiz_result_${sessionCode}` : null;
    if (
      hasSavedResultRef.current ||
      isSavingResultRef.current ||
      (storageKey && sessionStorage.getItem(storageKey) === "1")
    ) {
      return;
    }

    isSavingResultRef.current = true;
    try {
      const effectiveTotalQuestions = endedAtQuestionCount ?? questions.length;
      const formattedQuestions = questions.slice(0, effectiveTotalQuestions).map((q) => ({
        id: q.id,
        question: q.question,
        options: q.options,
        correctAnswer: q.correctAnswer ?? q.correctOption,
        explanation: q.explanation,
      }));

      let totalCorrect = 0;
      let totalMax = 0;
      const sorted = [...joinedStudents].sort((a, b) => {
        const diff = (studentScores[b.roll] || 0) - (studentScores[a.roll] || 0);
        if (diff !== 0) return diff;
        return (a.timestamp || 0) - (b.timestamp || 0);
      });

      let currentRank = 1;
      const participants = sorted.map((student, idx) => {
        const pScore = studentScores[student.roll] || 0;
        const pCorrect = studentCorrectCount[student.roll] || 0;
        totalCorrect += pCorrect;
        totalMax += effectiveTotalQuestions;
        if (idx > 0 && pScore < (studentScores[sorted[idx - 1].roll] || 0)) {
          currentRank = idx + 1;
        }
        return {
          name: student.name,
          roll: student.roll,
          score: pScore,
          correctCount: pCorrect,
          answers: cumulativeStudentAnswers[student.roll] || {},
          rank: currentRank,
        };
      });

      const avgScore = participants.length
        ? participants.reduce((a, b) => a + b.score, 0) / participants.length
        : 0;
      const avgAccuracy = totalMax > 0 ? (totalCorrect / totalMax) * 100 : 0;

      await api.submitQuizResult({
        category: currentQuiz?.category || sessionCode,
        difficulty: currentQuiz?.difficulty || "mixed",
        score: avgScore,
        totalQuestions: effectiveTotalQuestions,
        topic: currentQuiz?.category || sessionCode,
        accuracy: avgAccuracy,
        timeTaken: Math.max(0, (currentQuiz?.timeLimit || 0) - timeRemaining),
        questions: formattedQuestions,
        participants,
      });

      hasSavedResultRef.current = true;
      if (storageKey) {
        sessionStorage.setItem(storageKey, "1");
      }
      toast.success("Quiz results saved to history & leaderboard!");
    } catch (e) {
      console.error("Failed to save classroom session", e);
    } finally {
      isSavingResultRef.current = false;
    }
  }, [
    sessionCode,
    endedAtQuestionCount,
    questions,
    joinedStudents,
    studentScores,
    studentCorrectCount,
    cumulativeStudentAnswers,
    currentQuiz,
    timeRemaining,
  ]);

  useEffect(() => {
    if (quizCompleted) {
      saveSessionResult();
    }
  }, [quizCompleted, saveSessionResult]);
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
    await saveSessionResult();
  };

  const handleReleaseSummary = async () => {
    const ok = await showConfirm({
      title: "Release Answer Summary",
      message:
        "Students will be able to see their answers, correct answers, and explanations for each question.",
      confirmLabel: "Release Summary",
      confirmClass: "bg-amber-500 hover:bg-amber-600 text-white",
    });
    setConfirmModal(null);
    if (!ok) return;

    setSummaryReleased(true);
    releaseSummary();
    toast.success("📖 Answer summary released to students!");
  };

  return {
    handleEndQuiz,
    handleReleaseResults,
    handleReleaseSummary,
    saveSessionResult,
  };
}
