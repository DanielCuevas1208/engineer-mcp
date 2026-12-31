# Engineer MCP

[![CI](https://github.com/DanielCuevas1208/engineer-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/DanielCuevas1208/engineer-mcp/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue.svg)](https://www.typescriptlang.org/)
[![Node](https://img.shields.io/badge/Node-%3E%3D22.13-brightgreen.svg)](package.json)

Connect an MCP client to mechanical engineering calculations and inspect the assumptions and warnings behind each result. Use stdio for a desktop client or HTTP for a service.

[Detailed reference](REFERENCE.md) · [Tools](REFERENCE.md#tools) · [Architecture](REFERENCE.md#architecture) · [Roadmap](ROADMAP.md)

[Development plan and acceptance checks](DIRECTION.md)

## Use case

Use `uncertainty_sweep_batch` to compare separate fatigue evidence groups in one agent call.
Each group keeps its own baseline, rank, units, assumptions, and source reference.

## Prerequisites

Install Node.js 22.13 or newer.

## Runnable example

```powershell
npm ci
npm run build
npm run demo
```

## Expected result

The demo prints a baseline safety factor and ranked rows for each batch definition.
The output includes units, assumptions, method details, and references.

## Quick start

1. Install Node.js 22.13 or newer.
2. Clone or copy this repository to your machine.
3. Run `npm ci` to install the locked dependencies.
4. Run `npm run build` to compile the server.
5. Run `npm run demo` to see the demo output.

The demo prints representative results for each calculation family.
It runs against an in-memory database.
It needs no API keys and no network access.

Configure HTTP authentication with `ENGINEER_MCP_AUTH_TOKEN`.
Configure browser access with `ENGINEER_MCP_ALLOWED_ORIGINS`.

## How results stay trustworthy

Each result carries its provenance.
The envelope lists the method, the formula, and the notes.
It also lists the cited standards and texts.

Units are checked at every step.
The unit layer knows the dimension of every unit.
It rejects a conversion between incompatible quantities.
For example, it rejects a torque-to-energy conversion.

Safety factors appear only when you provide the data they need.
The tool never hides an assumption.
Warnings surface when a method uses an approximation.

## Development

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Run the TypeScript compiler. |
| `npm test` | Run the deterministic test suite. |
| `npm run build` | Emit `dist/` from `src/`. |
| `npm run demo` | Run the end-to-end demo. |
| `npm run smoke:http` | Run the HTTP transport smoke check. |
| `npm run dev` | Start the server from source. |
| `npm run start:http` | Start the HTTP transport from `dist/`. |
| `node scripts/http-smoke.mjs` | Run the in-process HTTP smoke test. |

## Limitations

- The beam theory applies to small elastic deflections.
- The material table covers common engineering grades only.
- The bolt tables cover coarse metric threads from M5 to M36.
- The bearing factors are typical values for deep-groove ball bearings.
- The critical speed is a first-mode approximation.
- The spring design covers static round-wire springs only.
  It does not estimate fatigue life for cyclic loads.
  Use the `fatigue_analysis` tool for a separate cyclic-load check.
- The fatigue analysis estimates the endurance limit for steel only.
  The tool applies to infinite-life design and does not model finite-life crack growth.
  Surface and reliability factors follow the standard table values.
- The press-fit theory assumes elastic material behavior and uniform friction.
  It does not model residual stress after yield.
- The section catalog covers common IPE, HEA, HEB, and UPN sizes.
  It does not include every size in the standard.
- The viscosity and thermal conductivity units cover common engineering units.
  They do not cover every named unit in older texts.
- The HTTP transport binds to the local host by default.
  Authentication is optional.
  Set `ENGINEER_MCP_AUTH_TOKEN` before a protected deployment.
- Browser clients need an explicit origin allow-list.
  Set `ENGINEER_MCP_ALLOWED_ORIGINS` with comma-separated origins.
  The transport does not provide TLS.
  Use a reverse proxy for public deployment.
- The HTTP transport keeps session state in memory.
  A restart clears every active session.
- SSE responses are not stored for reconnect.
  The server does not configure an event store.
- The built-in SQLite module of Node.js is still experimental.
- HTTP sessions stay in memory and do not survive a process restart.
- HTTP has no built-in authentication or TLS termination. Put it behind a trusted gateway.
- HTTP accepts request bodies up to 1 MiB.
- The tolerance stack models linear dimensions only.
  It does not model geometric tolerancing, correlation, angular errors, or Monte Carlo distributions.
- The finite-life option on `fatigue_analysis` uses Goodman correction and log-log S-N lookup.
  It does not replace variable-amplitude damage analysis.
- The shaft load-case tool models round sections with plane-stress von Mises stress.
  It does not model axial load, keyways, stress concentrations, variable-amplitude loading, or finite life.
  Its optional fatigue screen treats the governing von Mises stress as mean stress.
- The uncertainty sweep supports `fatigue_analysis` only.
  It changes one numeric input at a time.
  It does not estimate probabilities or input interactions.
- The uncertainty interaction tool supports `fatigue_analysis` and one parameter pair.
  It evaluates four corners only.
  It does not sample between endpoints.
- The batch sweep tool supports up to three `fatigue_analysis` definitions.
  It does not combine definitions or estimate probability.

See the [CI workflow](https://github.com/DanielCuevas1208/engineer-mcp/actions/workflows/ci.yml) for the repository verification gate.

Check the cited sources for exact values.

## License

MIT. See [LICENSE](LICENSE).
