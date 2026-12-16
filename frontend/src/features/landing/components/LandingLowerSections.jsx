import React, { memo } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { steps, achievementBadges } from "../data/landingData";

const LandingLowerSections = memo(function LandingLowerSections({ liveCategories }) {
  return (
    <>
      {/* Popular Categories */}
      <section
        id="categories"
        className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-6 sm:py-10 lg:py-16"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10">
          <div>
            <h2 className="text-3xl font-extrabold">Popular Categories</h2>
            <p className="text-sm text-base-content/70 mt-1">
              Jump straight into your favorite subject
            </p>
          </div>
          <Link
            to="/categories"
            className="text-sm font-bold text-primary inline-flex items-center gap-1 hover:underline"
          >
            View All Categories <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {liveCategories.map((cat, idx) => {
            const Icon = cat.icon;
            return (
              <motion.div
                key={cat.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false, amount: 0.15 }}
                transition={{ duration: 0.4, delay: idx * 0.05, ease: "easeInOut" }}
                whileHover={{ y: -4 }}
              >
                <Link
                  to="/categories"
                  className="flex items-center gap-3.5 sm:gap-4 p-3.5 sm:p-5 bg-base-100 rounded-xl sm:rounded-2xl border border-base-300 shadow-sm hover:shadow-md hover:border-primary/40 active:scale-[0.98] transition-all group"
                >
                  <div
                    className={`p-3.5 rounded-xl ${cat.bg} ${cat.color} group-hover:scale-110 transition-transform`}
                  >
                    <Icon className="w-7 h-7" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-base truncate">{cat.title}</h3>
                    <p className="text-xs text-base-content/60 truncate">{cat.desc}</p>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="scroll-mt-20 bg-base-200/70 border-t border-base-300 py-6 sm:py-10 lg:py-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12">
          <div className="text-center max-w-xl mx-auto mb-12">
            <h2 className="text-3xl font-extrabold mb-3">How It Works</h2>
            <p className="text-base-content/70">Get started in three simple steps</p>
          </div>

          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-6">
            <div
              aria-hidden="true"
              className="hidden md:block absolute top-7 left-[16%] right-[16%] h-0.5 bg-gradient-to-r from-primary/20 via-primary to-primary/20"
            />
            {steps.map((s, idx) => {
              const Icon = s.icon;
              return (
                <motion.div
                  key={s.step}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: false, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: idx * 0.1, ease: "easeInOut" }}
                  className="relative flex flex-col items-center text-center px-2"
                >
                  <div className="relative z-10 w-14 h-14 rounded-full bg-gradient-to-br from-primary to-secondary text-primary-content flex items-center justify-center shadow-lg shadow-primary/25 mb-4">
                    <Icon className="w-6 h-6" />
                    <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-base-100 border-2 border-primary text-primary text-xs font-black flex items-center justify-center">
                      {s.step}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold mb-1.5">{s.title}</h3>
                  <p className="text-sm text-base-content/70 leading-relaxed max-w-xs">{s.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Achievements & Badges Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-6 sm:py-10 lg:py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.2 }}
          transition={{ duration: 0.45, ease: "easeInOut" }}
          className="text-center max-w-2xl mx-auto mb-12"
        >
          <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary mb-3">
            Rewards &amp; Milestones
          </span>
          <h2 className="text-3xl font-extrabold mb-3">Unlock Achievements as You Learn</h2>
          <p className="text-base-content/70">
            Every quiz you complete earns XP, builds your streak, and unlocks new milestones on
            your profile.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {achievementBadges.map((badge, idx) => {
            const Icon = badge.icon;
            return (
              <motion.div
                key={badge.title}
                initial={{ opacity: 0, scale: 0.95, y: 16 }}
                whileInView={{ opacity: 1, scale: 1, y: 0 }}
                viewport={{ once: false, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.07, ease: "easeInOut" }}
                whileHover={{ y: -4 }}
                className="bg-base-100 border border-base-300 rounded-2xl p-6 shadow-sm hover:border-primary/40 transition-all"
              >
                <div className={`p-3 rounded-xl ${badge.bg} ${badge.color} w-fit mb-4`}>
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-base mb-1.5">{badge.title}</h3>
                <p className="text-xs text-base-content/70 leading-relaxed">{badge.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* About Section */}
      <section
        id="about"
        className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-6 sm:py-10 lg:py-16"
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
          className="bg-base-200/70 border border-base-300 rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-12 flex flex-col lg:flex-row items-center justify-between gap-6 lg:gap-8"
        >
          <div className="max-w-2xl space-y-4 text-center lg:text-left">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary">
              About Quizzz-Zone
            </span>
            <h2 className="text-3xl font-extrabold">Built to Make Learning Measurable &amp; Fun</h2>
            <p className="text-base-content/70 leading-relaxed">
              Quizzz-Zone brings together solo practice, live classroom sessions, and instant
              performance analytics in one fast, distraction-free platform for students and
              teachers.
            </p>
          </div>
          <Link
            to="/register"
            className="shrink-0 rounded-xl bg-primary px-8 py-3.5 text-base font-bold text-primary-content shadow-lg shadow-primary/25 hover:brightness-95 transition-all inline-flex items-center gap-2"
          >
            Get Started Free <ArrowRight className="w-5 h-5" />
          </Link>
        </motion.div>
      </section>
    </>
  );
});

export default LandingLowerSections;
