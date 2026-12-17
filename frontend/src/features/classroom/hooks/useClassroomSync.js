import { useEffect, useRef, useState, useCallback } from "react";
import { io } from "socket.io-client";

export const useClassroomSync = (
  sessionCode,
  role = "projector",
  onReceiveEvent = null,
  // NEW optional callbacks
  {
    onWildcardRequest = null,    // teacher: receives wildcard request
    onViolationUpdate = null,    // teacher: receives student violation update
    onSummaryReleased = null,    // student: summary released
    onLeaderboardReleased = null, // student: leaderboard released
    onWildcardApproved = null,   // student: wildcard approved + snapshot
    onWildcardRejected = null,   // student: wildcard rejected
    onRecoverStudents = null,    // teacher: recover active students map
    onRecoverSession = null,     // teacher: recover session snapshot from server
    onWildcardStatusUpdate = null, // wildcard status toggle
  } = {}
) => {
  const socketRef = useRef(null);
  const [socketInstance, setSocketInstance] = useState(null);
  const tokenRef = useRef(null);
  const [projectorState, setProjectorState] = useState(null);

  // Keep latest callbacks in a ref to avoid stale closures in socket listeners
  const callbacksRef = useRef({
    onReceiveEvent,
    onWildcardRequest,
    onViolationUpdate,
    onSummaryReleased,
    onLeaderboardReleased,
    onWildcardApproved,
    onWildcardRejected,
    onRecoverStudents,
    onRecoverSession,
    onWildcardStatusUpdate,
  });

  useEffect(() => {
    callbacksRef.current = {
      onReceiveEvent,
      onWildcardRequest,
      onViolationUpdate,
      onSummaryReleased,
      onLeaderboardReleased,
      onWildcardApproved,
      onWildcardRejected,
      onRecoverStudents,
      onRecoverSession,
      onWildcardStatusUpdate,
    };
  });

  useEffect(() => {
    if (!sessionCode) return;

    const serverHostname =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1"
        ? typeof __LOCAL_IP__ !== "undefined"
          ? __LOCAL_IP__
          : window.location.hostname
        : window.location.hostname;

    const serverUrl =
      import.meta.env.VITE_SOCKET_URL ||
      (import.meta.env.DEV
        ? `${window.location.protocol}//${serverHostname}:5000`
        : "https://subbhiquiz.onrender.com");

    const initialToken =
      role === "student"
        ? localStorage.getItem(`student_token_${sessionCode}`)
        : localStorage.getItem("quiz_token");
    tokenRef.current = initialToken;

    const socket = io(serverUrl, {
      transports: ["websocket", "polling"],
      forceNew: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 300,
      reconnectionDelayMax: 2000,
      timeout: 8000,
      auth: { token: initialToken },
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setSocketInstance(socket);
      const activeToken = tokenRef.current;
      if (activeToken) {
        socket.emit("join_session", { sessionCode, token: activeToken });
      }
      // Teacher registers to receive targeted events
      if (role === "teacher") {
        socket.emit("teacher_register", { sessionCode });
      }
    });
    
    // NEW: App Version Check to forcefully reload stale clients
    socket.on("app_version", (serverVersion) => {
      const clientVersion = import.meta.env.VITE_APP_VERSION || "1.0.0";
      if (serverVersion && serverVersion !== clientVersion) {
        console.log("New version detected! Reloading...");
        // Clear cached session data to avoid stale bugs
        if (sessionCode) {
           localStorage.removeItem(`student_session_${sessionCode}`);
           localStorage.removeItem(`student_token_${sessionCode}`);
           localStorage.removeItem(`leaderboard_${sessionCode}`);
        }
        setTimeout(() => window.location.reload(true), 2000);
      }
    });

    socket.on("state_update", (state) => {
      if (role !== "teacher") {
        setProjectorState(state);
      }
    });

    socket.on("student_event", (event) => {
      if (callbacksRef.current.onReceiveEvent) {
        callbacksRef.current.onReceiveEvent(event);
      }
    });

    // ── Teacher listeners ──────────────────────────────────────
    if (role === "teacher") {
      socket.on("teacher_wildcard_request", (data) => {
        if (callbacksRef.current.onWildcardRequest) callbacksRef.current.onWildcardRequest(data);
      });

      socket.on("student_violation_update", (data) => {
        if (callbacksRef.current.onViolationUpdate) callbacksRef.current.onViolationUpdate(data);
      });
      
      socket.on("teacher_recover_students", (data) => {
        if (callbacksRef.current.onRecoverStudents) callbacksRef.current.onRecoverStudents(data);
      });

      socket.on("teacher_recover_session", (data) => {
        if (callbacksRef.current.onRecoverSession) callbacksRef.current.onRecoverSession(data);
      });
    }

    // ── Global room listeners (both teacher and students) ───────────
    socket.on("wildcard_status_update", ({ enabled }) => {
      setProjectorState((prev) => prev ? { ...prev, wildcardEnabled: !!enabled } : { wildcardEnabled: !!enabled });
      if (callbacksRef.current.onWildcardStatusUpdate) callbacksRef.current.onWildcardStatusUpdate(enabled);
    });

    // ── Student listeners ──────────────────────────────────────
    if (role === "student") {
      socket.on("SUMMARY_RELEASED", (data) => {
        if (callbacksRef.current.onSummaryReleased) callbacksRef.current.onSummaryReleased(data);
      });

      socket.on("CARDS_RELEASED", (data) => {
        if (callbacksRef.current.onCardsReleased) callbacksRef.current.onCardsReleased(data);
      });

      socket.on("LEADERBOARD_RELEASED", (data) => {
        if (callbacksRef.current.onLeaderboardReleased) callbacksRef.current.onLeaderboardReleased(data);
      });

      socket.on("student_wildcard_approved", (data) => {
        if (callbacksRef.current.onWildcardApproved) callbacksRef.current.onWildcardApproved(data);
      });

      socket.on("student_wildcard_rejected", (data) => {
        if (callbacksRef.current.onWildcardRejected) callbacksRef.current.onWildcardRejected(data);
      });

      socket.on("student_violation_update", (data) => {
        if (callbacksRef.current.onViolationUpdate) callbacksRef.current.onViolationUpdate(data);
      });

      socket.on("violation_recorded", (data) => {
        // Student can track server-confirmed violation count if needed
        socketRef.current._lastViolationData = data;
      });
    }

    return () => {
      setSocketInstance(null);
      socket.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionCode, role]);

  // ── Teacher methods ────────────────────────────────────────────

  /** Teacher broadcasts full state to room */
  const broadcastState = useCallback(
    (newState) => {
      if (role === "teacher" && socketRef.current?.connected) {
        socketRef.current.emit("broadcast_state", {
          sessionCode,
          state: newState,
        });
      }
    },
    [role, sessionCode]
  );

  /** Teacher/student sends generic student event */
  const broadcastEvent = useCallback(
    (type, payload) => {
      if (socketRef.current) {
        socketRef.current.emit("student_event", {
          sessionCode,
          event: { type, payload },
        });
      }
    },
    [sessionCode]
  );

  /** Teacher releases leaderboard (existing) */
  const releaseResults = useCallback(
    (payload) => {
      if (role === "teacher" && socketRef.current?.connected) {
        socketRef.current.emit("release_results", {
          sessionCode,
          ...payload,
        });
      }
    },
    [role, sessionCode]
  );

  /** Teacher saves current quiz snapshot so wildcard students can join */
  const saveStateSnapshot = useCallback(
    (snapshot) => {
      if (role === "teacher" && socketRef.current?.connected) {
        socketRef.current.emit("teacher_state_snapshot", {
          sessionCode,
          snapshot,
        });
      }
    },
    [role, sessionCode]
  );

  /** Teacher toggles wildcard entry */
  const setWildcardEnabled = useCallback(
    (enabled) => {
      if (role === "teacher" && socketRef.current?.connected) {
        socketRef.current.emit("teacher_set_wildcard", { sessionCode, enabled });
      }
    },
    [role, sessionCode]
  );

  /** Teacher approves a wildcard request */
  const approveWildcard = useCallback(
    (roll) => {
      if (role === "teacher" && socketRef.current?.connected) {
        socketRef.current.emit("teacher_approve_wildcard", { sessionCode, roll });
      }
    },
    [role, sessionCode]
  );

  /** Teacher rejects a wildcard request */
  const rejectWildcard = useCallback(
    (roll) => {
      if (role === "teacher" && socketRef.current?.connected) {
        socketRef.current.emit("teacher_reject_wildcard", { sessionCode, roll });
      }
    },
    [role, sessionCode]
  );

  /** Teacher forcefully locks a student */
  const lockStudent = useCallback(
    (roll) => {
      if (role === "teacher" && socketRef.current?.connected) {
        socketRef.current.emit("teacher_lock_student", { sessionCode, roll });
      }
    },
    [role, sessionCode]
  );

  /** Teacher forcefully unlocks a student */
  const unlockStudent = useCallback(
    (roll) => {
      if (role === "teacher" && socketRef.current?.connected) {
        socketRef.current.emit("teacher_unlock_student", { sessionCode, roll });
      }
    },
    [role, sessionCode]
  );

  /** Teacher releases the answer summary */
  const releaseSummary = useCallback(
    () => {
      if (role === "teacher" && socketRef.current?.connected) {
        socketRef.current.emit("release_summary", { sessionCode });
      }
    },
    [role, sessionCode]
  );

  /** Teacher releases achievement cards */
  const releaseCards = useCallback(
    () => {
      if (role === "teacher" && socketRef.current?.connected) {
        socketRef.current.emit("release_cards", { sessionCode });
      }
    },
    [role, sessionCode]
  );

  // ── Student methods ────────────────────────────────────────────

  /** Student reports an integrity/focus violation to the server */
  const reportViolation = useCallback(
    (eventType, questionIndex = null, metadata = {}) => {
      if (socketRef.current?.connected) {
        const roll = (() => {
          try {
            const saved = localStorage.getItem(`student_session_${sessionCode}`);
            return saved ? JSON.parse(saved).roll : null;
          } catch {
            return null;
          }
        })();
        if (!roll) return;
        socketRef.current.emit("student_focus_violation", {
          sessionCode,
          roll,
          eventType,
          questionIndex,
          metadata,
        });
      }
    },
    [sessionCode]
  );

  /** Student requests a lifeline (server-authoritative) */
  const requestLifeline = useCallback(
    (questionId, questionIndex) => {
      return new Promise((resolve) => {
        if (!socketRef.current?.connected) {
          resolve({ success: false, reason: "Not connected." });
          return;
        }
        const roll = (() => {
          try {
            const saved = localStorage.getItem(`student_session_${sessionCode}`);
            return saved ? JSON.parse(saved).roll : null;
          } catch {
            return null;
          }
        })();
        if (!roll) {
          resolve({ success: false, reason: "Student not identified." });
          return;
        }
        socketRef.current.emit(
          "lifeline_request",
          { sessionCode, roll, questionId, questionIndex },
          (response) => resolve(response)
        );
      });
    },
    [sessionCode]
  );

  /** Student checks current lifeline count (for reconnect restoration) */
  const checkLifelines = useCallback(
    (roll) => {
      return new Promise((resolve) => {
        if (!socketRef.current?.connected) {
          resolve({ remaining: 2 });
          return;
        }
        socketRef.current.emit("check_lifelines", { sessionCode, roll }, resolve);
      });
    },
    [sessionCode]
  );

  /** Student requests wildcard entry */
  const requestWildcard = useCallback(
    (name, roll, batch) => {
      if (socketRef.current) {
        socketRef.current.emit("wildcard_request", { sessionCode, name, roll, batch });
      }
    },
    [sessionCode]
  );

  /** Student checks if summary is released and fetches their data */
  const checkSummary = useCallback(
    (roll) => {
      return new Promise((resolve) => {
        if (!socketRef.current?.connected) {
          resolve({ success: false, summaryReleased: false });
          return;
        }
        socketRef.current.emit("check_summary", { sessionCode, roll }, resolve);
      });
    },
    [sessionCode]
  );

  /** Student checks their current locked/rejected status on reconnect */
  const checkStudentStatus = useCallback(
    (roll) => {
      return new Promise((resolve) => {
        if (!socketRef.current?.connected) {
          resolve({ success: false });
          return;
        }
        socketRef.current.emit("check_student_status", { sessionCode, roll }, resolve);
      });
    },
    [sessionCode]
  );

  const reauthenticateAndJoin = useCallback(
    (token) => {
      tokenRef.current = token;
      if (socketRef.current) {
        socketRef.current.auth = { token };
        if (socketRef.current.connected) {
          socketRef.current.emit("join_session", { sessionCode, token });
        }
      }
    },
    [sessionCode]
  );

  return {
    projectorState,
    broadcastState,
    broadcastEvent,
    releaseResults,
    saveStateSnapshot,
    setWildcardEnabled,
    approveWildcard,
    rejectWildcard,
    lockStudent,
    unlockStudent,
    releaseSummary,
    releaseCards,
    reportViolation,
    requestLifeline,
    checkLifelines,
    requestWildcard,
    checkSummary,
    checkStudentStatus,
    reauthenticateAndJoin,
    socket: socketInstance || socketRef.current,
  };
};
