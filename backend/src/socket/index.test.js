import { describe, expect, it } from "vitest";
import { resolveCorrectOption } from "./index.js";

describe("resolveCorrectOption", () => {
  it("resolves the first option when the correct answer index is zero", () => {
    expect(resolveCorrectOption({ correctAnswer: 0, options: ["Correct", "Wrong"] })).toBe("Correct");
  });

  it("resolves other correct answer indexes to their option text", () => {
    expect(resolveCorrectOption({ correctAnswer: 2, options: ["A", "B", "C"] })).toBe("C");
  });

  it("resolves numeric-string indexes returned by older servers", () => {
    expect(resolveCorrectOption({ correctAnswer: "0", options: ["Correct", "Wrong"] })).toBe("Correct");
  });

  it("preserves correct answers already stored as option text", () => {
    expect(resolveCorrectOption({ correctAnswer: "Correct" })).toBe("Correct");
  });

  it("returns null when the correct option cannot be resolved", () => {
    expect(resolveCorrectOption({ correctAnswer: 4, options: ["A", "B"] })).toBeNull();
    expect(resolveCorrectOption({})).toBeNull();
  });
});
