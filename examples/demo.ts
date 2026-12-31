import "../src/warnings.js";
import { createHandlers, type Handler } from "../src/handlers.js";
import { formatNumber } from "../src/results.js";
import type { ToolResponse } from "../src/types.js";

type NamedHandler = [string, Handler];

function banner(title: string): void {
  console.log("");
  console.log("=".repeat(72));
  console.log(title);
  console.log("=".repeat(72));
}

function show(name: string, handler: Handler, input: Record<string, unknown>): void {
  const response: ToolResponse = handler(input);
  banner(`Tool: ${name}`);

  if (!response.ok) {
    console.log(`Error: ${response.error}`);
    return;
  }

  const printed = new Set<string>();

  for (const quantity of response.quantities) {
    const unit = quantity.unit ? ` ${quantity.unit}` : "";
    console.log(`${quantity.label.padEnd(28)} ${formatNumber(quantity.value).padStart(14)}${unit}`);
    console.log(`  ${quantity.description}`);
    printed.add(quantity.key);
  }

  if (response.rows && response.rows.length > 0) {
    console.log("Rows:");
    for (const row of response.rows) {
      if (row.designation) {
        const provenance =
          row.dimensionsReferenceId && row.propertiesReferenceId
            ? ` | dims ${row.dimensionsReferenceId} | props ${row.propertiesReferenceId}`
            : "";
        console.log(
          `  - ${String(row.designation)} | h ${row.heightMm} mm | I ${row.secondMomentCm4} cm4 | W ${row.sectionModulusCm3} cm3 | ${row.massPerMetreKgM} kg/m${provenance}`,
        );
      } else {
        if (row.signedNominalM !== undefined) {
          console.log(
            `  - ${String(row.name)} | sign ${row.sign} | signed nominal ${formatNumber(Number(row.signedNominalM))} m | lower deviation ${formatNumber(Number(row.signedLowerDeviationM))} m | upper deviation ${formatNumber(Number(row.signedUpperDeviationM))} m`,
          );
          continue;
        }
        if (row.loadCaseName !== undefined) {
          const fatigue = row.fatigueSafetyFactor === undefined ? "" : ` | fatigue SF ${formatNumber(Number(row.fatigueSafetyFactor))}`;
          console.log(
            `  - ${String(row.loadCaseName)} | section ${row.sectionName} | sigma_vm ${formatNumber(Number(row.vonMisesStressPa) / 1e6)} MPa | SF ${formatNumber(Number(row.yieldSafetyFactor))}${fatigue} | ref ${row.referenceId}${row.isGoverning ? " | governing" : ""}`,
          );
          continue;
        }
        if (row.corner !== undefined) {
          console.log(
            `  - corner ${String(row.corner)} | ${String(row.parameterA)} ${row.parameterAValue} ${row.parameterAInputUnit} | ${String(row.parameterB)} ${row.parameterBValue} ${row.parameterBInputUnit} | SF ${formatNumber(Number(row.fatigueSafetyFactor))}`,
          );
          continue;
        }
        if (row.definitionId !== undefined && row.parameter !== undefined) {
          console.log(
            `  - ${String(row.definitionId)} #${row.rank} ${String(row.parameter)} | ${row.lowValue}–${row.highValue} ${row.inputUnit} | SF ${formatNumber(Number(row.lowFatigueSafetyFactor))} → ${formatNumber(Number(row.highFatigueSafetyFactor))} | effect ${formatNumber(Number(row.absoluteEffect))}`,
          );
          continue;
        }
        if (row.parameter !== undefined && row.rowKind === "one_factor") {
          console.log(
            `  - one-factor ${String(row.parameter)} | ${row.lowValue}–${row.highValue} ${row.inputUnit} | SF ${formatNumber(Number(row.lowFatigueSafetyFactor))} → ${formatNumber(Number(row.highFatigueSafetyFactor))} | effect ${formatNumber(Number(row.absoluteEffect))}`,
          );
          continue;
        }
        if (row.parameter !== undefined) {
          console.log(
            `  - #${row.rank} ${String(row.parameter)} | ${row.lowValue}–${row.highValue} ${row.inputUnit} | SF ${formatNumber(Number(row.lowFatigueSafetyFactor))} → ${formatNumber(Number(row.highFatigueSafetyFactor))} | effect ${formatNumber(Number(row.absoluteEffect))}`,
          );
          continue;
        }
        console.log(`  - ${String(row.name)} | yield ${row.yieldStrengthMPa} MPa | E ${row.elasticModulusGPa} GPa | density ${row.densityKgM3} kg/m3`);
      }
    }
  }

  if (response.safetyFactor && !printed.has(response.safetyFactor.key)) {
    console.log(`${response.safetyFactor.label.padEnd(28)} ${formatNumber(response.safetyFactor.value).padStart(14)}`);
    console.log(`  ${response.safetyFactor.description}`);
    printed.add(response.safetyFactor.key);
  }

  if (response.meta?.governingSection) {
    console.log(
      `Governing: ${response.meta.governingSection} / ${response.meta.governingLoadCase} (${response.meta.governingCriterion})`,
    );
  }

  if (response.meta?.factor !== undefined && response.meta.category !== undefined) {
    console.log(`Factor: ${formatNumber(response.meta.factor as number)} (${response.meta.category})`);
  }

  if (response.warnings.length > 0) {
    console.log("Warnings:");
    for (const warning of response.warnings) {
      console.log(`  - ${warning}`);
    }
  }

  console.log("Method:", response.method.name);
  console.log("Formula:", response.method.formula);
  if (response.references.length > 0) {
    console.log("References:");
    for (const ref of response.references) {
      const edition = ref.edition ? `, ${ref.edition}` : "";
      const section = ref.section ? ` [${ref.section}]` : "";
      console.log(`  - ${ref.title} (${ref.source}${edition})${section}`);
    }
  }
}

type ToolHandlers = {
  beam_bending: Handler;
  section_properties: Handler;
  bolt_strength: Handler;
  interference_fit: Handler;
  spring_design: Handler;
  shaft_analysis: Handler;
  bearing_life: Handler;
  von_mises: Handler;
  fatigue_analysis: Handler;
  uncertainty_sweep: Handler;
  uncertainty_interactions: Handler;
  uncertainty_sweep_batch: Handler;
  unit_convert: Handler;
  material_lookup: Handler;
  section_catalog: Handler;
  tolerance_stack: Handler;
  shaft_load_cases: Handler;
};

async function main(): Promise<void> {
  const { createContext } = await import("../src/context.js");
  const ctx = createContext(":memory:");
  const handlers = createHandlers(ctx);
  const toolHandlers = handlers as ToolHandlers;

  const tools: NamedHandler[] = [
    ["beam_bending", toolHandlers.beam_bending],
    ["section_properties", toolHandlers.section_properties],
    ["section_properties (IPE 300)", toolHandlers.section_properties],
    ["bolt_strength", toolHandlers.bolt_strength],
    ["spring_design", toolHandlers.spring_design],
    ["shaft_analysis", toolHandlers.shaft_analysis],
    ["bearing_life", toolHandlers.bearing_life],
    ["von_mises", toolHandlers.von_mises],
    ["fatigue_analysis", toolHandlers.fatigue_analysis],
    ["fatigue_analysis (finite life)", toolHandlers.fatigue_analysis],
    ["uncertainty_sweep", toolHandlers.uncertainty_sweep],
    ["uncertainty_interactions", toolHandlers.uncertainty_interactions],
    ["uncertainty_sweep_batch", toolHandlers.uncertainty_sweep_batch],
    ["unit_convert", toolHandlers.unit_convert],
    ["unit_convert (torque to energy)", toolHandlers.unit_convert],
    ["unit_convert (dynamic viscosity)", toolHandlers.unit_convert],
    ["unit_convert (kinematic viscosity)", toolHandlers.unit_convert],
    ["unit_convert (thermal conductivity)", toolHandlers.unit_convert],
    ["material_lookup", toolHandlers.material_lookup],
    ["section_catalog", toolHandlers.section_catalog],
    ["beam_bending (IPE 300)", toolHandlers.beam_bending],
    ["interference_fit", toolHandlers.interference_fit],
    ["tolerance_stack", toolHandlers.tolerance_stack],
    ["shaft_load_cases", toolHandlers.shaft_load_cases],
  ];

  const inputs: Array<Record<string, unknown>> = [
    {
      support: "simply_supported",
      load: "point",
      loadMagnitude: 20000,
      length: 3,
      material: "Structural steel S355",
      section: { shape: "i_beam", height: 0.3, flangeWidth: 0.15, flangeThickness: 0.012, webThickness: 0.008 },
      outputUnits: { maxBendingStress: "MPa", maxDeflection: "mm", maxBendingMoment: "kN·m" },
    },
    {
      section: { shape: "i_beam", height: 0.3, flangeWidth: 0.15, flangeThickness: 0.012, webThickness: 0.008 },
    },
    {
      section: { shape: "standard", designation: "IPE 300" },
      outputUnits: { secondMomentOfArea: "cm4", massPerMetre: "kg/m" },
    },
    {
      nominalDiameterMm: 12,
      propertyClass: "8.8",
      axialLoad: 30000,
      outputUnits: { recommendedPreload: "kN" },
    },
    {
      wireDiameter: 0.008,
      meanDiameter: 0.04,
      activeCoils: 4,
      endType: "squared_ground",
      freeLength: 0.09,
      load: 2000,
      shearModulus: 79.3e9,
      shearYieldStrength: 700e6,
      outputUnits: { maxShearStress: "MPa", springRate: "N/mm", deflection: "mm", solidHeight: "mm", workingLength: "mm" },
    },
    {
      outerDiameter: 0.05,
      length: 1.2,
      torque: 1500,
      material: "Structural steel S355",
      outputUnits: { maxShearStress: "MPa" },
    },
    {
      bearingType: "ball",
      dynamicLoadRating: 42300,
      equivalentLoad: 8500,
      speedRpm: 1500,
      requiredLifeHours: 20000,
    },
    {
      mode: "cartesian",
      sigmaX: 120e6,
      sigmaY: 40e6,
      tauXY: 25e6,
      yieldStrength: 355e6,
      outputUnits: { vonMisesStress: "MPa", maxShearStress: "MPa" },
    },
    {
      ultimateStrength: 690e6,
      yieldStrength: 580e6,
      meanStress: 80e6,
      alternatingStress: 120e6,
      surfaceFinish: "ground",
      reliability: 90,
      outputUnits: { enduranceLimit: "MPa" },
    },
    {
      ultimateStrength: 800e6,
      meanStress: 500e6,
      alternatingStress: 500e6,
      enduranceLimit: 200e6,
      snCurve: [
        { cycles: 1_000, alternatingStress: 600e6 },
        { cycles: 100_000, alternatingStress: 400e6 },
        { cycles: 1_000_000, alternatingStress: 300e6 },
      ],
      requiredCycles: 10_000,
    },
    {
      calculation: "fatigue_analysis",
      baseline: {
        ultimateStrength: 690e6,
        yieldStrength: 580e6,
        meanStress: 80e6,
        alternatingStress: 120e6,
        surfaceFinish: "ground",
        reliability: 90,
      },
      sweeps: [
        { parameter: "meanStress", low: 60, high: 100, unit: "MPa" },
        { parameter: "alternatingStress", low: 100, high: 140, unit: "MPa" },
      ],
    },
    {
      calculation: "fatigue_analysis",
      baseline: {
        ultimateStrength: 690e6,
        yieldStrength: 580e6,
        meanStress: 80e6,
        alternatingStress: 120e6,
        surfaceFinish: "ground",
        reliability: 90,
      },
      pair: {
        parameterA: "meanStress",
        lowA: 60,
        highA: 100,
        unitA: "MPa",
        parameterB: "alternatingStress",
        lowB: 100,
        highB: 140,
        unitB: "MPa",
      },
    },
    {
      definitions: [
        {
          id: "mean-stress",
          calculation: "fatigue_analysis",
          baseline: {
            ultimateStrength: 690e6,
            yieldStrength: 580e6,
            meanStress: 80e6,
            alternatingStress: 120e6,
            surfaceFinish: "ground",
            reliability: 90,
          },
          sweeps: [{ parameter: "meanStress", low: 60, high: 100, unit: "MPa" }],
        },
        {
          id: "alternating-stress",
          calculation: "fatigue_analysis",
          baseline: {
            ultimateStrength: 690e6,
            yieldStrength: 580e6,
            meanStress: 80e6,
            alternatingStress: 120e6,
            surfaceFinish: "ground",
            reliability: 90,
          },
          sweeps: [{ parameter: "alternatingStress", low: 100, high: 140, unit: "MPa" }],
        },
      ],
    },
    {
      value: 1000,
      from: "psi",
      to: "MPa",
    },
    {
      value: 10,
      from: "N·m",
      to: "J",
    },
    {
      value: 100,
      from: "cP",
      to: "Pa·s",
    },
    {
      value: 40,
      from: "cSt",
      to: "m2/s",
    },
    {
      value: 401,
      from: "W/(m·K)",
      to: "BTU/(ft·h·°F)",
    },
    {
      query: "steel",
    },
    {
      query: "IPE",
      limit: 4,
    },
    {
      support: "simply_supported",
      load: "point",
      loadMagnitude: 20000,
      length: 3,
      material: "Structural steel S355",
      section: { shape: "standard", designation: "IPE 300" },
      outputUnits: { maxBendingStress: "MPa", maxDeflection: "mm", maxBendingMoment: "kN·m" },
    },
    {
      interfaceRadius: 0.025,
      hubOuterRadius: 0.05,
      interference: 5e-5,
      length: 0.05,
      frictionCoefficient: 0.12,
      shaftElasticModulus: 207e9,
      shaftYieldStrength: 300e6,
      hubElasticModulus: 207e9,
      hubYieldStrength: 300e6,
      requiredTorque: 1000,
      outputUnits: {
        interfacePressure: "MPa",
        hubTangentialStress: "MPa",
        shaftTangentialStress: "MPa",
        axialForceCapacity: "kN",
        torqueCapacity: "kN·m",
      },
    },
    {
      dimensions: [
        { name: "housing", nominal: 10, tolerancePlus: 0.1, toleranceMinus: 0.1, sign: 1, unit: "mm" },
        { name: "shaft", nominal: 0.9, tolerancePlus: 0.01, toleranceMinus: 0.01, sign: -1, unit: "cm" },
      ],
      outputUnits: {
        nominalStack: "mm",
        worstCaseLower: "mm",
        worstCaseUpper: "mm",
        rssLowerBound: "mm",
        rssUpperBound: "mm",
      },
    },
    {
      sections: [{ name: "midspan", outerDiameter: 0.05 }],
      loadCases: [
        { name: "service_bend", bendingMoment: 500, torque: 0 },
        { name: "peak_combined", bendingMoment: 500, torque: 300 },
      ],
      material: "Structural steel S355",
      fatigue: { loadFraction: 0.5, surfaceFinish: "ground", reliability: 90 },
      outputUnits: { governingVonMisesStress: "MPa", fatigueEnduranceLimit: "MPa" },
    },
  ];

  console.log("Engineer MCP - demo run");
  for (let i = 0; i < tools.length; i += 1) {
    const entry = tools[i];
    const input = inputs[i];
    if (!entry || !input) {
      continue;
    }
    const [name, handler] = entry;
    show(name, handler, input);
  }
  console.log("");
}

main();
