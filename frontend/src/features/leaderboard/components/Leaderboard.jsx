import React, { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { Trophy, Medal, Search, Loader2, Users, ChevronDown, Award, TrendingUp, Trash2, Crown, User, Target } from "lucide-react";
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
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-base-content tracking-tight flex items-center gap-3">
            <Trophy className="text-warning h-6 w-6 shrink-0" />
            Global Leaderboard
          </h1>
          <p className="text-sm text-base-content/70 flex items-center gap-2 mt-0.5">
            <Users className="h-4 w-4 shrink-0" />
            <span className="font-semibold text-primary">{totalParticipants}</span> students participated this period.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          {/* Tablet & Desktop Tabs + Clear Button */}
          <div className="hidden sm:flex items-center gap-2.5 w-full lg:w-auto">
            <div className="flex bg-base-200 p-1.5 gap-1.5 lg:gap-2 rounded-xl border border-base-300 shadow-sm flex-1 lg:flex-initial justify-between lg:justify-start">
              {["daily", "weekly", "monthly", "all_time"].map((f) => {
                const isActive = filter === f;
                return (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`relative isolate px-3 lg:px-5 py-2 text-xs lg:text-sm font-bold rounded-lg capitalize transition-colors duration-200 flex items-center justify-center gap-1.5 lg:gap-2 whitespace-nowrap flex-1 lg:flex-initial cursor-pointer ${
                      isActive
                        ? "text-primary-content"
                        : "text-base-content/60 hover:text-base-content hover:bg-base-300/40"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="leaderboardPeriodSlider"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="pointer-events-none absolute inset-0 z-0 rounded-lg bg-primary shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{f.replace("_", " ")}</span>
                    <span
                      className={`relative z-10 text-[10px] px-2 py-0.5 rounded-full ${
                        isActive ? "bg-black/15 text-primary-content" : "bg-base-300 text-base-content/60"
                      }`}
                    >
                      {tabCounts[f] || 0}
                    </span>
                  </button>
                );
              })}
            </div>

            {data.length > 0 && (
              <button
                onClick={() => {
                  setDeleteModalData({ type: "clear" });
                  setDeleteConfirmText("");
                }}
                className="px-3.5 py-2.5 bg-error/10 text-error border border-error/25 rounded-xl hover:bg-error hover:text-white transition-all font-bold text-xs lg:text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 size={15} />
                Clear {filter.replace("_", " ")}
              </button>
            )}
          </div>
          {/* Mobile Dropdown (Left) + Clear Button (Right) */}
          <div className="sm:hidden flex items-center gap-2 w-full">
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
             {data.length > 0 && (
               <button
                 onClick={() => {
                   setDeleteModalData({ type: "clear" });
                   setDeleteConfirmText("");
                 }}
                 className="px-3 py-2 bg-error/10 text-error border border-error/25 rounded-xl hover:bg-error hover:text-white transition-all font-bold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
               >
                 <Trash2 size={14} />
                 Clear {filter.replace("_", " ")}
               </button>
             )}
          </div>
        </div>
      </div>

      {/* Top 3 Podium */}
      <div className="relative p-3.5 sm:p-6 bg-gradient-to-b from-base-100 via-base-100 to-primary/10 rounded-2xl sm:rounded-3xl border border-base-300 shadow-sm overflow-hidden">
        <div className="pointer-events-none hidden md:block absolute -bottom-12 left-1/2 -translate-x-1/2 w-3/4 h-36 bg-primary/15 rounded-full blur-3xl" />
        {loading && (
          <div className="absolute inset-0 z-50 bg-base-100/60 backdrop-blur-sm flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        )}

        {/* Mobile (< md): 3D Tournament Stacked 1st, 2nd, 3rd Cards */}
        <div className="relative z-10 flex flex-col gap-3 md:hidden">
          {[
            {
              item: podiumData[0],
              rank: 1,
              cardClass: "border-amber-300/80 bg-gradient-to-r from-amber-500/95 via-yellow-600/90 to-amber-800 shadow-[0_10px_24px_-6px_rgba(251,191,36,0.45)]",
              badgeClass: "bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-600 text-amber-950 border-amber-100",
              crownClass: "text-amber-200",
              pillClass: "bg-amber-950/35 border-amber-200/60 text-amber-100",
            },
            {
              item: podiumData[1],
              rank: 2,
              cardClass: "border-blue-400/65 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-800 shadow-[0_10px_24px_-6px_rgba(59,130,246,0.35)]",
              badgeClass: "bg-gradient-to-br from-slate-100 via-slate-300 to-slate-500 text-slate-950 border-white/60",
              crownClass: "text-slate-200",
              pillClass: "bg-blue-400/20 border-blue-300/50 text-blue-100",
            },
            {
              item: podiumData[2],
              rank: 3,
              cardClass: "border-orange-400/65 bg-gradient-to-r from-orange-950 via-amber-900/90 to-stone-900 shadow-[0_10px_24px_-6px_rgba(249,115,22,0.35)]",
              badgeClass: "bg-gradient-to-br from-orange-300 via-amber-500 to-orange-700 text-white border-orange-200/60",
              crownClass: "text-orange-300",
              pillClass: "bg-orange-400/20 border-orange-300/50 text-orange-100",
            },
          ].map(({ item, rank, cardClass, badgeClass, crownClass, pillClass }) => (
            <div
              key={rank}
              className={`relative rounded-[20px] border-2 p-3.5 flex items-center justify-between gap-3 overflow-hidden ring-1 ring-inset ring-white/20 ${cardClass}`}
            >
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-black/25" />

              <div className="relative z-10 flex items-center gap-2.5 min-w-0">
                <div className="flex flex-col items-center shrink-0">
                  <Crown size={14} className={`${crownClass} -mb-0.5`} fill="currentColor" />
                  <div className={`w-7 h-7 rounded-full border ${badgeClass} font-black text-xs flex items-center justify-center shadow-md`}>
                    {rank}
                  </div>
                </div>

                <div className="w-10 h-10 rounded-full bg-gradient-to-b from-slate-800 via-slate-900 to-black border-2 border-white/30 flex items-center justify-center text-white font-black text-lg shrink-0 overflow-hidden shadow-[inset_0_2px_4px_rgba(255,255,255,0.2),0_4px_10px_rgba(0,0,0,0.45)]">
                  {item.avatar ? <img src={item.avatar} alt="" className="w-full h-full object-cover" /> : item.name.charAt(0).toUpperCase()}
                </div>

                <p className="font-extrabold text-white truncate text-sm drop-shadow-sm">{item.name}</p>
              </div>

              <span className={`relative z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-extrabold shrink-0 backdrop-blur-sm ${pillClass}`}>
                <Target size={12} /> {item.average}%
              </span>
            </div>
          ))}
        </div>

        {/* Tablet & Desktop (md+): 2nd (Left) - 1st (Center, Largest) - 3rd (Right) */}
        <div className="relative z-10 hidden md:grid grid-cols-3 gap-4 lg:gap-7 items-end pt-12 pb-3 max-w-4xl mx-auto">
          {[
            {
              rank: 2,
              item: podiumData[1],
              orderClass: "order-1",
              heightClass: "h-48 lg:h-52",
              cardBg: "bg-gradient-to-br from-slate-900 via-blue-950 to-slate-800 border-blue-400/65 shadow-[0_18px_40px_-10px_rgba(59,130,246,0.45)]",
              crownColor: "text-slate-200",
              badgeBg: "bg-gradient-to-br from-slate-100 via-slate-300 to-slate-500 text-slate-950 border-white/60",
              avatarBg: "bg-gradient-to-br from-blue-400/35 to-slate-300/20 border-blue-300/70 text-white",
              pillBg: "bg-blue-400/20 border-blue-300/50 text-blue-100",
              pedestalBg: "from-blue-400/45 via-slate-500/30 to-slate-900/70 border-blue-300/45 shadow-[0_12px_28px_-4px_rgba(59,130,246,0.45)]",
              isFirst: false,
            },
            {
              rank: 1,
              item: podiumData[0],
              orderClass: "order-2",
              heightClass: "h-56 lg:h-60",
              cardBg: "bg-gradient-to-br from-amber-500/95 via-yellow-600/90 to-amber-800 border-amber-300/85 shadow-[0_22px_48px_-10px_rgba(251,191,36,0.55)]",
              crownColor: "text-amber-300",
              badgeBg: "bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-600 text-amber-950 border-amber-100",
              avatarBg: "bg-gradient-to-br from-amber-300/40 to-yellow-500/25 border-amber-200/80 text-white",
              pillBg: "bg-amber-950/35 border-amber-200/60 text-amber-100",
              pedestalBg: "from-amber-300/60 via-yellow-500/40 to-amber-900/70 border-amber-200/60 shadow-[0_14px_34px_-4px_rgba(251,191,36,0.55)]",
              isFirst: true,
            },
            {
              rank: 3,
              item: podiumData[2],
              orderClass: "order-3",
              heightClass: "h-44 lg:h-48",
              cardBg: "bg-gradient-to-br from-orange-950 via-amber-900/90 to-stone-900 border-orange-400/65 shadow-[0_18px_40px_-10px_rgba(249,115,22,0.45)]",
              crownColor: "text-orange-300",
              badgeBg: "bg-gradient-to-br from-orange-300 via-amber-500 to-orange-700 text-white border-orange-200/60",
              avatarBg: "bg-gradient-to-br from-orange-400/35 to-amber-600/25 border-orange-300/70 text-white",
              pillBg: "bg-orange-400/20 border-orange-300/50 text-orange-100",
              pedestalBg: "from-orange-400/45 via-amber-700/35 to-stone-900/70 border-orange-300/45 shadow-[0_12px_28px_-4px_rgba(249,115,22,0.45)]",
              isFirst: false,
            },
          ].map(({ rank, item, orderClass, heightClass, cardBg, crownColor, badgeBg, avatarBg, pillBg, pedestalBg, isFirst }) => (
            <div
              key={rank}
              className={`${orderClass} group flex flex-col items-center transition-all duration-300 hover:-translate-y-2`}
            >
              <div
                className={`${heightClass} ${cardBg} w-full relative rounded-[22px] border-2 p-4 flex flex-col items-center justify-center gap-2.5 text-center backdrop-blur-md ring-1 ring-inset ring-white/25 transition-transform duration-300 group-hover:[transform:perspective(900px)_rotateX(3deg)]`}
              >
                {/* 3D Inner Glossy Reflection */}
                <div className="pointer-events-none absolute inset-0 rounded-[20px] bg-gradient-to-br from-white/25 via-transparent to-black/30" />

                {/* Floating Crown + Circular Rank Badge */}
                <div className="absolute -top-8 left-1/2 -translate-x-1/2 flex flex-col items-center z-20">
                  <motion.div
                    animate={{ y: [0, -4, 0] }}
                    transition={{ duration: 2.8 + rank * 0.3, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <Crown size={isFirst ? 26 : 20} className={`${crownColor} drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]`} fill="currentColor" />
                  </motion.div>
                  <div className="relative flex items-center justify-center -mt-1">
                    {isFirst && (
                      <Award size={44} className="absolute text-amber-200/70 pointer-events-none -z-10 scale-125" />
                    )}
                    <div className={`w-9 h-9 rounded-full border-2 ${badgeBg} font-black text-sm flex items-center justify-center shadow-lg`}>
                      {rank}
                    </div>
                  </div>
                </div>

                {/* Circular User Avatar / 3D Dark Initial Placeholder */}
                <div className={`relative z-10 w-14 h-14 rounded-full border-2 flex items-center justify-center font-black text-2xl lg:text-3xl overflow-hidden mt-3 bg-gradient-to-b from-slate-800 via-slate-900 to-black text-white shadow-[inset_0_2px_6px_rgba(255,255,255,0.25),0_8px_18px_rgba(0,0,0,0.55)] ${avatarBg}`}>
                  {item.avatar ? (
                    <img src={item.avatar} alt="" className="w-full h-full object-cover" />
                  ) : (
                    item.name.charAt(0).toUpperCase()
                  )}
                </div>

                {/* Student Name */}
                <p className="relative z-10 font-extrabold text-white text-sm lg:text-base whitespace-nowrap max-w-full px-1 drop-shadow-sm">
                  {item.name}
                </p>

                {/* Accuracy Pill */}
                <span className={`relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border text-xs font-extrabold backdrop-blur-sm ${pillBg}`}>
                  <Target size={13} /> {item.average}%
                </span>
              </div>

              {/* Layered 3D Pedestal Base */}
              <div className={`w-[88%] h-5 lg:h-6 -mt-1 rounded-b-[100%] border-t border-white/30 border-x border-b bg-gradient-to-b ${pedestalBg}`} />
            </div>
          ))}
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-base-100 rounded-2xl shadow-sm border border-base-300 overflow-hidden">

        {/* Table Toolbar */}
        <div className="py-3 px-3 sm:px-6 border-b border-base-300 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3 bg-base-200/30 relative z-30">
          <div className="flex items-center justify-between gap-3 w-full lg:w-auto lg:flex-1">
            <h3 className="text-lg sm:text-xl font-bold text-base-content flex items-center gap-2 shrink-0">
              <Users className="text-primary" /> All Rankings
            </h3>

            {/* Search (right side of All Rankings on sm/md, inline on lg) */}
            <div className="relative w-44 sm:w-60 lg:w-64 group">
              <Search className="w-4 h-4 text-base-content/50 absolute left-3 top-1/2 transform -translate-y-1/2 group-focus-within:text-primary transition-colors" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student..."
                className="w-full pl-9 pr-3 py-1.5 sm:py-2 text-xs sm:text-sm bg-base-100 border border-base-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-end sm:items-center gap-2 sm:gap-3 w-full lg:w-auto shrink-0">
            {/* Category Selector */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-1.5 w-full sm:w-auto">
              <span className="text-[11px] sm:text-sm font-semibold sm:font-medium text-base-content/65 sm:text-base-content/70 whitespace-nowrap">Topic</span>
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
                className="w-full sm:min-w-[150px]"
              />
            </div>

            {/* View Limit Selector */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-1.5 w-full sm:w-auto">
              <span className="text-[11px] sm:text-sm font-semibold sm:font-medium text-base-content/65 sm:text-base-content/70 whitespace-nowrap">View</span>
              <Dropdown
                options={[
                  { label: "Top 10", value: 10 },
                  { label: "Top 50", value: 50 },
                  { label: "Top 100", value: 100 },
                  { label: "All Students", value: "all" }
                ]}
                value={viewLimit}
                onChange={(val) => setViewLimit(val)}
                className="w-full sm:min-w-[130px]"
              />
            </div>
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
              <tr className="bg-primary/15 text-base-content/90 text-xs sm:text-sm border-b border-primary/25">
                <th className="py-3 px-2.5 font-bold w-12 text-center whitespace-nowrap">#</th>
                <th className="py-3 px-2.5 font-bold whitespace-nowrap">Student</th>
                <th className="py-3 px-2.5 font-bold text-center whitespace-nowrap hidden md:table-cell">Quizzes</th>
                <th className="py-3 px-2.5 font-bold text-right whitespace-nowrap">
                  <span className="inline-flex items-center gap-1 justify-end">
                    <Target size={13} className="text-primary" /> Accuracy
                  </span>
                </th>
                <th className="py-3 px-2.5 font-bold text-right whitespace-nowrap w-16">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-base-300 relative">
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
                      <td className="p-2.5 text-center whitespace-nowrap">
                        {actualRank === 1 ? (
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-warning text-warning-content text-xs font-black shadow-sm">
                            1
                          </span>
                        ) : actualRank === 2 ? (
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-300 text-slate-900 text-xs font-black shadow-sm">
                            2
                          </span>
                        ) : actualRank === 3 ? (
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-orange-500 text-white text-xs font-black shadow-sm">
                            3
                          </span>
                        ) : (
                          <span className={`inline-block px-2 py-1 rounded-md text-xs sm:text-sm font-black ${student.isCurrentUser ? "bg-primary text-primary-content" : "text-base-content/60 bg-base-200"}`}>
                            {actualRank}
                          </span>
                        )}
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

                      {/* Accuracy Progress Pill */}
                      <td className="p-2.5 text-right">
                        <div className="relative inline-flex items-center justify-center w-20 sm:w-24 h-6 rounded-full bg-base-200 border border-base-300 overflow-hidden">
                          <div
                            className={`absolute inset-y-0 left-0 rounded-full ${
                              student.average >= 80
                                ? "bg-success/80"
                                : student.average >= 50
                                  ? "bg-warning/85"
                                  : "bg-error/80"
                            }`}
                            style={{ width: `${Math.min(100, Math.max(0, student.average))}%` }}
                          />
                          <span className="relative z-10 text-xs font-black text-base-content drop-shadow-sm">
                            {student.average}%
                          </span>
                        </div>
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
