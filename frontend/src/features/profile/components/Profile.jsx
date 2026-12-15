import React, { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "../../../app/providers/AuthContext";
import { api } from "../../../services/api";
import Cropper from "react-easy-crop";
import AutoScrollText from "../../../components/common/AutoScrollText";
import toast from "react-hot-toast";
import { 
  User, Mail, Calendar, Edit3, Save, CheckCircle,
  BookOpen, Target, Trophy, Award, Camera, X, GraduationCap
} from "lucide-react";

// Helper function to crop the image
const createImage = (url) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", (error) => reject(error));
    image.setAttribute("crossOrigin", "anonymous"); 
    image.src = url;
  });

async function getCroppedImg(imageSrc, pixelCrop) {
  const image = await createImage(imageSrc);
  const canvas = document.createElement("canvas");
  // Resize DP to 256x256
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    256,
    256
  );

  return canvas.toDataURL("image/jpeg", 0.9);
}

const Profile = () => {
  const { user, updateUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user?.name || "");
  const [isSaving, setIsSaving] = useState(false);
  
  const [history, setHistory] = useState([]);
  const [loadingStats, setLoadingStats] = useState(true);

  // Cropper State
  const [imageSrc, setImageSrc] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [isCropperOpen, setIsCropperOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const fileInputRef = useRef(null);

  const isEditingRef = useRef(isEditing);
  useEffect(() => {
    isEditingRef.current = isEditing;
  }, [isEditing]);

  // Live sync profile data across devices when tab regains focus
  useEffect(() => {
    const fetchLatestProfile = async () => {
      try {
        const latestUser = await api.getProfile();
        updateUser(latestUser);
        if (!isEditingRef.current) {
          setName(latestUser.name);
        }
      } catch (e) {
        console.error("Failed to sync profile:", e);
      }
    };
    
    // Fetch immediately on mount just in case
    fetchLatestProfile();

    window.addEventListener("focus", fetchLatestProfile);
    return () => window.removeEventListener("focus", fetchLatestProfile);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Close modals on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsPreviewOpen(false);
        if (isCropperOpen) closeCropper();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isCropperOpen]);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const data = await api.getQuizHistory();
        setHistory(data);
      } catch (error) {
        console.error("Failed to fetch history for profile:", error);
      } finally {
        setLoadingStats(false);
      }
    };
    fetchHistory();
  }, []);

  const getAccuracy = (h) => (h.total > 0 ? (h.score / h.total) * 100 : 0);

  const totalQuizzes = history.length;
  const averageScore = history.length > 0
    ? Math.round(history.reduce((acc, curr) => acc + getAccuracy(curr), 0) / history.length)
    : 0;
  const bestScore = history.length > 0 ? Math.max(...history.map(getAccuracy)) : 0;
  const totalQuestionsSolved = history.reduce((acc, curr) => acc + (curr.total || 0), 0);

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const updatedData = await api.updateProfile({ name });
      updateUser(updatedData);
      toast.success("Profile updated successfully!");
      setIsEditing(false);
    } catch (error) {
      toast.error(error.message || "Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  // Image Upload Handlers
  const onFileChange = async (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      let imageDataUrl = await readFile(file);
      setImageSrc(imageDataUrl);
      setIsCropperOpen(true);
    }
  };

  const readFile = (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.addEventListener('load', () => resolve(reader.result), false);
      reader.readAsDataURL(file);
    });
  };

  const onCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const uploadCroppedImage = async () => {
    if (!croppedAreaPixels) {
      toast.error("Please crop the image first.");
      return;
    }
    try {
      setIsSaving(true);
      const croppedImageBase64 = await getCroppedImg(imageSrc, croppedAreaPixels);
      
      const updatedData = await api.updateProfile({ 
        name: user.name, 
        avatar: croppedImageBase64 
      });
      
      updateUser(updatedData);
      toast.success("Profile picture updated!");
      closeCropper();
    } catch (error) {
      console.error(error);
      alert("UPLOAD ERROR: " + (error.message || "Unknown error"));
      toast.error(error.message || "Failed to upload image");
    } finally {
      setIsSaving(false);
    }
  };

  const closeCropper = () => {
    setIsCropperOpen(false);
    setImageSrc(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="min-h-[calc(100vh-6rem)] flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500 pb-4 lg:px-0">

      {/* Top Row: Avatar & Profile Info */}
      <div className="flex flex-col lg:grid lg:grid-cols-12 gap-4 flex-shrink-0">
        
        {/* Left Column: Avatar */}
        <div className="lg:col-span-4 flex flex-col shrink-0">
          
          {/* Avatar Hero Banner */}
          <div className="md:bg-base-100 md:rounded-2xl md:shadow-sm md:border md:border-base-300 rounded-2xl bg-gradient-to-br from-primary/20 via-base-200 to-secondary/20 border border-primary/20 py-6 px-4 md:p-6 flex flex-col items-center justify-center relative overflow-hidden group h-full">
            {/* Layered theme glow */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              <div className="absolute -top-16 -right-16 w-48 h-48 bg-primary/25 rounded-full blur-3xl transition-transform duration-700 group-hover:scale-110" />
              <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-secondary/20 rounded-full blur-3xl transition-transform duration-700 group-hover:scale-110" />
            </div>

            <div className="relative mb-3 z-10 group">
              <div
                className="w-40 h-40 sm:w-44 sm:h-44 p-1 bg-gradient-to-tr from-primary to-secondary shadow-xl shadow-primary/25 relative group-hover:shadow-2xl transition-all cursor-pointer"
                style={{ clipPath: "polygon(50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%)" }}
                onClick={() => setIsPreviewOpen(true)}
              >
                <div
                  className="w-full h-full bg-base-100 flex items-center justify-center overflow-hidden"
                  style={{ clipPath: "polygon(50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%)" }}
                >
                  {user?.avatar ? (
                    <img src={user.avatar} alt="Profile" className="w-full h-full object-cover hover:scale-105 transition-transform" />
                  ) : (
                    <span className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-br from-primary to-secondary uppercase">
                      {(name || user?.name || "S").charAt(0)}
                    </span>
                  )}
                </div>
              </div>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="absolute -bottom-1 -right-1 bg-primary text-primary-content p-2.5 rounded-full shadow-lg ring-4 ring-base-100 hover:scale-110 active:scale-95 transition-all z-20"
                title="Change Profile Picture"
              >
                <Camera size={18} />
              </button>

              <input
                type="file"
                ref={fileInputRef}
                onChange={onFileChange}
                accept="image/*"
                className="hidden"
              />
            </div>

            <h2 className="text-xl md:text-2xl font-extrabold text-base-content z-10 mt-2 w-full text-center break-words px-2 shrink-0">{name || user?.name || "Student"}</h2>
            <div className="flex items-center gap-1.5 text-xs font-bold text-primary bg-primary/15 border border-primary/30 px-4 py-1 rounded-full mt-2 z-10">
              <Award size={14} /> ADMIN
            </div>
          </div>
        </div>

        {/* Right Column: Profile Info Form */}
        <div className="lg:col-span-8 flex flex-col shrink-0">
          <div className="md:bg-base-100 md:rounded-2xl md:shadow-sm md:border md:border-base-300 flex flex-col h-full">
            <div className="py-3 px-1 md:p-5 border-b border-base-300 flex justify-between items-center md:bg-base-200/30 flex-shrink-0 gap-2 sm:gap-4">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="w-1 h-5 rounded-full bg-primary shrink-0" />
                <div className="min-w-0 flex-1">
                  <AutoScrollText className="text-base sm:text-lg font-bold text-base-content">
                    Personal Information
                  </AutoScrollText>
                  <p className="text-xs font-medium text-base-content/60 mt-0.5 hidden sm:block truncate">Your basic details and account information</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {isEditing && (
                  <button
                    type="submit"
                    form="profile-info-form"
                    disabled={isSaving}
                    className="px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 active:scale-95 bg-primary text-primary-content hover:opacity-90 shadow-sm disabled:opacity-60"
                  >
                    {isSaving ? (
                      <div className="w-3.5 h-3.5 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                    ) : (
                      <Save size={13} />
                    )}
                    Save
                  </button>
                )}
                <button
                  onClick={() => {
                    setIsEditing(!isEditing);
                    if (isEditing) setName(user?.name || ""); // Reset on cancel
                  }}
                  className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 active:scale-95 ${isEditing ? 'bg-error/10 text-error hover:bg-error/20 border border-error/20' : 'bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20'}`}
                >
                  {isEditing ? <CheckCircle size={13} /> : <Edit3 size={13} />}
                  {isEditing ? 'Cancel' : 'Edit'}
                </button>
              </div>
            </div>

            <div className="py-4 px-1 md:p-8 flex-1">
              <form id="profile-info-form" onSubmit={handleSave} className="space-y-5 max-w-2xl pt-2">
                <div className="relative">
                  <label className="absolute -top-2.5 left-3 px-2 bg-base-100 border border-primary/40 rounded-full text-[11px] font-bold uppercase tracking-wider text-primary z-10">
                    Full Name
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-primary">
                      <User className="h-5 w-5" />
                    </div>
                    <input
                      type="text"
                      disabled={!isEditing}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className={`pl-11 pr-4 block w-full rounded-xl border-2 text-sm font-semibold py-3 transition-all ${
                        isEditing
                          ? "border-primary bg-base-100 focus:border-primary focus:ring-2 focus:ring-primary/20 text-base-content"
                          : "border-primary/40 bg-primary/5 text-base-content cursor-default"
                      }`}
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="relative">
                    <label className="absolute -top-2.5 left-3 px-2 bg-base-100 border border-secondary/40 rounded-full text-[11px] font-bold uppercase tracking-wider text-secondary z-10">
                      Email Address
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-secondary">
                        <Mail className="h-5 w-5" />
                      </div>
                      <input
                        type="email"
                        disabled
                        value={user?.email || ""}
                        className="pl-11 pr-4 block w-full rounded-xl border-2 border-secondary/40 bg-secondary/5 text-base-content font-semibold text-sm py-3 cursor-default"
                      />
                    </div>
                  </div>
                  <p className="mt-1.5 text-[11px] flex items-center gap-1 text-base-content/60 pl-2">
                    <span className="w-3 h-3 rounded-full border border-current flex items-center justify-center text-[8px]">i</span> Email address cannot be changed.
                  </p>
                </div>

                <div className="relative">
                  <label className="absolute -top-2.5 left-3 px-2 bg-base-100 border border-accent/40 rounded-full text-[11px] font-bold uppercase tracking-wider text-accent z-10">
                    Member Since
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-accent">
                      <Calendar className="h-5 w-5" />
                    </div>
                    <input
                      type="text"
                      disabled
                      value={new Date().getFullYear()}
                      className="pl-11 pr-4 block w-full rounded-xl border-2 border-accent/40 bg-accent/5 text-base-content font-semibold text-sm py-3 cursor-default"
                    />
                  </div>
                </div>

              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Stats Grid */}
      <div className="md:bg-base-100 md:rounded-2xl md:shadow-sm md:border md:border-base-300 py-4 px-1 md:p-5 mt-2 md:mt-4 border-t border-base-300/60 shrink-0">
        <div className="flex items-center gap-2.5 mb-3 sm:mb-4">
          <div className="w-1 h-5 rounded-full bg-primary shrink-0" />
          <h3 className="text-base sm:text-lg font-bold text-base-content">Your Stats</h3>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          <div className="bg-primary/5 p-3.5 sm:p-4 rounded-2xl border-2 border-primary/40 shadow-sm flex items-center gap-3 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200">
            <div className="p-2.5 sm:p-3 bg-primary/15 text-primary rounded-xl shrink-0">
              <BookOpen size={20} />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-primary mb-0.5 truncate">Taken</p>
              <h4 className="text-xl sm:text-2xl font-extrabold text-base-content truncate leading-tight">{loadingStats ? "-" : totalQuizzes}</h4>
            </div>
          </div>
          <div className="bg-secondary/5 p-3.5 sm:p-4 rounded-2xl border-2 border-secondary/40 shadow-sm flex items-center gap-3 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200">
            <div className="p-2.5 sm:p-3 bg-secondary/15 text-secondary rounded-xl shrink-0">
              <Target size={20} />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-secondary mb-0.5 truncate">Average</p>
              <h4 className="text-xl sm:text-2xl font-extrabold text-base-content truncate leading-tight">{loadingStats ? "-" : `${averageScore}%`}</h4>
            </div>
          </div>
          <div className="bg-accent/5 p-3.5 sm:p-4 rounded-2xl border-2 border-accent/40 shadow-sm flex items-center gap-3 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200">
            <div className="p-2.5 sm:p-3 bg-accent/15 text-accent rounded-xl shrink-0">
              <Trophy size={20} />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-accent mb-0.5 truncate">Best</p>
              <h4 className="text-xl sm:text-2xl font-extrabold text-base-content truncate leading-tight">{loadingStats ? "-" : `${Math.round(bestScore)}%`}</h4>
            </div>
          </div>
          <div className="bg-success/5 p-3.5 sm:p-4 rounded-2xl border-2 border-success/40 shadow-sm flex items-center gap-3 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200">
            <div className="p-2.5 sm:p-3 bg-success/15 text-success rounded-xl shrink-0">
              <CheckCircle size={20} />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-success mb-0.5 truncate">Solved</p>
              <h4 className="text-xl sm:text-2xl font-extrabold text-base-content truncate leading-tight">{loadingStats ? "-" : totalQuestionsSolved}</h4>
            </div>
          </div>
        </div>
      </div>

      {/* Cropper Modal */}
      {isCropperOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-base-100 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col border border-base-300">
            <div className="p-4 border-b border-base-300 flex justify-between items-center bg-base-200/50">
              <h3 className="font-bold text-base-content">Crop Profile Picture</h3>
              <button onClick={closeCropper} className="p-1 hover:bg-base-300 rounded-md transition-colors text-base-content/70">
                <X size={20} />
              </button>
            </div>
            
            <div className="relative w-full h-80 bg-black/10">
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="rect"
                showGrid={true}
                onCropChange={setCrop}
                onCropComplete={onCropComplete}
                onZoomChange={setZoom}
              />
            </div>
            
            <div className="p-4 flex justify-between items-center gap-4 bg-base-100">
              <input
                type="range"
                value={zoom}
                min={1}
                max={3}
                step={0.1}
                aria-labelledby="Zoom"
                onChange={(e) => setZoom(e.target.value)}
                className="range range-primary range-sm flex-1"
              />
              <button
                onClick={uploadCroppedImage}
                disabled={isSaving}
                className="px-6 py-2 bg-primary text-white font-bold rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-70 flex items-center"
              >
                {isSaving ? "Saving..." : "Apply"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Picture Preview Modal */}
      {isPreviewOpen && (
        <div 
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 animate-in fade-in cursor-zoom-out"
          onClick={() => setIsPreviewOpen(false)}
        >
          <div className="relative max-w-2xl w-full aspect-square md:aspect-auto md:h-[80vh] flex items-center justify-center pointer-events-none">
            {user?.avatar ? (
              <img src={user.avatar} alt="Profile Preview" className="max-w-full max-h-full rounded-2xl shadow-2xl object-contain pointer-events-auto" />
            ) : (
              <div className="w-full h-full max-h-[80vh] aspect-square rounded-2xl bg-gradient-to-tr from-primary to-secondary flex items-center justify-center shadow-2xl pointer-events-auto">
                <span className="text-[12rem] font-bold text-base-100 uppercase drop-shadow-lg">
                  {user?.name?.charAt(0) || "S"}
                </span>
              </div>
            )}
            
            <button 
              onClick={(e) => { e.stopPropagation(); setIsPreviewOpen(false); }}
              className="absolute top-4 right-4 bg-black/50 text-white p-3 rounded-full hover:bg-black/70 transition-colors pointer-events-auto"
            >
              <X size={24} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
