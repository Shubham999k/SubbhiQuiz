import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { useLoader } from "../../../hooks/useLoader";
import { api } from "../../../services/api";
import {
  CheckCircle2,
  XCircle,
  CircleHelp,
  Info,
  ArrowLeft,
  Loader2,
  Lightbulb,
  Trophy,
  Users,
} from "lucide-react";
import Loader from "../../../components/common/Loader";
import Dropdown from "../../../components/ui/Dropdown";

const QuizReview = () => {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useLoader(true);
  const [selectedStudentRoll, setSelectedStudentRoll] = useState(null);
  const [showAnswerLegend, setShowAnswerLegend] = useState(false);
  const [isAnswerLegendHovered, setIsAnswerLegendHovered] = useState(false);
  const isAnswerLegendOpen = showAnswerLegend || isAnswerLegendHovered;
  const answerLegendRef = useRef(null);
  const navigate = useNavigate();
  const { quizId } = useParams();

  useEffect(() => {
    const fetchResult = async () => {
      try {
        const data = await api.getQuizHistoryById(quizId);
        const participants = [...(data.participants || [])]
          .sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0))
          .map((participant, index) => ({ ...participant, rank: index + 1 }));
        setResult({ ...data, participants });
        if (participants.length > 0) {
          setSelectedStudentRoll(participants[0].roll);
        }
      } catch (error) {
        console.error("Error fetching review:", error);
        navigate("/dashboard");
      } finally {
        setLoading(false);
      }
    };

    if (quizId) {
      fetchResult();
    } else {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    if (!isAnswerLegendOpen) return undefined;

    const closeOnOutsideInteraction = (event) => {
      if (!answerLegendRef.current?.contains(event.target)) {
        setShowAnswerLegend(false);
        setIsAnswerLegendHovered(false);
      }
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setShowAnswerLegend(false);
        setIsAnswerLegendHovered(false);
      }
    };
    const closeOnScroll = () => {
      setShowAnswerLegend(false);
      setIsAnswerLegendHovered(false);
    };

    document.addEventListener("pointerdown", closeOnOutsideInteraction);
    document.addEventListener("focusin", closeOnOutsideInteraction);
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("scroll", closeOnScroll, true);

    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideInteraction);
      document.removeEventListener("focusin", closeOnOutsideInteraction);
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("scroll", closeOnScroll, true);
    };
  }, [isAnswerLegendOpen]);

  if (loading) {
    return <div className="min-h-screen bg-base-200"><Loader message="Loading Quiz Results..." /></div>;
  }

  if (!result || !result.questions || result.questions.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-base-content mb-2">No Detailed Data Available</h2>
        <p className="text-base-content/70 mb-6">This quiz was recorded before the detailed review feature was added.</p>
        <Link
          to="/history"
          className="inline-flex items-center text-white bg-primary hover:opacity-80 px-6 py-3 rounded-lg font-bold"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to History
        </Link>
      </div>
    );
  }

  const selectedStudent = result.participants?.find(p => p.roll === selectedStudentRoll);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="h-[calc(100dvh-6rem)] min-h-0 overflow-hidden bg-base-200 flex flex-col max-sm:-mt-4 max-sm:h-auto max-sm:min-h-[calc(100dvh-6rem)] max-sm:overflow-visible">
      <div className="flex flex-col lg:flex-row gap-4 flex-1 min-h-0 max-sm:flex-none">
        {/* Left Sidebar: Participants (Desktop) */}
        <div className="hidden lg:flex w-full lg:w-80 flex-col gap-4 min-h-0 h-full">
          <div className="bg-base-100 rounded-xl shadow-sm border border-base-300 overflow-hidden flex flex-col h-full">
            <div className="p-4 bg-base-200 border-b border-base-300 flex justify-between items-center">
              <h3 className="font-bold text-base-content flex items-center gap-2">
                <Users size={18} /> Participants
              </h3>
              <span className="bg-primary/20 text-primary font-bold px-2 py-1 rounded text-sm">
                {result.participants?.length || 0}
              </span>
            </div>
            
            <div className="overflow-y-auto flex-1 p-2 space-y-1 pr-2">
              {result.participants?.map(student => (
                <button
                  key={student.roll}
                  onClick={() => setSelectedStudentRoll(student.roll)}
                  className={`w-full text-left p-3 rounded-lg flex items-center justify-between transition-colors ${
                    selectedStudentRoll === student.roll 
                      ? "bg-primary/10 border border-primary/20" 
                      : "hover:bg-base-200 border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${
                      student.rank === 1 ? "bg-warning/20 text-warning" :
                      student.rank === 2 ? "bg-base-300 text-base-content" :
                      student.rank === 3 ? "bg-error/20 text-error" :
                      "bg-base-200 text-base-content/70"
                    }`}>
                      #{student.rank}
                    </div>
                    <div>
                      <div className={`font-bold ${selectedStudentRoll === student.roll ? "text-primary" : "text-base-content"}`}>
                        {student.name}
                      </div>
                      <div className="text-xs text-base-content/70 font-mono">
                        {student.roll}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-primary">{student.score}</div>
                  </div>
                </button>
              ))}
              
              {(!result.participants || result.participants.length === 0) && (
                <p className="text-base-content/70 text-center italic py-8">No participants recorded.</p>
              )}
            </div>
          </div>
        </div>

        {/* Right Main Content: Student Review */}
        <div className="flex-1 flex flex-col gap-4 min-h-0 h-full max-sm:flex-none max-sm:h-auto">
          {selectedStudent ? (
            (() => {
              const getStudentAnswer = (answers, q, idx) =>
                answers?.[q.id] ?? answers?.[q._id] ?? answers?.[String(idx)];

              const effectiveAnswers =
                selectedStudent.answers &&
                Object.keys(selectedStudent.answers).length > 0
                  ? selectedStudent.answers
                  : result.answers || {};

              const hasSavedAnswers = Object.keys(effectiveAnswers).length > 0;

              const actualCorrectCount = hasSavedAnswers
                ? result.questions.filter(
                    (q, idx) =>
                      getStudentAnswer(effectiveAnswers, q, idx) ===
                      q.correctAnswer,
                  ).length
                : (selectedStudent.correctCount ?? 0);
              const actualIncorrectCount = Math.max(
                0,
                result.questions.length - actualCorrectCount,
              );
              
              return (
              <div className="lg:bg-base-100 lg:rounded-xl lg:shadow-sm lg:border lg:border-base-300 p-1 sm:p-2 lg:p-6 flex flex-col h-full min-h-0 max-sm:h-auto max-sm:min-h-0 max-sm:p-0">
                <div
                  className="flex items-center justify-between gap-3 shrink-0 mb-2 max-sm:sticky max-sm:top-0 max-sm:z-30 max-sm:px-2 max-sm:py-1 max-sm:bg-base-200 max-sm:transform-gpu"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                    ref={answerLegendRef}
                    onMouseEnter={() => setIsAnswerLegendHovered(true)}
                    onMouseLeave={() => setIsAnswerLegendHovered(false)}
                    className="relative shrink-0"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setShowAnswerLegend((open) => {
                          const nextOpen = !open;
                          if (!nextOpen) setIsAnswerLegendHovered(false);
                          return nextOpen;
                        })
                      }
                      aria-label="View answer icon details"
                      aria-expanded={isAnswerLegendOpen}
                      aria-controls="answer-icon-legend"
                      title="Click to pin or close the icon guide; hover to preview"
                      className="p-2 rounded-full bg-primary text-primary-content shadow-md ring-2 ring-primary/20 hover:scale-105 hover:shadow-lg transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <Info className="w-5 h-5" aria-hidden="true" />
                    </button>
                    {isAnswerLegendOpen && (
                      <div
                        id="answer-icon-legend"
                        className="absolute left-0 top-full z-20 mt-1 w-64 max-h-[min(70vh,28rem)] overflow-y-auto p-3 rounded-lg bg-base-100 border border-base-300 shadow-lg text-xs"
                      >
                        <div className="flex flex-col gap-1 pb-2">
                          <h4 className="flex items-center gap-2 font-bold text-success">
                            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                            Correct
                          </h4>
                          <p className="text-base-content/70">A green check marks a correct response or the correct option.</p>
                        </div>
                        <div className="border-t border-base-300 pt-2 flex flex-col gap-1">
                          <h4 className="flex items-center gap-2 font-bold text-warning">
                            <CircleHelp className="w-4 h-4 shrink-0" aria-hidden="true" />
                            Unanswered
                          </h4>
                          <p className="text-base-content/70">An amber question mark means no answer was submitted.</p>
                        </div>
                        <div className="border-t border-base-300 pt-2 mt-2 flex flex-col gap-1">
                          <h4 className="flex items-center gap-2 font-bold text-error">
                            <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                            Incorrect
                          </h4>
                          <p className="text-base-content/70">A red cross marks an incorrect response or your selected wrong option.</p>
                        </div>
                        <div className="border-t border-base-300 pt-2 mt-2 flex flex-col gap-1">
                          <h4 className="flex items-center gap-2 font-bold text-primary">
                            <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
                            Explanation
                          </h4>
                          <p className="text-base-content/70">The lightbulb marks the explanation shown below the answer options.</p>
                        </div>
                      </div>
                    )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-base-content">Answers Summary</h3>
                        <p className="text-xs text-base-content/60">Click the info button to view icon details</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate("/history")}
                      aria-label="Back to history"
                      title="Back to history"
                      className="sm:hidden shrink-0 inline-flex items-center gap-1 rounded-md border border-base-300 px-2 py-1 text-xs font-semibold text-base-content/80 hover:bg-base-200 hover:text-base-content transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      Back
                    </button>
                </div>
                {result.participants?.length > 0 && (
                  <div className="lg:hidden shrink-0 px-2 py-2 md:mb-4 md:px-0 md:py-0 border-b border-base-300">
                    <div className="relative">
                      <Users
                        className="absolute left-3 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-primary pointer-events-none"
                        aria-hidden="true"
                      />
                      <Dropdown
                        value={selectedStudentRoll || ""}
                        onChange={(val) => setSelectedStudentRoll(val)}
                        placeholder="Select student"
                        options={result.participants.map((p, idx) => ({
                          value: p.roll,
                          label: `#${idx + 1} ${p.name} (${p.score} pts)`,
                        }))}
                        className="w-full [&>button]:pl-10"
                      />
                    </div>
                  </div>
                )}
                <div className="border-b border-base-300 pb-4 mb-4 sm:pb-6 sm:mb-6 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 sm:gap-4 shrink-0 max-sm:px-2 max-sm:pt-2">
                  <div className="order-1 md:order-2 lg:order-1 md:flex md:w-full md:items-center md:justify-between md:gap-4 lg:block lg:w-auto">
                    <h2 className="text-lg sm:text-2xl md:text-xl lg:text-2xl font-bold text-base-content md:min-w-0 md:flex-1">{selectedStudent.name}'s Answers</h2>
                    <p className="text-xs sm:text-sm text-base-content/70 md:shrink-0 md:whitespace-nowrap">Roll: {selectedStudent.roll} • Rank: #{selectedStudent.rank}</p>
                  </div>
                  <div className="order-2 grid grid-cols-2 sm:flex sm:flex-wrap md:order-1 md:grid md:grid-cols-2 md:grid-rows-2 md:auto-rows-fr md:w-full md:shrink-0 lg:order-2 lg:grid-cols-4 lg:grid-rows-1 lg:w-auto gap-2.5 sm:gap-3 w-full">
                    <div className="bg-success/10 p-3 rounded-lg border border-success/20 text-center min-w-[80px]">
                      <p className="text-[10px] font-bold text-success uppercase">Correct</p>
                      <p className="text-xl font-black text-success">{actualCorrectCount}</p>
                    </div>
                    <div className="bg-error/10 p-3 rounded-lg border border-error/20 text-center min-w-[80px]">
                      <p className="text-[10px] font-bold text-error uppercase">Incorrect</p>
                      <p className="text-xl font-black text-error">{actualIncorrectCount}</p>
                    </div>
                    <div className="bg-base-200 p-3 rounded-lg border border-base-300 text-center min-w-[80px]">
                      <p className="text-[10px] font-bold text-base-content/70 uppercase">Total</p>
                      <p className="text-xl font-black text-base-content">{result.questions.length}</p>
                    </div>
                    <div className="bg-primary/10 p-3 rounded-lg border border-primary/20 text-center min-w-[80px]">
                      <p className="text-[10px] font-bold text-primary uppercase">Score</p>
                      <p className="text-xl font-black text-primary">{selectedStudent.score}</p>
                    </div>
                  </div>
                </div>

              <div className="space-y-3 sm:space-y-4 overflow-y-auto flex-1 min-h-0 px-2 sm:px-4 md:px-0 max-sm:overflow-visible max-sm:flex-none max-sm:min-h-0">
                {result.questions.map((q, idx) => {
                  const userAnswer = getStudentAnswer(effectiveAnswers, q, idx);
                  const isCorrect = userAnswer === q.correctAnswer;
                  const isUnanswered = !userAnswer;
                  const questionTheme = isCorrect
                    ? "border-success/30 bg-success/5"
                    : isUnanswered
                      ? "border-warning/30 bg-warning/5"
                      : "border-error/30 bg-error/5";
                  const questionHeaderTheme = isCorrect
                    ? "border-success/20 bg-success/10"
                    : isUnanswered
                      ? "border-warning/20 bg-warning/10"
                      : "border-error/20 bg-error/10";

                  return (
                    <div
                      key={q.id || q._id || idx}
                      className={`rounded-xl shadow-sm border overflow-hidden ${questionTheme}`}
                    >
                      {/* Question Header */}
                      <div
                        className={`px-2 py-3 sm:px-6 sm:py-4 rounded-t-xl border-b flex items-start justify-between gap-2 ${questionHeaderTheme}`}
                      >
                        <div className="flex items-start">
                          <span
                            className="flex-shrink-0 inline-flex min-w-8 h-8 px-1 sm:min-w-9 sm:h-9 sm:px-1.5 items-center justify-center rounded-full bg-primary/15 text-primary text-base sm:text-lg font-black tabular-nums leading-none mr-2 sm:mr-3 mt-0.5"
                          >
                            {idx + 1}
                          </span>
                          <div>
                            <span className="sr-only">
                              {isCorrect ? "Correct" : isUnanswered ? "Unanswered" : "Incorrect"}
                            </span>
                            <h3 className="text-sm sm:text-lg font-medium text-base-content mt-1 whitespace-pre-line">
                              {q.question}
                            </h3>
                          </div>
                        </div>

                        {isCorrect ? (
                          <CheckCircle2
                            className="w-5 h-5 sm:w-6 sm:h-6 text-success flex-shrink-0 ml-1 sm:ml-4"
                            aria-hidden="true"
                          />
                        ) : isUnanswered ? (
                          <CircleHelp
                            className="w-5 h-5 sm:w-6 sm:h-6 text-warning flex-shrink-0 ml-1 sm:ml-4"
                            aria-hidden="true"
                          />
                        ) : (
                          <XCircle
                            className="w-5 h-5 sm:w-6 sm:h-6 text-error flex-shrink-0 ml-1 sm:ml-4"
                            aria-hidden="true"
                          />
                        )}
                      </div>

                      {/* Options */}
                      <div className="p-2 sm:p-4 space-y-2 sm:space-y-3">
                        {q.options.map((option, optIdx) => {
                          const isSelected = userAnswer === option;
                          const isActuallyCorrect = option === q.correctAnswer;

                          let optionClass =
                            "flex items-center p-1.5 sm:p-2 rounded-lg border-2 transition-colors text-sm ";

                          if (isActuallyCorrect) {
                            optionClass +=
                              "border-success bg-success/10 text-success font-medium";
                          } else if (isSelected && !isActuallyCorrect) {
                            optionClass += "border-error bg-error/10 text-error font-medium";
                          } else {
                            optionClass +=
                              "border-base-300 bg-base-200 text-base-content/70 opacity-60";
                          }

                          return (
                            <div key={optIdx} className={optionClass}>
                              <div className="flex-shrink-0 w-5 h-5 sm:w-6 sm:h-6 rounded-full border-2 border-current flex items-center justify-center mr-2 sm:mr-3 font-bold">
                                <span className="text-[10px]">
                                  {String.fromCharCode(65 + optIdx)}
                                </span>
                              </div>
                              <span className="text-sm sm:text-lg">{option}</span>

                              {isActuallyCorrect && (
                                <span
                                  className="ml-auto flex items-center gap-1 text-success bg-success/20 p-1 rounded"
                                  aria-label="Correct answer"
                                  title="Correct answer"
                                >
                                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                                </span>
                              )}
                              {isSelected && !isActuallyCorrect && (
                                <span
                                  className="ml-auto flex items-center gap-1 text-error bg-error/20 p-1 rounded"
                                  aria-label="Selected incorrect answer"
                                  title="Selected incorrect answer"
                                >
                                  <XCircle className="w-4 h-4" aria-hidden="true" />
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      {q.explanation && (
                        <div className="px-2 pb-2 sm:px-4 sm:pb-4">
                          <p className="flex items-start gap-2 text-xs text-base-content/70 bg-primary/10 rounded-lg p-3 border border-primary/20">
                            <Lightbulb className="w-4 h-4 shrink-0 text-primary" aria-hidden="true" />
                            <span>{q.explanation}</span>
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            );
            })()
          ) : (
            <div className="bg-base-100 rounded-xl shadow-sm border border-base-300 p-12 flex flex-col items-center justify-center text-center h-full max-sm:min-h-[420px]">
              <Users className="w-20 h-20 text-gray-200 mb-4" />
              <h2 className="text-2xl font-bold text-base-content mb-2">Select a Participant</h2>
              <p className="text-base-content/70 max-w-sm">Click on a participant from the list on the left to review their exact answers for this quiz.</p>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default QuizReview;
