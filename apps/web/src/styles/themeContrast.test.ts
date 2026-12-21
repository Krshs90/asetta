import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ACCENTS } from "@/constants/accents";

const css = readFileSync(join(__dirname, "globals.css"), "utf8");

type Tokens = Record<string, string>;

/** The hex custom properties of every rule that has `selector` in its selector list. */
const tokensOf = (selector: string): Tokens => {
  const tokens: Tokens = {};
  for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const list = selectors.replace(/\/\*[\s\S]*?\*\/|[^;]*;/g, "").split(",");
    if (!list.some((one) => one.trim() === selector)) continue;
    for (const [, name, hex] of body.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)) {
      tokens[name] = hex;
    }
  }
  return tokens;
};

const channels = (hex: string) =>
  [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);

const luminance = (rgb: number[]) => {
  const [r, g, b] = rgb.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: number[], b: number[]) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

const over = (top: number[], bottom: number[], alpha: number) =>
  top.map((v, i) => v * alpha + bottom[i] * (1 - alpha));

const themes = ACCENTS.flatMap(({ id }) => [
  {
    name: `${id}, light`,
    tokens: { ...tokensOf(":root"), ...tokensOf(`[data-accent="${id}"]`) },
  },
  {
    name: `${id}, dark`,
    tokens: {
      ...tokensOf(":root"),
      ...tokensOf(".dark"),
      ...tokensOf(`.dark [data-accent="${id}"]`),
    },
  },
]);

describe.each(themes)("contrast in $name (WCAG 2.2 AA)", ({ tokens }) => {
  const color = (name: string) => {
    if (!tokens[name]) throw new Error(`--${name} is not set`);
    return channels(tokens[name]);
  };
  // Everything text sits on: the page, panels, fills, and a list row at rest and hovered
  const surfaces = () => [
    color("background"),
    color("card"),
    color("popover"),
    color("secondary"),
    over(color("secondary"), color("card"), 0.5),
    over(color("accent"), color("card"), 0.5),
  ];
  const lowest = (text: number[], behind: number[][]) =>
    Math.min(...behind.map((surface) => contrast(text, surface)));

  it.each(["foreground", "muted-foreground"])("reads %s on every surface", (name) => {
    expect(lowest(color(name), [...surfaces(), color("accent")])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["primary", "destructive", "success", "warning"])(
    "reads %s text on every surface and on its own tint, hovered too",
    (name) => {
      const tints = [0.1, 0.15].flatMap((alpha) =>
        surfaces().map((surface) => over(color(name), surface, alpha)),
      );
      expect(lowest(color(`${name}-text`), [...surfaces(), ...tints])).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each([
    ["primary-foreground", "primary"],
    ["primary-foreground", "primary-hover"],
    ["destructive-foreground", "destructive"],
  ])("reads %s on %s", (text, fill) => {
    expect(contrast(color(text), color(fill))).toBeGreaterThanOrEqual(4.5);
  });

  it("reads the sidebar's text on its tint and on the fills there", () => {
    const shares = Array.from(
      css.matchAll(/color-mix\(in srgb, var\(--primary\) (\d+)%, var\(--background\)\)/g),
    );
    expect(shares).toHaveLength(3);
    const fills = shares.map(([, share]) =>
      over(color("primary"), color("background"), Number(share) / 100),
    );
    expect(lowest(color("muted-foreground"), fills)).toBeGreaterThanOrEqual(4.5);
    expect(lowest(color("foreground"), fills)).toBeGreaterThanOrEqual(4.5);
    // A course's overdue count in the sidebar's list
    expect(lowest(color("destructive-text"), fills)).toBeGreaterThanOrEqual(4.5);
  });

  it("shows the Overview's workload bars at 3:1 on the card", () => {
    expect(contrast(color("primary"), color("card"))).toBeGreaterThanOrEqual(3);
  });

  it.each(["control", "ring"])("shows the %s edge at 3:1 on every surface", (name) => {
    expect(lowest(color(name), surfaces())).toBeGreaterThanOrEqual(3);
  });
});
