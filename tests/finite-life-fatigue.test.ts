import { describe, expect, it } from "vitest";
import { analyzeFatigue, FINITE_LIFE_SN_RULE } from "../src/engine/fatigue.js";
import { allowableCycles, type SNCurvePoint } from "../src/engine/fatigue-damage.js";

const curve: SNCurvePoint[] = [
  { cycles: 1_000, alternatingStress: 600e6 },
  { cycles: 100_000, alternatingStress: 400e6 },
  { cycles: 1_000_000, alternatingStress: 300e6 },
];

describe("finite-life S-N estimate on fatigue_analysis", () => {
  it("preserves infinite-life results when snCurve is omitted", () => {
    const without = analyzeFatigue({
    ultimateStrength: 800e6,
    yieldStrength: 450e6,
    enduranceLimit: 200e6,
    meanStress: 100e6,
    alternatingStress: 100e6,
    });
    const withCurve = analyzeFatigue({
    ultimateStrength: 800e6,
    yieldStrength: 450e6,
    enduranceLimit: 200e6,
    meanStress: 100e6,
    alternatingStress: 100e6,
      snCurve: curve,
    });
    expect(without.safetyFactor?.value).toBeCloseTo(1.6, 6);
    expect(withCurve.safetyFactor?.value).toBeCloseTo(1.6, 6);
    expect(withCurve.meta?.finiteLifeInterpolationRule).toBe(FINITE_LIFE_SN_RULE);
  });

  it("matches allowableCycles at an S-N endpoint", () => {
    const stress = 400e6;
    const result = analyzeFatigue({
      ultimateStrength: 800e6,
      meanStress: 100e6,
      alternatingStress: 350e6,
      snCurve: curve,
    });
    const corrected = result.quantities.find((q) => q.key === "snCorrectedAlternatingStress")?.value;
    expect(corrected).toBeCloseTo(400e6, 0);
    const cycles = result.quantities.find((q) => q.key === "estimatedAllowableCycles")?.value;
    expect(cycles).toBe(100_000);
    expect(allowableCycles(corrected ?? 0, curve).cycles).toBe(100_000);
  });

  it("interpolates between S-N points", () => {
    const result = analyzeFatigue({
      ultimateStrength: 800e6,
      meanStress: 0,
      alternatingStress: 320e6,
      snCurve: curve,
    });
    const cycles = result.quantities.find((q) => q.key === "estimatedAllowableCycles")?.value;
    expect(cycles).toBeCloseTo(allowableCycles(320e6, curve).cycles, 6);
  });

  it("reports finiteLifeMargin against required cycles", () => {
    const result = analyzeFatigue({
      ultimateStrength: 800e6,
      meanStress: 0,
      alternatingStress: 320e6,
      snCurve: curve,
      requiredCycles: 50_000,
    });
    const margin = result.quantities.find((q) => q.key === "finiteLifeMargin")?.value;
    const allowable = allowableCycles(320e6, curve).cycles;
    expect(margin).toBeCloseTo(allowable / 50_000, 6);
  });

  it("rejects a non-monotonic S-N curve", () => {
    const bad: SNCurvePoint[] = [
      { cycles: 1_000, alternatingStress: 400e6 },
      { cycles: 10_000, alternatingStress: 500e6 },
    ];
    expect(() =>
      analyzeFatigue({
        ultimateStrength: 800e6,
        meanStress: 50e6,
        alternatingStress: 200e6,
        snCurve: bad,
      }),
    ).toThrow(/alternatingStress must decrease strictly/);
  });

  it("warns when stress extrapolates above the S-N curve", () => {
    const result = analyzeFatigue({
      ultimateStrength: 800e6,
      meanStress: 0,
      alternatingStress: 700e6,
      snCurve: curve,
    });
    expect(result.warnings.some((w) => w.includes("extrapolation"))).toBe(true);
  });
});