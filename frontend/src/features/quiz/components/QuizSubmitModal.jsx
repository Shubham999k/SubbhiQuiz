import React, { memo } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, AlertCircle } from "lucide-react";

const QuizSubmitModal = memo(function QuizSubmitModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  answeredCount,
  totalQuestions,
}) {
  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{
        paddingTop: "max(1rem, env(safe-area-inset-top))",
        paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
      }}
      aria-labelledby="modal-title"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        className="relative z-10 w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto bg-base-100 rounded-lg px-4 pt-5 pb-4 text-left shadow-xl transform transition-all sm:p-6"
        style={{
          maxHeight:
            "calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom) - 2rem)",
        }}
      >
        <div className="sm:flex sm:items-start">
          <div
            className={`mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full sm:mx-0 sm:h-10 sm:w-10 ${
              answeredCount < totalQuestions ? "bg-amber-100" : "bg-primary/20"
            }`}
          >
            {answeredCount < totalQuestions ? (
              <AlertTriangle className="h-6 w-6 text-warning" />
            ) : (
              <AlertCircle className="h-6 w-6 text-primary" />
            )}
          </div>
          <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left">
            <h3
              className="text-lg leading-6 font-medium text-base-content"
              id="modal-title"
            >
              Submit Quiz?
            </h3>
            <div className="mt-2">
              <p className="text-sm text-base-content/70">
                Are you sure you want to submit your quiz?
                {answeredCount < totalQuestions && (
                  <span className="block mt-1 font-medium text-warning">
                    You still have {totalQuestions - answeredCount} unanswered
                    questions.
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>
        <div className="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse">
          <button
            type="button"
            onClick={onSubmit}
            disabled={isSubmitting}
            className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-primary text-base font-medium text-white hover:opacity-80 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-75"
          >
            {isSubmitting ? "Submitting..." : "Yes, Submit"}
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="mt-3 w-full inline-flex justify-center rounded-md border border-base-300 shadow-sm px-4 py-2 bg-base-100 text-base font-medium text-base-content hover:bg-base-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary sm:mt-0 sm:w-auto sm:text-sm"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
});

export default QuizSubmitModal;
