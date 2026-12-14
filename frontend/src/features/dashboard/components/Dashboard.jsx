import React, { useEffect, useState, lazy, Suspense } from "react";
import { Link, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { useLoader } from "../../../hooks/useLoader";
import { useAuth } from "../../../app/providers/AuthContext";
import { useQuiz } from "../../../app/providers/QuizContext";
import { api } from "../../../services/api";
import {
  PlayCircle,
  Play,
  BookOpen,
  Trophy,
  Target,
  ArrowRight,
  QrCode,
} from "lucide-react";
import Loader from "../../../components/common/Loader";
import toast from "react-hot-toast";

// Lazy-load QRScannerModal — html5-qrcode is a large library (~300KB) only
// needed when the user clicks "Join Classroom". Keep it out of the initial chunk.
const QRScannerModal = lazy(() => import("../../../components/common/QRScannerModal"));


const useCountUp = (end, duration = 1000) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTimestamp = null;
    let animationFrame;
    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(easeOut * end));
      if (progress < 1) {
        animationFrame = window.requestAnimationFrame(step);
      }
    };
    animationFrame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(animationFrame);
  }, [end, duration]);

  return count;
};

const StatCard = ({ title, value, icon: Icon, themeColor, suffix = "", to = "#" }) => {
  const themes = {
    orange: {
      bg: "bg-orange-50/50 dark:bg-[#1E140E] border border-orange-400 dark:border-orange-600/60 shadow-lg",
      activeRing: "active:ring-2 active:ring-orange-400/50",
      iconBg: "bg-gradient-to-br from-orange-400 to-orange-500",
      textValue: "text-orange-600 dark:text-orange-400",
      wave: "from-orange-500/5 via-orange-500/5 to-transparent dark:from-orange-500/10 dark:via-orange-500/5",
    },
    blue: {
      bg: "bg-blue-50/50 dark:bg-[#0E1522] border border-blue-400 dark:border-blue-600/60 shadow-lg",
      activeRing: "active:ring-2 active:ring-blue-400/50",
      iconBg: "bg-gradient-to-br from-blue-400 to-blue-500",
      textValue: "text-blue-600 dark:text-blue-400",
      wave: "from-blue-500/5 via-blue-500/5 to-transparent dark:from-blue-500/10 dark:via-blue-500/5",
    },
    purple: {
      bg: "bg-purple-50/50 dark:bg-[#161022] border border-purple-400 dark:border-purple-600/60 shadow-lg",
      activeRing: "active:ring-2 active:ring-purple-400/50",
      iconBg: "bg-gradient-to-br from-purple-400 to-purple-500",
      textValue: "text-purple-600 dark:text-purple-400",
      wave: "from-purple-500/5 via-purple-500/5 to-transparent dark:from-purple-500/10 dark:via-purple-500/5",
    },
    green: {
      bg: "bg-green-50/50 dark:bg-[#0B1812] border border-green-400 dark:border-green-600/60 shadow-lg",
      activeRing: "active:ring-2 active:ring-green-400/50",
      iconBg: "bg-gradient-to-br from-green-400 to-green-500",
      textValue: "text-green-600 dark:text-green-400",
      wave: "from-green-500/5 via-green-500/5 to-transparent dark:from-green-500/10 dark:via-green-500/5",
    }
  };

  const theme = themes[themeColor] || themes.blue;
  const numValue = typeof value === 'number' ? value : 0;
  const displayCount = useCountUp(numValue, 1500);

  return (
    <Link to={to} className={`block rounded-2xl touch-manipulation select-none transition-all duration-150 hover:-translate-y-1 hover:shadow-xl active:scale-[0.96] active:brightness-95 ${theme.activeRing}`}>
      <div className={`relative overflow-hidden rounded-2xl ${theme.bg} p-2 sm:p-5 flex flex-col justify-between group min-h-[90px] sm:min-h-[120px]`}>
        
        {/* Bottom Wave Gradient */}
        <div className={`absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t ${theme.wave} pointer-events-none rounded-b-2xl`}></div>

        {/* Content */}
        <div className="relative z-10 flex flex-col h-full w-full justify-between">
          
          {/* Top Section */}
          <div className="flex justify-between items-start w-full">
            <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl flex items-center justify-center ${theme.iconBg} shadow-lg mb-1 shrink-0`}>
              <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-white drop-shadow-md" />
            </div>
            
            {/* Value */}
            <div className={`text-[28px] sm:text-4xl font-black ${theme.textValue} tracking-tight leading-none mt-1`}>{displayCount}{suffix}</div>
          </div>
          
          {/* Bottom Section */}
          <div className="flex flex-col mt-1 sm:mt-2">
            <h3 className="text-gray-900 dark:text-white font-bold text-[13px] sm:text-sm lg:text-base leading-tight line-clamp-1">{title}</h3>
          </div>
        </div>
      </div>
    </Link>
  );
};

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useLoader(true);
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return; // Wait until user is fully populated from AuthContext
      try {
        const historyData = await api.getQuizHistory();
        setHistory(historyData);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  // Calculate stats
  const totalQuizzes = history.length;

  const getAccuracy = (h) => h.accuracy || 0;

  const bestScore =
    history.length > 0 ? Math.max(...history.map(getAccuracy)) : 0;

  const averageScore =
    history.length > 0
      ? Math.round(
        history.reduce((acc, curr) => acc + getAccuracy(curr), 0) /
        history.length,
      )
      : 0;

  const totalQuestionsSolved = history.reduce(
    (acc, curr) => acc + (curr.totalQuestions || 0),
    0,
  );

  const handleScan = (url, via = "qr") => {
    const raw = (url || "").trim();
    if (!raw) return;

    if (/^[A-Za-z0-9]{6}$/.test(raw)) {
      setIsScannerOpen(false);
      navigate(`/student/join?session=${raw.toUpperCase()}&via=${encodeURIComponent(via)}`);
      return;
    }

    const sessionMatch = raw.match(/[?&]session=([A-Za-z0-9]+)/i);
    if (sessionMatch?.[1]) {
      setIsScannerOpen(false);
      navigate(`/student/join?session=${sessionMatch[1].toUpperCase()}&via=${encodeURIComponent(via)}`);
      return;
    }

    try {
      const urlObj = new URL(raw);
      const sessionParam = urlObj.searchParams.get("session");
      if (sessionParam) {
        setIsScannerOpen(false);
        navigate(`/student/join?session=${sessionParam}&via=${encodeURIComponent(via)}`);
        return;
      }
    } catch {
      // Not a full URL
    }

    toast.error("Invalid classroom QR code. Please scan the class QR or enter the 6-letter code.");
  };

  if (loading) {
    return <Loader message="Loading Dashboard..." />;
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="flex flex-col gap-2 sm:gap-4 pb-4 sm:pb-0">
          {/* Stats Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
            <StatCard
              title="Quizzes Attempted"
              value={totalQuizzes}
              icon={BookOpen}
              themeColor="orange"
              to="/history"
            />
            <StatCard
              title="Average Score"
              value={averageScore}
              suffix="%"
              icon={Target}
              themeColor="blue"
              to="/leaderboard"
            />
            <StatCard
              title="Best Score"
              value={Math.round(bestScore)}
              suffix="%"
              icon={Trophy}
              themeColor="purple"
              to="/leaderboard"
            />
            <StatCard
              title="Questions Solved"
              value={totalQuestionsSolved}
              icon={PlayCircle}
              themeColor="green"
              to="/history"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-2 sm:gap-4">
            {/* Quick Actions */}
            <div className="lg:col-span-1 bg-base-100 rounded-xl shadow-lg border border-base-300 p-2 sm:p-6">
              <h2 className="text-lg font-bold text-base-content mb-4 border-b border-base-300 pb-4">
                Quick Actions
              </h2>
              <div className="space-y-3">
                <Link
                  to="/categories"
                  className="flex items-center justify-between p-4 rounded-lg border border-base-300 hover:border-primary hover:bg-primary/5 hover:scale-[1.01] active:scale-[0.97] active:border-primary active:ring-2 active:ring-primary/40 active:bg-primary/10 transition-all duration-150 group touch-manipulation select-none"
                >
                  <div className="flex items-center">
                    <div className="bg-primary/20 p-2 rounded-lg text-primary mr-4 transition-transform duration-150 group-hover:scale-105 group-active:scale-95">
                      <Play size={20} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-base-content group-hover:text-primary transition-colors">
                        Start New Quiz
                      </h4>
                      <p className="text-sm text-base-content/70 hidden sm:block">
                        Choose a topic and begin
                      </p>
                    </div>
                  </div>
                  <ArrowRight
                    size={20}
                    className="text-base-content/30 group-hover:text-primary group-hover:translate-x-1 group-active:translate-x-1.5 transition-all duration-150"
                  />
                </Link>

                <Link
                  to="/history"
                  className="flex items-center justify-between p-4 rounded-lg border border-base-300 hover:border-primary hover:bg-primary/5 hover:scale-[1.01] active:scale-[0.97] active:border-primary active:ring-2 active:ring-primary/40 active:bg-primary/10 transition-all duration-150 group touch-manipulation select-none"
                >
                  <div className="flex items-center">
                    <div className="bg-primary/20 p-2 rounded-md mr-3 transition-transform duration-150 group-hover:scale-105 group-active:scale-95">
                      <BookOpen className="w-5 h-5 text-primary" />
                    </div>
                    <span className="font-medium text-base-content group-hover:text-primary transition-colors">
                      Review History
                    </span>
                  </div>
                  <ArrowRight
                    size={20}
                    className="text-base-content/30 group-hover:text-primary group-hover:translate-x-1 group-active:translate-x-1.5 transition-all duration-150"
                  />
                </Link>

                <Link
                  to="/leaderboard"
                  className="flex items-center justify-between p-4 rounded-lg border border-base-300 hover:border-purple-500 hover:bg-purple-500/5 hover:scale-[1.01] active:scale-[0.97] active:border-purple-500 active:ring-2 active:ring-purple-500/40 active:bg-purple-500/10 transition-all duration-150 group touch-manipulation select-none"
                >
                  <div className="flex items-center">
                    <div className="bg-purple-500/20 p-2 rounded-md mr-3 text-purple-500 transition-transform duration-150 group-hover:scale-105 group-active:scale-95">
                      <Trophy className="w-5 h-5" />
                    </div>
                    <span className="font-medium text-base-content group-hover:text-purple-500 transition-colors">
                      Global Leaderboard
                    </span>
                  </div>
                  <ArrowRight
                    size={20}
                    className="text-base-content/30 group-hover:text-purple-500 group-hover:translate-x-1 group-active:translate-x-1.5 transition-all duration-150"
                  />
                </Link>

                <button
                  onClick={() => setIsScannerOpen(true)}
                  className="w-full flex items-center justify-between p-4 rounded-lg border border-base-300 hover:border-success hover:bg-success/5 hover:scale-[1.01] active:scale-[0.97] active:border-success active:ring-2 active:ring-success/40 active:bg-success/10 transition-all duration-150 group text-left cursor-pointer touch-manipulation select-none"
                >
                  <div className="flex items-center">
                    <div className="bg-success/20 p-2 rounded-lg text-success mr-4 transition-transform duration-150 group-hover:scale-105 group-active:scale-95">
                      <QrCode size={20} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-base-content group-hover:text-success transition-colors">
                        Join Classroom
                      </h4>
                      <p className="text-sm text-base-content/70 hidden sm:block">
                        Scan QR to join instantly
                      </p>
                    </div>
                  </div>
                  <ArrowRight
                    size={20}
                    className="text-base-content/30 group-hover:text-success group-hover:translate-x-1 group-active:translate-x-1.5 transition-all duration-150"
                  />
                </button>
              </div>
            </div>

            {/* Recent Attempts */}
            <div className="lg:col-span-2 bg-base-100 rounded-xl shadow-lg border border-base-300 p-3 sm:p-6">
              <div className="flex items-center justify-between border-b border-base-300 mb-3 sm:mb-4 pb-3 sm:pb-4">
                <h2 className="text-lg font-bold text-base-content">
                  Recent Attempts
                </h2>
                <Link
                  to="/history"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-primary/30 text-primary text-xs font-semibold hover:border-primary hover:bg-primary hover:text-white active:scale-95 active:bg-primary active:text-white active:border-primary active:ring-2 active:ring-primary/40 transition-all duration-150 group/btn touch-manipulation select-none"
                >
                  View all
                  <ArrowRight className="w-3 h-3 translate-x-0 group-hover/btn:translate-x-0.5 transition-transform duration-200" />
                </Link>
              </div>

              {loading ? (
                <div className="animate-pulse space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-16 bg-base-200 rounded-lg"></div>
                  ))}
                </div>
              ) : history.length === 0 ? (
                <div className="text-center py-8 text-base-content/70">
                  <p>You haven't taken any quizzes yet.</p>
                  <Link
                    to="/categories"
                    className="text-primary hover:underline mt-2 inline-block"
                  >
                    Take your first quiz!
                  </Link>
                </div>
              ) : (
                <>
                  {/* Mobile Compact List (< sm) */}
                  <div className="sm:hidden divide-y divide-base-300">
                    {history.slice(0, 5).map((attempt, index) => {
                      const title = attempt.categoryId || attempt.category || "Unknown";
                      const accuracy = Math.round(getAccuracy(attempt));
                      return (
                        <div
                          key={attempt._id || index}
                          className="py-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1">
                            <p
                              className="font-semibold text-sm text-base-content capitalize truncate"
                              title={title}
                            >
                              {title}
                            </p>
                            <div className="flex items-center gap-2 mt-1 text-xs">
                              <span
                                className={`font-bold ${accuracy >= 70 ? "text-success" : "text-warning"}`}
                              >
                                {accuracy}%
                              </span>
                              <span className="text-base-content/30">•</span>
                              <span className="text-base-content/60">
                                {new Date(attempt.createdAt || attempt.date).toLocaleDateString()}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 text-[10px] rounded-full capitalize ${
                                  attempt.difficulty === "easy"
                                    ? "bg-success/20 text-success"
                                    : attempt.difficulty === "medium"
                                      ? "bg-warning/20 text-warning"
                                      : "bg-error/20 text-error"
                                }`}
                              >
                                {attempt.difficulty || "all"}
                              </span>
                            </div>
                          </div>
                          <Link
                            to={`/quiz/${attempt._id}/review`}
                            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-primary/30 text-primary text-xs font-semibold hover:border-primary hover:bg-primary hover:text-white active:scale-95 active:bg-primary active:text-white active:border-primary active:ring-2 active:ring-primary/40 transition-all duration-150 group/btn touch-manipulation select-none"
                          >
                            Review
                            <ArrowRight className="w-3 h-3 translate-x-0 group-hover/btn:translate-x-0.5 transition-transform duration-200" />
                          </Link>
                        </div>
                      );
                    })}
                  </div>

                  {/* Tablet / Desktop Table (sm+) */}
                  <div className="hidden sm:block overflow-x-auto">
                    <table className="w-full table-fixed divide-y divide-base-300">
                      <thead>
                        <tr className="border-b border-base-300">
                          <th className="px-3 py-3 text-left text-xs font-medium text-base-content/70 uppercase tracking-wider w-[44%]">
                            Quiz
                          </th>
                          <th className="px-3 py-3 text-left text-xs font-medium text-base-content/70 uppercase tracking-wider w-[16%]">
                            Score
                          </th>
                          <th className="px-3 py-3 text-left text-xs font-medium text-base-content/70 uppercase tracking-wider w-[20%]">
                            Date
                          </th>
                          <th className="px-3 py-3 text-right text-xs font-medium text-base-content/70 uppercase tracking-wider w-[20%]">
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-base-300">
                        {history.slice(0, 5).map((attempt, index) => {
                          const title = attempt.categoryId || attempt.category || "Unknown";
                          return (
                            <tr
                              key={attempt._id || index}
                              className="group hover:bg-base-200 transition-colors"
                            >
                              <td className="px-3 py-3.5">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className="font-medium text-base-content capitalize truncate"
                                    title={title}
                                  >
                                    {title}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 text-xs rounded-full shrink-0 ${attempt.difficulty === "easy"
                                      ? "bg-success/20 text-success"
                                      : attempt.difficulty === "medium"
                                        ? "bg-warning/20 text-warning"
                                        : "bg-error/20 text-error"
                                      }`}
                                  >
                                    {attempt.difficulty || 'all'}
                                  </span>
                                </div>
                              </td>
                              <td className="px-3 py-3.5 whitespace-nowrap">
                                <span
                                  className={`font-semibold ${getAccuracy(attempt) >= 70 ? "text-success" : "text-warning"}`}
                                >
                                  {Math.round(getAccuracy(attempt))}%
                                </span>
                              </td>
                              <td className="px-3 py-3.5 whitespace-nowrap text-sm text-base-content/70">
                                {new Date(attempt.createdAt || attempt.date).toLocaleDateString()}
                              </td>
                              <td className="px-3 py-3.5 whitespace-nowrap text-right text-sm font-medium">
                                <Link
                                  to={`/quiz/${attempt._id}/review`}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-primary/30 text-primary text-xs font-semibold hover:border-primary hover:bg-primary hover:text-white active:scale-95 active:bg-primary active:text-white active:border-primary active:ring-2 active:ring-primary/40 transition-all duration-150 group/btn touch-manipulation select-none"
                                >
                                  Review
                                  <ArrowRight className="w-3 h-3 translate-x-0 group-hover/btn:translate-x-0.5 transition-transform duration-200" />
                                </Link>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
        </div>

        <Suspense fallback={null}>
          <QRScannerModal
            isOpen={isScannerOpen}
            onClose={() => setIsScannerOpen(false)}
            onScan={handleScan}
          />
        </Suspense>
      </motion.div>
  );
};

export default Dashboard;