# Batched fatigue uncertainty sweeps

The `uncertainty_sweep_batch` tool runs up to three independent fatigue sweeps in one call.

## Use case

Use one batch when an agent must compare separate evidence groups against the same calculation method.
Each definition keeps its own baseline, ranks, endpoint values, assumptions, and provenance.

## Inputs

- `definitions`: one to three definitions.
- `id`: optional row label. The default is `definition-1`, `definition-2`, or `definition-3`.
- `calculation`: `fatigue_analysis` for every definition.
- `baseline`: complete `fatigue_analysis` inputs.
- `sweeps`: one to five numeric inputs with `low`, `high`, and optional `unit`.

Stress sweep units use pressure units.
Factor sweeps use unit `1`.
Reliability sweeps use `%`.

## Example

```json
{
  "definitions": [
    {
      "id": "stress-mean",
      "calculation": "fatigue_analysis",
      "baseline": {
        "ultimateStrength": 690000000,
        "yieldStrength": 580000000,
        "meanStress": 80000000,
        "alternatingStress": 120000000,
        "surfaceFinish": "ground",
        "reliability": 90
      },
      "sweeps": [
        { "parameter": "meanStress", "low": 60, "high": 100, "unit": "MPa" }
      ]
    },
    {
      "id": "stress-alternating",
      "calculation": "fatigue_analysis",
      "baseline": {
        "ultimateStrength": 690000000,
        "yieldStrength": 580000000,
        "meanStress": 80000000,
        "alternatingStress": 120000000,
        "surfaceFinish": "ground",
        "reliability": 90
      },
      "sweeps": [
        { "parameter": "alternatingStress", "low": 100, "high": 140, "unit": "MPa" }
      ]
    }
  ]
}
```

## Result

Rows include `definitionId`, `definitionIndex`, and `rank`.
The rank starts at one for each definition.
Every row includes its input units, fixed-input assumption, and `shigley-2015` reference ID.

The result also reports definition count, total sweep count, and the largest absolute endpoint effect.

## Validation

The tool rejects more than three definitions.
It rejects mixed calculation types.
It rejects repeated definition IDs.
It rejects duplicate parameter sets, including sets listed in a different order.

## Limits

This release supports `fatigue_analysis` only.
It does not combine definitions.
It does not estimate probability or sample values between endpoints.

## Verification

Run `npm test -- tests/uncertainty-sweep-batch.test.ts tests/tools.test.ts`.
Run `npm run typecheck`.
Run `npm run build`.
Run `npm run smoke:http`.
