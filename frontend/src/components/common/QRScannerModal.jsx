import React, { useEffect, useState, useRef } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { X, Camera, Upload, KeyRound, ArrowRight } from "lucide-react";

const QRScannerModal = ({ isOpen, onClose, onScan }) => {
  const [activeTab, setActiveTab] = useState("camera"); // "camera" | "upload" | "code"
  const [classCode, setClassCode] = useState("");
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || activeTab !== "camera") return;

    const html5QrCode = new Html5Qrcode("qr-reader");
    let isMounted = true;

    html5QrCode
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          if (isMounted) {
            onScan(decodedText);
          }
          html5QrCode.stop().catch(() => {});
        },
        () => {},
      )
      .catch(() => {});

    return () => {
      isMounted = false;
      if (html5QrCode.isScanning) {
        html5QrCode.stop().catch(() => {});
      }
    };
  }, [isOpen, activeTab, onScan]);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError("");
    try {
      const html5QrCode = new Html5Qrcode("qr-file-reader-temp");
      const decodedText = await html5QrCode.scanFile(file, false);
      html5QrCode.clear();
      onScan(decodedText);
    } catch {
      setUploadError("Could not detect a valid QR code in this image.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleCodeSubmit = (e) => {
    e.preventDefault();
    const trimmed = classCode.trim().toUpperCase();
    if (!trimmed) return;
    onScan(`${window.location.origin}/student/join?session=${trimmed}`);
  };

  if (!isOpen) return null;

  const tabs = [
    { id: "camera", label: "Scan QR", icon: Camera },
    { id: "upload", label: "Upload Image", icon: Upload },
    { id: "code", label: "Class Code", icon: KeyRound },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-base-100 rounded-2xl shadow-xl border border-base-300 w-full max-w-md overflow-hidden relative">
        <div className="p-4 border-b border-base-300 flex justify-between items-center bg-base-200">
          <h3 className="text-lg font-bold text-base-content">
            Join Classroom
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-base-content/70 hover:text-base-content hover:bg-base-300 transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* 3-Option Tabs */}
        <div className="grid grid-cols-3 gap-1 p-2 bg-base-200/70 border-b border-base-300">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setUploadError("");
                }}
                className={`py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  isActive
                    ? "bg-primary text-primary-content shadow-sm"
                    : "text-base-content/70 hover:bg-base-300/60"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-5 min-h-[300px] flex flex-col justify-center">
          {activeTab === "camera" && (
            <div className="space-y-3">
              <p className="text-base-content/70 text-xs sm:text-sm text-center">
                Point your camera at the QR code projected on the classroom screen.
              </p>
              <div className="rounded-xl overflow-hidden border-2 border-primary/30">
                <div id="qr-reader" className="w-full" />
              </div>
            </div>
          )}

          {activeTab === "upload" && (
            <div className="space-y-4 py-4">
              <p className="text-base-content/70 text-xs sm:text-sm text-center">
                Upload a screenshot or image containing the classroom QR code.
              </p>
              <div id="qr-file-reader-temp" className="hidden" />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-8 px-4 rounded-2xl border-2 border-dashed border-primary/40 bg-primary/5 hover:bg-primary/10 text-sm font-bold text-base-content flex flex-col items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Upload className="w-7 h-7 text-primary" />
                <span>Choose QR Image to Scan</span>
              </button>
              {uploadError && (
                <p className="text-xs text-error text-center">{uploadError}</p>
              )}
            </div>
          )}

          {activeTab === "code" && (
            <form onSubmit={handleCodeSubmit} className="space-y-4 py-4">
              <p className="text-base-content/70 text-xs sm:text-sm text-center">
                Enter the 6-character class code shared by your teacher.
              </p>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-base-content/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={classCode}
                  onChange={(e) => setClassCode(e.target.value)}
                  placeholder="e.g. JPBFUX"
                  autoFocus
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-base-300 bg-base-200 text-sm font-bold uppercase text-base-content placeholder:normal-case placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <button
                type="submit"
                disabled={!classCode.trim()}
                className="w-full py-2.5 px-4 rounded-xl bg-primary text-primary-content text-sm font-bold flex items-center justify-center gap-2 hover:brightness-95 disabled:opacity-50 transition-all cursor-pointer"
              >
                Join Classroom <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default QRScannerModal;
