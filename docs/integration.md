# EngineerKit integration

Engineer MCP is one server in the EngineerKit family. EngineerKit is a set of MCP servers for engineering work. This document defines how Engineer MCP fits into that family.

## Scope boundary

Engineer MCP owns mechanical-engineering calculations and material data. It does not own CAD, simulation, FEA, or project data. Other EngineerKit servers cover those domains.

Keep Engineer MCP focused. Do not let it grow into a general compute engine. Do not let it store user projects or CAD files.

## Stable interfaces

Engineer MCP exposes two stable public surfaces.

First, the MCP tools. Each tool follows one result envelope. The envelope always includes the method, the inputs, the quantities, the references, and the warnings. Consumers must not depend on the exact ordering of quantities.

Second, the TypeScript packages `@engineerkit/engineer-mcp/engine` and `@engineerkit/engineer-mcp/units`. Other servers can import these directly for shared math. The engine functions take SI numbers and return plain objects. They never read the database. The unit layer is read-only and has no state.

## Conventions for other servers

Adopt these conventions to stay compatible.

- Use SI base units inside calculations.
- Express every quantity with a unit string.
- Keep the calculator logic separate from the MCP binding.
- Return source references with every computed result.
- Never invent references. Use only cited standards and texts.

## Data boundary

The material, fastener, and section tables live in `data/`. The database seeds from these files on first start. Use the same JSON files as the single source of truth. Do not edit the generated SQLite file directly.

## Versioning

This server follows semantic versioning. Breaking a tool signature or the result envelope requires a major version bump. Adding a tool or a unit is a minor version bump.

## Roadmap beyond this release

Engineer MCP grows in independent releases. Each release stays useful on its own.

### Complete

- Viscosity and thermal-conductivity unit categories. The unit converter supports three added physical dimensions.
- Variable-amplitude fatigue damage assessment. The `fatigue_damage` tool reports block damage and repeated-spectrum life.
- Constant-amplitude fatigue assessment. The `fatigue_analysis` tool computes the stress ratio, the endurance limit, and the governing safety factor by the Goodman, Soderberg, or Gerber criterion.
- Helical compression spring design. The `spring_design` tool computes the spring rate, the shear stress, and the safety factor.
- Standard section catalog and data audit.
  The `section_catalog` tool searches published IPE, HEA, HEB, and UPN sections.
  Each row carries source IDs for dimensions and section properties.
  The result cites EN 10365 for dimensions and masses.
  It cites ArcelorMittal for section properties.
- Press and shrink fit analysis. The `interference_fit` tool computes the interface pressure, the hoop stresses, and the friction capacity.
- Fatigue analysis. The `fatigue_analysis` tool estimates the endurance limit for steel and computes the fatigue safety factor for a mean-stress criterion.
- Viscosity and thermal conductivity units. The unit registry covers dynamic viscosity, kinematic viscosity, and thermal conductivity. The `unit_convert` tool converts between the common engineering units of each.
- HTTP transport. The server runs over stdio or Streamable HTTP. The `--transport http` option starts an HTTP endpoint with stateful sessions. See [transport.md](transport.md).
- HTTP transport security. The server supports bearer authentication and browser origin allow-lists.
- Configurable HTTP response mode. JSON remains the default. SSE serves `text/event-stream` responses.
- Signed dimensional tolerance stacks. The `tolerance_stack` tool returns worst-case and independent RSS bounds with explicit assumptions.
- Shaft combined load cases. The `shaft_load_cases` tool compares bending and torque pairs on round sections and names the governing case.
- Batched uncertainty sweeps. The `uncertainty_sweep_batch` tool keeps up to three fatigue sweep definitions separate.

### Remaining

See [../ROADMAP.md](../ROADMAP.md) for the next fatigue material and tolerance-reference milestones.

Keep each release small and deterministic. Run the full test suite before release.
