import { z } from "zod";

export const sectionSchema = z.discriminatedUnion("shape", [
  z.object({
    shape: z.literal("rectangle"),
    width: z.number().positive().describe("Width in metres."),
    height: z.number().positive().describe("Height in metres."),
  }),
  z.object({
    shape: z.literal("circle"),
    diameter: z.number().positive().describe("Diameter in metres."),
  }),
  z.object({
    shape: z.literal("hollow_circle"),
    outerDiameter: z.number().positive().describe("Outer diameter in metres."),
    innerDiameter: z.number().positive().describe("Inner diameter in metres."),
  }),
  z.object({
    shape: z.literal("i_beam"),
    height: z.number().positive().describe("Overall height in metres."),
    flangeWidth: z.number().positive().describe("Flange width in metres."),
    flangeThickness: z.number().positive().describe("Flange thickness in metres."),
    webThickness: z.number().positive().describe("Web thickness in metres."),
  }),
  z.object({
    shape: z.literal("box"),
    width: z.number().positive().describe("Outer width in metres."),
    height: z.number().positive().describe("Outer height in metres."),
    thickness: z.number().positive().describe("Wall thickness in metres."),
  }),
  z.object({
    shape: z.literal("standard"),
    designation: z.string().min(1).describe("Standard section designation from the catalog, for example IPE 300 or HEB 200."),
  }),
]);

const outputUnits = z.record(z.string()).optional().describe(
  "Optional map of quantity key to requested output unit. Example: { maxBendingStress: \"MPa\", maxDeflection: \"mm\" }.",
);

export const beamSchema = z.object({
  support: z.enum(["simply_supported", "cantilever"]).describe("Support type of the beam."),
  load: z.enum(["point", "uniform"]).describe("Load type. Point is a concentrated force, uniform is a distributed load."),
  loadMagnitude: z.number().positive().describe(
    "Load magnitude. Newtons for a point load, newtons per metre for a uniform load.",
  ),
  length: z.number().positive().describe("Beam length in metres."),
  material: z.string().optional().describe("Material name from the database. Provides the elastic modulus and yield strength."),
  elasticModulus: z.number().positive().optional().describe("Young's modulus in pascals. Optional when material is set."),
  yieldStrength: z.number().positive().optional().describe("Tensile yield strength in pascals. Enables the safety factor."),
  section: sectionSchema.optional().describe("Cross-section shape. Provides the moment of inertia and section modulus."),
  secondMomentOfArea: z.number().positive().optional().describe("Second moment of area in m^4. Used when no section is given."),
  sectionModulus: z.number().positive().optional().describe("Section modulus in m^3. Used when no section is given."),
  outputUnits,
});

export const sectionPropsSchema = z.object({
  section: sectionSchema.describe("Cross-section shape and dimensions in metres."),
  outputUnits,
});

export const boltSchema = z.object({
  nominalDiameterMm: z.number().positive().describe("Nominal bolt diameter in millimetres."),
  pitchMm: z.number().positive().optional().describe("Thread pitch in millimetres. Defaults to the coarse pitch from the database."),
  propertyClass: z.string().describe("ISO 898 property class, for example 8.8 or 10.9."),
  axialLoad: z.number().positive().describe("Applied axial load in newtons."),
  preloadFraction: z.number().min(0).max(1).optional().describe("Preload as a fraction of proof load. Defaults to 0.75."),
  outputUnits,
});

export const shaftSchema = z.object({
  outerDiameter: z.number().positive().describe("Outer diameter in metres."),
  innerDiameter: z.number().positive().optional().describe("Inner diameter in metres for a hollow shaft."),
  length: z.number().positive().describe("Shaft length in metres."),
  torque: z.number().describe("Applied torque in newton metres. May be negative for direction."),
  material: z.string().optional().describe("Material name from the database. Provides stiffness and density."),
  elasticModulus: z.number().positive().optional().describe("Young's modulus in pascals."),
  shearModulus: z.number().positive().optional().describe("Shear modulus in pascals."),
  density: z.number().positive().optional().describe("Density in kilograms per cubic metre."),
  shearYieldStrength: z.number().positive().optional().describe("Shear yield strength in pascals. Enables the safety factor."),
  outputUnits,
});

export const springSchema = z.object({
  wireDiameter: z.number().positive().describe("Wire diameter d in metres."),
  meanDiameter: z.number().positive().describe("Mean coil diameter D in metres."),
  activeCoils: z.number().positive().describe("Number of active coils Na."),
  endType: z
    .enum(["plain", "plain_ground", "squared", "squared_ground"])
    .optional()
    .describe("End condition. Sets the total coil count and solid height. Defaults to squared_ground."),
  freeLength: z.number().positive().describe("Free length L0 in metres."),
  load: z.number().min(0).describe("Applied axial load F in newtons. Zero checks the geometry only."),
  shearModulus: z.number().positive().describe("Shear modulus G in pascals."),
  shearYieldStrength: z
    .number()
    .positive()
    .optional()
    .describe("Torsional yield strength Sys in pascals. Enables the safety factor."),
  outputUnits,
});

export const bearingSchema = z.object({
  bearingType: z.enum(["ball", "roller"]).describe("Bearing type. Ball uses a life exponent of 3, roller uses 10/3."),
  dynamicLoadRating: z.number().positive().describe("Basic dynamic load rating C in newtons."),
  equivalentLoad: z.number().positive().optional().describe("Equivalent dynamic radial load P in newtons."),
  radialLoad: z.number().positive().optional().describe("Applied radial load in newtons. Used to derive P."),
  axialLoad: z.number().positive().optional().describe("Applied axial load in newtons. Used to derive P."),
  speedRpm: z.number().positive().optional().describe("Operating speed in revolutions per minute. Enables life in hours."),
  requiredLifeHours: z.number().positive().optional().describe("Required service life in hours. Enables the life margin."),
  outputUnits,
});

export const stressSchema = z.object({
  mode: z.enum(["principal", "cartesian"]).describe("Stress input mode. Principal uses sigma1-3. Cartesian uses sigmaX, sigmaY, and shear terms."),
  sigma1: z.number().optional().describe("First principal stress in pascals. Required in principal mode."),
  sigma2: z.number().optional().describe("Second principal stress in pascals. Required in principal mode."),
  sigma3: z.number().optional().describe("Third principal stress in pascals. Required in principal mode."),
  sigmaX: z.number().optional().describe("Normal stress in the x direction, pascals. Required in cartesian mode."),
  sigmaY: z.number().optional().describe("Normal stress in the y direction, pascals. Required in cartesian mode."),
  sigmaZ: z.number().optional().describe("Normal stress in the z direction, pascals."),
  tauXY: z.number().optional().describe("Shear stress in the xy plane, pascals."),
  tauXZ: z.number().optional().describe("Shear stress in the xz plane, pascals."),
  tauYZ: z.number().optional().describe("Shear stress in the yz plane, pascals."),
  yieldStrength: z.number().positive().optional().describe("Tensile yield strength in pascals. Enables the safety factor."),
});

export const fatigueSchema = z.object({
  ultimateStrength: z
    .number()
    .positive()
    .describe("Ultimate tensile strength Sut in pascals. Used to estimate the endurance limit."),
  yieldStrength: z
    .number()
    .positive()
    .optional()
    .describe("Tensile yield strength Sy in pascals. Required for the soderberg and asme_elliptic criteria."),
  meanStress: z.number().min(0).describe("Mean stress sigma_m in pascals."),
  alternatingStress: z.number().min(0).describe("Alternating stress amplitude sigma_a in pascals."),
  criterion: z
    .enum(["modified_goodman", "soderberg", "gerber", "asme_elliptic"])
    .optional()
    .describe("Mean-stress fatigue criterion. Defaults to modified_goodman."),
  enduranceLimit: z
    .number()
    .positive()
    .optional()
    .describe("Fully corrected endurance limit Se in pascals. Provide it to skip the Marin estimate."),
  surfaceFinish: z
    .enum(["ground", "machined", "cold_drawn", "hot_rolled", "as_forged"])
    .optional()
    .describe("Surface finish for the Marin surface factor. Defaults to machined."),
  sizeFactor: z.number().positive().optional().describe("Marin size factor kb. Defaults to 1."),
  loadFactor: z
    .number()
    .positive()
    .optional()
    .describe("Marin load factor kc. Bending 1, axial 0.85, torsion 0.59. Defaults to 1."),
  temperatureFactor: z.number().positive().optional().describe("Marin temperature factor kd. Defaults to 1."),
  reliabilityFactor: z.number().positive().optional().describe("Marin reliability factor ke. Defaults to 1."),
  reliability: z
    .number()
    .min(50)
    .max(99.99)
    .optional()
    .describe("Reliability in percent. Sets ke from the standard table. Overridden by reliabilityFactor."),
  miscellaneousFactor: z.number().positive().optional().describe("Marin miscellaneous factor kf. Defaults to 1."),
  snCurve: z
    .array(
      z.object({
        cycles: z.number().int().positive(),
        alternatingStress: z.number().positive(),
      }),
    )
    .min(2)
    .max(50)
    .optional()
    .describe("Optional S-N curve for finite-life cycle estimate when infinite-life margin is low."),
  requiredCycles: z
    .number()
    .int()
    .positive()
    .optional()
    .describe("Design life in cycles. Enables finiteLifeMargin when snCurve is present."),
  outputUnits,
});

export const fitSchema = z.object({
  interfaceRadius: z.number().positive().describe("Interface radius of the fit in metres."),
  hubOuterRadius: z.number().positive().describe("Outer radius of the hub in metres."),
  shaftInnerRadius: z.number().min(0).optional().describe("Inner radius of the shaft in metres. Zero for a solid shaft."),
  interference: z.number().positive().describe("Diametral interference in metres."),
  length: z.number().positive().describe("Axial length of the fitted joint in metres."),
  frictionCoefficient: z.number().min(0).max(1).optional().describe("Friction coefficient of the interface. Defaults to 0.15."),
  shaftElasticModulus: z.number().positive().describe("Young's modulus of the shaft material in pascals."),
  shaftPoissonRatio: z.number().min(0).max(0.5).optional().describe("Poisson's ratio of the shaft material. Defaults to 0.3."),
  shaftYieldStrength: z.number().positive().optional().describe("Yield strength of the shaft material in pascals. Enables the safety factor."),
  hubElasticModulus: z.number().positive().describe("Young's modulus of the hub material in pascals."),
  hubPoissonRatio: z.number().min(0).max(0.5).optional().describe("Poisson's ratio of the hub material. Defaults to 0.3."),
  hubYieldStrength: z.number().positive().optional().describe("Yield strength of the hub material in pascals. Enables the safety factor."),
  requiredTorque: z.number().positive().optional().describe("Required torque in newton metres. Enables the torque safety factor."),
  outputUnits,
});

export const unitConvertSchema = z.object({
  value: z.number().describe("Numeric value to convert."),
  from: z.string().describe("Source unit symbol. Examples: MPa, mm, lbf, degC."),
  to: z.string().describe("Target unit symbol. Examples: psi, m, N, degF."),
});

export const materialSchema = z.object({
  query: z.string().min(1).describe("Material name or category to search. Matches are case-insensitive."),
  limit: z.number().int().min(1).max(50).optional().describe("Maximum number of rows to return. Defaults to 10."),
});

export const sectionCatalogSchema = z.object({
  query: z.string().min(1).describe("Designation, series, or standard to search. Matches are case-insensitive."),
  limit: z.number().int().min(1).max(50).optional().describe("Maximum number of rows to return. Defaults to 10."),
});

export type BeamInput = z.infer<typeof beamSchema>;
export type BoltInput = z.infer<typeof boltSchema>;
export type ShaftInput = z.infer<typeof shaftSchema>;
export type SpringInput = z.infer<typeof springSchema>;
export type BearingInput = z.infer<typeof bearingSchema>;
export type SectionPropsInput = z.infer<typeof sectionPropsSchema>;
export type StressInput = z.infer<typeof stressSchema>;
export type FatigueInput = z.infer<typeof fatigueSchema>;
export type UnitConvertInput = z.infer<typeof unitConvertSchema>;
export type MaterialInput = z.infer<typeof materialSchema>;
export type FitInput = z.infer<typeof fitSchema>;
export type SectionCatalogInput = z.infer<typeof sectionCatalogSchema>;

export const toleranceStackSchema = z.object({
  dimensions: z
    .array(
      z.object({
        name: z.string().min(1).max(80).describe("Unique dimension name."),
        nominal: z.number().positive().describe("Nominal dimension magnitude."),
        tolerancePlus: z.number().min(0).describe("Positive upper deviation magnitude."),
        toleranceMinus: z.number().min(0).describe("Positive lower deviation magnitude."),
        sign: z.union([z.literal(1), z.literal(-1)]).describe("Signed stack direction: 1 adds the dimension, -1 subtracts it."),
        unit: z.string().min(1).optional().describe("Input length unit. Defaults to metres."),
      }),
    )
    .min(1)
    .max(100)
    .describe("Ordered dimensions in a linear stack."),
  outputUnits,
});

export type ToleranceStackInput = z.infer<typeof toleranceStackSchema>;

const fatigueSweepParameterSchema = z.enum([
  "ultimateStrength",
  "yieldStrength",
  "meanStress",
  "alternatingStress",
  "enduranceLimit",
  "sizeFactor",
  "loadFactor",
  "temperatureFactor",
  "reliabilityFactor",
  "reliability",
  "miscellaneousFactor",
]);

export const uncertaintySweepSchema = z.object({
  calculation: z.literal("fatigue_analysis").describe("Existing calculation to sweep. The bounded release supports fatigue_analysis."),
  baseline: fatigueSchema.omit({ outputUnits: true }).describe("Baseline inputs for the fatigue_analysis calculation. Stress values use pascals."),
  sweeps: z
    .array(
      z.object({
        parameter: fatigueSweepParameterSchema.describe("Numeric fatigue input to vary independently."),
        low: z.number().describe("Lower endpoint in unit."),
        high: z.number().describe("Upper endpoint in unit."),
        unit: z.string().min(1).optional().describe("Unit for the endpoints. Stress defaults to Pa; factors use 1; reliability uses %."),
      }),
    )
    .min(1)
    .max(5)
    .describe("One to five independent endpoint sweeps."),
});

export type UncertaintySweepSchemaInput = z.infer<typeof uncertaintySweepSchema>;

export const uncertaintyInteractionsSchema = z.object({
  calculation: z.literal("fatigue_analysis").describe("Existing calculation to compare. The bounded release supports fatigue_analysis."),
  baseline: fatigueSchema.omit({ outputUnits: true }).describe("Baseline inputs for the fatigue_analysis calculation. Stress values use pascals."),
  pair: z
    .object({
      parameterA: fatigueSweepParameterSchema.describe("First numeric fatigue input in the pair."),
      lowA: z.number().describe("Lower endpoint for parameter A in unitA."),
      highA: z.number().describe("Upper endpoint for parameter A in unitA."),
      unitA: z.string().min(1).optional().describe("Unit for parameter A endpoints. Stress defaults to Pa; factors use 1; reliability uses %."),
      parameterB: fatigueSweepParameterSchema.describe("Second numeric fatigue input in the pair."),
      lowB: z.number().describe("Lower endpoint for parameter B in unitB."),
      highB: z.number().describe("Upper endpoint for parameter B in unitB."),
      unitB: z.string().min(1).optional().describe("Unit for parameter B endpoints. Stress defaults to Pa; factors use 1; reliability uses %."),
    })
    .superRefine((value, context) => {
      if (value.parameterA === value.parameterB) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["parameterB"],
          message: "parameterA and parameterB must differ.",
        });
      }
    })
    .describe("Exactly one parameter pair with low and high endpoints for each input."),
});

export type UncertaintyInteractionsSchemaInput = z.infer<typeof uncertaintyInteractionsSchema>;

export const uncertaintySweepBatchSchema = z.object({
  definitions: z
    .array(
      z.object({
        id: z.string().min(1).max(80).optional().describe("Stable label for the definition rows."),
        calculation: z.string().min(1).describe("Calculation to sweep. All definitions must use the same calculation."),
        baseline: fatigueSchema.omit({ outputUnits: true }).describe("Baseline inputs for the fatigue_analysis calculation. Stress values use pascals."),
        sweeps: z
          .array(
            z.object({
              parameter: fatigueSweepParameterSchema.describe("Numeric fatigue input to vary independently."),
              low: z.number().describe("Lower endpoint in unit."),
              high: z.number().describe("Upper endpoint in unit."),
              unit: z.string().min(1).optional().describe("Unit for the endpoints. Stress defaults to Pa; factors use 1; reliability uses percent."),
            }),
          )
          .min(1)
          .max(5)
          .describe("One to five independent endpoint sweeps for this definition."),
      }),
    )
    .min(1)
    .max(3)
    .describe("One to three independent sweep definitions."),
});

export type UncertaintySweepBatchSchemaInput = z.infer<typeof uncertaintySweepBatchSchema>;

const shaftFatigueScreenSchema = fatigueSchema
  .omit({ meanStress: true, alternatingStress: true, yieldStrength: true, outputUnits: true })
  .partial()
  .extend({
    alternatingStress: z.number().min(0).optional().describe("Alternating stress amplitude for the governing shaft row."),
    loadFraction: z.number().min(0).max(1).optional().describe("Fraction of the governing von Mises stress used as alternating stress."),
    stressUnit: z.string().min(1).optional().describe("Unit for alternatingStress, ultimateStrength, and enduranceLimit. Defaults to Pa."),
  })
  .superRefine((value, context) => {
    const alternatives = [value.alternatingStress !== undefined, value.loadFraction !== undefined].filter(Boolean).length;
    if (alternatives !== 1) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["alternatingStress"],
        message: "Provide exactly one of alternatingStress or loadFraction.",
      });
    }
  });

export const shaftLoadCasesSchema = z.object({
  sections: z
    .array(
      z.object({
        name: z.string().min(1).max(80).describe("Section label along the shaft."),
        outerDiameter: z.number().positive().describe("Outer diameter of the round section."),
        innerDiameter: z.number().min(0).optional().describe("Inner diameter for a hollow section. Defaults to zero."),
        unit: z.string().min(1).optional().describe("Input length unit for diameters. Defaults to metres."),
      }),
    )
    .min(1)
    .max(20)
    .describe("Round shaft sections to compare."),
  loadCases: z
    .array(
      z.object({
        name: z.string().min(1).max(80).describe("Load case label."),
        bendingMoment: z.number().min(0).optional().describe("Bending moment in newton-metres. Defaults to zero."),
        torque: z.number().min(0).optional().describe("Torque in newton-metres. Defaults to zero."),
        momentUnit: z.string().min(1).optional().describe("Input unit for bendingMoment and torque. Defaults to N·m."),
      }),
    )
    .min(1)
    .max(20)
    .describe("Bending and torque load cases to evaluate on every section."),
  yieldStrength: z.number().positive().optional().describe("Tensile yield strength in pascals."),
  material: z.string().min(1).optional().describe("Material name from the database. Supplies yieldStrength when omitted."),
  fatigue: shaftFatigueScreenSchema
    .optional()
    .describe("Optional infinite-life fatigue screen for the governing row. The governing von Mises stress is its mean stress."),
  outputUnits,
});

export type ShaftLoadCasesSchemaInput = z.infer<typeof shaftLoadCasesSchema>;

export const fatigueDamageSchema = z.object({
  blocks: z.array(z.object({ meanStress: z.number(), alternatingStress: z.number().min(0), cycles: z.number().positive() })).min(1),
  snCurve: z.array(z.object({ cycles: z.number().positive(), alternatingStress: z.number().positive() })).min(2),
  ultimateStrength: z.number().positive(),
  yieldStrength: z.number().positive().optional(),
  meanStressCorrection: z.enum(["goodman", "none"]).optional(),
  outputUnits,
});
