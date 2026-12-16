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
  setQuizCompleted,
  setIsTimerPaused,
  setResultsReleased,
  setSummaryReleased,
  releaseResults,
  releaseSummary,
  showConfirm,
  setConfirmModal,
}) {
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

    try {
      let totalCorrect = 0;
      let totalMax = 0;
      const participants = joinedStudents.map((student) => {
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
          rank: 1,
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
        timeTaken: (currentQuiz?.timeLimit || 0) - timeRemaining,
        questions: resultPayload.questions,
        participants,
      });
      toast.success("Quiz results saved to history!");
    } catch (e) {
      console.error("Failed to save classroom session", e);
    }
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
  };
}
