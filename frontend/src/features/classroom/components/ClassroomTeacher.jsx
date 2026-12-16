import React, { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useTeacherSession } from "../hooks/useTeacherSession";
import { useTeacherActions } from "../hooks/useTeacherActions";
import { useTeacherResults } from "../hooks/useTeacherResults";
import TeacherConfirmModal from "./TeacherConfirmModal";
import QuizCompletedView from "./QuizCompletedView";
import LiveStudentsPanel from "./LiveStudentsPanel";
import TeacherLobbyCard from "./TeacherLobbyCard";
import TeacherQRModal from "./TeacherQRModal";
import TeacherControlsBar from "./TeacherControlsBar";
import ActiveQuestionCard from "./ActiveQuestionCard";
import {
  WildcardRequestsModal,
  JoinRequestsModal,
  RemovedStudentsModal,
  LockedStudentsModal,
  ViewAllStudentsModal,
} from "./TeacherModals";

const ClassroomTeacher = () => {
  const { quizId } = useParams();
  const [searchParams] = useSearchParams();
  const sessionCode = searchParams.get("session") || quizId.toUpperCase();
  const navigate = useNavigate();

  // ── Local modal / UI state ───────────────────────────────────────
  const [confirmModal, setConfirmModal] = useState(null);
  const [showQR, setShowQR] = useState(false);
  const [showWildcardPanel, setShowWildcardPanel] = useState(false);
  const [showPendingPanel, setShowPendingPanel] = useState(false);
  const [showRemovedPanel, setShowRemovedPanel] = useState(false);
  const [showLockedPanel, setShowLockedPanel] = useState(false);
  const [showViewAllModal, setShowViewAllModal] = useState(false);

  const showConfirm = (opts) =>
    new Promise((resolve) => {
      setConfirmModal({ ...opts, onConfirm: resolve });
    });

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
  }, [
    showWildcardPanel,
    showPendingPanel,
    showRemovedPanel,
    showLockedPanel,
    showViewAllModal,
    showQR,
    confirmModal,
  ]);

  // ── Session, socket, timer & question state ──────────────────────
  const session = useTeacherSession({ sessionCode, quizId, navigate, showQR });

  const {
    handleToggleWildcard,
    handleApproveWildcard,
    handleApproveAllWildcard,
    handleRejectWildcard,
    handleRejectAllWildcard,
    handleLockStudent,
    handleUnlockStudent,
    handleUnlockAllStudents,
    handleRemoveStudent,
    handleRestoreRemoved,
    handleRestoreAllRemoved,
    handleApprovePending,
    handleRejectPending,
    handleApproveAllPending,
    handleRejectAllPending,
  } = useTeacherActions({
    wildcardEnabled: session.wildcardEnabled,
    setWildcardEnabledState: session.setWildcardEnabledState,
    setWildcardEnabled: session.setWildcardEnabled,
    wildcardRequests: session.wildcardRequests,
    setWildcardRequests: session.setWildcardRequests,
    setShowWildcardPanel,
    pendingRequests: session.pendingRequests,
    setPendingRequests: session.setPendingRequests,
    setShowPendingPanel,
    joinedStudents: session.joinedStudents,
    setJoinedStudents: session.setJoinedStudents,
    removedStudents: session.removedStudents,
    setRemovedStudents: session.setRemovedStudents,
    setShowRemovedPanel,
    studentViolations: session.studentViolations,
    setStudentViolations: session.setStudentViolations,
    setShowLockedPanel,
    approveWildcard: session.approveWildcard,
    rejectWildcard: session.rejectWildcard,
    lockStudent: session.lockStudent,
    unlockStudent: session.unlockStudent,
  });

  const { handleEndQuiz, handleReleaseResults, handleReleaseSummary } = useTeacherResults({
    sessionCode,
    currentQuiz: session.currentQuiz,
    questions: session.questions,
    currentQuestionIndex: session.currentQuestionIndex,
    isAnswerRevealed: session.isAnswerRevealed,
    revealAnswer: session.revealAnswer,
    timeRemaining: session.timeRemaining,
    joinedStudents: session.joinedStudents,
    studentScores: session.studentScores,
    studentCorrectCount: session.studentCorrectCount,
    cumulativeStudentAnswers: session.cumulativeStudentAnswers,
    endedAtQuestionCount: session.endedAtQuestionCount,
    setEndedAtQuestionCount: session.setEndedAtQuestionCount,
    setQuizCompleted: session.setQuizCompleted,
    setIsTimerPaused: session.setIsTimerPaused,
    setResultsReleased: session.setResultsReleased,
    setSummaryReleased: session.setSummaryReleased,
    releaseResults: session.releaseResults,
    releaseSummary: session.releaseSummary,
    showConfirm,
    setConfirmModal,
  });

  return (
    <div className="flex flex-col font-sans min-h-[calc(100vh-6.25rem)] pb-2">
      <div className="flex flex-col flex-1 min-h-0">
        <WildcardRequestsModal
          isOpen={showWildcardPanel}
          onClose={() => setShowWildcardPanel(false)}
          wildcardRequests={session.wildcardRequests}
          onApproveAll={handleApproveAllWildcard}
          onRejectAll={handleRejectAllWildcard}
          onApprove={handleApproveWildcard}
          onReject={handleRejectWildcard}
        />

        <JoinRequestsModal
          isOpen={showPendingPanel}
          onClose={() => setShowPendingPanel(false)}
          pendingRequests={session.pendingRequests}
          onApproveAll={handleApproveAllPending}
          onRejectAll={handleRejectAllPending}
          onApprove={handleApprovePending}
          onReject={handleRejectPending}
        />

        <RemovedStudentsModal
          isOpen={showRemovedPanel}
          onClose={() => setShowRemovedPanel(false)}
          removedStudents={session.removedStudents}
          onRestoreAll={handleRestoreAllRemoved}
          onRestore={handleRestoreRemoved}
        />

        <LockedStudentsModal
          isOpen={showLockedPanel}
          onClose={() => setShowLockedPanel(false)}
          joinedStudents={session.joinedStudents}
          studentViolations={session.studentViolations}
          lockedCount={session.lockedCount}
          onUnlockAll={handleUnlockAllStudents}
          onUnlock={handleUnlockStudent}
        />

        <ViewAllStudentsModal
          isOpen={showViewAllModal}
          onClose={() => setShowViewAllModal(false)}
          joinedStudents={session.joinedStudents}
          studentViolations={session.studentViolations}
          studentScores={session.studentScores}
          studentCorrectCount={session.studentCorrectCount}
          focusedCount={session.focusedCount}
          unfocusedCount={session.unfocusedCount}
          lockedCount={session.lockedCount}
          onLockStudent={handleLockStudent}
          onUnlockStudent={handleUnlockStudent}
          onRemoveStudent={handleRemoveStudent}
        />

        <TeacherControlsBar
          quizStarted={session.quizStarted}
          quizCompleted={session.quizCompleted}
          joinMode={session.joinMode}
          setJoinMode={session.setJoinMode}
          wildcardEnabled={session.wildcardEnabled}
          onToggleWildcard={handleToggleWildcard}
          autoNext={session.autoNext}
          setAutoNext={session.setAutoNext}
          showQR={showQR}
          onToggleQR={() => {
            setShowQR((prev) => {
              const next = !prev;
              if (next) session.setQrShownOnce(true);
              return next;
            });
          }}
          qrShownOnce={session.qrShownOnce}
          joinedCount={session.joinedStudents.length}
          pendingCount={session.pendingCount}
          wildcardCount={session.wildcardRequests.length}
          removedCount={session.removedCount}
          lockedCount={session.lockedCount}
          isSubmitting={false}
          onTogglePendingPanel={() => setShowPendingPanel((p) => !p)}
          onToggleWildcardPanel={() => setShowWildcardPanel((p) => !p)}
          onToggleRemovedPanel={() => setShowRemovedPanel((p) => !p)}
          onToggleLockedPanel={() => setShowLockedPanel((p) => !p)}
          onStartQuiz={() => {
            if (!session.qrShownOnce) {
              toast.error("Please show the QR Code first so students can join!");
              return;
            }
            session.setQuizStarted(true);
            setShowQR(false);
            session.setIsTimerPaused(false);
          }}
          onEndQuiz={handleEndQuiz}
        />

        {session.quizCompleted ? (
          <QuizCompletedView
            joinedStudents={session.joinedStudents}
            studentScores={session.studentScores}
            studentCorrectCount={session.studentCorrectCount}
            studentViolations={session.studentViolations}
            endedAtQuestionCount={session.endedAtQuestionCount}
            questions={session.questions}
            cumulativeStudentAnswers={session.cumulativeStudentAnswers}
            currentQuiz={session.currentQuiz}
            sessionCode={sessionCode}
            resultsReleased={session.resultsReleased}
            setResultsReleased={session.setResultsReleased}
            summaryReleased={session.summaryReleased}
            setSummaryReleased={session.setSummaryReleased}
            cardsReleased={session.cardsReleased}
            setCardsReleased={session.setCardsReleased}
            releaseResults={session.releaseResults}
            releaseSummary={session.releaseSummary}
            releaseCards={session.releaseCards}
            handleReleaseResults={handleReleaseResults}
            handleReleaseSummary={handleReleaseSummary}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0 items-stretch">
            <div className="lg:col-span-7 flex flex-col gap-4 min-h-0 h-full">
              {!session.quizStarted ? (
                <TeacherLobbyCard
                  sessionCode={sessionCode}
                  joinUrl={session.joinUrl}
                  currentQuiz={session.currentQuiz}
                  questionsCount={session.questions?.length || 0}
                  qrShownOnce={session.qrShownOnce}
                  joinedStudentsCount={session.joinedStudents.length}
                  onOpenQR={() => {
                    setShowQR(true);
                    session.setQrShownOnce(true);
                  }}
                />
              ) : (
                <ActiveQuestionCard
                  currentQuestionIndex={session.currentQuestionIndex}
                  totalQuestions={session.questions?.length || 0}
                  category={session.currentQuiz?.category}
                  timeRemaining={session.timeRemaining}
                  isTimerPaused={session.isTimerPaused}
                  onToggleTimerPause={() => {
                    if (session.timeRemaining <= 0) {
                      session.setTimeRemaining(
                        session.currentQuiz?.timerType === "per-question"
                          ? session.currentQuiz?.timePerQuestion || 30
                          : session.currentQuiz?.timeLimit || 60
                      );
                    }
                    session.setIsTimerPaused(!session.isTimerPaused);
                  }}
                  onPrev={session.handlePrev}
                  onNext={session.handleNext}
                  isLastQuestion={session.isLastQuestion}
                  currentQuestion={session.currentQuestion}
                  isAnswerRevealed={session.isAnswerRevealed}
                  classResponses={session.classResponses}
                  onRevealAnswer={session.revealAnswer}
                />
              )}
            </div>

            <LiveStudentsPanel
              joinedStudents={session.joinedStudents}
              studentViolations={session.studentViolations}
              focusedCount={session.focusedCount}
              unfocusedCount={session.unfocusedCount}
              lockedCount={session.lockedCount}
              quizStarted={session.quizStarted}
              quizCompleted={session.quizCompleted}
              onOpenViewAll={() => setShowViewAllModal(true)}
              onLockStudent={handleLockStudent}
              onUnlockStudent={handleUnlockStudent}
              onRemoveStudent={handleRemoveStudent}
              setJoinedStudents={session.setJoinedStudents}
              setStudentScores={session.setStudentScores}
              setStudentCorrectCount={session.setStudentCorrectCount}
            />
          </div>
        )}
      </div>

      <TeacherQRModal
        isOpen={showQR}
        onClose={() => setShowQR(false)}
        sessionCode={sessionCode}
        joinUrl={session.joinUrl}
      />

      <TeacherConfirmModal confirmModal={confirmModal} onClose={() => setConfirmModal(null)} />
    </div>
  );
};

export default ClassroomTeacher;
