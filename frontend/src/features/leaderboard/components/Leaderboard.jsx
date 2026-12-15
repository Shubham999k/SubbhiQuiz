import React, { useState, useEffect, useMemo } from "react";
import { Trophy, Medal, Search, Loader2, Users, ChevronDown, Award, TrendingUp, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../../app/providers/AuthContext";
import { api } from "../../../services/api";
import Dropdown from "../../../components/ui/Dropdown";

const Leaderboard = () => {
  const { user } = useAuth();
  const [filter, setFilter] = useState("weekly"); // "daily", "weekly", "monthly", "all_time"
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [viewLimit, setViewLimit] = useState(10); // 10, 50, 100, "all"
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [categories, setCategories] = useState([]);
  const [deleteModalData, setDeleteModalData] = useState(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isClearing, setIsClearing] = useState(false);
  const [tabCounts, setTabCounts] = useState({ daily: 0, weekly: 0, monthly: 0, all_time: 0 });

  const handleClearLeaderboard = async () => {
    try {
      setIsClearing(true);
      await api.clearHistory(filter);
      const leaderboardData = await api.getLeaderboard(filter, selectedCategory);
      setData(leaderboardData);
      setDeleteModalData(null);
      setDeleteConfirmText("");
      toast.success(`Leaderboard for ${filter.replace("_", " ")} cleared successfully!`);
    } catch (error) {
      toast.error(error.message || "Failed to clear leaderboard");
    } finally {
      setIsClearing(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (deleteConfirmText.toLowerCase() !== "delete") return;
    if (deleteModalData?.type === "clear") {
      await handleClearLeaderboard();
    } else if (deleteModalData?.type === "student") {
      await performDeleteStudent(deleteModalData.name);
    }
  };

  const performDeleteStudent = async (studentName) => {
    try {
      setIsClearing(true);
      await api.deleteStudentFromLeaderboard(studentName);
      setData(prev => prev.filter(s => s.name !== studentName));
      setDeleteModalData(null);
      setDeleteConfirmText("");
      toast.success("Student removed successfully!");
    } catch (error) {
      toast.error(error.message || "Failed to remove student");
    } finally {
      setIsClearing(false);
    }
  };

  const handleDeleteStudent = (e, studentName) => {
    e.stopPropagation();
    e.preventDefault();
    setDeleteModalData({ type: "student", name: studentName });
    setDeleteConfirmText("");
  };

  useEffect(() => {
    const fetchCategories = async () => {
      if (!user) return;
      try {
        const cats = await api.getPlayedCategories();
        setCategories(cats || []);
      } catch (err) {
        console.error("Failed to fetch played categories", err);
      }
    };
    fetchCategories();
  }, [user]);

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

  useEffect(() => {
    const fetchLeaderboard = async () => {
      if (!user) return;
      setLoading(true);
      try {
        const leaderboardData = await api.getLeaderboard(filter, selectedCategory);
        setData(leaderboardData);
      } catch (error) {
        console.error("Failed to fetch leaderboard", error);
      } finally {
        setLoading(false);
      }
    };
    fetchLeaderboard();
  }, [filter, selectedCategory, user]);

  useEffect(() => {
    const fetchCounts = async () => {
      if (!user) return;
      try {
        const [d, w, m, a] = await Promise.all([
          api.getLeaderboard("daily", selectedCategory),
          api.getLeaderboard("weekly", selectedCategory),
          api.getLeaderboard("monthly", selectedCategory),
          api.getLeaderboard("all_time", selectedCategory),
        ]);
        setTabCounts({
          daily: d.length,
          weekly: w.length,
          monthly: m.length,
          all_time: a.length
        });
      } catch (error) {
        console.error("Failed to fetch tab counts", error);
      }
    };
    fetchCounts();
  }, [selectedCategory, user, data]);

  // Prepare base display data
  const baseData = useMemo(() => {
    const raw = Array.isArray(data) ? data.map((entry) => ({
      id: entry._id || Math.random().toString(),
      name: entry.name || "Unknown Student",
      quizzes: entry.quizzes || 0,
      average: entry.average || 0,
      avatar: entry.avatar || null,
      isCurrentUser: user?._id === entry._id || user?.id === entry._id,
    })) : [];
    // Ensure we always have at least 3 for the podium
    while (raw.length < 3) {
      raw.push({ id: `placeholder-${raw.length}`, name: "-", quizzes: 0, average: 0, isCurrentUser: false });
    }
    return raw;
  }, [data, user]);

  // Podium takes the top 3
  const podiumData = baseData.slice(0, 3);

  // Table takes all valid students, filtered by search and limited by viewLimit
  const tableData = useMemo(() => {
    let rest = baseData.filter(s => s.name !== "-");

    if (searchQuery.trim()) {
      rest = rest.filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase()));
    }

    if (viewLimit !== "all") {
      rest = rest.slice(0, viewLimit > 0 ? viewLimit : 0);
    }

    return rest;
  }, [baseData, searchQuery, viewLimit]);

  const totalParticipants = data.length;

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-8xl mx-auto">

      {/* Header & Main Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-base-content tracking-tight flex items-center gap-3">
            <Trophy className="text-warning h-6 w-6" />
            Global Leaderboard
          </h1>
          <p className="text-sm text-base-content/70 flex items-center gap-2">
            <Users className="h-4 w-4" />
            <span className="font-semibold text-primary">{totalParticipants}</span> students participated this period.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          {/* Desktop Tabs */}
          <div className="hidden sm:flex bg-base-200 p-1.5 gap-2 rounded-xl border border-base-300 shadow-sm">
            {["daily", "weekly", "monthly", "all_time"].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-5 py-2 text-sm font-bold rounded-lg capitalize transition-all duration-300 flex items-center gap-2 ${filter === f
                  ? "bg-base-100 text-primary shadow-md scale-105"
                  : "text-base-content/60 hover:text-base-content hover:bg-base-300/50"
                  }`}
              >
                {f.replace("_", " ")}
                <span className={`text-[10px] px-2 py-0.5 rounded-full ${filter === f ? 'bg-primary/20 text-primary' : 'bg-base-300 text-base-content/60'}`}>
                  {tabCounts[f] || 0}
                </span>
              </button>
            ))}
          </div>
          {/* Mobile Count (Left) & Dropdown (Right) */}
          <div className="sm:hidden flex items-center justify-between gap-2 w-full bg-base-200 p-1.5 rounded-xl border border-base-300 shadow-sm">
             <div className="px-3 py-2 bg-base-100 rounded-lg flex items-center gap-1.5 shrink-0 shadow-sm border border-base-300">
               <Users className="h-4 w-4 text-primary" />
               <span className="font-bold text-sm text-base-content">{totalParticipants}</span>
             </div>
             <Dropdown
                options={[
                  { label: "Daily", value: "daily" },
                  { label: "Weekly", value: "weekly" },
                  { label: "Monthly", value: "monthly" },
                  { label: "All Time", value: "all_time" }
                ]}
                value={filter}
                onChange={(val) => setFilter(val)}
                className="flex-1"
             />
          </div>
        </div>
      </div>

      {/* Top 3 Podium (Decorated) */}
      <div className="relative p-0 bg-transparent border-0 shadow-none sm:pt-18 sm:pb-8 sm:px-4 flex flex-col sm:flex-row justify-start sm:justify-center items-stretch sm:items-end sm:max-h-[60vh] gap-3 sm:gap-4 sm:bg-base-100 sm:rounded-3xl sm:border sm:border-base-300 sm:shadow-sm overflow-hidden group">

        {loading && (
          <div className="absolute inset-0 z-50 bg-base-100/60 backdrop-blur-sm flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        )}

        {/* Abstract BG */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-50">
          <div className="absolute -top-[50%] left-[20%] w-[50%] h-[150%] bg-warning/10 rounded-full blur-3xl transform -rotate-12 transition-transform duration-1000 group-hover:scale-110"></div>
          <div className="absolute top-[20%] right-[10%] w-[40%] h-[100%] bg-primary/5 rounded-full blur-3xl transform rotate-45 transition-transform duration-1000 group-hover:scale-110"></div>
        </div>

        {/* Rank 2 (Silver) */}
        <div className="flex flex-row sm:flex-col items-center sm:flex-1 min-w-0 w-full sm:max-w-[140px] z-10 animate-in slide-in-from-bottom-8 duration-700 delay-100 order-2 sm:order-1 bg-base-200/50 sm:bg-transparent rounded-2xl sm:rounded-none p-3 sm:p-0 gap-4 sm:gap-0">
          <div className="relative sm:mb-4 group-hover:-translate-y-2 transition-transform duration-500 shrink-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-slate-200 to-slate-400 p-1 shadow-lg">
              <div className="w-full h-full rounded-full bg-base-100 flex items-center justify-center font-bold text-2xl text-slate-500 overflow-hidden">
                {podiumData[1].avatar ? <img src={podiumData[1].avatar} alt="" className="w-full h-full object-cover" /> : podiumData[1].name.charAt(0)}
              </div>
            </div>
            <div className="absolute -bottom-2 -right-2 sm:-bottom-3 sm:-right-3 bg-slate-300 rounded-full p-2 shadow-lg ring-4 ring-base-100 flex items-center justify-center w-8 h-8 sm:w-auto sm:h-auto">
              <Medal className="w-5 h-5 text-slate-700 hidden sm:block" />
              <span className="font-black text-slate-700 sm:hidden">2</span>
            </div>
          </div>
          <div className="text-left sm:text-center sm:mb-3 flex-1 min-w-0 w-full px-1">
            <p className="font-extrabold text-base-content truncate w-full sm:px-2 text-base sm:text-lg">
              {podiumData[1].name}
            </p>
            <p className="text-sm font-bold text-primary flex items-center justify-start sm:justify-center gap-1">
              <TrendingUp size={14} /> {podiumData[1].average}%
            </p>
          </div>
          <div className="hidden sm:flex w-full bg-gradient-to-t from-slate-200/40 to-slate-100/10 h-32 rounded-t-2xl border-t border-l border-r border-slate-300/50 items-end justify-center pb-4 backdrop-blur-sm">
            <span className="text-5xl font-black text-slate-400/50">2</span>
          </div>
        </div>

        {/* Rank 1 (Gold) */}
        <div className="flex flex-row sm:flex-col items-center sm:flex-1 min-w-0 w-full sm:max-w-[160px] z-20 sm:-mt-8 animate-in slide-in-from-bottom-12 duration-700 order-1 sm:order-2 bg-warning/10 sm:bg-transparent rounded-2xl sm:rounded-none p-3 sm:p-0 gap-4 sm:gap-0 border border-warning/20 sm:border-none">
          <div className="relative sm:mb-4 group-hover:-translate-y-4 transition-transform duration-500 shrink-0">
            <div className="absolute -inset-4 bg-warning/20 rounded-full blur-xl animate-pulse hidden sm:block"></div>
            <div className="w-16 h-16 sm:w-28 sm:h-28 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 p-1 sm:p-1.5 shadow-xl sm:shadow-2xl relative">
              <div className="w-full h-full rounded-full bg-base-100 flex items-center justify-center font-black text-2xl sm:text-4xl text-warning overflow-hidden">
                {podiumData[0].avatar ? <img src={podiumData[0].avatar} alt="" className="w-full h-full object-cover" /> : podiumData[0].name.charAt(0)}
              </div>
            </div>
            <div className="absolute -bottom-2 -right-2 sm:-bottom-4 sm:-right-2 bg-gradient-to-br from-yellow-400 to-amber-600 rounded-full p-2 sm:p-2.5 shadow-lg sm:shadow-xl ring-4 ring-base-100 flex items-center justify-center w-8 h-8 sm:w-auto sm:h-auto">
              <Trophy className="w-6 h-6 text-white hidden sm:block" />
              <span className="font-black text-white text-sm sm:hidden">1</span>
            </div>
          </div>
          <div className="text-left sm:text-center sm:mb-4 flex-1 min-w-0 w-full px-1">
            <p className="font-black text-base-content truncate w-full sm:px-2 text-base sm:text-xl">
              {podiumData[0].name}
            </p>
            <p className="text-sm sm:text-base font-bold text-warning flex items-center justify-start sm:justify-center gap-1">
              <Award size={16} /> {podiumData[0].average}%
            </p>
          </div>
          <div className="hidden sm:flex w-full bg-gradient-to-t from-warning/30 to-warning/5 h-44 rounded-t-2xl border-t border-l border-r border-warning/30 items-end justify-center pb-6 backdrop-blur-sm shadow-[0_-10px_40px_-15px_rgba(252,211,77,0.3)]">
            <span className="text-7xl font-black text-warning/40">1</span>
          </div>
        </div>

        {/* Rank 3 (Bronze) */}
        <div className="flex flex-row sm:flex-col items-center sm:flex-1 min-w-0 w-full sm:max-w-[140px] z-10 animate-in slide-in-from-bottom-8 duration-700 delay-200 order-3 sm:order-3 bg-base-200/50 sm:bg-transparent rounded-2xl sm:rounded-none p-3 sm:p-0 gap-4 sm:gap-0">
          <div className="relative sm:mb-4 group-hover:-translate-y-2 transition-transform duration-500 shrink-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-orange-300 to-red-400 p-1 shadow-lg">
              <div className="w-full h-full rounded-full bg-base-100 flex items-center justify-center font-bold text-2xl text-orange-500 overflow-hidden">
                {podiumData[2].avatar ? <img src={podiumData[2].avatar} alt="" className="w-full h-full object-cover" /> : podiumData[2].name.charAt(0)}
              </div>
            </div>
            <div className="absolute -bottom-2 -right-2 sm:-bottom-3 sm:-right-3 bg-orange-400 rounded-full p-2 shadow-lg ring-4 ring-base-100 flex items-center justify-center w-8 h-8 sm:w-auto sm:h-auto">
              <Medal className="w-5 h-5 text-white hidden sm:block" />
              <span className="font-black text-white sm:hidden">3</span>
            </div>
          </div>
          <div className="text-left sm:text-center sm:mb-3 flex-1 min-w-0 w-full px-1">
            <p className="font-extrabold text-base-content truncate w-full sm:px-2 text-base sm:text-lg">
              {podiumData[2].name}
            </p>
            <p className="text-sm font-bold text-primary flex items-center justify-start sm:justify-center gap-1">
              <TrendingUp size={14} /> {podiumData[2].average}%
            </p>
          </div>
          <div className="hidden sm:flex w-full bg-gradient-to-t from-orange-200/30 to-orange-100/5 h-24 rounded-t-2xl border-t border-l border-r border-orange-300/40 items-end justify-center pb-3 backdrop-blur-sm">
            <span className="text-4xl font-black text-orange-500/40">3</span>
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-base-100 rounded-2xl shadow-sm border border-base-300">

        {/* Table Toolbar */}
        <div className="py-3 px-3.5 sm:px-8 border-b border-base-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 bg-base-200/30 relative z-30">
          <h3 className="text-xl font-bold text-base-content flex items-center gap-2">
            <Users className="text-primary" /> All Rankings
          </h3>

          <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">

            {/* Search */}
            <div className="relative w-full sm:w-64 group">
              <Search className="w-4 h-4 text-base-content/50 absolute left-3 top-1/2 transform -translate-y-1/2 group-focus-within:text-primary transition-colors" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student..."
                className="w-full pl-9 pr-4 py-2 text-sm bg-base-100 border border-base-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
              />
            </div>

            {/* Category Selector */}
            <div className="flex items-center gap-3 w-full sm:w-48">
              <span className="text-sm font-medium text-base-content/70 whitespace-nowrap">Topic:</span>
              <Dropdown
                options={[
                  { label: "All Topics", value: "all" },
                  ...categories.map(c => ({
                    label: c.charAt(0).toUpperCase() + c.slice(1),
                    value: c
                  }))
                ]}
                value={selectedCategory}
                onChange={(val) => setSelectedCategory(val)}
                className="w-full"
              />
            </div>

            {/* View Limit Selector */}
            <div className="flex items-center gap-3 w-full sm:w-48">
              <span className="text-sm font-medium text-base-content/70 whitespace-nowrap">View:</span>
              <Dropdown
                options={[
                  { label: "Top 10", value: 10 },
                  { label: "Top 50", value: 50 },
                  { label: "Top 100", value: 100 },
                  { label: "All Students", value: "all" }
                ]}
                value={viewLimit}
                onChange={(val) => setViewLimit(val)}
                className="w-full"
              />
            </div>


            {data.length > 0 && (
              <button
                onClick={() => {
                  setDeleteModalData({ type: "clear" });
                  setDeleteConfirmText("");
                }}
                className="px-4 py-2 bg-error/10 text-error rounded-lg hover:bg-error hover:text-white transition-all font-bold flex items-center gap-2 whitespace-nowrap"
              >
                <Trash2 size={16} />
                Clear {filter.replace("_", " ")}
              </button>
            )}

          </div>
        </div>

        {/* Real Table */}
        <div className="overflow-auto relative max-h-[78vh] scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-100 rounded-b-2xl">
          {loading && (
            <div className="absolute inset-0 z-20 bg-base-100/60 backdrop-blur-sm flex items-center justify-center rounded-b-2xl">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
          )}
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-base-200 text-base-content/80 text-sm border-b border-base-300">
                <th className="p-2 font-semibold w-10 sm:w-12 text-center whitespace-nowrap">#</th>
                <th className="p-2 font-semibold whitespace-nowrap">Student</th>
                <th className="p-2 font-semibold text-center whitespace-nowrap hidden md:table-cell">Quizzes</th>
                <th className="p-2 font-semibold text-right whitespace-nowrap">Accuracy</th>
                <th className="p-2 font-semibold text-right whitespace-nowrap w-16">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200 relative">
              {tableData.length === 0 ? (
                <tr>
                  <td colSpan="4" className="py-12 text-center text-base-content/50">
                    No students found matching your criteria.
                  </td>
                </tr>
              ) : (
                tableData.map((student, idx) => {
                  const actualRank = baseData.findIndex(s => s.id === student.id) + 1;
                  return (
                    <tr
                      key={student.id}
                      className={`group animate-in fade-in slide-in-from-bottom-2 ${student.isCurrentUser
                        ? "bg-primary/5 hover:bg-primary/10"
                        : "hover:bg-base-200"
                        }`}
                      style={{ animationFillMode: 'both', animationDelay: `${idx * 50}ms` }}
                    >
                      {/* Rank */}
                      <td className="p-2 text-center whitespace-nowrap">
                        <span className={`inline-block px-2 py-1 rounded-md text-xs sm:text-sm font-black ${student.isCurrentUser ? "bg-primary text-white" : "text-base-content/50 bg-transparent sm:bg-base-200"}`}>
                          {actualRank}
                        </span>
                      </td>

                      {/* Student Info */}
                      <td className="p-2 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className={`font-bold text-sm ${student.isCurrentUser ? "text-primary" : "text-base-content"}`}>
                                {student.name}
                              </span>
                              {student.isCurrentUser && (
                                <span className="px-1.5 py-0.5 rounded-full bg-primary/20 text-primary text-[9px] font-black uppercase tracking-wider">
                                  You
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-base-content/50 md:hidden block">
                              {student.quizzes} Quizzes
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Quizzes Taken */}
                      <td className="p-2 text-center hidden md:table-cell whitespace-nowrap">
                        <span className="font-semibold text-base-content/70">{student.quizzes}</span>
                      </td>

                      {/* Accuracy */}
                      <td className="p-2 text-right">
                        <span className={`text-sm font-black ${student.average >= 80 ? "text-success" :
                          student.average >= 50 ? "text-warning" : "text-error"
                          }`}>
                          {student.average}%
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="p-2 text-right">
                        <button
                          onClick={(e) => handleDeleteStudent(e, student.name)}
                          className="p-1.5 rounded-lg text-error/70 hover:bg-error/10 hover:text-error transition-colors inline-flex"
                          title="Remove Student"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {/* Footer note if limited */}
          {viewLimit !== "all" && baseData.length > viewLimit && (
            <div className="px-4 py-2 text-center border-t border-base-300 bg-base-200/20">
              <p className="text-sm text-base-content/60">
                Showing top {viewLimit} students. Select "All Students" to see everyone.
              </p>
            </div>
          )}
        </div>
      </div>

      {deleteModalData && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-base-100 p-6 rounded-2xl shadow-xl max-w-sm w-full border border-base-300">
            <h3 className="text-lg font-bold text-base-content mb-2">
              {deleteModalData.type === "clear" ? `Clear ${filter.replace("_", " ")}?` : "Remove Student?"}
            </h3>
            <p className="text-base-content/70 mb-4 text-sm">
              {deleteModalData.type === "clear"
                ? `Are you sure you want to clear your ${filter.replace("_", " ")} leaderboard? This will delete quiz history for this period.`
                : `Are you sure you want to remove ${deleteModalData.name} from the leaderboard?`}{" "}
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
    </div>
  );
};

export default Leaderboard;
