#!/usr/bin/env node
// HTTP transport smoke check.
// Build first (npm run build), then run: node examples/http-smoke.mjs
// The script starts the built server through its CLI, completes an MCP
// handshake over HTTP, and exits non-zero when any step fails.

import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const PROTOCOL_VERSION = "2025-11-25";
const AUTH_TOKEN = "engineer-mcp-smoke-token";
const ALLOWED_ORIGIN = "https://smoke.example";
const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SERVER_ENTRY = path.join(PROJECT_ROOT, "dist", "index.js");

async function waitForHealth(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, {
        headers: {
          authorization: `Bearer ${AUTH_TOKEN}`,
          origin: ALLOWED_ORIGIN,
        },
      });
      if (res.status === 200) {
        return true;
      }
    } catch {
      // Server not up yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return false;
}

async function rpc(url, method, params, sessionId) {
  const headers = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
    "mcp-protocol-version": PROTOCOL_VERSION,
    authorization: `Bearer ${AUTH_TOKEN}`,
    origin: ALLOWED_ORIGIN,
  };
  if (sessionId) {
    headers["mcp-session-id"] = sessionId;
  }
  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const body = await res.json();
  return { status: res.status, sessionId: res.headers.get("mcp-session-id"), body };
}

function pickPort() {
  return 20000 + Math.floor(Math.random() * 40000);
}

async function run() {
  const port = pickPort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const healthUrl = `${baseUrl}/health`;
  const mcpUrl = `${baseUrl}/mcp`;

  const child = spawn(process.execPath, [SERVER_ENTRY, "--transport", "http", "--host", "127.0.0.1", "--port", String(port)], {
    stdio: ["ignore", "pipe", "pipe"],
    env: {
      ...process.env,
      ENGINEER_MCP_AUTH_TOKEN: AUTH_TOKEN,
      ENGINEER_MCP_ALLOWED_ORIGINS: ALLOWED_ORIGIN,
    },
  });

  let stderr = "";
  child.stderr.on("data", (chunk) => {
    stderr += chunk.toString();
  });

  try {
    const healthy = await waitForHealth(healthUrl, 10000);
    if (!healthy) {
      throw new Error(`Server did not become healthy. stderr:\n${stderr}`);
    }

    const init = await rpc(mcpUrl, "initialize", {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: {},
      clientInfo: { name: "engineer-mcp-http-smoke", version: "1.0.0" },
    });
    if (init.status !== 200 || !init.sessionId) {
      throw new Error(`Initialize failed with status ${init.status}.`);
    }

    const blocked = await fetch(mcpUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "mcp-protocol-version": PROTOCOL_VERSION,
        authorization: `Bearer ${AUTH_TOKEN}`,
        origin: "https://untrusted.example",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 2,
        method: "initialize",
        params: {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: {},
          clientInfo: { name: "engineer-mcp-http-smoke", version: "1.0.0" },
        },
      }),
    });
    if (blocked.status !== 403) {
      throw new Error(`Origin check failed with status ${blocked.status}.`);
    }

    const list = await rpc(mcpUrl, "tools/list", {}, init.sessionId);
    if (list.status !== 200) {
      throw new Error(`tools/list failed with status ${list.status}.`);
    }
    const tools = list.body.result?.tools ?? [];
    if (tools.length !== 18) {
      throw new Error(`Expected 18 tools, received ${tools.length}.`);
    }
    if (!tools.some((tool) => tool.name === "beam_bending")) {
      throw new Error("Expected beam_bending in the tool list.");
    }

    const call = await rpc(mcpUrl, "tools/call", {
      name: "beam_bending",
      arguments: {
        support: "simply_supported",
        load: "point",
        loadMagnitude: 20000,
        length: 3,
        material: "Structural steel S355",
        section: { shape: "i_beam", height: 0.3, flangeWidth: 0.15, flangeThickness: 0.012, webThickness: 0.008 },
      },
    }, init.sessionId);
    if (call.status !== 200 || call.body.result?.structuredContent?.tool !== "beam_bending") {
      throw new Error("tools/call did not return the beam_bending result.");
    }

    const toleranceCall = await rpc(mcpUrl, "tools/call", {
      name: "tolerance_stack",
      arguments: {
        dimensions: [
          { name: "housing", nominal: 10, tolerancePlus: 0.1, toleranceMinus: 0.1, sign: 1, unit: "mm" },
          { name: "shaft", nominal: 0.9, tolerancePlus: 0.01, toleranceMinus: 0.01, sign: -1, unit: "cm" },
        ],
        outputUnits: { nominalStack: "mm", worstCaseLower: "mm", worstCaseUpper: "mm" },
      },
    }, init.sessionId);
    if (
      toleranceCall.status !== 200 ||
      toleranceCall.body.result?.structuredContent?.tool !== "tolerance_stack" ||
      !toleranceCall.body.result?.structuredContent?.references?.some((reference) => reference.id === "asme-y14-5")
    ) {
      throw new Error("tools/call did not return the tolerance_stack result with provenance.");
    }

    console.log(`HTTP smoke check passed on port ${port}.`);
    console.log("  initialize: ok");
    console.log("  origin allow-list: ok");
    console.log(`  tools/list: ${tools.length} tools`);
    console.log("  tools/call beam_bending: ok");
    console.log("  tools/call tolerance_stack: ok");

    const uncertaintyCall = await rpc(mcpUrl, "tools/call", {
      name: "uncertainty_sweep",
      arguments: {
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
    }, init.sessionId);
    if (
      uncertaintyCall.status !== 200 ||
      uncertaintyCall.body.result?.structuredContent?.tool !== "uncertainty_sweep" ||
      !uncertaintyCall.body.result?.structuredContent?.references?.some((reference) => reference.id === "shigley-2015")
    ) {
      throw new Error("tools/call did not return the uncertainty_sweep result with provenance.");
    }
    console.log("  tools/call uncertainty_sweep: ok");

    const batchCall = await rpc(mcpUrl, "tools/call", {
      name: "uncertainty_sweep_batch",
      arguments: {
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
    }, init.sessionId);
    if (
      batchCall.status !== 200 ||
      batchCall.body.result?.structuredContent?.tool !== "uncertainty_sweep_batch" ||
      batchCall.body.result?.structuredContent?.rows?.length !== 2 ||
      !batchCall.body.result?.structuredContent?.references?.some((reference) => reference.id === "shigley-2015")
    ) {
      throw new Error("tools/call did not return the uncertainty_sweep_batch result with provenance.");
    }
    console.log("  tools/call uncertainty_sweep_batch: ok");

    const shaftCall = await rpc(mcpUrl, "tools/call", {
      name: "shaft_load_cases",
      arguments: {
        sections: [{ name: "midspan", outerDiameter: 0.05 }],
        loadCases: [{ name: "peak", bendingMoment: 500, torque: 300 }],
        material: "Structural steel S355",
        fatigue: { loadFraction: 0.5 },
      },
    }, init.sessionId);
    if (
      shaftCall.status !== 200 ||
      shaftCall.body.result?.structuredContent?.tool !== "shaft_load_cases" ||
      typeof shaftCall.body.result?.structuredContent?.rows?.[0]?.fatigueSafetyFactor !== "number" ||
      shaftCall.body.result?.structuredContent?.rows?.[0]?.fatigueSafetyFactor <= 0 ||
      !shaftCall.body.result?.structuredContent?.references?.some((reference) => reference.id === "shigley-2015")
    ) {
      throw new Error("tools/call did not return the shaft_load_cases result with provenance.");
    }
    console.log("  tools/call shaft_load_cases: ok");
  } finally {
    child.kill("SIGTERM");
    await new Promise((resolve) => {
      child.once("exit", resolve);
      setTimeout(resolve, 2000);
    });
  }
}

run().catch((error) => {
  console.error(`HTTP smoke check failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
