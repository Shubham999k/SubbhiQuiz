import React, { useEffect, useState, useRef, useCallback } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { X, Camera, Upload, KeyRound, ArrowRight, Loader2, RefreshCw } from "lucide-react";

const RunningGradientBox = ({ children, className = "" }) => (
  <div className="relative rounded-xl p-[2.5px] overflow-hidden shadow-md">
    <div
      aria-hidden="true"
      className="absolute inset-[-75%] animate-[spin_4s_linear_infinite] pointer-events-none"
      style={{
        background:
          "conic-gradient(from 0deg, var(--color-primary), var(--color-secondary), var(--color-accent), var(--color-primary))",
      }}
    />
    <div className={`relative z-10 rounded-[10px] overflow-hidden ${className}`}>
      {children}
    </div>
  </div>
);

const QRScannerModal = ({ isOpen, onClose, onScan }) => {
  const [activeTab, setActiveTab] = useState("camera"); // "camera" | "upload" | "code"
  const [codeChars, setCodeChars] = useState(["", "", "", "", "", ""]);
  const codeInputRefs = useRef([]);
  const [uploadError, setUploadError] = useState("");
  const [cameraStatus, setCameraStatus] = useState("idle"); // "idle" | "starting" | "active" | "error"
  const [cameraError, setCameraError] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);
  const tabsRef = useRef(null);
  const tabBtnRefs = useRef({});
  const [sliderStyle, setSliderStyle] = useState({ left: 4, width: 0, opacity: 0 });

  useEffect(() => {
    if (!isOpen) {
      setCodeChars(["", "", "", "", "", ""]);
      setUploadError("");
      setIsUploading(false);
      return;
    }
    const handleEscape = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const updateSlider = () => {
      const btn = tabBtnRefs.current[activeTab];
      const container = tabsRef.current;
      if (btn && container) {
        setSliderStyle({
          left: btn.offsetLeft,
          width: btn.offsetWidth,
          opacity: 1,
        });
      }
    };
    const raf = requestAnimationFrame(updateSlider);
    let ro = null;
    if (typeof ResizeObserver !== "undefined" && tabsRef.current) {
      ro = new ResizeObserver(updateSlider);
      ro.observe(tabsRef.current);
    }
    window.addEventListener("resize", updateSlider);
    return () => {
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      window.removeEventListener("resize", updateSlider);
    };
  }, [isOpen, activeTab]);

  useEffect(() => {
    if (isOpen && activeTab === "code") {
      const timer = setTimeout(() => {
        codeInputRefs.current[0]?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen, activeTab]);

  const isModalActiveRef = useRef(false);
  const qrInstanceRef = useRef(null);
  const hasScannedRef = useRef(false);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  const startCameraFlow = useCallback(async () => {
    const isActiveCheck = () => isModalActiveRef.current;
    hasScannedRef.current = false;

    setCameraStatus("starting");
    setCameraError("");

    if (
      !window.isSecureContext &&
      window.location.hostname !== "localhost" &&
      window.location.hostname !== "127.0.0.1"
    ) {
      setCameraStatus("error");
      setCameraError(
        "Camera requires HTTPS on mobile browsers. Open via HTTPS, or use Upload Image / Class Code."
      );
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraStatus("error");
      setCameraError(
        "Camera API is not supported in this browser. Use Upload Image or Class Code."
      );
      return;
    }

    const existing = qrInstanceRef.current;
    if (existing && existing.isScanning) {
      await existing.stop().catch(() => {});
    }

    const readerEl = document.getElementById("qr-reader");
    if (!readerEl || !isActiveCheck()) return;
    readerEl.innerHTML = "";

    const html5QrCode = new Html5Qrcode("qr-reader");
    qrInstanceRef.current = html5QrCode;
    const config = { fps: 10, qrbox: { width: 200, height: 200 }, aspectRatio: 1.0 };
    const onSuccess = async (decodedText) => {
      if (hasScannedRef.current || !isActiveCheck()) return;
      hasScannedRef.current = true;
      isModalActiveRef.current = false;
      if (html5QrCode?.isScanning) {
        await html5QrCode.stop().catch(() => {});
      }
      onScanRef.current?.(decodedText, "qr");
    };

    const formatCameraError = (err) => {
      const name = err?.name || "";
      const msg = typeof err === "string" ? err : err?.message || "";
      if (
        name === "NotAllowedError" ||
        name === "PermissionDeniedError" ||
        /denied|permission|not allowed/i.test(msg)
      ) {
        return "Camera permission was denied. Enable camera access in your browser's site settings, then tap Allow Camera.";
      }
      if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        return "No camera found on this device. Use Upload Image or Class Code instead.";
      }
      if (name === "NotReadableError" || name === "TrackStartError") {
        return "Camera is already in use by another app or tab. Close it and tap Allow Camera.";
      }
      return msg || "Could not start camera. Please allow camera permission and try again.";
    };

    // Single getUserMedia-backed start (avoid double-opening camera hardware)
    try {
      await html5QrCode.start({ facingMode: "environment" }, config, onSuccess, () => {});
      if (!isActiveCheck()) {
        if (html5QrCode.isScanning) html5QrCode.stop().catch(() => {});
        return;
      }
      setCameraStatus("active");
      return;
    } catch (firstErr) {
      const firstName = firstErr?.name || "";
      const firstMsg = typeof firstErr === "string" ? firstErr : firstErr?.message || "";
      const isPermissionBlocked =
        firstName === "NotAllowedError" ||
        firstName === "PermissionDeniedError" ||
        /denied|permission|not allowed/i.test(firstMsg);

      if (isPermissionBlocked) {
        if (isActiveCheck()) {
          setCameraStatus("error");
          setCameraError(formatCameraError(firstErr));
        }
        return;
      }

      // Fallback for desktop webcams / devices without rear camera
      try {
        await html5QrCode.start({ facingMode: "user" }, config, onSuccess, () => {});
        if (!isActiveCheck()) {
          if (html5QrCode.isScanning) html5QrCode.stop().catch(() => {});
          return;
        }
        setCameraStatus("active");
        return;
      } catch {
        try {
          const cameras = await Html5Qrcode.getCameras();
          if (!isActiveCheck()) return;
          if (cameras && cameras.length > 0) {
            await html5QrCode.start(cameras[0].id, config, onSuccess, () => {});
            if (!isActiveCheck()) {
              if (html5QrCode.isScanning) html5QrCode.stop().catch(() => {});
              return;
            }
            setCameraStatus("active");
            return;
          }
          throw new Error("No camera device found on this device.");
        } catch (finalErr) {
          if (isActiveCheck()) {
            setCameraStatus("error");
            setCameraError(formatCameraError(finalErr));
          }
        }
      }
    }
  }, []);

  useEffect(() => {
    isModalActiveRef.current = isOpen && activeTab === "camera";
    if (!isOpen || activeTab !== "camera") return;

    let cancelled = false;
    const initCamera = async () => {
      if (navigator.permissions?.query) {
        try {
          const perm = await navigator.permissions.query({ name: "camera" });
          if (cancelled || !isModalActiveRef.current) return;
          if (perm.state === "prompt") {
            setCameraStatus("prompt");
            return;
          }
          if (perm.state === "denied") {
            setCameraStatus("error");
            setCameraError(
              "Camera is blocked in browser site settings. Tap the settings icon next to the URL → Permissions → Camera → Allow, then tap Allow Camera."
            );
            return;
          }
        } catch {
          // Safari/some browsers don't support querying "camera" — proceed to startCameraFlow
        }
      }
      if (!cancelled) startCameraFlow();
    };

    initCamera();

    return () => {
      cancelled = true;
      isModalActiveRef.current = false;
      const instance = qrInstanceRef.current;
      if (instance && instance.isScanning) {
        instance.stop().catch(() => {});
      }
      qrInstanceRef.current = null;
    };
  }, [isOpen, activeTab, startCameraFlow]);

  const handleRetryCamera = useCallback(() => {
    // Call directly inside the user click gesture so mobile browsers allow the permission prompt
    startCameraFlow();
  }, [startCameraFlow]);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError("");
    setIsUploading(true);
    let html5QrCode = null;
    try {
      html5QrCode = new Html5Qrcode("qr-file-reader-temp");
      const decodedText = await html5QrCode.scanFile(file, false);
      const isValidSessionUrl = (() => {
        try {
          return Boolean(new URL(decodedText).searchParams.get("session"));
        } catch {
          return /^[A-Za-z0-9]{6}$/.test(decodedText.trim());
        }
      })();
      if (!isValidSessionUrl) {
        setUploadError("This QR code is not a valid classroom join QR.");
        return;
      }
      onScan(decodedText, "upload");
    } catch {
      setUploadError("Could not detect a valid QR code in this image.");
    } finally {
      try {
        html5QrCode?.clear();
      } catch {}
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleCodeChange = (index, rawValue) => {
    const cleaned = rawValue.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!cleaned) {
      setCodeChars((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    // Handle multi-char input (e.g. mobile autofill or quick typing)
    setCodeChars((prev) => {
      const next = [...prev];
      for (let i = 0; i < cleaned.length && index + i < 6; i++) {
        next[index + i] = cleaned[i];
      }
      return next;
    });

    const nextFocus = Math.min(index + cleaned.length, 5);
    codeInputRefs.current[nextFocus]?.focus();
  };

  const handleCodeKeyDown = (index, e) => {
    if (e.key === "Backspace") {
      if (codeChars[index]) {
        setCodeChars((prev) => {
          const next = [...prev];
          next[index] = "";
          return next;
        });
      } else if (index > 0) {
        setCodeChars((prev) => {
          const next = [...prev];
          next[index - 1] = "";
          return next;
        });
        codeInputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      codeInputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      e.preventDefault();
      codeInputRefs.current[index + 1]?.focus();
    }
  };

  const handleCodePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text") || "";
    const sessionMatch = pasted.match(/session=([A-Za-z0-9]{1,6})/i);
    const raw = sessionMatch ? sessionMatch[1] : pasted;
    const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    if (!cleaned) return;
    const next = ["", "", "", "", "", ""];
    for (let i = 0; i < cleaned.length; i++) {
      next[i] = cleaned[i];
    }
    setCodeChars(next);
    codeInputRefs.current[Math.min(cleaned.length, 5)]?.focus();
  };

  const handleCodeSubmit = (e) => {
    e.preventDefault();
    const trimmed = codeChars.join("").trim().toUpperCase();
    if (trimmed.length !== 6) return;
    onScan(`${window.location.origin}/student/join?session=${trimmed}`, "code");
  };

  if (!isOpen) return null;

  const tabs = [
    { id: "camera", label: "Scan QR", icon: Camera },
    { id: "upload", label: "Upload Image", icon: Upload },
    { id: "code", label: "Class Code", icon: KeyRound },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4">
      <div className="bg-base-100 rounded-2xl shadow-xl border border-base-300 w-full max-w-md overflow-hidden relative">
        <div className="px-4 py-3.5 border-b border-base-300 flex justify-between items-center bg-base-200">
          <h3 className="text-base sm:text-lg font-bold text-base-content">
            Join Classroom
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-base-content/70 hover:text-base-content hover:bg-base-300 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* 3-Option Slider Tabs */}
        <div className="px-3 sm:px-4 pt-3 pb-2.5 bg-base-200/40 border-b border-base-300">
          <div
            ref={tabsRef}
            className="relative flex items-center justify-between gap-1 p-1 rounded-xl bg-base-200 border border-base-300/70"
          >
            <span
              aria-hidden="true"
              className="absolute top-1 bottom-1 rounded-lg bg-primary shadow-sm transition-all duration-300 ease-out pointer-events-none"
              style={{
                left: `${sliderStyle.left}px`,
                width: `${sliderStyle.width}px`,
                opacity: sliderStyle.opacity,
              }}
            />
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabBtnRefs.current[tab.id] = el;
                  }}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setUploadError("");
                  }}
                  className={`relative z-10 flex-auto py-2 px-2.5 sm:px-3 rounded-lg text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 transition-colors duration-200 whitespace-nowrap cursor-pointer ${
                    isActive
                      ? "text-primary-content"
                      : "text-base-content/70 hover:text-base-content"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          {activeTab === "camera" && (
            <div className="space-y-3">
              <p className="text-base-content/70 text-xs sm:text-sm text-center min-h-[2.25rem] flex items-center justify-center">
                Point your camera at the QR code projected on the classroom screen.
              </p>
              <RunningGradientBox className="bg-base-200/95 h-[240px] flex items-center justify-center">
                <div
                  id="qr-reader"
                  className="w-full [&_video]:w-full [&_video]:h-[240px] [&_video]:object-cover"
                />

                {cameraStatus === "prompt" && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center bg-base-200/95 z-10">
                    <div className="w-12 h-12 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center">
                      <Camera className="w-6 h-6 text-primary" />
                    </div>
                    <p className="text-xs font-semibold text-base-content/80 max-w-[240px]">
                      Allow camera access to scan the classroom QR code.
                    </p>
                    <button
                      type="button"
                      onClick={handleRetryCamera}
                      className="px-4 py-2 rounded-lg bg-primary text-primary-content text-xs font-bold flex items-center gap-1.5 hover:brightness-95 transition-all cursor-pointer shadow-sm"
                    >
                      <Camera size={14} /> Open Camera
                    </button>
                  </div>
                )}

                {cameraStatus === "starting" && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-base-200/90 text-base-content/70 z-10">
                    <Loader2 className="w-7 h-7 animate-spin text-primary" />
                    <span className="text-xs font-semibold">Starting camera...</span>
                  </div>
                )}

                {cameraStatus === "error" && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-4 text-center bg-base-200/95 z-10">
                    <Camera className="w-8 h-8 text-error/80" />
                    <p className="text-xs font-semibold text-base-content/80 max-w-[240px]">
                      {cameraError}
                    </p>
                    <button
                      type="button"
                      onClick={handleRetryCamera}
                      className="px-3.5 py-1.5 rounded-lg bg-primary text-primary-content text-xs font-bold flex items-center gap-1.5 hover:brightness-95 transition-all cursor-pointer"
                    >
                      <RefreshCw size={13} /> Allow Camera
                    </button>
                  </div>
                )}
              </RunningGradientBox>
            </div>
          )}

          {activeTab === "upload" && (
            <div className="space-y-3">
              <p className="text-base-content/70 text-xs sm:text-sm text-center min-h-[2.25rem] flex items-center justify-center">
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
              <RunningGradientBox className="bg-base-100 h-[240px]">
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full h-full px-4 bg-primary/5 hover:bg-primary/10 text-sm font-bold text-base-content flex flex-col items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-70"
                >
                  <div className="w-12 h-12 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center">
                    {isUploading ? (
                      <Loader2 className="w-6 h-6 text-primary animate-spin" />
                    ) : (
                      <Upload className="w-6 h-6 text-primary" />
                    )}
                  </div>
                  <span>{isUploading ? "Scanning QR Image..." : "Choose QR Image to Scan"}</span>
                  <span className="text-xs font-normal text-base-content/60">
                    PNG, JPG, or screenshot supported
                  </span>
                  {uploadError && (
                    <span className="text-xs text-error font-semibold mt-1">{uploadError}</span>
                  )}
                </button>
              </RunningGradientBox>
            </div>
          )}

          {activeTab === "code" && (
            <form onSubmit={handleCodeSubmit} className="space-y-3">
              <p className="text-base-content/70 text-xs sm:text-sm text-center min-h-[2.25rem] flex items-center justify-center">
                Enter the 6-character class code shared by your teacher.
              </p>
              <RunningGradientBox className="h-[240px] bg-base-100 p-4 sm:p-5 flex flex-col justify-center gap-5">
                <div className="grid grid-cols-6 gap-1.5 sm:gap-2.5" onPaste={handleCodePaste}>
                  {codeChars.map((char, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        codeInputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="text"
                      autoCapitalize="characters"
                      maxLength={6}
                      value={char}
                      onChange={(e) => handleCodeChange(idx, e.target.value)}
                      onKeyDown={(e) => handleCodeKeyDown(idx, e)}
                      autoFocus={idx === 0}
                      aria-label={`Class code character ${idx + 1}`}
                      className="w-full h-12 sm:h-14 text-center rounded-xl border-2 border-base-300 bg-base-200/70 text-base sm:text-xl font-black uppercase text-base-content focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/25 transition-all"
                    />
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={codeChars.some((c) => !c)}
                  className="w-full py-3 px-4 rounded-xl bg-primary text-primary-content text-sm font-bold flex items-center justify-center gap-2 hover:brightness-95 disabled:opacity-50 transition-all cursor-pointer"
                >
                  Join Classroom <ArrowRight className="w-4 h-4" />
                </button>
              </RunningGradientBox>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default QRScannerModal;
