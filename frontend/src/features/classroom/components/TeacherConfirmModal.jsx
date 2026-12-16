import React from "react";
import { AlertTriangle, X } from "lucide-react";

const TeacherConfirmModal = ({ confirmModal, onClose }) => {
  if (!confirmModal) return null;

  const handleCancel = () => {
    onClose();
    confirmModal.onConfirm(false);
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-base-300/40 backdrop-blur-sm p-4">
      <div className="bg-base-100 rounded-2xl shadow-2xl max-w-md w-full border border-base-200 animate-in zoom-in-95 duration-200">
        <div className="p-6">
          <div className="flex items-start justify-between pb-3 mb-4 border-b border-base-300">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
              </div>
              <h3 className="text-lg font-bold text-base-content">{confirmModal.title}</h3>
            </div>
            <button
              onClick={handleCancel}
              className="text-base-content/40 hover:text-base-content/70 p-1.5 rounded-lg hover:bg-base-200 transition-colors"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>
          <p className="text-base-content/60 text-sm leading-relaxed mb-6">{confirmModal.message}</p>
          <div className="flex justify-end gap-3">
            <button
              onClick={handleCancel}
              className="px-4 py-2.5 rounded-lg border border-base-200 text-base-content/70 hover:bg-base-200 transition-colors font-bold text-sm"
            >
              Cancel
            </button>
            <button
              onClick={() => confirmModal.onConfirm(true)}
              className={`px-6 py-2.5 rounded-lg font-bold text-sm transition-all shadow-sm ${confirmModal.confirmClass}`}
            >
              {confirmModal.confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherConfirmModal;
