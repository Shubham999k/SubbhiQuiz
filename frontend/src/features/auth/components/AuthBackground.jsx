import React from "react";
import { motion } from "framer-motion";
import { Trophy, HelpCircle, CheckCircle2, Sparkles, Clock, Award } from "lucide-react";

const floatingItems = [
  { icon: Trophy, x: "left-[8%]", y: "top-[18%]", delay: 0, duration: 4.5 },
  { icon: HelpCircle, x: "right-[9%]", y: "top-[22%]", delay: 0.6, duration: 5 },
  { icon: CheckCircle2, x: "left-[11%]", y: "bottom-[20%]", delay: 1.1, duration: 4.8 },
  { icon: Sparkles, x: "right-[11%]", y: "bottom-[22%]", delay: 0.4, duration: 4.2 },
  { icon: Clock, x: "left-[20%]", y: "top-[48%]", delay: 0.8, duration: 5.5 },
  { icon: Award, x: "right-[20%]", y: "top-[52%]", delay: 1.3, duration: 5.2 },
];

const AuthBackground = () => {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Subtle Dot-Grid Pattern */}
      <div
        className="absolute inset-0 text-base-content opacity-[0.06]"
        style={{
          backgroundImage: "radial-gradient(circle, currentColor 1.25px, transparent 1.25px)",
          backgroundSize: "24px 24px",
        }}
      />

      {/* Ambient Theme Glows */}
      <div className="absolute -top-28 -right-28 w-[460px] h-[460px] bg-primary/20 rounded-full blur-3xl" />
      <div className="absolute -bottom-28 -left-28 w-[420px] h-[420px] bg-primary/15 rounded-full blur-3xl" />

      {/* Subtle Rotating Orbital Rings */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[540px] h-[540px] sm:w-[700px] sm:h-[700px] rounded-full border border-dashed border-primary/15"
      />
      <motion.div
        animate={{ rotate: -360 }}
        transition={{ duration: 55, repeat: Infinity, ease: "linear" }}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] sm:w-[500px] sm:h-[500px] rounded-full border border-primary/10"
      />

      {/* Floating Quiz Icon Badges (Desktop/Tablet) */}
      {floatingItems.map((item, idx) => {
        const Icon = item.icon;
        return (
          <motion.div
            key={idx}
            animate={{ y: [0, -12, 0], rotate: [0, idx % 2 === 0 ? 4 : -4, 0] }}
            transition={{
              duration: item.duration,
              delay: item.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className={`flex absolute ${item.x} ${item.y} w-9 h-9 md:w-12 md:h-12 rounded-xl md:rounded-2xl bg-base-100/80 backdrop-blur-sm border border-base-300 shadow-lg items-center justify-center text-primary/70 opacity-60 md:opacity-100`}
          >
            <Icon className="w-4 h-4 md:w-6 md:h-6" />
          </motion.div>
        );
      })}
    </div>
  );
};

export default AuthBackground;
