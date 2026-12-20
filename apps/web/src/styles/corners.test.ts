import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils";

const SRC = join(__dirname, "..");

// Tailwind's own radii and one-off ones; a role names what the element is instead
const RAW_RADIUS =
  /(?<![\w-])rounded(?:-(?:[trbl]{1,2}|ss|se|es|ee))?(?:-(?:xs|sm|md|lg|\d?xl|\[[^\]]*\]))?(?=["'`\s])/;

const sourceFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return entry.name.endsWith(".tsx") ? [path] : [];
  });

const classLists = sourceFiles(SRC).flatMap((path) =>
  readFileSync(path, "utf8")
    .split("\n")
    .flatMap((line, i) =>
      (line.match(/"[^"]*"/g) ?? []).map((text) => ({
        text,
        at: `${relative(SRC, path)}:${i + 1}`,
      })),
    ),
);

describe("corners", () => {
  it("come from a role, never a raw radius (standards.md, Corners)", () => {
    const offenders = classLists.filter(
      ({ text }) =>
        /\s|rounded/.test(text) && RAW_RADIUS.test(text) && !/rounded corners/.test(text),
    );
    expect(offenders.map(({ at }) => at)).toEqual([]);
  });

  it("leave a surface's contents a corner of their own: its radius is over its padding", () => {
    const surfaces = classLists.flatMap(({ text, at }) => {
      const radius = /(?<![\w-])surface-(\d+)/.exec(text);
      const inset = /(?<![\w-])surface-(?:p|inset)-([\d.]+)/.exec(text);
      return radius && inset ? [{ at, inner: Number(radius[1]) - Number(inset[1]) * 4 }] : [];
    });
    expect(surfaces.length).toBeGreaterThan(0);
    expect(surfaces.filter(({ inner }) => inner < 6)).toEqual([]);
  });

  it("scale for squircles outside any layer, where the default can't override it", () => {
    const css = readFileSync(join(__dirname, "globals.css"), "utf8");
    expect(css).toMatch(
      /^@supports \(corner-shape: squircle\) \{\n  :root \{\n    --corner-scale: 1\.841;/m,
    );
  });

  it("merge, so a later role replaces an earlier one", () => {
    expect(cn("rounded-control", "rounded-card")).toBe("rounded-card");
  });
});
