import React, { useState, useEffect, useRef, memo } from "react";
import { motion, LayoutGroup, animate } from "framer-motion";
import {
  X,
  Sparkles,
  Search,
  Check,
  UserPlus,
  Lock,
  Unlock,
  Users,
  CheckCircle2,
  EyeOff,
  Trophy,
  TrendingUp,
  TrendingDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const ROW_SPRING_TRANSITION = {
  layout: {
    type: "spring",
    stiffness: 360,
    damping: 22,
    mass: 0.85,
  },
};

const AnimatedScoreCounter = memo(function AnimatedScoreCounter({ value }) {
  const [displayValue, setDisplayValue] = useState(value);
  const [isBumping, setIsBumping] = useState(false);
  const prevValueRef = useRef(value);

  useEffect(() => {
    const start = prevValueRef.current;
    if (start === value) return undefined;
    prevValueRef.current = value;

    if (value > start) {
      setIsBumping(true);
    }

    const controls = animate(start, value, {
      duration: 0.55,
      ease: "easeOut",
      onUpdate: (latest) => setDisplayValue(Math.round(latest)),
      onComplete: () => setIsBumping(false),
    });

    return () => controls.stop();
  }, [value]);

  return (
    <motion.span
      animate={isBumping ? { scale: [1, 1.16, 1] } : { scale: 1 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="inline-block tabular-nums"
    >
      {displayValue}
    </motion.span>
  );
});

const StudentListModalShell = memo(function StudentListModalShell({
  isOpen,
  onClose,
  title,
  icon,
  count,
  countBadgeClass,
  items,
  emptyText,
  emptySearchText,
  thirdColHeader,
  bulkActions,
  renderRow,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  if (!isOpen) return null;

  const q = searchQuery.trim().toLowerCase();
  const filtered = items.filter(
    (item) =>
      !q ||
      item.name?.toLowerCase().includes(q) ||
      String(item.roll)?.toLowerCase().includes(q) ||
      item.batch?.toLowerCase().includes(q)
  );

  return (
    <div className="fixed inset-0 bg-base-300/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
      <div
        className="bg-base-100 p-6 rounded-3xl shadow-2xl relative w-full max-w-5xl flex flex-col border border-base-200 animate-in zoom-in-95 duration-200"
        style={{ height: "80vh" }}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-base-content/40 hover:text-base-content/70 p-2 rounded-full hover:bg-base-200 transition-colors cursor-pointer"
        >
          <X size={20} />
        </button>
        <h3 className="font-bold text-base-content text-2xl pb-4 flex items-center gap-3">
          {icon} {title}
          <span className={`text-sm px-3 py-1 rounded-full font-black ${countBadgeClass}`}>
            {count}
          </span>
        </h3>

        <div className="flex flex-col sm:flex-row gap-4 pt-4 mb-5 border-t border-base-200 justify-between items-stretch sm:items-center">
          <div className="relative w-full sm:w-72">
            <Search
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-base-content/50"
              size={16}
            />
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-base-200 border border-base-300 rounded-xl pl-10 pr-4 py-2 text-sm font-medium focus:outline-none focus:border-primary transition-all text-base-content"
            />
          </div>

          <div className="flex items-center gap-2.5 flex-wrap justify-end">{bulkActions}</div>
        </div>

        <div className="flex-1 overflow-y-auto border border-base-200 rounded-2xl">
          <table className="w-full text-left">
            <thead className="sticky top-0 bg-base-200/80 backdrop-blur-sm border-b border-base-200 text-xs font-bold text-base-content/50 uppercase tracking-wider">
              <tr>
                <th className="py-3.5 pl-4 w-12">#</th>
                <th className="py-3.5">Name</th>
                <th className="py-3.5">Roll No.</th>
                <th className="py-3.5">{thirdColHeader}</th>
                <th className="py-3.5 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan="5"
                    className="py-16 text-center text-base-content/50 text-sm font-medium"
                  >
                    {items.length === 0 ? emptyText : emptySearchText}
                  </td>
                </tr>
              ) : (
                filtered.map((item, idx) => renderRow(item, idx))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
});

export const WildcardRequestsModal = memo(function WildcardRequestsModal({
  isOpen,
  onClose,
  wildcardRequests,
  onApproveAll,
  onRejectAll,
  onApprove,
  onReject,
}) {
  return (
    <StudentListModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Wildcard Requests"
      icon={<Sparkles size={26} className="text-primary" />}
      count={wildcardRequests.length}
      countBadgeClass="bg-primary/10 text-primary"
      items={wildcardRequests}
      emptyText="No pending wildcard requests."
      emptySearchText="No wildcard requests match your search."
      thirdColHeader="Batch"
      bulkActions={
        <>
          <button
            onClick={onApproveAll}
            disabled={wildcardRequests.length === 0}
            className="px-4 py-2 rounded-xl font-bold text-sm bg-success/15 text-success hover:bg-success/25 border border-success/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Check size={16} /> Accept All ({wildcardRequests.length})
          </button>
          <button
            onClick={onRejectAll}
            disabled={wildcardRequests.length === 0}
            className="px-4 py-2 rounded-xl font-bold text-sm bg-error/15 text-error hover:bg-error/25 border border-error/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2 cursor-pointer"
          >
            <X size={16} /> Reject All
          </button>
        </>
      }
      renderRow={(req, idx) => (
        <tr key={req.roll} className="hover:bg-base-200/50 transition-colors">
          <td className="py-3.5 pl-4 text-base-content/50 font-bold text-xs">{idx + 1}</td>
          <td className="py-3.5 font-bold text-base-content text-sm">{req.name}</td>
          <td className="py-3.5 text-base-content/70 font-mono text-xs">{req.roll}</td>
          <td className="py-3.5 text-base-content/60 text-xs">{req.batch || "—"}</td>
          <td className="py-3.5 pr-4">
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => onApprove(req.roll)}
                className="px-3 py-1.5 bg-success/15 text-success hover:bg-success/25 border border-success/30 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Check size={14} /> Accept
              </button>
              <button
                onClick={() => onReject(req.roll)}
                className="px-3 py-1.5 bg-error/15 text-error hover:bg-error/25 border border-error/30 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <X size={14} /> Reject
              </button>
            </div>
          </td>
        </tr>
      )}
    />
  );
});

export const JoinRequestsModal = memo(function JoinRequestsModal({
  isOpen,
  onClose,
  pendingRequests,
  onApproveAll,
  onRejectAll,
  onApprove,
  onReject,
}) {
  return (
    <StudentListModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Join Requests"
      icon={<UserPlus size={26} className="text-amber-500" />}
      count={pendingRequests.length}
      countBadgeClass="bg-amber-500/15 text-amber-500"
      items={pendingRequests}
      emptyText="No pending join requests."
      emptySearchText="No join requests match your search."
      thirdColHeader="Batch"
      bulkActions={
        <>
          <button
            onClick={onApproveAll}
            disabled={pendingRequests.length === 0}
            className="px-4 py-2 rounded-xl font-bold text-sm bg-success/15 text-success hover:bg-success/25 border border-success/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Check size={16} /> Accept All ({pendingRequests.length})
          </button>
          <button
            onClick={onRejectAll}
            disabled={pendingRequests.length === 0}
            className="px-4 py-2 rounded-xl font-bold text-sm bg-error/15 text-error hover:bg-error/25 border border-error/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2 cursor-pointer"
          >
            <X size={16} /> Reject All
          </button>
        </>
      }
      renderRow={(req, idx) => (
        <tr key={req.roll} className="hover:bg-base-200/50 transition-colors">
          <td className="py-3.5 pl-4 text-base-content/50 font-bold text-xs">{idx + 1}</td>
          <td className="py-3.5 font-bold text-base-content text-sm">{req.name}</td>
          <td className="py-3.5 text-base-content/70 font-mono text-xs">{req.roll}</td>
          <td className="py-3.5 text-base-content/60 text-xs">{req.batch || "—"}</td>
          <td className="py-3.5 pr-4">
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => onApprove(req.roll)}
                className="px-3 py-1.5 bg-success/15 text-success hover:bg-success/25 border border-success/30 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Check size={14} /> Accept
              </button>
              <button
                onClick={() => onReject(req.roll)}
                className="px-3 py-1.5 bg-error/15 text-error hover:bg-error/25 border border-error/30 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <X size={14} /> Reject
              </button>
            </div>
          </td>
        </tr>
      )}
    />
  );
});

export const RemovedStudentsModal = memo(function RemovedStudentsModal({
  isOpen,
  onClose,
  removedStudents,
  onRestoreAll,
  onRestore,
}) {
  return (
    <StudentListModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Removed Students"
      icon={<X size={26} className="text-rose-500" />}
      count={removedStudents.length}
      countBadgeClass="bg-rose-500/15 text-rose-500"
      items={removedStudents}
      emptyText="No students have been removed from this session."
      emptySearchText="No removed students match your search."
      thirdColHeader="Removed At"
      bulkActions={
        <button
          onClick={onRestoreAll}
          disabled={removedStudents.length === 0}
          className="px-4 py-2 rounded-xl font-bold text-sm bg-success/15 text-success hover:bg-success/25 border border-success/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2 cursor-pointer"
        >
          <Check size={16} /> Restore All ({removedStudents.length})
        </button>
      }
      renderRow={(student, idx) => (
        <tr key={student.roll} className="hover:bg-base-200/50 transition-colors">
          <td className="py-3.5 pl-4 text-base-content/50 font-bold text-xs">{idx + 1}</td>
          <td className="py-3.5 font-bold text-base-content text-sm">{student.name}</td>
          <td className="py-3.5 text-base-content/70 font-mono text-xs">
            {student.roll} {student.batch && `• ${student.batch}`}
          </td>
          <td className="py-3.5 text-rose-500/80 text-xs font-medium">
            {student.removedAt || "—"}
          </td>
          <td className="py-3.5 pr-4 text-right">
            <button
              onClick={() => onRestore(student.roll)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-success/15 text-success hover:bg-success/25 border border-success/30 rounded-lg text-xs font-bold transition-colors cursor-pointer"
            >
              <Check size={14} /> Restore
            </button>
          </td>
        </tr>
      )}
    />
  );
});

export const LockedStudentsModal = memo(function LockedStudentsModal({
  isOpen,
  onClose,
  joinedStudents,
  studentViolations,
  lockedCount,
  onUnlockAll,
  onUnlock,
}) {
  const lockedList = joinedStudents.filter((s) => studentViolations[s.roll]?.locked);

  return (
    <StudentListModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Locked Students"
      icon={<Lock size={24} className="text-pink-500" />}
      count={lockedCount}
      countBadgeClass="bg-pink-500/15 text-pink-500"
      items={lockedList}
      emptyText="No students are currently locked."
      emptySearchText="No locked students match your search."
      thirdColHeader="Batch"
      bulkActions={
        <button
          onClick={onUnlockAll}
          disabled={lockedCount === 0}
          className="px-4 py-2 rounded-xl font-bold text-sm bg-success/15 text-success hover:bg-success/25 border border-success/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-2 cursor-pointer"
        >
          <Unlock size={16} /> Unlock All ({lockedCount})
        </button>
      }
      renderRow={(student, idx) => (
        <tr key={student.roll} className="hover:bg-base-200/50 transition-colors">
          <td className="py-3.5 pl-4 text-base-content/50 font-bold text-xs">{idx + 1}</td>
          <td className="py-3.5 font-bold text-base-content text-sm">{student.name}</td>
          <td className="py-3.5 text-base-content/70 font-mono text-xs">{student.roll}</td>
          <td className="py-3.5 text-base-content/60 text-xs">{student.batch || "—"}</td>
          <td className="py-3.5 pr-4 text-right">
            <button
              onClick={() => onUnlock(student.roll)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-success/15 text-success hover:bg-success/25 border border-success/30 rounded-lg text-xs font-bold transition-colors cursor-pointer"
            >
              <Unlock size={14} /> Unlock
            </button>
          </td>
        </tr>
      )}
    />
  );
});

export const ViewAllStudentsModal = memo(function ViewAllStudentsModal({
  isOpen,
  onClose,
  joinedStudents,
  studentViolations,
  studentScores,
  studentCorrectCount,
  focusedCount,
  unfocusedCount,
  lockedCount,
  onLockStudent,
  onUnlockStudent,
  onRemoveStudent,
}) {
  const [viewAllTab, setViewAllTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const viewAllTabsRef = useRef(null);
  const viewAllTabBtnRefs = useRef({});
  const [viewAllSliderStyle, setViewAllSliderStyle] = useState({
    left: 4,
    width: 0,
    opacity: 0,
  });
  const prevRanksRef = useRef({});
  const [rankDeltas, setRankDeltas] = useState({});

  useEffect(() => {
    if (!isOpen) return;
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
  }, [isOpen, viewAllTab, joinedStudents.length, focusedCount, unfocusedCount, lockedCount]);

  const baseFiltered = joinedStudents
    .filter((s) => {
      const v = studentViolations[s.roll];
      if (viewAllTab === "locked") return v?.locked;
      if (viewAllTab === "focused") return !v?.count && !v?.locked;
      if (viewAllTab === "unfocused") return v?.count > 0 && !v?.locked;
      return true;
    })
    .filter((s) => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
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

  // Track rank movement on Top Scorers tab for up/down bounce indicators
  const rankOrderKey =
    isOpen && viewAllTab === "top_scorers"
      ? viewAllFiltered.map((s) => s.roll).join("|")
      : "";

  useEffect(() => {
    if (!isOpen || viewAllTab !== "top_scorers") {
      prevRanksRef.current = {};
      return undefined;
    }

    const rolls = rankOrderKey ? rankOrderKey.split("|") : [];
    const nextRanks = {};
    const deltas = {};
    const hadPrev = Object.keys(prevRanksRef.current).length > 0;

    rolls.forEach((roll, idx) => {
      const rank = idx + 1;
      nextRanks[roll] = rank;
      if (hadPrev && prevRanksRef.current[roll] !== undefined) {
        const diff = prevRanksRef.current[roll] - rank;
        if (diff !== 0) deltas[roll] = diff;
      }
    });

    prevRanksRef.current = nextRanks;
    if (Object.keys(deltas).length > 0) {
      const showTimer = setTimeout(() => setRankDeltas(deltas), 0);
      const clearTimer = setTimeout(() => setRankDeltas({}), 1500);
      return () => {
        clearTimeout(showTimer);
        clearTimeout(clearTimer);
      };
    }
    return undefined;
  }, [isOpen, viewAllTab, rankOrderKey]);

  if (!isOpen) return null;

  const PAGE_SIZE = 7;
  const totalPages = Math.max(1, Math.ceil(viewAllFiltered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedStudents = viewAllFiltered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );
  const pages = [];
  if (totalPages <= 5) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (safePage > 3) pages.push("...");
    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (safePage < totalPages - 2) pages.push("...");
    pages.push(totalPages);
  }

  const tabs = [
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
  ];

  return (
    <div className="fixed inset-0 bg-base-300/40 backdrop-blur-sm z-[200] flex items-center justify-center p-2 sm:p-4">
      <div
        className="bg-base-100 p-3 sm:p-6 rounded-xl sm:rounded-3xl shadow-2xl relative w-full max-w-5xl flex flex-col border border-base-200 animate-in zoom-in-95 duration-200"
        style={{ height: "85vh", maxHeight: "88dvh" }}
      >
        <button
          onClick={onClose}
          className="absolute top-3 right-3 sm:top-4 sm:right-4 text-base-content/40 hover:text-base-content/70 p-2 rounded-full hover:bg-base-200 transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>
        <h3 className="font-bold text-base-content text-lg sm:text-2xl pb-3 sm:pb-4 flex items-center gap-2.5 sm:gap-3 pr-8">
          <Users className="w-5 h-5 sm:w-7 sm:h-7 text-primary shrink-0" /> Live Students
          <span className="bg-primary/10 text-primary text-xs sm:text-sm px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full font-black">
            {joinedStudents.length}
          </span>
        </h3>

        <div className="flex flex-col lg:flex-row gap-2.5 sm:gap-3 pt-3 sm:pt-4 mb-3 sm:mb-5 border-t border-base-200 justify-between items-stretch lg:items-center">
          <div className="relative w-full lg:w-56 shrink-0">
            <Search
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-base-content/50"
              size={16}
            />
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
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
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = viewAllTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    viewAllTabBtnRefs.current[tab.id] = el;
                  }}
                  onClick={() => {
                    setViewAllTab(tab.id);
                    setCurrentPage(1);
                  }}
                  title={tab.label}
                  className={`relative z-10 py-1.5 sm:py-2 rounded-lg font-bold text-[11px] sm:text-sm transition-colors duration-200 flex items-center justify-center md:justify-start gap-1 sm:gap-1.5 md:flex-auto lg:flex-initial cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive ? "px-2 sm:px-3 text-primary-content" : `px-1.5 sm:px-3 ${tab.textClass}`
                  }`}
                >
                  <Icon size={13} className="sm:w-3.5 sm:h-3.5 shrink-0" />
                  <span className={isActive ? "inline" : "hidden md:inline"}>{tab.label}</span>
                  <span
                    className={`text-[10px] sm:text-xs px-1 sm:px-1.5 py-0.5 rounded-full font-extrabold shrink-0 ${
                      isActive ? "bg-black/15 text-primary-content" : tab.badgeClass
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto rounded-xl border border-base-200 bg-base-100">
          <LayoutGroup>
            {/* Mobile Card List (< sm) */}
            <div className="sm:hidden divide-y divide-base-200">
              {viewAllFiltered.length === 0 ? (
                <div className="py-12 text-center text-base-content/50 text-sm font-medium px-4">
                  No students match your criteria.
                </div>
              ) : (
                paginatedStudents.map((student, idx) => {
                  const globalIdx = (safePage - 1) * PAGE_SIZE + idx;
                  const vData = studentViolations[student.roll];
                  const isUnfocused = vData && vData.count > 0;
                  const score = studentScores[student.roll] || 0;
                  const correct = studentCorrectCount[student.roll] || 0;
                  const rankDelta = viewAllTab === "top_scorers" ? rankDeltas[student.roll] || 0 : 0;
                  return (
                    <motion.div
                      key={student.roll}
                      layout="position"
                      transition={ROW_SPRING_TRANSITION}
                      className={`p-3 flex items-center justify-between gap-2.5 transition-colors ${
                        rankDelta > 0
                          ? "bg-emerald-500/10"
                          : rankDelta < 0
                            ? "bg-amber-500/5"
                            : ""
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-md text-xs font-black shrink-0 ${
                            viewAllTab === "top_scorers" && globalIdx === 0
                              ? "bg-amber-500/20 text-amber-500 border border-amber-500/30"
                              : viewAllTab === "top_scorers" && globalIdx === 1
                                ? "bg-slate-400/20 text-slate-300 border border-slate-400/30"
                                : viewAllTab === "top_scorers" && globalIdx === 2
                                  ? "bg-orange-500/20 text-orange-400 border border-orange-500/30"
                                  : "bg-base-200 text-base-content/65"
                          }`}
                        >
                          {viewAllTab === "top_scorers" ? `#${globalIdx + 1}` : globalIdx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <p className="font-bold text-sm text-base-content truncate">{student.name}</p>
                            {rankDelta > 0 && (
                              <span className="inline-flex items-center text-[10px] font-black text-emerald-500 animate-bounce shrink-0">
                                <TrendingUp size={11} />
                              </span>
                            )}
                            {rankDelta < 0 && (
                              <span className="inline-flex items-center text-[10px] font-black text-amber-500 shrink-0">
                                <TrendingDown size={11} />
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-base-content/60 font-mono truncate">
                            {student.roll} • {student.batch || "—"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {viewAllTab === "top_scorers" ? (
                          <span className="px-2 py-0.5 rounded bg-primary/15 text-primary font-black text-[11px] border border-primary/25">
                            <AnimatedScoreCounter value={score} /> pts ({correct}✓)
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
                            onClick={() => onUnlockStudent(student.roll)}
                            className="p-1.5 text-success bg-success/15 hover:bg-success/25 rounded-sm border border-success/30 cursor-pointer"
                            aria-label="Unlock"
                          >
                            <Unlock size={13} />
                          </button>
                        ) : (
                          <button
                            onClick={() => onLockStudent(student.roll)}
                            className="p-1.5 text-error bg-error/15 hover:bg-error/25 rounded-sm border border-error/30 cursor-pointer"
                            aria-label="Lock"
                          >
                            <Lock size={13} />
                          </button>
                        )}
                        <button
                          onClick={() => onRemoveStudent(student.roll)}
                          className="p-1.5 text-rose-500 bg-rose-500/15 hover:bg-rose-500/25 rounded-sm border border-rose-500/30 cursor-pointer"
                          aria-label="Remove"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    </motion.div>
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
                  paginatedStudents.map((student, idx) => {
                    const globalIdx = (safePage - 1) * PAGE_SIZE + idx;
                    const vData = studentViolations[student.roll];
                    const isUnfocused = vData && vData.count > 0;
                    const score = studentScores[student.roll] || 0;
                    const correct = studentCorrectCount[student.roll] || 0;
                    const rankDelta = viewAllTab === "top_scorers" ? rankDeltas[student.roll] || 0 : 0;
                    return (
                      <motion.tr
                        key={student.roll}
                        layout="position"
                        transition={ROW_SPRING_TRANSITION}
                        className={`transition-colors ${
                          rankDelta > 0
                            ? "bg-emerald-500/10"
                            : rankDelta < 0
                              ? "bg-amber-500/5"
                              : "hover:bg-base-200/50"
                        }`}
                      >
                        <td className="py-4 pl-6 text-base-content/50 font-bold text-sm">
                          {viewAllTab === "top_scorers" ? (
                            <div className="inline-flex items-center gap-1.5">
                              <span
                                className={`inline-flex items-center justify-center w-7 h-7 rounded-md text-xs font-black ${
                                  globalIdx === 0
                                    ? "bg-amber-500/20 text-amber-500 border border-amber-500/30"
                                    : globalIdx === 1
                                      ? "bg-slate-400/20 text-slate-300 border border-slate-400/30"
                                      : globalIdx === 2
                                        ? "bg-orange-500/20 text-orange-400 border border-orange-500/30"
                                        : "bg-base-200 text-base-content/70"
                                }`}
                              >
                                #{globalIdx + 1}
                              </span>
                              {rankDelta > 0 && (
                                <span className="inline-flex items-center text-[10px] font-black text-emerald-500 animate-bounce">
                                  <TrendingUp size={12} />
                                </span>
                              )}
                              {rankDelta < 0 && (
                                <span className="inline-flex items-center text-[10px] font-black text-amber-500">
                                  <TrendingDown size={12} />
                                </span>
                              )}
                            </div>
                          ) : (
                            globalIdx + 1
                          )}
                        </td>
                        <td className="py-4 font-bold text-base-content truncate">{student.name}</td>
                        <td className="py-4 text-base-content/60 font-mono text-sm truncate">
                          {student.roll}
                        </td>
                        <td className="py-4 text-base-content/60 text-sm truncate">
                          {student.batch || "—"}
                        </td>
                        <td className="py-4 text-center">
                          {viewAllTab === "top_scorers" ? (
                            <div className="inline-flex items-center gap-2">
                              <span className="px-2.5 py-1 rounded-md bg-primary/15 text-primary font-black text-xs border border-primary/25">
                                <AnimatedScoreCounter value={score} /> pts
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
                              <div className="w-1.5 h-1.5 rounded-full bg-error animate-pulse"></div>{" "}
                              Unfocused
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
                                onClick={() => onUnlockStudent(student.roll)}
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
                                onClick={() => onLockStudent(student.roll)}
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
                              onClick={() => onRemoveStudent(student.roll)}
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
                      </motion.tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </LayoutGroup>
        </div>

        {/* Pagination Footer (7 rows per page) */}
        <div className="pt-3 mt-3 border-t border-base-200 flex items-center justify-between gap-2 text-xs font-bold text-base-content/70 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-base-content/60">
              Page {safePage} of {totalPages}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-[11px] font-bold">
              {viewAllFiltered.length} Students
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, Math.min(p, totalPages) - 1))}
              disabled={safePage === 1}
              className="w-7 h-7 rounded-full border border-base-300 flex items-center justify-center hover:bg-base-200 disabled:opacity-40 cursor-pointer"
              aria-label="Previous page"
            >
              <ChevronLeft size={14} />
            </button>
            {pages.map((page, i) =>
              page === "..." ? (
                <span key={`ellipsis-${i}`} className="px-1 text-base-content/40 select-none">
                  ...
                </span>
              ) : (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center transition-all cursor-pointer ${
                    safePage === page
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
              onClick={() => setCurrentPage((p) => Math.min(totalPages, Math.min(p, totalPages) + 1))}
              disabled={safePage >= totalPages}
              className="w-7 h-7 rounded-full border border-base-300 flex items-center justify-center hover:bg-base-200 disabled:opacity-40 cursor-pointer"
              aria-label="Next page"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});
