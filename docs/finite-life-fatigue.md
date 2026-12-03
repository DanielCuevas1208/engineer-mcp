# Finite-life fatigue estimate

Release 0.15 extends `fatigue_analysis` with an optional S-N curve.
The infinite-life result stays unchanged.
The tool adds cycle estimates when you supply test data.

## When to use it

Use the option when the fatigue safety factor is below unity.
The endurance-limit check still runs first.
The S-N lookup gives a cycle estimate for the same stress state.

## Inputs

Add these fields to a normal `fatigue_analysis` call:

- `snCurve`: two to fifty points. Each point needs `cycles` and `alternatingStress` in pascals.
  Cycles must rise strictly.
  Alternating stress must fall as cycles rise.
- `requiredCycles`: positive integer design life. The tool reports `finiteLifeMargin`.

## Method

The tool applies Goodman mean-stress correction before lookup.
It reads cycles with log-log interpolation between adjacent points.
It extrapolates when stress exceeds the highest point.

The interpolation rule appears in `meta.finiteLifeInterpolationRule`.
The result cites `shigley-2015` like other fatigue tools.

## Outputs

When `snCurve` is present, the envelope may include:

- `snCorrectedAlternatingStress`: Goodman corrected stress for lookup.
- `estimatedAllowableCycles`: interpolated or extrapolated life.
- `finiteLifeMargin`: allowable cycles divided by `requiredCycles`.

## Example

```json
{
  "ultimateStrength": 800000000,
  "meanStress": 500000000,
  "alternatingStress": 500000000,
  "enduranceLimit": 200000000,
  "snCurve": [
    { "cycles": 1000, "alternatingStress": 600000000 },
    { "cycles": 100000, "alternatingStress": 400000000 },
    { "cycles": 1000000, "alternatingStress": 300000000 }
  ],
  "requiredCycles": 10000
}
```

## Limits

- The S-N estimate uses Goodman correction only.
- The curve must follow the monotonic rules used by `fatigue_damage`.
- The tool does not replace a full variable-amplitude damage study.

## Verification

Run `npm test -- tests/finite-life-fatigue.test.ts tests/fatigue.test.ts tests/tools.test.ts`.