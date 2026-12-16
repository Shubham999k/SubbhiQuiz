import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { api } from "../../../services/api";
import { motion, AnimatePresence, useScroll, useSpring } from "framer-motion";
import {
  ArrowRight,
  Users,
  FileText,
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
  QrCode,
  Clock,
} from "lucide-react";
import { fadeUp, categories, featureTabs } from "../data/landingData";
import LandingLowerSections from "./LandingLowerSections";

const Landing = () => {
  const [activeTab, setActiveTab] = useState("solo");
  const [liveCategories, setLiveCategories] = useState(categories);
  const [activeHeroChar, setActiveHeroChar] = useState(null);
  const currentTab = featureTabs.find((t) => t.id === activeTab) || featureTabs[0];
  const { hash } = useLocation();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 24, restDelta: 0.001 });

  useEffect(() => {
    let mounted = true;
    api
      .getCategories()
      .then((data) => {
        if (!mounted || !Array.isArray(data) || data.length === 0) return;
        const iconPool = [Code, Monitor, FlaskConical, Calculator, Globe, Newspaper];
        const colorPool = [
          { color: "text-cyan-500", bg: "bg-cyan-500/10" },
          { color: "text-indigo-500", bg: "bg-indigo-500/10" },
          { color: "text-emerald-500", bg: "bg-emerald-500/10" },
          { color: "text-amber-500", bg: "bg-amber-500/10" },
          { color: "text-rose-500", bg: "bg-rose-500/10" },
          { color: "text-violet-500", bg: "bg-violet-500/10" },
        ];
        setLiveCategories(
          data.slice(0, 6).map((cat, idx) => ({
            icon: iconPool[idx % iconPool.length],
            title: cat.name || cat.title || "Quiz Category",
            count: String(cat.questionCount ?? cat.count ?? 0),
            desc: cat.description || "Practice questions & timed quizzes",
            ...colorPool[idx % colorPool.length],
          })),
        );
      })
      .catch(() => { });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!hash) return;
    const id = hash.replace("#", "");
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  }, [hash]);

  return (
    <div className="bg-base-100 text-base-content transition-colors min-h-full overflow-x-hidden relative">
      {/* Smooth Scroll Progress Indicator */}
      <motion.div
        style={{ scaleX }}
        className="fixed top-0 left-0 right-0 h-1 bg-primary origin-left z-50"
      />
      {/* Hero Section — QR Based Quiz Platform */}
      <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-6 pb-8 sm:pt-8 sm:pb-10">
        <div className="pointer-events-none absolute -top-24 right-0 w-96 h-96 bg-primary/15 rounded-full blur-3xl" />
        <div className="pointer-events-none absolute top-32 -left-24 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl" />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Content */}
          <div className="lg:col-span-6 text-center lg:text-left">

            <motion.h1
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              custom={1}
              onTouchStart={(e) => {
                const t = e.touches[0];
                const el = t && document.elementFromPoint(t.clientX, t.clientY)?.closest?.("[data-hero-char]");
                setActiveHeroChar(el ? el.getAttribute("data-hero-char") : null);
              }}
              onTouchMove={(e) => {
                const t = e.touches[0];
                const el = t && document.elementFromPoint(t.clientX, t.clientY)?.closest?.("[data-hero-char]");
                setActiveHeroChar(el ? el.getAttribute("data-hero-char") : null);
              }}
              onTouchEnd={() => setActiveHeroChar(null)}
              className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight mb-5 leading-[1.1] cursor-default select-none touch-pan-y"
            >
              {"Learn. Practise.".split("").map((char, idx) => {
                const key = `l1-${idx}`;
                const isTouched = activeHeroChar === key;
                return (
                  <motion.span
                    key={key}
                    data-hero-char={key}
                    animate={isTouched ? { y: -6, scale: 1.12 } : { y: 0, scale: 1 }}
                    whileHover={{ y: -6, scale: 1.1 }}
                    transition={{ type: "spring", stiffness: 400, damping: 18 }}
                    className={`inline-block transition-colors duration-200 hover:text-primary ${
                      isTouched ? "text-primary" : ""
                    }`}
                  >
                    {char === " " ? "\u00A0" : char}
                  </motion.span>
                );
              })}
              <br />
              {"Take ".split("").map((char, idx) => {
                const key = `l2-${idx}`;
                const isTouched = activeHeroChar === key;
                return (
                  <motion.span
                    key={key}
                    data-hero-char={key}
                    animate={isTouched ? { y: -6, scale: 1.12 } : { y: 0, scale: 1 }}
                    whileHover={{ y: -6, scale: 1.1 }}
                    transition={{ type: "spring", stiffness: 400, damping: 18 }}
                    className={`inline-block transition-colors duration-200 hover:text-primary ${
                      isTouched ? "text-primary" : ""
                    }`}
                  >
                    {char === " " ? "\u00A0" : char}
                  </motion.span>
                );
              })}
              <span className="text-primary">
                {"Quizzes.".split("").map((char, idx) => {
                  const key = `l3-${idx}`;
                  const isTouched = activeHeroChar === key;
                  return (
                    <motion.span
                      key={key}
                      data-hero-char={key}
                      animate={isTouched ? { y: -6, scale: 1.12 } : { y: 0, scale: 1 }}
                      whileHover={{ y: -6, scale: 1.1 }}
                      transition={{ type: "spring", stiffness: 400, damping: 18 }}
                      className={`inline-block transition-colors duration-200 hover:text-base-content ${
                        isTouched ? "text-base-content" : ""
                      }`}
                    >
                      {char}
                    </motion.span>
                  );
                })}
              </span>
            </motion.h1>

            <motion.p
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              custom={2}
              className="text-base sm:text-lg text-base-content/70 max-w-xl mx-auto lg:mx-0 mb-8 leading-relaxed"
            >
              A simple and powerful platform to attempt quizzes via QR code in
              your classes or practise on your own to improve your skills.
            </motion.p>

            <motion.div
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              custom={3}
              className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5"
            >
              {[
                { icon: Zap, text: "Speed-Based Scoring" },
                { icon: QrCode, text: "Instant QR Join" },
                { icon: Trophy, text: "Live Leaderboards" },
              ].map((pill) => {
                const Icon = pill.icon;
                return (
                  <span
                    key={pill.text}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-base-200/80 border border-base-300 text-xs font-bold text-base-content/80"
                  >
                    <Icon className="w-3.5 h-3.5 text-primary" />
                    {pill.text}
                  </span>
                );
              })}
            </motion.div>
          </div>

          {/* Right Hero Video */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15, ease: "easeOut" }}
            className="lg:col-span-6 relative flex items-center justify-center"
          >
            <div className="pointer-events-none absolute -inset-4 bg-gradient-to-tr from-primary/25 via-indigo-500/15 to-transparent rounded-[2rem] blur-2xl" />
            <div className="relative w-full lg:max-w-lg aspect-[4/3] rounded-3xl overflow-hidden shadow-2xl border border-primary/20 ring-1 ring-primary/10 bg-base-200">
              <video
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover"
              >
                <source src="/hero-quiz.mp4" type="video/mp4" />
              </video>
            </div>
          </motion.div>
        </div>

        {/* 2 Big Action Cards */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-5">
          <motion.div whileHover={{ y: -4, scale: 1.01 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>
            <Link
              to="/login"
              className="flex items-center justify-between gap-3 sm:gap-4 p-4 sm:p-6 rounded-2xl bg-primary/10 border border-primary/20 hover:border-primary/50 hover:shadow-lg active:scale-[0.98] transition-all group"
            >
              <div className="flex items-center gap-4">
                <div className="p-3.5 rounded-2xl bg-base-100 text-primary shadow-sm group-hover:scale-110 transition-transform">
                  <QrCode className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="font-extrabold text-lg">Scan &amp; Attempt Quiz</h3>
                  <p className="text-xs text-base-content/70 mt-0.5">
                    Scan the QR code shared by your instructor and attempt the quiz instantly.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-primary shrink-0 group-hover:translate-x-1 transition-transform" />
            </Link>
          </motion.div>

          <motion.div whileHover={{ y: -4, scale: 1.01 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>
            <Link
              to="/categories"
              className="flex items-center justify-between gap-3 sm:gap-4 p-4 sm:p-6 rounded-2xl bg-sky-500/10 border border-sky-500/20 hover:border-sky-500/50 hover:shadow-lg active:scale-[0.98] transition-all group"
            >
              <div className="flex items-center gap-4">
                <div className="p-3.5 rounded-2xl bg-base-100 text-sky-500 shadow-sm group-hover:scale-110 transition-transform">
                  <Monitor className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="font-extrabold text-lg">Solo Practise</h3>
                  <p className="text-xs text-base-content/70 mt-0.5">
                    Explore topic-wise quizzes, test your knowledge, and improve at your own pace.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-sky-500 shrink-0 group-hover:translate-x-1 transition-transform" />
            </Link>
          </motion.div>
        </div>

        {/* 4-Column Feature Strip — Clean Editorial Dividers */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.2 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
          className="mt-10 border-y border-base-300 py-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:divide-x lg:divide-base-300"
        >
          {[
            {
              icon: Clock,
              title: "Timed Quizzes",
              desc: "Real exam-like experience",
            },
            {
              icon: BarChart3,
              title: "Instant Results",
              desc: "Get your score immediately",
            },
            {
              icon: Trophy,
              title: "Track Progress",
              desc: "Analyse and improve",
            },
            {
              icon: FileText,
              title: "Multiple Topics",
              desc: "Practice across diverse subjects",
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="flex items-start gap-3.5 lg:pl-6 first:lg:pl-0">
                <div className="p-3 rounded-xl bg-primary/10 text-primary shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm mb-1">{feat.title}</h3>
                  <p className="text-xs text-base-content/70 leading-relaxed">
                    {feat.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </motion.div>

        {/* Theme-Aware Stats Cards */}
        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
          {[
            { icon: FileText, value: "500+", label: "Quizzes" },
            { icon: Users, value: "10,000+", label: "Students" },
            { icon: Trophy, value: "25,000+", label: "Attempts" },
            { icon: BarChart3, value: "100+", label: "Topics" },
          ].map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
                whileHover={{ y: -4 }}
                className="bg-base-100 border border-base-300 rounded-2xl p-3 sm:p-5 shadow-sm hover:border-primary/40 transition-all flex items-center justify-between gap-2 sm:gap-4 cursor-default"
              >
                <div className="p-2 sm:p-3 rounded-xl bg-primary/10 text-primary shrink-0">
                  <Icon className="w-4 h-4 sm:w-6 sm:h-6" />
                </div>
                <div className="text-right min-w-0">
                  <p className="text-base sm:text-2xl font-extrabold text-base-content leading-tight truncate">
                    {stat.value}
                  </p>
                  <p className="text-[11px] sm:text-xs font-medium text-base-content/60 truncate">
                    {stat.label}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Interactive Feature Tabs Section */}
      <section className="bg-base-200/70 border-y border-base-300 py-6 sm:py-10 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
            className="text-center max-w-2xl mx-auto mb-10"
          >
            <h2 className="text-3xl sm:text-4xl font-extrabold mb-3">
              Built for Every Kind of Learner
            </h2>
            <p className="text-base-content/70">
              Switch between modes to see how Quizzz-Zone powers solo study,
              live classrooms, and performance analytics.
            </p>
          </motion.div>

          {/* Mobile: Horizontal Swipeable Cards */}
          <div className="md:hidden flex overflow-x-auto snap-x snap-mandatory gap-4 pb-3 -mx-2 px-2">
            {featureTabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <div
                  key={tab.id}
                  className="snap-center shrink-0 w-[85vw] max-w-sm bg-base-100 rounded-2xl border border-base-300 shadow-md p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary">
                        {tab.badge}
                      </span>
                      <Icon className="w-5 h-5 text-primary" />
                    </div>
                    <h3 className="text-xl font-extrabold">{tab.title}</h3>
                    <p className="text-sm text-base-content/70 leading-relaxed">
                      {tab.description}
                    </p>
                    <ul className="space-y-2 pt-1">
                      {tab.highlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-center gap-2.5 text-xs font-medium"
                        >
                          <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link
                    to="/register"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-content hover:brightness-95 transition-all"
                  >
                    Try {tab.label} Now <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              );
            })}
          </div>

          {/* Desktop: Animated Tab Bar */}
          <div className="hidden md:flex flex-wrap justify-center gap-2 mb-10">
            <div className="inline-flex flex-wrap justify-center gap-1.5 p-1.5 rounded-2xl bg-base-100 border border-base-300 shadow-sm">
              {featureTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer ${isActive
                        ? "text-primary-content"
                        : "text-base-content/70 hover:text-base-content"
                      }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="landingFeatureTab"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="absolute inset-0 bg-primary rounded-xl shadow-sm"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2">
                      <Icon className="w-4 h-4" />
                      {tab.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Desktop: Tab Content with Smooth Transition */}
          <div className="hidden md:block">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentTab.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="bg-base-100 rounded-2xl sm:rounded-3xl border border-base-300 shadow-lg p-5 sm:p-7 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center"
            >
              <div className="lg:col-span-7 space-y-5">
                <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary">
                  {currentTab.badge}
                </span>
                <h3 className="text-2xl sm:text-3xl font-extrabold">
                  {currentTab.title}
                </h3>
                <p className="text-base-content/70 leading-relaxed">
                  {currentTab.description}
                </p>
                <ul className="space-y-3 pt-2">
                  {currentTab.highlights.map((item) => (
                    <li key={item} className="flex items-center gap-3 text-sm font-medium">
                      <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-2xl bg-base-200 border border-base-300 p-6 space-y-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-base-content/60">
                      {currentTab.statLabel}
                    </span>
                    <currentTab.icon className="w-5 h-5 text-primary" />
                  </div>
                  <p className="text-4xl font-black text-primary">
                    {currentTab.statValue}
                  </p>
                  <div className="h-2 w-full rounded-full bg-base-300 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: "85%" }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                      className="h-full bg-primary rounded-full"
                    />
                  </div>
                  <Link
                    to="/register"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-content hover:brightness-95 transition-all"
                  >
                    Try {currentTab.label} Now <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
          </div>
        </div>
      </section>

      {/* Popular Categories */}
      <LandingLowerSections liveCategories={liveCategories} />
    </div>
  );
};

export default Landing;
