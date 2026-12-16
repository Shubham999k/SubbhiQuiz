import QuizResult from "../models/QuizResult.js";
import { logActivity } from "../utils/logger.js";
import { calculateSpeedScore } from "../utils/scoring.js";
import { getSafeErrorMessage } from "../utils/safeError.js";

// @desc    Get user quiz history
// @route   GET /api/history
// @access  Private
export const getHistory = async (req, res) => {
  try {
    // Exclude questions[] and participants[] from the list response.
    // The dashboard and history page only need summary fields — returning
    // full question data was inflating the payload 10-50x unnecessarily.
    // .lean() returns plain JS objects (not Mongoose docs) — 2-3x faster
    // for read-only endpoints.
    const history = await QuizResult
      .find({ userId: req.user._id })
      .select("category difficulty score totalQuestions accuracy timeTaken date createdAt categoryId")
      .sort({ createdAt: -1 })
      .lean();
    res.json(history);
  } catch (error) {
    res.status(500).json({ message: getSafeErrorMessage(error) });
  }
};


// @desc    Submit a new quiz result
// @route   POST /api/history
// @access  Private
export const submitResult = async (req, res) => {
  try {
    const { category, score, totalQuestions, accuracy, difficulty, timeTaken, questions, participants, questionTimings, timePerQuestion } = req.body;

    let finalScore = score;
    if (
      Array.isArray(questions) &&
      questions.length > 0 &&
      questionTimings &&
      typeof questionTimings === "object"
    ) {
      const studentAnswers = participants?.[0]?.answers || {};
      const maxTime = Number(timePerQuestion) || 30;
      let computedScore = 0;

      questions.forEach((q, idx) => {
        const qKey = q.id || q._id || String(idx);
        const chosen =
          studentAnswers[qKey] ??
          studentAnswers[q.id] ??
          studentAnswers[q._id] ??
          studentAnswers[String(idx)];
        const isCorrect =
          chosen !== undefined &&
          (chosen === q.correctAnswer ||
            (typeof q.correctAnswer === "number" &&
              chosen === q.options?.[q.correctAnswer]));
        const elapsed =
          questionTimings[qKey] ??
          questionTimings[q.id] ??
          questionTimings[String(idx)] ??
          maxTime;
        computedScore += calculateSpeedScore(isCorrect, elapsed, maxTime);
      });

      finalScore = computedScore;
      if (Array.isArray(participants) && participants[0]) {
        participants[0].score = computedScore;
      }
    }

    const result = await QuizResult.create({
      userId: req.user._id,
      category,
      score: finalScore,
      totalQuestions,
      accuracy,
      difficulty,
      timeTaken,
      questions,
      participants,
    });

    await logActivity(req.user._id, `Conducted quiz: ${category}`, "QUIZ_TAKEN", `Score: ${Number(finalScore || 0).toFixed(1)}, Accuracy: ${Number(accuracy || 0).toFixed(1)}%, Participants: ${participants ? participants.length : 0}`);

    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({ message: getSafeErrorMessage(error) });
  }
};

// @desc    Get a single quiz history by ID
// @route   GET /api/history/:id
// @access  Private
export const getHistoryById = async (req, res) => {
  try {
    const history = await QuizResult.findOne({ 
      _id: req.params.id,
      userId: req.user._id 
    });
    
    if (!history) {
      return res.status(404).json({ message: "History not found" });
    }
    
    res.json(history);
  } catch (error) {
    res.status(500).json({ message: getSafeErrorMessage(error) });
  }
};

// @desc    Clear all quiz history or by filter
// @route   DELETE /api/history
// @access  Private
export const clearHistory = async (req, res) => {
  try {
    const filter = req.query.filter || "all_time";
    let matchFilter = { userId: req.user._id };
    
    if (filter !== "all" && filter !== "all_time") {
      const date = new Date();
      if (filter === "daily") date.setDate(date.getDate() - 1);
      else if (filter === "weekly") date.setDate(date.getDate() - 7);
      else if (filter === "monthly") date.setMonth(date.getMonth() - 1);
      matchFilter.date = { $gte: date };
    }

    const deleted = await QuizResult.deleteMany(matchFilter);
    await logActivity(
      req.user._id,
      `Cleared quiz history (${filter})`,
      "HISTORY_CLEARED",
      `Deleted ${deleted.deletedCount} quiz attempt(s)`,
    );
    res.json({ message: "History cleared successfully" });
  } catch (error) {
    res.status(500).json({ message: getSafeErrorMessage(error) });
  }
};

// @desc    Delete a single quiz history item
// @route   DELETE /api/history/:id
// @access  Private
export const deleteHistoryItem = async (req, res) => {
  try {
    const result = await QuizResult.findOne({ 
      _id: req.params.id,
      userId: req.user._id 
    });
    
    if (!result) {
      return res.status(404).json({ message: "History not found" });
    }
    
    const backupData = result.toObject();
    await result.deleteOne();

    await logActivity(
      req.user._id, 
      `Deleted quiz history: ${result.category}`, 
      "HISTORY_DELETED",
      `Score: ${result.score}%`,
      { collection: "QuizResult", data: backupData }
    );
    
    res.json({ message: "History item deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: getSafeErrorMessage(error) });
  }
};
