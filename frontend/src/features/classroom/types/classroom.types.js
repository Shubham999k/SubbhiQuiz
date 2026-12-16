/**
 * @fileoverview Shared JSDoc interfaces and type definitions for the Classroom feature.
 */

/**
 * @typedef {Object} Student
 * @property {string} name
 * @property {string} roll
 * @property {string} [batch]
 * @property {string} [avatar]
 * @property {number} [timestamp]
 * @property {boolean} [isWildcard]
 * @property {boolean} [isFocused]
 * @property {number} [violations]
 */

/**
 * @typedef {Student & { removedAt?: string }} RemovedStudent
 */

/**
 * @typedef {Object} StudentViolation
 * @property {number} count
 * @property {boolean} locked
 * @property {string} [latest]
 */

/**
 * @typedef {Object} StudentAnswerEntry
 * @property {string} option
 * @property {number} timeRemaining
 */

/**
 * @typedef {Object} QuizQuestion
 * @property {string|number} id
 * @property {string} [question]
 * @property {string} [text]
 * @property {string} [questionText]
 * @property {string} [description]
 * @property {string[]} options
 * @property {string} [correctAnswer]
 * @property {string} [correctOption]
 * @property {string} [explanation]
 */

/**
 * @typedef {Object} QuizMeta
 * @property {string} [category]
 * @property {string} [difficulty]
 * @property {string} [mode]
 * @property {string} [quizMode]
 * @property {"per-question"|"overall"|string} [timerType]
 * @property {number} [timePerQuestion]
 * @property {number} [timeLimit]
 */

/**
 * @typedef {Object} ConfirmModalOptions
 * @property {string} title
 * @property {string} message
 * @property {string} confirmLabel
 * @property {string} confirmClass
 * @property {(confirmed: boolean) => void} [onConfirm]
 */

/**
 * @typedef {Object} ClassResponses
 * @property {number} A
 * @property {number} B
 * @property {number} C
 * @property {number} D
 */

/**
 * @typedef {Object} StudentStats
 * @property {number} lockedCount
 * @property {number} unfocusedCount
 * @property {number} focusedCount
 */

/**
 * @typedef {Object} TeacherSessionSnapshot
 * @property {string} sessionCode
 * @property {string} quizId
 * @property {boolean} quizStarted
 * @property {number} currentQuestionIndex
 * @property {number} timeRemaining
 * @property {boolean} isTimerPaused
 * @property {boolean} isAnswerRevealed
 * @property {boolean} quizCompleted
 * @property {boolean} resultsReleased
 * @property {boolean} qrShownOnce
 * @property {boolean} wildcardEnabled
 * @property {Record<string, StudentViolation>} studentViolations
 * @property {Record<string, number>} studentScores
 * @property {Record<string, number>} studentCorrectCount
 * @property {Record<string, StudentAnswerEntry>} studentAnswers
 * @property {Record<string, Record<string, string>>} cumulativeStudentAnswers
 * @property {Student[]} joinedStudents
 * @property {RemovedStudent[]} removedStudents
 * @property {QuizQuestion[]} questions
 * @property {boolean} autoNext
 * @property {QuizMeta|null} currentQuiz
 * @property {number} lastSavedTime
 */

export {};
