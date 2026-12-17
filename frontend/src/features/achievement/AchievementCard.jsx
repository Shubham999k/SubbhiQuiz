import React, { useEffect, useState } from "react";
import { User, Layers, Trophy, Calendar, Loader2 } from "lucide-react";
import participationImg from "../../assets/achievement/participation.jpg";
import rank1Img from "../../assets/achievement/rank-1.jpg";
import rank2Img from "../../assets/achievement/rank-2.jpg";
import rank3Img from "../../assets/achievement/rank-3.jpg";

const loadedTemplateUrls = new Set();
const TEMPLATE_IMAGES = [rank1Img, rank2Img, rank3Img, participationImg];

const preloadImage = (src) =>
  new Promise((resolve) => {
    if (!src || loadedTemplateUrls.has(src)) {
      resolve(true);
      return;
    }
    const img = new Image();
    img.onload = async () => {
      if (typeof img.decode === "function") {
        try {
          await img.decode();
        } catch {
          // Ignore decode errors after onload; image is already available.
        }
      }
      loadedTemplateUrls.add(src);
      resolve(true);
    };
    img.onerror = () => resolve(false);
    img.src = src;
  });

export const getAchievementTemplate = (rank) => {
  if (rank === 1) return { bg: rank1Img, label: "1st Rank", accent: "#f59e0b", pillBg: "rgba(69, 10, 10, 0.85)", nameColor: "#fde047" };
  if (rank === 2) return { bg: rank2Img, label: "2nd Rank", accent: "#22d3ee", pillBg: "rgba(8, 51, 68, 0.85)", nameColor: "#cffafe" };
  if (rank === 3) return { bg: rank3Img, label: "3rd Rank", accent: "#c084fc", pillBg: "rgba(59, 7, 100, 0.85)", nameColor: "#f3e8ff" };
  return { bg: participationImg, label: "Participation", accent: "#38bdf8", pillBg: "rgba(12, 34, 84, 0.85)", nameColor: "#e0f2fe" };
};

export const exportAchievementPng = async ({ rank, studentName, topic, scoreText, dateText }) => {
  const { bg, accent, pillBg, nameColor } = getAchievementTemplate(rank);
  const EXPORT_WIDTH = 1280;
  const EXPORT_HEIGHT = 720;
  const canvas = document.createElement("canvas");
  canvas.width = EXPORT_WIDTH;
  canvas.height = EXPORT_HEIGHT;
  const ctx = canvas.getContext("2d");
  ctx.scale(EXPORT_WIDTH / 1920, EXPORT_HEIGHT / 1080);

  const img = new Image();
  img.crossOrigin = "anonymous";
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
    img.src = bg;
  });

  ctx.drawImage(img, 0, 0, 1920, 1080);

  const drawRoundRect = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.closePath();
  };

  // 1. Player Name pill (theme-matched dark pill with fancy serif italic text)
  ctx.save();
  drawRoundRect(690, 520, 1100, 130, 65);
  ctx.fillStyle = pillBg;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = accent;
  ctx.stroke();

  ctx.fillStyle = nameColor;
  ctx.font = "italic 800 58px Georgia, serif";
  ctx.textBaseline = "middle";
  ctx.fillText(studentName || "Student", 760, 585, 980);
  ctx.restore();

  // 2. Topic row
  ctx.save();
  drawRoundRect(660, 685, 1130, 115, 57);
  ctx.fillStyle = pillBg;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = accent;
  ctx.stroke();

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "700 38px system-ui, -apple-system, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText(`Topic :  ${topic || "Quiz"}`, 720, 742, 1020);
  ctx.restore();

  // 3. Score box (left)
  ctx.save();
  drawRoundRect(660, 830, 540, 110, 55);
  ctx.fillStyle = pillBg;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = accent;
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "700 38px system-ui, -apple-system, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText(`Score :  ${scoreText}`, 720, 885, 440);
  ctx.restore();

  // 4. Date box (right)
  ctx.save();
  drawRoundRect(1235, 830, 555, 110, 55);
  ctx.fillStyle = pillBg;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = accent;
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "700 38px system-ui, -apple-system, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText(`Date :  ${dateText}`, 1295, 885, 455);
  ctx.restore();

  const filename = `Quizzz-Zone-${(studentName || "Achievement").replace(/\s+/g, "_")}.jpg`;
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  const link = document.createElement("a");
  link.download = filename;

  if (blob) {
    const objectUrl = URL.createObjectURL(blob);
    link.href = objectUrl;
    link.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  } else {
    link.href = canvas.toDataURL("image/jpeg", 0.85);
    link.click();
  }
};

const AchievementCard = ({ rank, studentName, topic, scoreText, dateText, className = "" }) => {
  const { bg, accent, pillBg, nameColor } = getAchievementTemplate(rank);
  const [loadedSrc, setLoadedSrc] = useState(() => (loadedTemplateUrls.has(bg) ? bg : null));
  const isLoaded = loadedSrc === bg || loadedTemplateUrls.has(bg);

  useEffect(() => {
    let active = true;
    TEMPLATE_IMAGES.forEach((src) => {
      if (src !== bg) preloadImage(src);
    });
    if (loadedTemplateUrls.has(bg)) {
      setLoadedSrc(bg);
      return undefined;
    }
    preloadImage(bg).then((ok) => {
      if (active && ok) setLoadedSrc(bg);
    });
    return () => {
      active = false;
    };
  }, [bg]);

  if (!isLoaded) {
    return (
      <div
        className={`relative w-full aspect-video rounded-2xl overflow-hidden shadow-2xl border border-base-300 bg-base-200/90 flex flex-col items-center justify-center gap-2.5 select-none ${className}`}
        role="status"
        aria-label="Loading achievement card"
      >
        <Loader2 className="w-7 h-7 animate-spin text-primary" />
        <span className="text-xs font-semibold text-base-content/70">
          Loading Achievement Card...
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full aspect-video rounded-2xl overflow-hidden shadow-2xl select-none ${className}`}
      style={{
        containerType: "inline-size",
        backgroundImage: `url(${bg})`,
        backgroundSize: "100% 100%",
        backgroundRepeat: "no-repeat",
      }}
    >
      {/* Player Name Pill */}
      <div
        className="absolute flex items-center gap-2 sm:gap-3 px-3 sm:px-5 rounded-full shadow-lg"
        style={{
          left: "35.9%",
          top: "48.1%",
          width: "57.3%",
          height: "12%",
          backgroundColor: pillBg,
          border: `2px solid ${accent}`,
          boxShadow: `0 0 16px ${accent}40`,
        }}
      >
        <User className="w-4 h-4 sm:w-6 sm:h-6 shrink-0" style={{ color: nameColor }} />
        <span
          className="font-serif italic font-extrabold tracking-wide truncate drop-shadow"
          style={{ color: nameColor, fontSize: "3cqw" }}
        >
          {studentName || "Student"}
        </span>
      </div>

      {/* Topic Row */}
      <div
        className="absolute flex items-center gap-1.5 sm:gap-3 px-2 sm:px-5 rounded-full"
        style={{
          left: "34.4%",
          top: "63.4%",
          width: "58.8%",
          height: "10.6%",
          backgroundColor: pillBg,
          border: `1.5px solid ${accent}`,
        }}
      >
        <Layers className="w-2.5 h-2.5 sm:w-5 sm:h-5 text-amber-400 shrink-0" />
        <span className="text-slate-100 font-bold truncate" style={{ fontSize: "2cqw" }}>
          Topic : {topic || "Quiz"}
        </span>
      </div>

      {/* Score Box */}
      <div
        className="absolute flex items-center gap-0.5 sm:gap-2 px-1 sm:px-3.5 rounded-full overflow-hidden"
        style={{
          left: "34.4%",
          top: "76.8%",
          width: "28.1%",
          height: "10.2%",
          backgroundColor: pillBg,
          border: `1.5px solid ${accent}`,
        }}
      >
        <Trophy className="w-2 h-2 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
        <span className="text-white font-bold whitespace-nowrap" style={{ fontSize: "1.8cqw" }}>
          Score : {scoreText}
        </span>
      </div>

      {/* Date Box */}
      <div
        className="absolute flex items-center gap-0.5 sm:gap-2 px-1 sm:px-3.5 rounded-full overflow-hidden"
        style={{
          left: "64.3%",
          top: "76.8%",
          width: "28.9%",
          height: "10.2%",
          backgroundColor: pillBg,
          border: `1.5px solid ${accent}`,
        }}
      >
        <Calendar className="w-2 h-2 sm:w-4 sm:h-4 text-white shrink-0" />
        <span className="text-white font-bold whitespace-nowrap" style={{ fontSize: "1.8cqw" }}>
          Date : {dateText}
        </span>
      </div>
    </div>
  );
};

export default AchievementCard;
