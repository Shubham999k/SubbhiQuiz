import QuizResult from "../models/QuizResult.js";
import User from "../models/User.js";
import mongoose from "mongoose";
import { logActivity } from "../utils/logger.js";
import { getSafeErrorMessage } from "../utils/safeError.js";

// @desc    Get leaderboard
// @route   GET /api/leaderboard
// @access  Private
export const getLeaderboard = async (req, res) => {
  try {
    const filter = req.query.filter || "weekly"; // daily, weekly, monthly, all
    const category = req.query.category || "all";
    let matchFilter = { userId: new mongoose.Types.ObjectId(req.user._id) };
    
    if (filter !== "all" && filter !== "all_time") {
      const date = new Date();
      if (filter === "daily") date.setDate(date.getDate() - 1);
      else if (filter === "weekly") date.setDate(date.getDate() - 7);
      else if (filter === "monthly") date.setMonth(date.getMonth() - 1);
      matchFilter.date = { $gte: date };
    }

    if (category !== "all") {
      matchFilter.category = category;
    }

    const leaderboard = await QuizResult.aggregate([
      { $match: matchFilter },
      { $unwind: "$participants" },
      {
        $group: {
          _id: { $toLower: { $trim: { input: "$participants.name" } } },
          originalName: { $first: { $trim: { input: "$participants.name" } } },
          quizzes: { $sum: 1 },
          average: {
            $avg: {
              $multiply: [
                {
                  $divide: [
                    "$participants.correctCount",
                    { $max: ["$totalQuestions", 1] }
                  ]
                },
                100
              ]
            }
          }
        }
      },
      {
        $project: {
          _id: 1,
          name: "$originalName",
          avatar: { $literal: null },
          quizzes: 1,
          average: { $round: ["$average", 1] },
        }
      },
      {
        $sort: { average: -1, quizzes: -1, name: 1 },
      },
    ]);

    res.json(leaderboard);
  } catch (error) {
    res.status(500).json({ message: getSafeErrorMessage(error) });
  }
};

// @desc    Get categories that have been played (exist in results)
// @route   GET /api/leaderboard/categories
// @access  Private
export const getPlayedCategories = async (req, res) => {
  try {
    const categories = await QuizResult.distinct("category", { userId: new mongoose.Types.ObjectId(req.user._id) });
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: getSafeErrorMessage(error) });
  }
};

// @desc    Delete a specific student from the leaderboard (all quiz results)
// @route   DELETE /api/leaderboard/student/:studentName
// @access  Private
export const deleteStudentFromLeaderboard = async (req, res) => {
  try {
    const { studentName } = req.params;
    
    // Backup data before deletion for restore feature
    const affectedResults = await QuizResult.find({ 
      userId: req.user._id,
      "participants.name": new RegExp(`^${studentName}$`, 'i')
    }).lean();
    
    const backupData = affectedResults.map(res => {
      const participant = res.participants.find(p => p.name.toLowerCase() === studentName.toLowerCase());
      return {
        quizResultId: res._id,
        participant: participant
      };
    });

    // Remove the participant with the matching name (case-insensitive if needed, but here we'll use regex for case-insensitive exact match)
    await QuizResult.updateMany(
      { userId: req.user._id },
      { 
        $pull: { 
          participants: { 
            name: new RegExp(`^${studentName}$`, 'i') 
          } 
        } 
      }
    );
    
    await logActivity(
      req.user._id, 
      `Deleted student: ${studentName}`, 
      "STUDENT_DELETED", 
      `Removed student ${studentName} from all leaderboards`,
      { collection: "StudentFromResults", data: backupData }
    );
    
    res.json({ message: "Student removed from leaderboard successfully" });
  } catch (error) {
    res.status(500).json({ message: getSafeErrorMessage(error) });
  }
};
