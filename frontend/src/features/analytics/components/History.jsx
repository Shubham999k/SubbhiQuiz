import React, { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useLoader } from "../../../hooks/useLoader";
import { api } from "../../../services/api";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CalendarDays,
  CalendarRange,
  Clock3,
  Loader2,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";
import Dropdown from "../../../components/ui/Dropdown";
import Loader from "../../../components/common/Loader";

const historyFilters = [
  { value: "daily", label: "Daily", Icon: CalendarDays },
  { value: "weekly", label: "Weekly", Icon: CalendarRange },
  { value: "monthly", label: "Monthly", Icon: Calendar },
  { value: "all_time", label: "All time", Icon: Clock3 },
];

const History = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useLoader(true);
  const [filter, setFilter] = useState("all_time");
  const [viewLimit, setViewLimit] = useState("all");
  const [deleteModalData, setDeleteModalData] = useState(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isClearing, setIsClearing] = useState(false);

  useEffect(() => {
    const fetchHistory = async () => {
      const data = await api.getQuizHistory();
      setHistory(data);
      setLoading(false);
    };
    fetchHistory();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && deleteModalData) {
        setDeleteModalData(null);
        setDeleteConfirmText("");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [deleteModalData]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s}s`;
  };

  const handleClearHistory = async () => {
    try {
      setIsClearing(true);
      await api.clearHistory(filter);
      const data = await api.getQuizHistory();
      setHistory(data);
      setDeleteModalData(null);
      setDeleteConfirmText("");
      toast.success(`${filter.replace("_", " ")} history cleared successfully!`);
    } catch (error) {
      toast.error(error.message || "Failed to clear history");
    } finally {
      setIsClearing(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (deleteConfirmText.toLowerCase() !== "delete") return;
    if (deleteModalData?.type === "clear") {
      await handleClearHistory();
    } else if (deleteModalData?.type === "attempt") {
      await performDeleteAttempt(deleteModalData.id);
    }
  };

  const performDeleteAttempt = async (id) => {
    try {
      setIsClearing(true);
      await api.deleteHistoryItem(id);
      setHistory(prev => prev.filter(a => (a._id || a.id) !== id));
      setDeleteModalData(null);
      setDeleteConfirmText("");
      toast.success("Attempt deleted successfully!");
    } catch (error) {
      toast.error(error.message || "Failed to delete attempt");
    } finally {
      setIsClearing(false);
    }
  };

  const handleDeleteAttempt = (e, id) => {
    e.stopPropagation();
    e.preventDefault();
    setDeleteModalData({ type: "attempt", id });
    setDeleteConfirmText("");
  };

  const filteredHistory = useMemo(() => {
    let filtered = history;
    if (filter !== "all_time") {
      const now = new Date();
      filtered = history.filter((attempt) => {
        const attemptDate = new Date(attempt.createdAt || attempt.date);
        const diffTime = Math.abs(now - attemptDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (filter === "daily") return diffDays <= 1;
        if (filter === "weekly") return diffDays <= 7;
        if (filter === "monthly") return diffDays <= 30;
        return true;
      });
    }

    if (viewLimit !== "all") {
      filtered = filtered.slice(0, parseInt(viewLimit, 10));
    }

    return filtered;
  }, [history, filter, viewLimit]);

  const getTabCount = (tabName) => {
    const now = new Date();
    return history.filter((attempt) => {
      const attemptDate = new Date(attempt.createdAt || attempt.date);
      const diffTime = Math.abs(now - attemptDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (tabName === "daily") return diffDays <= 1;
      if (tabName === "weekly") return diffDays <= 7;
      if (tabName === "monthly") return diffDays <= 30;
      return true;
    }).length;
  };
  if (loading) {
    return <Loader message="Loading History..." />;
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="space-y-4">
      <div className="-mx-4 -mt-4 sticky top-0 z-20 border-b border-base-300/80 bg-base-200/95 px-4 pt-3 pb-3 backdrop-blur">
        <div className="flex w-full flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
          {/* Time Filters */}
          <div className="w-full rounded-xl border border-base-300 bg-base-200 p-1 xl:w-[40rem]">
            <div className="relative isolate flex w-full items-center gap-0.5 md:grid md:grid-cols-4 md:gap-0">
              {historyFilters.map(({ value, label, Icon }) => {
                const isActive = filter === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setFilter(value)}
                    title={label}
                    aria-label={`${label} history (${getTabCount(value)})`}
                    aria-pressed={isActive}
                    className={`relative isolate inline-flex h-10 min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1 text-[10px] font-bold capitalize transition-colors duration-200 sm:gap-1 sm:px-1.5 sm:text-xs md:w-full md:gap-1.5 md:px-2 lg:gap-2 lg:px-3 lg:text-sm ${
                      isActive
                        ? "flex-[1.5] text-primary-content"
                        : "flex-1 text-base-content/65 hover:bg-base-300/60 hover:text-base-content"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        aria-hidden="true"
                        layoutId="history-active-filter"
                        className="pointer-events-none absolute inset-0 z-0 rounded-lg bg-primary shadow-sm"
                        initial={false}
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 34,
                        }}
                      />
                    )}
                    <Icon
                      className="relative z-10 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span
                      className={`${
                        isActive ? "relative z-10 shrink-0" : "relative z-10 hidden md:inline"
                      }`}
                    >
                      {label}
                    </span>
                    <span
                      className={`relative z-10 inline-flex shrink-0 rounded-full px-1 py-0.5 text-[9px] sm:px-1.5 sm:text-[10px] ${
                        isActive
                          ? "bg-primary-content/20 text-primary-content"
                          : "bg-primary/10 text-primary"
                      }`}
                    >
                      {getTabCount(value)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* View Limit Selector */}
          <div
            className={`grid w-full items-center gap-2 xl:w-auto xl:grid-cols-none xl:flex ${
              history.length > 0
                ? "grid-cols-[minmax(0,1fr)_9rem]"
                : "grid-cols-1"
            }`}
          >
            <div className="min-w-0 xl:w-32">
              <Dropdown
                options={[
                  { label: "Top 10", value: 10 },
                  { label: "Top 50", value: 50 },
                  { label: "Top 100", value: 100 },
                  { label: "All", value: "all" },
                ]}
                value={viewLimit}
                onChange={(val) => setViewLimit(val)}
                className="w-full"
              />
            </div>
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setDeleteModalData({ type: "clear" });
                  setDeleteConfirmText("");
                }}
                className="inline-flex h-10 w-36 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-error/10 px-2 text-xs font-bold text-error transition-colors hover:bg-error hover:text-white xl:w-auto xl:px-3"
              >
                <Trash2 size={16} />
                Clear {filter.replace("_", " ")}
              </button>
            )}
          </div>
        </div>
      </div>

      {filteredHistory.length === 0 ? (
        <div className="border-0 bg-transparent py-12 text-center shadow-none lg:rounded-xl lg:border lg:border-base-300 lg:bg-base-100 lg:py-16 lg:shadow-sm">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
            <BookOpen className="h-8 w-8 text-primary" />
          </div>
          <h3 className="text-lg font-medium text-base-content mb-1">
            {history.length === 0 ? "No history found" : "No attempts in this period"}
          </h3>
          <p className="text-base-content/70 mb-6">
            {history.length === 0
              ? "You haven't completed any quizzes yet."
              : "Try another time filter to see more quiz attempts."}
          </p>
          {history.length === 0 && (
            <Link
              to="/categories"
              className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-primary hover:opacity-80"
            >
              Start your first quiz
            </Link>
          )}
        </div>
      ) : (
        <div className="overflow-visible rounded-none border-0 bg-transparent shadow-none lg:overflow-hidden lg:rounded-xl lg:border lg:border-base-300 lg:bg-base-100 lg:shadow-sm">
          <div className="space-y-3 py-2 lg:hidden">
            {filteredHistory.map((attempt, index) => {
              const attemptId = attempt._id || attempt.id;
              const accuracy = Math.round(attempt.accuracy || 0);
              const isHighScore = accuracy >= 70;
              const scoreProgress = Math.min(100, Math.max(0, accuracy));
              const category = attempt.category || attempt.categoryId || "Quiz";

              return (
                <article
                  key={attemptId || index}
                  className="group relative isolate overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-base-100 via-base-100 to-primary/5 p-3 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md sm:p-4 md:p-5"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-4 bottom-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent"
                  />
                  <div className="relative flex items-center gap-3 sm:gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary sm:h-12 sm:w-12">
                      <BookOpen className="h-5 w-5 sm:h-6 sm:w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-base font-extrabold capitalize text-base-content sm:text-lg">
                        {category}
                      </h3>
                      <span className="mt-1 inline-flex max-w-full items-center gap-1.5 rounded-full border border-base-300 bg-base-200/70 px-2.5 py-1 text-[10px] font-semibold capitalize text-base-content/75 sm:text-xs">
                        <span className="truncate">
                          {attempt.difficulty || "all"}
                        </span>
                        <span aria-hidden="true" className="text-primary/70">
                          ·
                        </span>
                        <span className="shrink-0">
                          {attempt.totalQuestions} Questions
                        </span>
                      </span>
                    </div>
                    <div
                      className={`relative h-14 w-14 shrink-0 sm:h-16 sm:w-16 ${
                        isHighScore ? "text-success" : "text-warning"
                      }`}
                      role="img"
                      aria-label={`Score ${accuracy}%`}
                    >
                      <svg
                        className="h-full w-full -rotate-90"
                        viewBox="0 0 36 36"
                        aria-hidden="true"
                      >
                        <circle
                          cx="18"
                          cy="18"
                          r="15"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3"
                          className="text-base-300"
                        />
                        <circle
                          cx="18"
                          cy="18"
                          r="15"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3"
                          strokeDasharray="94.25"
                          strokeDashoffset={
                            94.25 * (1 - scoreProgress / 100)
                          }
                          strokeLinecap="round"
                        />
                      </svg>
                      <span className="absolute inset-0 flex items-center justify-center text-sm font-black tabular-nums sm:text-base">
                        {accuracy}%
                      </span>
                    </div>
                  </div>

                  <div className="relative mt-3 border-t border-base-300/80 pt-3 sm:mt-4 sm:pt-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 text-xs text-base-content/70 sm:text-sm">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="h-4 w-4 shrink-0 text-primary" />
                          {new Date(
                            attempt.createdAt || attempt.date,
                          ).toLocaleDateString(undefined, {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                        <span
                          aria-hidden="true"
                          className="hidden h-4 w-px bg-base-300 sm:block"
                        />
                        <span className="inline-flex items-center gap-1.5">
                          <Clock3 className="h-4 w-4 shrink-0 text-primary" />
                          {formatTime(attempt.timeTaken)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 sm:shrink-0">
                        <Link
                          to={`/quiz/${attemptId}/review`}
                          className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-primary/30 bg-primary/5 px-4 text-xs font-bold text-primary transition-all hover:border-primary hover:bg-primary hover:text-primary-content active:scale-[0.98] sm:flex-none sm:text-sm"
                        >
                          Review
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={(event) =>
                            handleDeleteAttempt(event, attemptId)
                          }
                          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-error/20 bg-error/5 text-error transition-colors hover:bg-error/10"
                          title="Delete attempt"
                          aria-label={`Delete ${category} attempt`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="relative hidden h-[76vh] overflow-auto scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-100 lg:block">
            <table className="min-w-full text-left border-collapse">
              <thead className="bg-base-200 sticky top-0 z-30 shadow-md">
                <tr>
                  <th
                    scope="col"
                    className="sticky left-0 top-0 z-20 bg-base-200 px-6 py-4 text-left text-xs font-bold text-base-content/70 uppercase tracking-wider min-w-[140px]"
                  >
                    Quiz
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-bold text-base-content/70 uppercase tracking-wider whitespace-nowrap"
                  >
                    Score
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-bold text-base-content/70 uppercase tracking-wider whitespace-nowrap"
                  >
                    Date
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-bold text-base-content/70 uppercase tracking-wider whitespace-nowrap"
                  >
                    Time
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-right text-xs font-bold text-base-content/70 uppercase tracking-wider whitespace-nowrap"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-base-100">
                {filteredHistory.map((attempt) => (
                  <tr
                    key={attempt.id}
                    className="group hover:bg-base-200 cursor-pointer border-b border-base-300"
                  >
                    <td className="sticky left-0 z-10 bg-base-100 group-hover:bg-base-200 px-6 py-5 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-bold text-base-content capitalize">
                          {attempt.category}
                        </div>
                        <div className="text-xs text-base-content/70 capitalize">
                          {attempt.difficulty} • {attempt.totalQuestions} Qs
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap">
                      <div className="flex items-center">
                        <div
                          className={`w-2.5 h-2.5 rounded-full mr-2 ${attempt.accuracy >= 70
                            ? "bg-success"
                            : "bg-warning"
                            }`}
                        ></div>
                        <div className="text-sm font-medium text-base-content">
                          {Math.round(attempt.accuracy)}%
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-sm text-base-content/70">
                      {new Date(attempt.createdAt || attempt.date).toLocaleDateString(undefined, {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-sm text-base-content/70">
                      {formatTime(attempt.timeTaken)}
                    </td>
                    <td className="px-6 py-5 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/quiz/${attempt._id || attempt.id}/review`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-primary/30 text-primary text-xs font-semibold hover:border-primary hover:bg-primary hover:text-white transition-all duration-200 group/btn"
                        >
                          Review
                          <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform duration-200" />
                        </Link>
                        <button
                          onClick={(e) => handleDeleteAttempt(e, attempt._id || attempt.id)}
                          className="p-1.5 rounded-lg text-error/70 hover:bg-error/10 hover:text-error transition-colors"
                          title="Delete Attempt"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {deleteModalData && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-base-100 p-6 rounded-2xl shadow-xl max-w-sm w-full border border-base-300">
            <h3 className="text-lg font-bold text-base-content mb-2">
              {deleteModalData.type === "clear" ? `Clear ${filter.replace("_", " ")} History?` : "Delete Attempt?"}
            </h3>
            <p className="text-base-content/70 mb-4 text-sm">
              {deleteModalData.type === "clear"
                ? `Are you sure you want to clear your ${filter.replace("_", " ")} quiz history?`
                : "Are you sure you want to delete this specific attempt?"}{" "}
              This action cannot be undone.
            </p>
            
            <div className="mb-6">
              <label className="block text-sm font-medium text-base-content/70 mb-2">
                Type <span className="font-bold text-error">Delete</span> to confirm:
              </label>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && deleteConfirmText.toLowerCase() === "delete" && !isClearing) {
                    handleConfirmDelete();
                  }
                }}
                placeholder="Delete"
                className="w-full px-3 py-2 border border-base-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-error focus:border-error bg-base-200"
                autoFocus
              />
            </div>

            <div className="flex gap-3 justify-end">
              <button
                onClick={() => {
                  setDeleteModalData(null);
                  setDeleteConfirmText("");
                }}
                className="px-4 py-2 rounded-lg font-medium bg-base-200 text-base-content hover:bg-base-300"
                disabled={isClearing}
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-lg font-medium bg-error text-white hover:bg-red-600 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isClearing || deleteConfirmText.toLowerCase() !== "delete"}
              >
                {isClearing && <Loader2 className="w-4 h-4 animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default History;
