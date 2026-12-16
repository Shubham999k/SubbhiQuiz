import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useClassroomSync } from "../../classroom/hooks/useClassroomSync";
import { api } from "../../../services/api";

/**
 * Manages student classroom join form state, session validation,
 * wildcard entry requests, and waiting-for-teacher navigation.
 */
export function useStudentJoin() {
  const [searchParams] = useSearchParams();
  const rawSession = searchParams.get("session");
  const sessionCode = rawSession ? rawSession.trim().replace(/[^a-zA-Z0-9_-]/g, "") : "";
  const joinVia = searchParams.get("via");
  const navigate = useNavigate();

  const [name, setName] = useState(() => {
    try {
      const saved = localStorage.getItem(`student_session_${sessionCode}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.name) return parsed.name;
      }
    } catch {
      // ignore invalid saved session
    }
    return "";
  });

  const [roll, setRoll] = useState(() => {
    try {
      const saved = localStorage.getItem(`student_session_${sessionCode}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.roll) return parsed.roll;
      }
    } catch {
      // ignore invalid saved session
    }
    return "";
  });

  const [batch, setBatch] = useState("");
  const [error, setError] = useState("");
  const [isWaitingForTeacher, setIsWaitingForTeacher] = useState(false);

  const [wildcardMode, setWildcardMode] = useState(false);
  const [wildcardPending, setWildcardPending] = useState(false);
  const [wildcardRejected, setWildcardRejected] = useState(false);
  const [wildcardRejectedReason, setWildcardRejectedReason] = useState("");

  const handleWildcardApproved = () => {
    localStorage.setItem(
      `student_session_${sessionCode}`,
      JSON.stringify({ name: name.trim(), roll: roll.trim(), batch: batch.trim() })
    );
    navigate(`/student/active?session=${encodeURIComponent(sessionCode)}`);
  };

  const handleWildcardRejected = (data) => {
    setWildcardPending(false);
    setWildcardRejected(true);
    setWildcardRejectedReason(data?.reason || "Your request was rejected.");
  };

  const {
    projectorState,
    broadcastEvent,
    requestWildcard,
    checkStudentStatus,
    reauthenticateAndJoin,
  } = useClassroomSync(sessionCode, "student", null, {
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
  });

  useEffect(() => {
    if (roll && checkStudentStatus) {
      checkStudentStatus(roll).then((res) => {
        if (res?.success && res.rejected) {
          handleWildcardRejected({
            reason: "Your wildcard request was previously rejected by the teacher.",
          });
        }
      });
    }
  }, [roll, checkStudentStatus]);

  useEffect(() => {
    if (!projectorState) return;

    if (projectorState.quizStarted && !projectorState.quizCompleted) {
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
          navigate(`/student/active?session=${encodeURIComponent(sessionCode)}`);
        }
      }
    }
  }, [
    projectorState,
    isWaitingForTeacher,
    isApprovedStudent,
    name,
    roll,
    batch,
    sessionCode,
    navigate,
    broadcastEvent,
  ]);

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

  return {
    sessionCode,
    joinVia,
    navigate,
    name,
    setName,
    roll,
    setRoll,
    batch,
    setBatch,
    error,
    isWaitingForTeacher,
    isPendingApproval,
    wildcardMode,
    wildcardPending,
    wildcardRejected,
    wildcardRejectedReason,
    projectorState,
    handleJoin,
    handleWildcardRequest,
  };
}
