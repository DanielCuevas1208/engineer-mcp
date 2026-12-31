# Engineer MCP roadmap

This roadmap keeps releases small, deterministic, and useful to engineering workflows.

Status values are `complete`, `in progress`, `planned`, and `blocked`.

## Complete milestones

### Existing calculation releases — complete

The server includes beams, sections, bolts, springs, shafts, bearings, stress, fatigue, fits, units, materials, and HTTP transport.

Completed commitments include viscosity and thermal-conductivity units, constant-amplitude fatigue, spring design, press fits, HTTP security, and SSE response mode.

Verification: `npm run typecheck`, `npm test`, `npm run build`, and `npm run demo`.

### Standard steel section catalog — complete

The catalog covers IPE, HEA, HEB, and UPN sections with separate dimension and property references.

Verification: `npm test -- tests/standard-sections.test.ts tests/section-data-audit.test.ts`.

### Variable-amplitude fatigue damage — complete

The `fatigue_damage` tool reports Miner damage, repeated-spectrum life, and per-block trace rows.

Verification: `npm test -- tests/fatigue-damage.test.ts tests/tools.test.ts`.

### milestone-tolerance-stack — complete

The `tolerance_stack` tool compares signed linear stacks with worst-case and independent RSS bounds.

Acceptance criteria:

- Explain dimensional tolerance stacks.
- Calculate worst-case and independent RSS bounds.
- Preserve signed dimensions and asymmetric limits.
- Cite assumptions through the MCP result envelope.
- Test hand-calculated fixtures, mixed length units, and invalid distributions.

Verification: `npm test -- tests/tolerance-stack.test.ts tests/tools.test.ts`, `npm run typecheck`, `npm run build`, and `npm run demo`.

### milestone-shaft-load-cases — complete

The `shaft_load_cases` tool compares round shaft sections under bending and torque pairs.

Acceptance criteria:

- Evaluate published-formula bending and torque cases on round sections.
- Identify the governing section, load case, and stress criterion.
- Reject idle load cases and invalid geometry with clear errors.
- Provide a source-linked demonstration report with per-row provenance.

Verification: `npm test -- tests/shaft-load-cases.test.ts tests/tools.test.ts`, `npm run typecheck`, `npm run build`, and `npm run demo`.

### milestone-uncertainty-sweep — complete

User-visible outcome: rank how selected fatigue inputs affect a fatigue safety factor.

Bounded deliverable: add `uncertainty_sweep` for one-factor endpoint sweeps through `fatigue_analysis`.

Acceptance criteria:

- Sweep one to five numeric fatigue inputs with deterministic endpoints.
- Rank input effects by absolute safety-factor change.
- Preserve input and calculation units in every report row.
- State fixed-input assumptions and cite the fatigue method.
- Match every endpoint against an individual `fatigue_analysis` call.

Verification: `npm test -- tests/uncertainty-sweep.test.ts tests/tools.test.ts`, `npm run typecheck`, `npm run build`, and `npm run smoke:http`.

### milestone-shaft-fatigue-screen — complete

User-visible outcome: screen a shaft load case against a simplified fatigue limit without leaving the MCP envelope.

Bounded deliverable: extend `shaft_load_cases` with an optional governing-row fatigue screen.

Acceptance criteria:

- Accept exactly one alternating stress or derive it from a stated load fraction.
- Apply the existing steel Marin factors from `fatigue_analysis`.
- Report fatigue and yield margins on the governing row.
- Test hand-calculated fixtures against `fatigue_analysis` alone.

Verification: `npm test -- tests/shaft-fatigue-screen.test.ts tests/tools.test.ts`, `npm run typecheck`, `npm run build`, and `npm run demo`.

### milestone-uncertainty-interactions — complete

User-visible outcome: identify whether two uncertain fatigue inputs amplify each other.

Bounded deliverable: add `uncertainty_interactions` for one paired-endpoint comparison through `fatigue_analysis`.

Acceptance criteria:

- Evaluate the four low/high endpoint combinations for two inputs.
- Report interaction effect beside the one-factor results.
- Preserve units, fixed-input assumptions, and fatigue provenance.
- Reject duplicate parameters and more than one input pair.

Verification: `npm test -- tests/uncertainty-interactions.test.ts tests/tools.test.ts`, `npm run typecheck`, `npm run build`, and `npm run demo`.

### milestone-finite-life-fatigue — complete

User-visible outcome: estimate finite-life fatigue margin when infinite-life design does not pass.

Bounded deliverable: extend `fatigue_analysis` with an optional S-N curve and documented log-log interpolation rule.

Acceptance criteria:

- Accept a bounded S-N curve with monotonic validation.
- Report estimated cycles and the source-linked interpolation rule.
- Preserve the existing infinite-life result and API.
- Test interpolation endpoints and unsupported curve shapes.

Verification: `npm test -- tests/finite-life-fatigue.test.ts tests/fatigue.test.ts tests/tools.test.ts`, `npm run typecheck`, `npm run build`, and `npm run demo`.

Evidence: `src/engine/sn-curve.ts` centralizes S-N validation and lookup shared with `fatigue_damage`.
`meta.finiteLifeInterpolationRule` documents the Goodman plus log-log rule in the MCP envelope.

### milestone-sweep-batch — complete

User-visible outcome: compare several one-factor fatigue sweeps in one agent call.

Bounded deliverable: add `uncertainty_sweep_batch` with up to three independent definitions.

Acceptance criteria:

- Accept up to three independent sweep definitions in one request.
- Return separate ranked rows for each definition.
- Preserve units, fixed-input assumptions, and the shared fatigue reference on every row.
- Reject mixed calculation types and duplicate parameter sets.
- Match batch endpoint rows against individual `uncertainty_sweep` calls.

Verification: `npm test -- tests/uncertainty-sweep-batch.test.ts tests/tools.test.ts`, `npm run typecheck`, `npm run build`, and `npm run smoke:http`.

Evidence: `uncertainty_sweep_batch` adds definition IDs and per-definition ranks while reusing the existing sweep engine.

## Future milestones

### milestone-fatigue-material-sn — planned

User-visible outcome: start a finite-life estimate from a material record instead of a hand-built S-N array.

Bounded deliverable: accept a material name and a bounded default S-N template with explicit override points.

Acceptance criteria:

- Resolve ultimate strength from `material_lookup` when the caller omits it.
- Merge caller S-N overrides with documented defaults.
- Reject materials without fatigue data.
- Test envelope provenance links both material and fatigue references.

Verification: `npm test -- tests/fatigue-material-sn.test.ts tests/tools.test.ts`, `npm run typecheck`, and `npm run build`.

### milestone-tolerance-gd-t-note — planned

User-visible outcome: explain when a linear stack is not valid for a geometric tolerance chain.

Bounded deliverable: add a reference note row on `tolerance_stack` when dimensions use mixed datums.

Acceptance criteria:

- Detect when subtracted dimensions use different implied datums in names.
- Emit a non-blocking warning and a linked GD&T reference row.
- Preserve all numeric stack results.
- Test fixture stacks with and without the warning trigger.

Verification: `npm test -- tests/tolerance-stack.test.ts tests/tools.test.ts`, `npm run typecheck`, and `npm run build`.

## Release evidence

The local CI workflow runs typechecking, tests, builds, the demo, HTTP smoke checks, CLI checks, and package checks.

Release 0.16 adds batched fatigue uncertainty sweeps with separate definition ranks.
Release 0.15 adds optional finite-life S-N estimates on `fatigue_analysis`.
Release 0.14 adds paired fatigue uncertainty interactions with corner endpoint checks.
Release 0.13 adds the governing-row shaft fatigue screen.
The HTTP tool-count contract expects 18 registered tools.
Local verification should run `npm run typecheck`, `npm test`, `npm run build`, `npm run demo`, and `npm run smoke:http`.
