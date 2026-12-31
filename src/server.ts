import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { AppContext } from "./context.js";
import { createHandlers, type Handler } from "./handlers.js";
import {
  beamSchema,
  bearingSchema,
  boltSchema,
  fatigueSchema,
  fatigueDamageSchema,
  fitSchema,
  materialSchema,
  sectionCatalogSchema,
  sectionPropsSchema,
  shaftSchema,
  springSchema,
  stressSchema,
  toleranceStackSchema,
  shaftLoadCasesSchema,
  uncertaintySweepSchema,
  uncertaintyInteractionsSchema,
  uncertaintySweepBatchSchema,
  unitConvertSchema,
} from "./schemas.js";
import type { ToolResult } from "./types.js";
import { SERVER_NAME, VERSION } from "./version.js";

type ToolDef = {
  description: string;
  schema: z.ZodTypeAny;
};

const TOOL_SCHEMAS: Record<string, ToolDef> = {
  beam_bending: {
    description:
      "Bending stress, deflection, and safety factor for a simply supported or cantilever beam with a point or uniform load.",
    schema: beamSchema,
  },
  section_properties: {
    description: "Area, moments of inertia, section moduli, and radius of gyration for standard cross-sections.",
    schema: sectionPropsSchema,
  },
  bolt_strength: {
    description: "Tensile stress area, proof strength, recommended preload, and safety factor for metric bolts.",
    schema: boltSchema,
  },
  interference_fit: {
    description:
      "Interface pressure, hoop stresses, and friction torque capacity of a press or shrink fit by Lamé thick-cylinder theory.",
    schema: fitSchema,
  },
  spring_design: {
    description:
      "Helical compression spring geometry, spring rate, Wahl-corrected shear stress, and safety factor for round wire.",
    schema: springSchema,
  },
  shaft_analysis: {
    description: "Torsion stress, angle of twist, and first lateral critical speed for solid or hollow shafts.",
    schema: shaftSchema,
  },
  bearing_life: {
    description: "ISO 281 basic rating life L10 for ball and roller bearings, in revolutions and hours.",
    schema: bearingSchema,
  },
  von_mises: {
    description: "von Mises equivalent stress, maximum shear stress, and yield safety factor for a stress state.",
    schema: stressSchema,
  },
  fatigue_analysis: {
    description:
      "Endurance limit and fatigue safety factor for cyclic loading. Uses the modified Marin method for steel and a mean-stress criterion. An optional S-N curve adds a finite-life cycle estimate.",
    schema: fatigueSchema,
  },
  fatigue_damage: {
    description: "Cumulative Miner fatigue damage from a supplied S-N curve and load spectrum, with optional Goodman correction.",
    schema: fatigueDamageSchema,
  },
  tolerance_stack: {
    description:
      "Compute nominal, worst-case, and independent RSS bounds for a signed linear dimensional tolerance stack.",
    schema: toleranceStackSchema,
  },
  shaft_load_cases: {
    description:
      "Compare round shaft sections under bending and torque load cases. Report von Mises stress, safety factors, and a governing case.",
    schema: shaftLoadCasesSchema,
  },
  uncertainty_sweep: {
    description:
      "Run a bounded one-factor sweep through fatigue_analysis and rank endpoint effects with units, assumptions, and provenance.",
    schema: uncertaintySweepSchema,
  },
  uncertainty_interactions: {
    description:
      "Evaluate four fatigue endpoint corners for one parameter pair. Report interaction beside one-factor spans with units and provenance.",
    schema: uncertaintyInteractionsSchema,
  },
  uncertainty_sweep_batch: {
    description:
      "Run up to three independent fatigue endpoint sweep definitions in one call. Keep ranks, units, assumptions, and provenance separate.",
    schema: uncertaintySweepBatchSchema,
  },
  unit_convert: {
    description: "Convert a value between compatible units. Rejects mismatched dimensions and quantity categories.",
    schema: unitConvertSchema,
  },
  material_lookup: {
    description: "Look up mechanical properties for common engineering materials from the curated database.",
    schema: materialSchema,
  },
  section_catalog: {
    description:
      "Look up standard rolled steel sections from the catalog. Returns published dimensions, masses, and section properties.",
    schema: sectionCatalogSchema,
  },
};

function asStructuredContent(value: ToolResult): Record<string, unknown> {
  return value as unknown as Record<string, unknown>;
}

export function buildServer(ctx: AppContext): McpServer {
  const server = new McpServer({ name: SERVER_NAME, version: VERSION });
  const handlers: Record<string, Handler> = createHandlers(ctx);

  for (const [name, def] of Object.entries(TOOL_SCHEMAS)) {
    const handler: Handler = handlers[name] as Handler;
    server.registerTool(name, { description: def.description, inputSchema: def.schema }, async (input) => {
      const response = handler(input as Record<string, unknown>);
      if (!response.ok) {
        throw new Error(response.error);
      }
      const result: ToolResult = response;
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        structuredContent: asStructuredContent(result),
      };
    });
  }

  return server;
}

export function listTools(): string[] {
  return Object.keys(TOOL_SCHEMAS);
}
