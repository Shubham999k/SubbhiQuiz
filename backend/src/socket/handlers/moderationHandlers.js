import { ensureSession, ensureIntegrity, ensureLifelines } from "../sessionStore.js";

/**
 * Registers wildcard entry, student lock/unlock, and focus-violation handlers.
 */
export function registerModerationHandlers(io, socket) {
  socket.on("teacher_set_wildcard", ({ sessionCode, enabled }) => {
    if (socket.user?.role !== "teacher") return;
    if (!sessionCode) return;
    const session = ensureSession(sessionCode);
    session.wildcardEnabled = !!enabled;
    if (session.latestState) {
      session.latestState.wildcardEnabled = session.wildcardEnabled;
    }
    io.to(sessionCode).emit("wildcard_status_update", { enabled: session.wildcardEnabled });
    if (session.latestState) {
      io.to(sessionCode).emit("state_update", session.latestState);
    }
    console.log(`Wildcard entry ${enabled ? "enabled" : "disabled"} for session ${sessionCode}`);
  });

  socket.on("wildcard_request", ({ sessionCode, name, roll, batch }) => {
    if (!sessionCode || !roll) return;
    const session = ensureSession(sessionCode);

    const isWildcardEnabled = session.wildcardEnabled || !!session.latestState?.wildcardEnabled;
    if (!isWildcardEnabled) {
      socket.emit("student_wildcard_rejected", { reason: "Wildcard entry is not enabled." });
      return;
    }

    session.rejectedWildcards.delete(roll);

    const existing = session.wildcardRequests.find((r) => r.roll === roll);
    if (existing) {
      socket.emit("student_wildcard_pending", { message: "Your request is already pending." });
      return;
    }

    const request = {
      socketId: socket.id,
      name,
      roll,
      batch: batch || "",
      requestedAt: new Date(),
    };
    session.wildcardRequests.push(request);

    io.to(sessionCode).emit("teacher_wildcard_request", {
      sessionCode,
      request,
    });

    console.log(`Wildcard request from ${roll} for session ${sessionCode}`);
  });

  socket.on("teacher_approve_wildcard", ({ sessionCode, roll }) => {
    if (socket.user?.role !== "teacher") return;
    if (!sessionCode || !roll) return;
    const session = ensureSession(sessionCode);

    const reqIdx = session.wildcardRequests.findIndex((r) => r.roll === roll);
    if (reqIdx !== -1) {
      session.wildcardRequests.splice(reqIdx, 1);
    }

    ensureLifelines(session, roll);

    session.quizIntegrity[roll] = {
      violations: [],
      violationCount: 0,
      locked: false,
    };
    session.rejectedWildcards.delete(roll);

    io.to(sessionCode).emit("student_wildcard_approved", {
      roll,
      snapshot: session.quizSnapshot,
    });

    io.to(sessionCode).emit("student_violation_update", {
      roll,
      violationCount: 0,
      locked: false,
      latestViolation: {
        eventType: "wildcard_approved",
        timestamp: new Date(),
      },
    });

    console.log(`Wildcard approved for ${roll} in session ${sessionCode}`);
  });

  socket.on("teacher_reject_wildcard", ({ sessionCode, roll }) => {
    if (socket.user?.role !== "teacher") return;
    if (!sessionCode || !roll) return;
    const session = ensureSession(sessionCode);

    const reqIdx = session.wildcardRequests.findIndex((r) => r.roll === roll);
    if (reqIdx !== -1) {
      session.wildcardRequests.splice(reqIdx, 1);
    }

    session.rejectedWildcards.add(roll);

    io.to(sessionCode).emit("student_wildcard_rejected", {
      roll,
      reason: "Your wildcard request was rejected by the teacher.",
    });

    console.log(`Wildcard rejected for ${roll} in session ${sessionCode}`);
  });

  socket.on("teacher_lock_student", ({ sessionCode, roll }) => {
    if (socket.user?.role !== "teacher") return;
    if (!sessionCode || !roll) return;
    const session = ensureSession(sessionCode);
    const integrity = ensureIntegrity(session, roll);

    integrity.locked = true;
    integrity.violationCount = Math.max(integrity.violationCount, 3);

    io.to(sessionCode).emit("student_violation_update", {
      roll,
      violationCount: integrity.violationCount,
      locked: true,
      latestViolation: {
        eventType: "teacher_forced_lock",
        timestamp: new Date(),
      },
    });

    console.log(`Teacher forcefully locked ${roll} in session ${sessionCode}`);
  });

  socket.on("teacher_unlock_student", ({ sessionCode, roll }) => {
    if (socket.user?.role !== "teacher") return;
    if (!sessionCode || !roll) return;
    const session = ensureSession(sessionCode);
    const integrity = ensureIntegrity(session, roll);

    integrity.locked = false;
    integrity.violationCount = 0;
    session.rejectedWildcards.delete(roll);

    io.to(sessionCode).emit("student_violation_update", {
      roll,
      violationCount: 0,
      locked: false,
      latestViolation: {
        eventType: "teacher_forced_unlock",
        timestamp: new Date(),
      },
    });

    console.log(`Teacher forcefully unlocked ${roll} in session ${sessionCode}`);
  });

  socket.on("student_focus_violation", ({ sessionCode, roll, eventType, questionIndex, metadata }) => {
    if (socket.data?.sessionCode !== sessionCode) return;
    if (!sessionCode || !roll || !eventType) return;
    const session = ensureSession(sessionCode);
    const integrity = ensureIntegrity(session, roll);

    const violation = {
      eventType,
      questionIndex: questionIndex ?? null,
      metadata: metadata ?? {},
      timestamp: new Date(),
    };
    integrity.violations.push(violation);
    integrity.violationCount = integrity.violations.length;

    const MAX_VIOLATIONS = 3;
    if (integrity.violationCount >= MAX_VIOLATIONS && !integrity.locked) {
      integrity.locked = true;
    }

    io.to(sessionCode).emit("student_violation_update", {
      roll,
      violationCount: integrity.violationCount,
      locked: integrity.locked,
      latestViolation: violation,
    });

    socket.emit("violation_recorded", {
      violationCount: integrity.violationCount,
      locked: integrity.locked,
      maxViolations: MAX_VIOLATIONS,
    });
  });
}
