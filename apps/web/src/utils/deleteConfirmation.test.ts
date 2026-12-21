import { describe, expect, it } from "vitest";
import { DELETE_CONFIRMATION, isDeleteConfirmed } from "./deleteConfirmation";

describe("isDeleteConfirmed", () => {
  it("accepts the word as asked", () => {
    expect(isDeleteConfirmed(DELETE_CONFIRMATION)).toBe(true);
  });

  it("ignores case and the spaces around it, as phones add them", () => {
    expect(isDeleteConfirmed("  Delete ")).toBe(true);
    expect(isDeleteConfirmed("DELETE")).toBe(true);
  });

  it("refuses anything else", () => {
    expect(isDeleteConfirmed("")).toBe(false);
    expect(isDeleteConfirmed("delet")).toBe(false);
    expect(isDeleteConfirmed("delete my account")).toBe(false);
  });
});
