import { describe, expect, it } from "vitest";
import { sanitizeSessionCode, extractSafeSessionFromUrl } from "./urlSanitizer";

describe("urlSanitizer", () => {
  it("strips unsafe characters from session codes", () => {
    expect(sanitizeSessionCode("ABC123<script>")).toBe("ABC123script");
    expect(sanitizeSessionCode(" 7ZGP1G ")).toBe("7ZGP1G");
  });

  it("rejects javascript: and data: URLs", () => {
    expect(extractSafeSessionFromUrl("javascript:alert(1)//?session=ABC123")).toBe("");
    expect(extractSafeSessionFromUrl("data:text/html,<script>?session=ABC123")).toBe("");
  });

  it("extracts valid session codes from 6-char codes and HTTPS URLs", () => {
    expect(extractSafeSessionFromUrl("7zgp1g")).toBe("7ZGP1G");
    expect(extractSafeSessionFromUrl("https://quiz.example.com/student/join?session=ab12cd")).toBe(
      "AB12CD"
    );
  });
});
