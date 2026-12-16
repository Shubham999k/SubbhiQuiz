import {
  Users,
  Trophy,
  FlaskConical,
  Calculator,
  Monitor,
  Code,
  Globe,
  Newspaper,
  Zap,
  BarChart3,
  CheckCircle2,
  Play,
  ShieldCheck,
  Clock,
} from "lucide-react";

export const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] },
  }),
};

export const categories = [
  {
    icon: Code,
    title: "Programming",
    count: "18",
    color: "text-cyan-500",
    bg: "bg-cyan-500/10",
    desc: "Python, JS, DSA & more",
  },
  {
    icon: Monitor,
    title: "Computer Science",
    count: "14",
    color: "text-indigo-500",
    bg: "bg-indigo-500/10",
    desc: "OS, DBMS, Networks",
  },
  {
    icon: FlaskConical,
    title: "Science",
    count: "12",
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
    desc: "Physics, Chemistry, Bio",
  },
  {
    icon: Calculator,
    title: "Mathematics",
    count: "16",
    color: "text-amber-500",
    bg: "bg-amber-500/10",
    desc: "Algebra, Calculus, Logic",
  },
  {
    icon: Globe,
    title: "General Knowledge",
    count: "20",
    color: "text-rose-500",
    bg: "bg-rose-500/10",
    desc: "World, History, Geography",
  },
  {
    icon: Newspaper,
    title: "Current Affairs",
    count: "10",
    color: "text-violet-500",
    bg: "bg-violet-500/10",
    desc: "Tech, Business & Events",
  },
];

export const featureTabs = [
  {
    id: "solo",
    label: "Solo Practice",
    icon: Zap,
    title: "Master any topic at your own pace",
    description:
      "Choose your category, difficulty, and question count. Get instant feedback, detailed explanations, and track your accuracy over time.",
    highlights: [
      "Custom difficulty levels (Easy, Medium, Hard, Mixed)",
      "Instant answer explanations after every quiz",
      "Personal history & streak tracking",
    ],
    badge: "Self-Paced Mode",
    statLabel: "Avg. Improvement",
    statValue: "+34%",
  },
  {
    id: "classroom",
    label: "Live Classroom",
    icon: Users,
    title: "Host real-time interactive quizzes",
    description:
      "Teachers can launch live sessions with a room code or QR code. Students join in seconds from any device with a live projector leaderboard.",
    highlights: [
      "Instant QR & 6-digit room code join",
      "Real-time teacher control & projector view",
      "Automatic rank & answer summary release",
    ],
    badge: "Real-Time Sync",
    statLabel: "Join Time",
    statValue: "< 5 sec",
  },
  {
    id: "analytics",
    label: "Analytics & Ranks",
    icon: BarChart3,
    title: "Deep insights into every attempt",
    description:
      "Review every question you answered, compare your score on the global leaderboard, and spot weak areas before your next test.",
    highlights: [
      "Question-by-question answer review",
      "Global & classroom leaderboards",
      "Accuracy, speed & topic mastery metrics",
    ],
    badge: "Smart Insights",
    statLabel: "Accuracy Tracking",
    statValue: "100%",
  },
];

export const steps = [
  {
    step: "01",
    icon: Play,
    title: "Pick a Mode & Topic",
    desc: "Start a solo practice quiz or join a live classroom session via QR code.",
  },
  {
    step: "02",
    icon: Clock,
    title: "Answer Against the Clock",
    desc: "Stay sharp with timed questions, live progress, and instant scoring.",
  },
  {
    step: "03",
    icon: ShieldCheck,
    title: "Review & Climb Ranks",
    desc: "Inspect every answer with explanations and watch your rank rise.",
  },
];

export const achievementBadges = [
  {
    icon: Zap,
    title: "Speed Demon",
    desc: "Answer questions quickly to earn bonus time points.",
    color: "text-amber-500",
    bg: "bg-amber-500/10",
  },
  {
    icon: CheckCircle2,
    title: "Sharp Shooter",
    desc: "Score 100% accuracy in any category or difficulty.",
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
  },
  {
    icon: Trophy,
    title: "Classroom MVP",
    desc: "Finish on the podium in a live classroom battle.",
    color: "text-primary",
    bg: "bg-primary/10",
  },
  {
    icon: ShieldCheck,
    title: "Streak Master",
    desc: "Practice consistently and review every mistake.",
    color: "text-indigo-500",
    bg: "bg-indigo-500/10",
  },
];
