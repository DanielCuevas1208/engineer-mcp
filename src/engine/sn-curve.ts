export type SNCurvePoint = {
  cycles: number;
  alternatingStress: number;
};

export type AllowableCycles = {
  cycles: number;
  infinite: boolean;
  extrapolated: boolean;
};

export function validateSNCurve(snCurve: SNCurvePoint[]): void {
  if (!Array.isArray(snCurve) || snCurve.length < 2) {
    throw new Error("Provide at least two S-N curve points.");
  }
  if (snCurve.length > 50) {
    throw new Error("Provide no more than 50 S-N curve points.");
  }
  for (const [index, point] of snCurve.entries()) {
    if (!Number.isInteger(point.cycles) || point.cycles <= 0) {
      throw new Error("snCurve[" + index + "].cycles must be a positive integer.");
    }
    assertPositiveFinite(point.alternatingStress, "snCurve[" + index + "].alternatingStress");
    const previous = snCurve[index - 1];
    if (previous && point.cycles <= previous.cycles) {
      throw new Error("snCurve cycles must increase strictly.");
    }
    if (previous && point.alternatingStress >= previous.alternatingStress) {
      throw new Error("snCurve alternatingStress must decrease strictly as cycles increase.");
    }
  }
}

export function allowableCycles(alternatingStress: number, snCurve: SNCurvePoint[]): AllowableCycles {
  if (!Number.isFinite(alternatingStress) || alternatingStress < 0) {
    throw new Error("alternatingStress must be zero or positive.");
  }
  validateSNCurve(snCurve);

  const last = snCurve[snCurve.length - 1] as SNCurvePoint;
  if (alternatingStress < last.alternatingStress || alternatingStress === 0) {
    return { cycles: Number.POSITIVE_INFINITY, infinite: true, extrapolated: false };
  }
  const exactPoint = snCurve.find((point) => point.alternatingStress === alternatingStress);
  if (exactPoint) {
    return { cycles: exactPoint.cycles, infinite: false, extrapolated: false };
  }

  let segmentIndex = 0;
  if (alternatingStress <= (snCurve[0] as SNCurvePoint).alternatingStress) {
    segmentIndex = snCurve.findIndex((point, index) => {
      const next = snCurve[index + 1];
      return next !== undefined && alternatingStress >= next.alternatingStress;
    });
    if (segmentIndex < 0) {
      segmentIndex = snCurve.length - 2;
    }
  }

  const first = snCurve[segmentIndex] as SNCurvePoint;
  const second = snCurve[segmentIndex + 1] as SNCurvePoint;
  const logCycles = interpolateLogLog(alternatingStress, first, second);
  return {
    cycles: Math.max(1, Math.exp(logCycles)),
    infinite: false,
    extrapolated: alternatingStress > (snCurve[0] as SNCurvePoint).alternatingStress,
  };
}

function interpolateLogLog(stress: number, first: SNCurvePoint, second: SNCurvePoint): number {
  const logStress = Math.log(stress);
  const logStress1 = Math.log(first.alternatingStress);
  const logStress2 = Math.log(second.alternatingStress);
  const logCycles1 = Math.log(first.cycles);
  const logCycles2 = Math.log(second.cycles);
  return logCycles1 + ((logStress - logStress1) * (logCycles2 - logCycles1)) / (logStress2 - logStress1);
}

function assertPositiveFinite(value: number, name: string): void {
  if (!Number.isFinite(value)) {
    throw new Error(name + " must be finite.");
  }
  if (value <= 0) {
    throw new Error(name + " must be positive.");
  }
}