import { expect, it } from "vitest";
import { countOf } from "./text";

it.each([
  [0, "0 courses"],
  [1, "1 course"],
  [4, "4 courses"],
])("counts %d as %j", (count, text) => {
  expect(countOf(count, "course")).toBe(text);
});
