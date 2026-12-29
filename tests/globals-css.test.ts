import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("globals.css", () => {
  it("leaves scroll padding to the Reader shell (64px, 112px where the top bar can wrap to two rows)", () => {
    const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");
    expect(css).not.toMatch(/scroll-padding-top/);
  });

  it("gives selected chips the system highlight colours back in forced-colors mode", () => {
    const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");
    const at = css.lastIndexOf("@media (forced-colors: active)");
    expect(at).toBeGreaterThan(css.indexOf("background: var(--ar-water); color: var(--rs-bg)"));
    expect(css.slice(at)).toContain('.rs-chip[aria-current="page"], .rs-chip[aria-pressed="true"] { border-color: Highlight; background: Highlight; color: HighlightText; }');
  });

  it("keeps the hit area of a lifted card where it rested", () => {
    const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");
    expect(css).toMatch(/\.ar-card:hover \{[^}]*transform: translateY\(-2px\)/);
    expect(css).toContain(".ar-card:hover .ar-card-link::after { bottom: -4px; }");
  });

  it("repeats the street-map tile without a step in the river", () => {
    const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");
    const rivers = [...css.matchAll(/--ar-streets: url\("[^"]*?path d='(M[^']*)' fill='none' stroke='[^']*' stroke-width='38'/g)];
    expect(rivers).toHaveLength(2);
    for (const [, d] of rivers) {
      const n = d!.match(/-?\d+/g)!.map(Number);
      const points = n.flatMap((x, i) => (i % 2 ? [] : [`${x},${n[i + 1]}`]));
      // The curve must reach past both sides, and shifting it by one tile must land on itself.
      expect(n[0]).toBeLessThan(0);
      expect(n[n.length - 2]).toBeGreaterThan(560);
      const nearLeftEdge = points.map((point) => point.split(",").map(Number)).filter(([x]) => Math.abs(x!) <= 180);
      expect(nearLeftEdge.length).toBeGreaterThan(0);
      for (const [x, y] of nearLeftEdge) expect(points).toContain(`${x! + 560},${y}`);
    }
  });
});
