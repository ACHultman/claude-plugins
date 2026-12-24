#!/usr/bin/env node
// Start each plugin's MCP server exactly as its .mcp.json says, speak MCP to it over stdio,
// and compare the tools it lists with scripts/expected-tools.json.
//
//   node scripts/smoke.mjs            every plugin
//   node scripts/smoke.mjs blame      just one
//
// A cold run clones and compiles each server, so allow a minute.
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { root, readJson, loadPlugins } from "./lib.mjs";

const expected = readJson(join(root, "scripts", "expected-tools.json"));
const only = process.argv.slice(2);
const scratch = mkdtempSync(join(tmpdir(), "claude-plugins-smoke-"));
// Keep the servers' own state out of the home directory of whoever runs this.
const env = {
  ...process.env,
  RECEIPTS_DB: join(scratch, "ledger.db"),
  MAKE_THE_FERRY_CACHE_DIR: join(scratch, "ferry"),
  TOO_LOUD_DATA_DIR: join(scratch, "too-loud"),
  USE_BY_DATA_DIR: join(scratch, "use-by"),
  RIGHT_OF_ACCESS_DATA_DIR: join(scratch, "right-of-access"),
  PERMITS_NEARBY_CACHE_DIR: join(scratch, "permits-nearby"),
};
// noise-log reads one file the user names. Unset here, so the smoke test never opens anybody's log.
delete env.NOISE_LOG_FILE;

function listTools(server, timeoutMs = 180_000) {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const child = spawn(server.command, server.args, { env: { ...env, ...server.env }, stdio: ["pipe", "pipe", "pipe"], shell: process.platform === "win32" });
    let out = "", err = "", settled = false;
    const finish = (fn, value) => { if (settled) return; settled = true; clearTimeout(timer); child.kill(); fn(value); };
    const timer = setTimeout(() => finish(reject, new Error(`no answer in ${timeoutMs / 1000} s. stderr: ${err.slice(-600)}`)), timeoutMs);
    const send = (msg) => child.stdin.write(JSON.stringify({ jsonrpc: "2.0", ...msg }) + "\n");
    child.on("error", (e) => finish(reject, e));
    child.on("exit", (code) => finish(reject, new Error(`exited with ${code} before answering. stderr: ${err.slice(-600)}`)));
    child.stderr.on("data", (d) => (err += d));
    child.stdout.on("data", (d) => {
      out += d;
      for (let nl; (nl = out.indexOf("\n")) >= 0; ) {
        const line = out.slice(0, nl).trim();
        out = out.slice(nl + 1);
        if (!line) continue;
        let msg;
        // Anything on stdout that is not JSON-RPC would break a real client too.
        try { msg = JSON.parse(line); } catch { return finish(reject, new Error(`non-JSON on stdout: ${line.slice(0, 120)}`)); }
        if (msg.id === 1 && msg.result) { send({ method: "notifications/initialized" }); send({ id: 2, method: "tools/list", params: {} }); }
        else if (msg.id === 2 && msg.result) finish(resolve, { tools: msg.result.tools.map((t) => t.name), ms: Date.now() - started });
        else if (msg.error) finish(reject, new Error(`server error: ${JSON.stringify(msg.error)}`));
      }
    });
    send({ id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "claude-plugins-smoke", version: "0" } } });
  });
}

let failed = false;
for (const { entry, servers } of loadPlugins()) {
  if (only.length && !only.includes(entry.name)) continue;
  for (const [name, server] of Object.entries(servers)) {
    try {
      const { tools, ms } = await listTools(server);
      const want = expected[entry.name] ?? [];
      const same = tools.length === want.length && want.every((t) => tools.includes(t));
      if (!same) { failed = true; console.error(`FAIL ${entry.name}/${name}: listed [${tools.join(", ")}], expected [${want.join(", ")}]`); }
      else console.log(`ok  ${entry.name}/${name}: ${tools.join(", ")} (${(ms / 1000).toFixed(1)} s)`);
    } catch (e) {
      failed = true;
      console.error(`FAIL ${entry.name}/${name}: ${e.message}`);
    }
  }
}
process.exit(failed ? 1 : 0);
