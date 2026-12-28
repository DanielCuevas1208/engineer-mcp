# Engineer MCP development plan

Give a reviewer the calculation behind each answer. Start with one beam example and make its derivation as legible as a hand calculation.

**Design reference** · [handcalcs](https://github.com/connorferster/handcalcs)

These are proposed milestones. Each stage includes a check that demonstrates the result.

## Next · Inspectable derivations

Expose formula, substituted quantities, unit conversions and applicability warnings in a versioned result.

**Acceptance check** · Compare metric and imperial versions of one reference case with an independently worked answer. Reject incompatible dimensions.

## Then · Reference case library

Publish reproducible examples for beams, shafts and tolerance stacks with assumptions, sources and numerical tolerances.

**Acceptance check** · Test boundary values and an out-of-scope input for each method. Keep approximations visible in exported reports.

## Later · Design brief exchange

Read one versioned Design Assistant brief and attach a calculation report to its requirement IDs.

**Acceptance check** · Round-trip the same brief over stdio and HTTP. Reject stale revisions and retain the original input without overwriting it.

[Back to the README](README.md)
