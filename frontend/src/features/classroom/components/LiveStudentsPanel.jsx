import React, { useState, useEffect, useRef, useMemo, memo } from "react";
import toast from "react-hot-toast";
import {
  Users,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  EyeOff,
  Lock,
  Unlock,
  Search,
  X,
} from "lucide-react";
import AutoScrollText from "../../../components/common/AutoScrollText";

const LiveStudentsPanel = memo(function LiveStudentsPanel({
  joinedStudents,
  studentViolations,
  focusedCount,
  unfocusedCount,
  lockedCount,
  quizStarted,
  quizCompleted,
  onOpenViewAll,
  onLockStudent,
  onUnlockStudent,
  onRemoveStudent,
  setJoinedStudents,
  setStudentScores,
  setStudentCorrectCount,
}) {
  const [studentFilter, setStudentFilter] = useState("all");
  const filterTabsRef = useRef(null);
  const filterTabBtnRefs = useRef({});
  const [tabSliderStyle, setTabSliderStyle] = useState({ left: 4, width: 0, opacity: 0 });
  const [searchQuery, setSearchQuery] = useState("");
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

  const filteredStudents = useMemo(() => {
    const query = searchQuery ? searchQuery.toLowerCase() : "";
    return joinedStudents.filter((s) => {
      const vData = studentViolations[s.roll];
      const isUnfocused = vData && vData.count > 0;
      const isLocked = vData && vData.locked;

      if (studentFilter === "locked" && !isLocked) return false;
      if (studentFilter === "unfocused" && (!isUnfocused || isLocked)) return false;
      if (studentFilter === "focused" && (isUnfocused || isLocked)) return false;

      if (query) {
        if (
          !String(s.name).toLowerCase().includes(query) &&
          !String(s.roll).toLowerCase().includes(query)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [joinedStudents, studentViolations, studentFilter, searchQuery]);

  const loadDemoStudents = () => {
    const firstNames = [
      "Aarav", "Priya", "Rohan", "Sneha", "Kabir", "Ananya", "Vikram", "Meera",
      "Arjun", "Diya", "Ishaan", "Kavya", "Aditya", "Nisha", "Siddharth",
    ];
    const lastNames = [
      "Sharma", "Verma", "Mehta", "Patel", "Singh", "Gupta", "Joshi", "Nair", "Reddy", "Kapoor",
    ];
    const demos = Array.from({ length: 45 }, (_, i) => ({
      name: `${firstNames[i % firstNames.length]} ${lastNames[Math.floor(i / firstNames.length) % lastNames.length]}`,
      roll: `DEMO-${String(i + 1).padStart(2, "0")}`,
      batch: i % 2 === 0 ? "CS-A" : "CS-B",
      score: Math.max(100, 980 - i * 18),
      correct: Math.max(1, 10 - Math.floor(i / 5)),
    }));
    setJoinedStudents(
      demos.map(({ name, roll, batch }) => ({ name, roll, batch, isFocused: true, violations: 0 }))
    );
    setStudentScores(Object.fromEntries(demos.map((d) => [d.roll, d.score])));
    setStudentCorrectCount(Object.fromEntries(demos.map((d) => [d.roll, d.correct])));
    toast.success("Loaded 45 demo students!");
  };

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
    <div className="lg:col-span-5 flex flex-col gap-4 min-h-0 h-full">
      <div className="bg-base-100 rounded-md sm:rounded-2xl shadow-sm border border-base-200 p-3.5 sm:p-4 lg:p-5 relative overflow-hidden flex flex-col flex-1 min-h-0 h-auto lg:h-full">
        <div className="relative z-10 flex justify-between items-center pb-3 sm:pb-3.5 mb-3 sm:mb-3.5 border-b border-base-200/80 min-h-[2rem]">
          <h3 className="text-base sm:text-lg font-bold text-base-content flex items-center gap-2 sm:h-8">
            <Users size={18} className="text-primary shrink-0" />
            Live Students ({joinedStudents.length})
          </h3>
          <button
            onClick={onOpenViewAll}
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
                className={`relative z-10 px-2.5 min-[440px]:px-2 py-1.5 sm:py-2 rounded-lg font-bold text-[11px] xl:text-xs transition-colors duration-200 flex items-center justify-center min-[440px]:justify-start gap-1.5 min-[440px]:flex-auto cursor-pointer min-w-0 ${
                  isActive ? "text-primary-content" : tab.textClass
                }`}
              >
                <Icon size={13} className="shrink-0" />
                <span
                  className={`${
                    isActive
                      ? "inline whitespace-nowrap"
                      : "hidden min-[440px]:inline whitespace-nowrap"
                  }`}
                >
                  {tab.label}
                </span>
                <span
                  className={`text-[10px] xl:text-[11px] px-1.5 py-0.5 rounded-full font-extrabold shrink-0 min-[440px]:ml-auto ${
                    isActive ? "bg-black/15 text-primary-content" : tab.badgeClass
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
          <Search
            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-base-content/50"
            size={16}
          />
          <input
            type="text"
            placeholder="Search by name or roll number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-base-200 border border-base-300 rounded-lg pl-9 sm:pl-10 pr-4 py-2 sm:py-2.5 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-base-content placeholder:text-base-content/40"
          />
        </div>

        {/* Mobile Student List (< sm) */}
        <div className="sm:hidden divide-y divide-base-200 border-t border-base-200">
          {filteredStudents.length > 0 ? (
            filteredStudents.slice((studentPage - 1) * 10, studentPage * 10).map((student, idx) => {
              const vData = studentViolations[student.roll];
              const isUnfocused = vData && vData.count > 0;
              return (
                <div key={student.roll} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-bold text-base-content/40">
                        #{(studentPage - 1) * 10 + idx + 1}
                      </span>
                      <span className="font-bold text-sm text-base-content truncate">
                        {student.name}
                      </span>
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
                        if (vData?.locked) {
                          onUnlockStudent(student.roll);
                        } else {
                          onLockStudent(student.roll);
                        }
                      }}
                      className={`p-1.5 rounded-sm border cursor-pointer ${
                        vData?.locked
                          ? "text-success bg-success/15 border-success/30"
                          : "text-error bg-error/15 border-error/30"
                      }`}
                      aria-label={vData?.locked ? "Unlock" : "Lock"}
                    >
                      {vData?.locked ? <Unlock size={13} /> : <Lock size={13} />}
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveStudent(student.roll);
                      }}
                      className="p-1.5 text-rose-500 bg-rose-500/15 rounded-sm border border-rose-500/30 cursor-pointer"
                      aria-label="Remove"
                    >
                      <X size={13} />
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-8 text-center flex flex-col items-center justify-center gap-1.5 text-base-content/60">
              <Users className="w-9 h-9 text-primary/70 mb-1" />
              <p className="font-bold text-sm text-base-content">
                {joinedStudents.length === 0
                  ? "No students yet"
                  : "No students match your criteria."}
              </p>
              <p className="text-xs text-base-content/60">
                {joinedStudents.length === 0
                  ? "Students will appear here once they join the quiz."
                  : "Try adjusting your search or filter."}
              </p>
              {joinedStudents.length === 0 && (
                <button
                  onClick={loadDemoStudents}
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
                {filteredStudents.length > 0 ? (
                  filteredStudents.slice((studentPage - 1) * 7, studentPage * 7).map((student, idx) => {
                    const vData = studentViolations[student.roll];
                    const isUnfocused = vData && vData.count > 0;
                    return (
                      <tr key={student.roll} className="hover:bg-base-200 transition-colors">
                        <td className="py-1.5 pl-2 align-middle text-base-content/50 font-bold text-xs">
                          {(studentPage - 1) * 7 + idx + 1}
                        </td>
                        <td
                          className="py-1.5 pr-2 align-middle max-w-[200px]"
                          title={`${student.name} (${student.roll})`}
                        >
                          <div className="font-bold text-base-content text-sm leading-tight">
                            <AutoScrollText hoverOnly>{student.name}</AutoScrollText>
                          </div>
                          <div className="text-[10px] text-base-content/50 font-mono truncate leading-tight mt-0.5">
                            {student.batch || "—"}
                          </div>
                        </td>
                        <td
                          className="py-1.5 align-middle text-base-content/60 font-mono text-xs truncate pr-2"
                          title={student.roll}
                        >
                          {student.roll}
                        </td>
                        <td className="py-1.5 align-middle text-center">
                          {vData?.locked ? (
                            <span className="inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded-sm bg-error text-white text-[11px] font-bold shadow-sm">
                              <Lock size={10} /> Locked
                            </span>
                          ) : isUnfocused ? (
                            <span className="inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded-sm bg-warning/15 text-warning text-[11px] font-bold border border-warning/30">
                              <span className="w-1.5 h-1.5 rounded-full bg-warning shrink-0" />{" "}
                              Unfocused
                            </span>
                          ) : (
                            <span className="inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded-sm bg-success/15 text-success text-[11px] font-bold border border-success/30">
                              <span className="w-1.5 h-1.5 rounded-full bg-success shrink-0" />{" "}
                              Focused
                            </span>
                          )}
                        </td>
                        <td className="py-3 text-center">
                          <div className="flex items-center justify-center gap-2">
                            {vData?.locked ? (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUnlockStudent(student.roll);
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
                                  onLockStudent(student.roll);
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
                                onRemoveStudent(student.roll);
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
                  })
                ) : (
                  <tr>
                    <td colSpan="6" className="py-12 text-center">
                      <div className="flex flex-col items-center justify-center gap-2 text-base-content/60">
                        <Users className="w-11 h-11 text-primary/70 mb-1" />
                        <p className="font-bold text-base text-base-content">
                          {joinedStudents.length === 0
                            ? "No students yet"
                            : "No students match your criteria."}
                        </p>
                        <p className="text-xs text-base-content/60">
                          {joinedStudents.length === 0
                            ? "Students will appear here once they join the quiz."
                            : "Try adjusting your search or filter."}
                        </p>
                        {joinedStudents.length === 0 && (
                          <button
                            onClick={loadDemoStudents}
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
                  <span key={`ellipsis-${i}`} className="px-1 text-base-content/40 select-none">
                    ...
                  </span>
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
        </div>
      </div>
    </div>
  );
});

export default LiveStudentsPanel;
