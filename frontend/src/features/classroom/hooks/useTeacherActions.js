import toast from "react-hot-toast";

export function useTeacherActions({
  wildcardEnabled,
  setWildcardEnabledState,
  setWildcardEnabled,
  wildcardRequests,
  setWildcardRequests,
  setShowWildcardPanel,
  pendingRequests,
  setPendingRequests,
  setShowPendingPanel,
  joinedStudents,
  setJoinedStudents,
  removedStudents,
  setRemovedStudents,
  setShowRemovedPanel,
  studentViolations,
  setStudentViolations,
  setShowLockedPanel,
  approveWildcard,
  rejectWildcard,
  lockStudent,
  unlockStudent,
}) {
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
          return [
            ...prev,
            {
              name: req.name,
              roll: req.roll,
              batch: req.batch || "",
              timestamp: Date.now(),
              isWildcard: true,
            },
          ];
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

  const handleLockStudent = (roll) => {
    lockStudent(roll);
    setStudentViolations((prev) => ({
      ...prev,
      [roll]: {
        count: Math.max(prev[roll]?.count || 0, 3),
        locked: true,
      },
    }));
    toast.error(`🔒 Student ${roll} has been locked.`);
  };

  const handleUnlockStudent = (roll) => {
    unlockStudent(roll);
    setStudentViolations((prev) => ({
      ...prev,
      [roll]: { count: 0, locked: false },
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
      const { removedAt: _removedAt, ...studentData } = target;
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
        .map(({ removedAt: _removedAt, ...studentData }) => studentData);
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

  return {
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
  };
}
