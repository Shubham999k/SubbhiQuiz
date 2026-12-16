import React, { useState } from "react";
import { Download, X, Loader2, RotateCw } from "lucide-react";
import AchievementCard, { exportAchievementPng } from "./AchievementCard";
import AutoScrollText from "../../components/common/AutoScrollText";

const AchievementModal = ({ isOpen, onClose, cardData }) => {
  const [downloading, setDownloading] = useState(false);
  const [rotated, setRotated] = useState(false);

  if (!isOpen || !cardData) return null;

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await exportAchievementPng(cardData);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-6 animate-in fade-in">
      <div className={`bg-base-100 border border-base-300 rounded-2xl shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col ${rotated ? "h-[92vh] sm:h-auto" : ""}`}>
        {/* Top Bar with Download + Close in top-right */}
        <div className="px-4 py-3 border-b border-base-300 flex items-center justify-between gap-2 bg-base-200/50">
          <div className="min-w-0 flex-1">
            <AutoScrollText className="font-bold text-sm sm:text-base text-base-content">
              Achievement Card Preview
            </AutoScrollText>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setRotated((r) => !r)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-all ${rotated ? "bg-secondary text-secondary-content" : "bg-base-300 text-base-content hover:bg-base-300/80"}`}
              title="Rotate Card"
            >
              <RotateCw size={14} />
              <span>Rotate</span>
            </button>
            <button
              onClick={handleDownload}
              disabled={downloading}
              className="px-3 py-1.5 rounded-lg bg-primary text-primary-content text-xs font-bold flex items-center gap-1.5 hover:opacity-90 active:scale-95 transition-all disabled:opacity-60"
            >
              {downloading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
              <span>Download</span>
            </button>
            <button
              onClick={() => {
                setRotated(false);
                onClose();
              }}
              className="p-1.5 rounded-lg hover:bg-base-300 text-base-content/70 transition-colors"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* 16:9 Card Preview */}
        <div className={`p-2 sm:p-5 bg-base-200/40 flex items-center justify-center overflow-hidden ${rotated ? "flex-1 min-h-[65vh]" : ""}`}>
          <div className={`w-full transition-transform duration-300 ${rotated ? "rotate-90 scale-[1.45] sm:scale-100" : ""}`}>
            <AchievementCard {...cardData} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AchievementModal;
