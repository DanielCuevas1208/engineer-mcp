import type { Computation, MethodRecord, Quantity } from "../types.js";
import {
  analyzeUncertaintySweep,
  type UncertaintySweepCase,
  type UncertaintySweepInput,
} from "./uncertainty-sweep.js";
import type { FatigueInput } from "./fatigue.js";

export type UncertaintySweepBatchDefinition = {
  id?: string;
  calculation: string;
  baseline: FatigueInput;
  sweeps: UncertaintySweepCase[];
};

export type UncertaintySweepBatchInput = {
  definitions: UncertaintySweepBatchDefinition[];
};

export const UNCERTAINTY_SWEEP_BATCH_METHOD: MethodRecord = {
  id: "uncertainty-sweep-batch",
  name: "Batched one-factor fatigue sensitivity sweep",
  formula: "run each definition independently; rank rows within each definition by descending absolute endpoint effect",
  notes:
    "Each definition reuses fatigue_analysis with its own baseline. Definitions share the same fatigue provenance policy, but they never combine inputs or ranks.",
  referenceIds: ["shigley-2015"],
};

export function analyzeUncertaintySweepBatch(input: UncertaintySweepBatchInput): Computation {
  validateInput(input);

  const definitionResults = input.definitions.map((definition, index) => ({
    definition,
    definitionIndex: index,
    definitionId: definition.id ?? `definition-${index + 1}`,
    result: analyzeUncertaintySweep({
      calculation: "fatigue_analysis",
      baseline: definition.baseline,
      sweeps: definition.sweeps,
    } satisfies UncertaintySweepInput),
  }));

  const rows: Record<string, unknown>[] = definitionResults.flatMap(({ definitionIndex, definitionId, result }) =>
    (result.rows ?? []).map((row): Record<string, unknown> => ({
      definitionIndex,
      definitionId,
      ...row,
    })),
  );
  const largestRow = rows.reduce<Record<string, unknown> | undefined>((largest, row) => {
    if (!largest || Number(row["absoluteEffect"]) > Number(largest["absoluteEffect"])) {
      return row;
    }
    return largest;
  }, undefined);
  const referenceIds = [...new Set(definitionResults.flatMap(({ result }) => result.referenceIds))];
  const sweepCount = rows.length;
  const quantities: Quantity[] = [
    {
      key: "definitionCount",
      label: "Sweep definition count",
      value: input.definitions.length,
      unit: "",
      description: "Number of independent sweep definitions evaluated.",
    },
    {
      key: "sweepCount",
      label: "Total swept parameter count",
      value: sweepCount,
      unit: "",
      description: "Total number of one-factor sweeps across all definitions.",
    },
    {
      key: "largestAbsoluteEffect",
      label: "Largest absolute endpoint effect",
      value: Number(largestRow?.["absoluteEffect"] ?? 0),
      unit: "",
      description: "Largest absolute safety-factor change across the batch.",
    },
  ];

  return {
    method: UNCERTAINTY_SWEEP_BATCH_METHOD,
    inputs: { definitions: input.definitions },
    quantities,
    rows,
    referenceIds,
    warnings: [
      "Each definition is evaluated independently through fatigue_analysis.",
      "Ranks restart at one for each definition.",
      "Every row carries the shared Shigley fatigue reference and its fixed-input assumption.",
      "The batch does not combine definitions or estimate probability.",
    ],
    meta: {
      calculation: "fatigue_analysis",
      ranking: "absolute endpoint effect descending within each definition",
      definitionCount: input.definitions.length,
      sweepCount,
      mostSensitiveDefinition: String(largestRow?.["definitionId"] ?? ""),
      mostSensitiveParameter: String(largestRow?.["parameter"] ?? ""),
    },
  };
}

function validateInput(input: UncertaintySweepBatchInput): void {
  if (!Array.isArray(input.definitions) || input.definitions.length === 0) {
    throw new Error("Provide at least one sweep definition.");
  }
  if (input.definitions.length > 3) {
    throw new Error("Provide no more than 3 sweep definitions.");
  }

  const ids = new Set<string>();
  const parameterSets = new Map<string, number>();
  for (const [index, definition] of input.definitions.entries()) {
    if (!definition || typeof definition !== "object") {
      throw new Error(`definitions[${index}] must be an object.`);
    }
    if (typeof definition.calculation !== "string") {
      throw new Error(`definitions[${index}].calculation must be a string.`);
    }
    if (definition.calculation !== "fatigue_analysis") {
      throw new Error(`definitions[${index}] uses an unsupported calculation: ${definition.calculation}.`);
    }
    if (definition.id !== undefined && (typeof definition.id !== "string" || definition.id.trim().length === 0)) {
      throw new Error(`definitions[${index}].id must be a non-empty string.`);
    }
    if (!definition.baseline || typeof definition.baseline !== "object") {
      throw new Error(`definitions[${index}].baseline must be an object.`);
    }
    if (!Array.isArray(definition.sweeps)) {
      throw new Error(`definitions[${index}].sweeps must be an array.`);
    }
    const id = definition.id ?? `definition-${index + 1}`;
    if (id.trim().length === 0) {
      throw new Error(`definitions[${index}].id must not be empty.`);
    }
    if (ids.has(id)) {
      throw new Error(`Definition IDs must be unique: ${id}.`);
    }
    ids.add(id);

    const parameterSet = definition.sweeps
      .map((sweep) => sweep.parameter)
      .sort()
      .join(",");
    const previousIndex = parameterSets.get(parameterSet);
    if (previousIndex !== undefined) {
      throw new Error(
        `definitions[${index}] duplicates the parameter set from definitions[${previousIndex}].`,
      );
    }
    parameterSets.set(parameterSet, index);
  }
}
