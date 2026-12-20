import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils";

const SRC = join(__dirname, "..");

// Tailwind's own sizes and one-off ones ("text-[13px]"); a role names what the text is instead
const RAW_SIZE = /(?<![\w-])text-(?:xs|sm|base|lg|xl|\d+xl|\[\d)/;

const sourceFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(tsx|css)$/.test(entry.name) ? [path] : [];
  });

describe("type roles", () => {
  it("are the only text sizes in the platform (standards.md, Type roles)", () => {
    const offenders = sourceFiles(SRC).flatMap((path) =>
      readFileSync(path, "utf8")
        .split("\n")
        .flatMap((line, i) => (RAW_SIZE.test(line) ? [`${relative(SRC, path)}:${i + 1}`] : [])),
    );
    expect(offenders).toEqual([]);
  });

  it("merge as sizes, so a color beside one survives", () => {
    expect(cn("text-body text-muted-foreground")).toBe("text-body text-muted-foreground");
    expect(cn("text-body text-foreground", "text-meta")).toBe("text-foreground text-meta");
  });
});
