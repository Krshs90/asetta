import { describe, expect, it } from "vitest";
import { isLongEnough } from "./passwordCriteria";

describe("isLongEnough", () => {
  it("needs at least 8 characters", () => {
    expect(isLongEnough("")).toBe(false);
    expect(isLongEnough("1234567")).toBe(false);
    expect(isLongEnough("12345678")).toBe(true);
  });

  it("asks for no particular kind of character", () => {
    expect(isLongEnough("correcthorsebattery")).toBe(true);
    expect(isLongEnough("        ")).toBe(true);
  });

  it("counts an emoji as one character", () => {
    expect(isLongEnough("abcdef\u{1F600}")).toBe(false);
    expect(isLongEnough("abcdefg\u{1F600}")).toBe(true);
  });
});
