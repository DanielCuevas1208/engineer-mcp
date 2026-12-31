import { describe, expect, it } from "vitest";
import { createContext } from "../src/context.js";
import {
  analyzeUncertaintySweepBatch,
  type UncertaintySweepBatchInput,
} from "../src/engine/uncertainty-sweep-batch.js";
import { createHandlers, type Handler } from "../src/handlers.js";
import type { ToolResult } from "../src/types.js";

const baseline = {
  ultimateStrength: 690e6,
  yieldStrength: 580e6,
  meanStress: 80e6,
  alternatingStress: 120e6,
  surfaceFinish: "ground" as const,
  reliability: 90,
};

function sweep(parameter: "meanStress" | "alternatingStress", low: number, high: number) {
  return {
    parameter,
    low,
    high,
    inputUnit: "MPa",
    calculationUnit: "Pa",
    baselineDisplayValue: parameter === "meanStress" ? 80 : 120,
    lowDisplayValue: low / 1e6,
    highDisplayValue: high / 1e6,
  };
}

function batchInput(): UncertaintySweepBatchInput {
  return {
    definitions: [
      {
        id: "mean-stress",
        calculation: "fatigue_analysis",
        baseline,
        sweeps: [sweep("meanStress", 60e6, 100e6)],
      },
      {
        id: "alternating-stress",
        calculation: "fatigue_analysis",
        baseline,
        sweeps: [sweep("alternatingStress", 100e6, 140e6)],
      },
    ],
  };
}

describe("analyzeUncertaintySweepBatch", () => {
  it("keeps rows and ranks separate for each definition", () => {
    const result = analyzeUncertaintySweepBatch(batchInput());

    expect(result.referenceIds).toEqual(["shigley-2015"]);
    expect(result.quantities.find((item) => item.key === "definitionCount")?.value).toBe(2);
    expect(result.quantities.find((item) => item.key === "sweepCount")?.value).toBe(2);
    expect(result.rows).toMatchObject([
      { definitionId: "mean-stress", definitionIndex: 0, parameter: "meanStress", rank: 1 },
      { definitionId: "alternating-stress", definitionIndex: 1, parameter: "alternatingStress", rank: 1 },
    ]);
    expect(result.rows?.every((row) => row.referenceId === "shigley-2015")).toBe(true);
  });

  it("rejects mixed calculations and duplicate parameter sets", () => {
    const existingDefinitions = batchInput().definitions;
    const firstDefinition = existingDefinitions[0]!;
    expect(() =>
      analyzeUncertaintySweepBatch({
        definitions: [
          ...existingDefinitions,
          { ...firstDefinition, id: "mixed", calculation: "beam_bending" },
        ],
      }),
    ).toThrow(/unsupported calculation/);

    expect(() =>
      analyzeUncertaintySweepBatch({
        definitions: [
          firstDefinition,
          { ...firstDefinition, id: "duplicate" },
        ],
      }),
    ).toThrow(/duplicates the parameter set/);
  });
});

describe("uncertainty_sweep_batch tool", () => {
  it("matches individual sweep calls after endpoint conversion", () => {
    const ctx = createContext(":memory:");
    try {
      const handlers = createHandlers(ctx);
      const batchHandler = handlers.uncertainty_sweep_batch as Handler;
      const individualHandler = handlers.uncertainty_sweep as Handler;
      const definitions = [
        {
          id: "mean-stress",
          calculation: "fatigue_analysis",
          baseline,
          sweeps: [{ parameter: "meanStress", low: 60, high: 100, unit: "MPa" }],
        },
        {
          id: "alternating-stress",
          calculation: "fatigue_analysis",
          baseline,
          sweeps: [{ parameter: "alternatingStress", low: 100, high: 140, unit: "MPa" }],
        },
      ];
      const batch = batchHandler({ definitions });
      expect(batch.ok).toBe(true);
      const batchResult = batch as ToolResult;

      for (const definition of definitions) {
        const individual = individualHandler({
          calculation: definition.calculation,
          baseline: definition.baseline,
          sweeps: definition.sweeps,
        }) as ToolResult;
        const batchRow = batchResult.rows?.find((row) => row.definitionId === definition.id);
        const individualRow = individual.rows?.[0];
        expect(batchRow).toMatchObject({
          definitionId: definition.id,
          rank: 1,
          parameter: individualRow?.parameter,
          lowCalculationValue: individualRow?.lowCalculationValue,
          highCalculationValue: individualRow?.highCalculationValue,
          lowFatigueSafetyFactor: individualRow?.lowFatigueSafetyFactor,
          highFatigueSafetyFactor: individualRow?.highFatigueSafetyFactor,
        });
      }
      expect(batchResult.references.map((reference) => reference.id)).toContain("shigley-2015");
    } finally {
      ctx.db.close();
    }
  });

  it("rejects mixed calculation types and duplicate parameter sets", () => {
    const ctx = createContext(":memory:");
    try {
      const handler = createHandlers(ctx).uncertainty_sweep_batch as Handler;
      const first = {
        calculation: "fatigue_analysis",
        baseline,
        sweeps: [{ parameter: "meanStress", low: 60, high: 100, unit: "MPa" }],
      };
      const mixed = handler({ definitions: [first, { ...first, calculation: "beam_bending" }] });
      expect(mixed.ok).toBe(false);
      if (!mixed.ok) {
        expect(mixed.error).toContain("one calculation type");
      }

      const duplicate = handler({ definitions: [first, { ...first, id: "second" }] });
      expect(duplicate.ok).toBe(false);
      if (!duplicate.ok) {
        expect(duplicate.error).toContain("duplicates the parameter set");
      }
    } finally {
      ctx.db.close();
    }
  });
});
