// The backend URL based on the environment
// We use VITE_API_URL in production, fallback to local dev only in development mode
const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://127.0.0.1:5000/api" : "https://subbhiquiz.onrender.com/api");

const getHeaders = () => {
  const token =
    localStorage.getItem("quiz_token") || sessionStorage.getItem("quiz_token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const sanitizeErrorMessage = (msg, fallback) => {
  if (!msg || typeof msg !== "string") return fallback;
  if (
    /buffering timed out|ECONNREFUSED|ETIMEDOUT|ENOTFOUND|Mongo|Mongoose|findOne|findById|CastError|Topology|ServerSelectionError/i.test(
      msg
    )
  ) {
    return "Server is temporarily unavailable. Please try again in a moment.";
  }
  return msg;
};

const parseJsonResponse = async (response, fallbackMessage) => {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    throw new Error(fallbackMessage);
  }
  const data = await response.json();
  if (!response.ok) {
    throw new Error(sanitizeErrorMessage(data.message, fallbackMessage));
  }
  return data;
};

export const api = {
  // Authentication
  login: async (email, password, rememberMe = true) => {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await parseJsonResponse(response, "Login failed");

    const storage = rememberMe ? localStorage : sessionStorage;
    const otherStorage = rememberMe ? sessionStorage : localStorage;
    otherStorage.removeItem("quiz_current_user");
    otherStorage.removeItem("quiz_token");
    storage.setItem("quiz_current_user", JSON.stringify(data.user));
    storage.setItem("quiz_token", data.token);
    return data;
  },

  register: async (name, email, password) => {
    const response = await fetch(`${API_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Registration failed");
    }

    localStorage.setItem("quiz_current_user", JSON.stringify(data.user));
    localStorage.setItem("quiz_token", data.token);
    return data;
  },

  logout: async () => {
    localStorage.removeItem("quiz_current_user");
    localStorage.removeItem("quiz_token");
    sessionStorage.removeItem("quiz_current_user");
    sessionStorage.removeItem("quiz_token");
  },

  getCurrentUser: () => {
    const userStr =
      localStorage.getItem("quiz_current_user") ||
      sessionStorage.getItem("quiz_current_user");
    return userStr ? JSON.parse(userStr) : null;
  },

  forgotPassword: async (email) => {
    const response = await fetch(`${API_URL}/auth/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    return parseJsonResponse(response, "Failed to send reset link");
  },

  resetPassword: async (token, password) => {
    const response = await fetch(`${API_URL}/auth/reset-password/${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    return parseJsonResponse(response, "Failed to reset password");
  },

  getProfile: async () => {
    const response = await fetch(`${API_URL}/auth/me`, {
      method: "GET",
      headers: getHeaders(),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Failed to fetch profile");
    }
    // Sync local storage
    localStorage.setItem("quiz_current_user", JSON.stringify(data));
    return data;
  },

  updateProfile: async (data) => {
    const response = await fetch(`${API_URL}/auth/profile`, {
      method: "PUT",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      let errorMsg = "Failed to update profile";
      try {
        const error = await response.clone().json();
        errorMsg = error.message || errorMsg;
      } catch (e) {
        const text = await response.text();
        errorMsg = text.substring(0, 50) + "..."; // First 50 chars of HTML
      }
      throw new Error(errorMsg);
    }

    const updatedData = await response.json();
    localStorage.setItem("quiz_current_user", JSON.stringify(updatedData));
    if (updatedData.token) {
      localStorage.setItem("quiz_token", updatedData.token);
    }
    return updatedData;
  },

  // Categories & Questions
  getCategories: async () => {
    const response = await fetch(`${API_URL}/quiz/categories`);
    if (!response.ok) throw new Error("Failed to fetch categories");
    return await response.json();
  },

  getQuestions: async (categoryId, difficulty, count = 10) => {
    try {
      const params = new URLSearchParams();
      if (categoryId) params.append("category", categoryId);
      if (difficulty && difficulty !== "all")
        params.append("difficulty", difficulty);
      params.append("limit", count);

      const response = await fetch(
        `${API_URL}/quiz/questions?${params.toString()}`,
      );
      if (!response.ok) throw new Error("Failed to fetch questions");
      const data = await response.json();
      if (!data || data.length === 0) throw new Error("Empty questions");
      return data;
    } catch (err) {
      console.warn("Using dummy questions due to API error:", err);
      return Array(Number(count))
        .fill(0)
        .map((_, i) => ({
          _id: `dummy_${Date.now()}_${i}`,
          category: categoryId || "general",
          difficulty: difficulty === "all" ? "easy" : difficulty,
          question: `Sample dummy question ${i + 1} for ${categoryId || "this topic"}?`,
          options: [
            "Correct Option",
            "Wrong Option 1",
            "Wrong Option 2",
            "Wrong Option 3",
          ],
          correctAnswer: "Correct Option",
          explanation:
            "This is a dummy question loaded because the backend is not returning real questions.",
        }));
    }
  },

  // Student specific endpoints
  studentJoinQuiz: async (sessionCode, name, roll, batch) => {
    const response = await fetch(`${API_URL}/quiz/student-join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionCode, name, roll, batch }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Failed to join quiz");
    return data; // { token, studentInfo }
  },

  getStudentLeaderboard: async (sessionCode) => {
    const token = localStorage.getItem(`student_token_${sessionCode}`);
    const response = await fetch(`${API_URL}/quiz/student-leaderboard?sessionCode=${sessionCode}`, {
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Failed to fetch student leaderboard");
    return data;
  },

  saveCustomQuiz: async (data) => {
    const response = await fetch(`${API_URL}/quiz/custom`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Failed to save custom quiz");
    }

    return await response.json();
  },

  getSavedCustomQuizzes: async () => {
    const response = await fetch(`${API_URL}/quiz/custom`, {
      headers: getHeaders(),
    });

    if (!response.ok) {
      throw new Error("Failed to fetch saved custom quizzes");
    }

    return await response.json();
  },

  deleteCustomQuiz: async (id) => {
    const response = await fetch(`${API_URL}/quiz/custom/${id}`, {
      method: "DELETE",
      headers: getHeaders(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Failed to delete custom quiz");
    }

    return await response.json();
  },

  // Quiz Results & History
  submitQuizResult: async (resultData) => {
    const response = await fetch(`${API_URL}/history`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(resultData),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Failed to submit result");
    }

    return await response.json();
  },

  getQuizHistory: async () => {
    const response = await fetch(`${API_URL}/history?_t=${Date.now()}`, {
      headers: getHeaders(),
    });

    if (!response.ok) {
      // If unauthorized, token might be expired
      if (response.status === 401) {
        localStorage.removeItem("quiz_current_user");
        localStorage.removeItem("quiz_token");
      }
      throw new Error("Failed to fetch history");
    }

    return await response.json();
  },

  getQuizHistoryById: async (id) => {
    const response = await fetch(`${API_URL}/history/${id}?_t=${Date.now()}`, {
      headers: getHeaders(),
    });

    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem("quiz_current_user");
        localStorage.removeItem("quiz_token");
      }
      throw new Error("Failed to fetch history details");
    }

    return await response.json();
  },

  clearHistory: async (filter = "all_time") => {
    const response = await fetch(`${API_URL}/history?filter=${filter}`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Failed to clear history");
    }
    return response.json();
  },

  deleteHistoryItem: async (id) => {
    const response = await fetch(`${API_URL}/history/${id}`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Failed to delete history item");
    }
    return response.json();
  },

  deleteStudentFromLeaderboard: async (studentName) => {
    const response = await fetch(`${API_URL}/leaderboard/student/${encodeURIComponent(studentName)}`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Failed to delete student from leaderboard");
    }
    return response.json();
  },

  getLeaderboard: async (filter = "weekly", category = "all") => {
    const response = await fetch(`${API_URL}/leaderboard?filter=${filter}&category=${encodeURIComponent(category)}&_t=${Date.now()}`, {
      headers: getHeaders(),
    });

    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem("quiz_current_user");
        localStorage.removeItem("quiz_token");
      }
      throw new Error("Failed to fetch leaderboard");
    }

    return await response.json();
  },

  getPlayedCategories: async () => {
    const response = await fetch(`${API_URL}/leaderboard/categories`, {
      headers: getHeaders(),
    });
    
    if (!response.ok) throw new Error("Failed to fetch played categories");
    return await response.json();
  },

  // ================= ACTIVITY LOGS =================
  getActivityLogs: async () => {
    const response = await fetch(`${API_URL}/activity`, {
      headers: getHeaders(),
    });
    if (!response.ok) throw new Error("Failed to fetch activity logs");
    return await response.json();
  },
  
  deleteActivityLog: async (id) => {
    const response = await fetch(`${API_URL}/activity/${id}`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    if (!response.ok) throw new Error("Failed to delete activity log");
    return await response.json();
  },

  deleteOldActivityLogs: async () => {
    const response = await fetch(`${API_URL}/activity/old`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    if (!response.ok) throw new Error("Failed to delete old activity logs");
    return await response.json();
  },

  deleteWeekOldActivityLogs: async () => {
    const response = await fetch(`${API_URL}/activity/old-week`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    if (!response.ok) throw new Error("Failed to delete activity logs older than 1 week");
    return await response.json();
  },

  clearAllActivityLogs: async () => {
    const response = await fetch(`${API_URL}/activity`, {
      method: "DELETE",
      headers: getHeaders(),
    });
    if (!response.ok) throw new Error("Failed to clear activity logs");
    return await response.json();
  },

  restoreActivityLog: async (id) => {
    const response = await fetch(`${API_URL}/activity/restore/${id}`, {
      method: "POST",
      headers: getHeaders(),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || "Failed to restore activity log");
    }
    return await response.json();
  },
};
