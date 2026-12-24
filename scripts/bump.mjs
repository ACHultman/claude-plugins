#!/usr/bin/env node
// Move a plugin's pin to the head of its server's default branch.
//
//   node scripts/bump.mjs            every plugin
//   node scripts/bump.mjs receipts   just one
//
// It rewrites the SHA in the plugin's .mcp.json and nothing else. Run scripts/smoke.mjs afterwards,
// update scripts/expected-tools.json and the README if the tool list changed, then commit.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { loadPlugins, pinOf, PIN_LENGTH } from "./lib.mjs";

const only = process.argv.slice(2);
for (const { entry, mcpPath, servers } of loadPlugins()) {
  if (only.length && !only.includes(entry.name)) continue;
  for (const server of Object.values(servers)) {
    const pin = pinOf(server);
    if (!pin) continue;
    const line = execFileSync("git", ["ls-remote", `https://github.com/${pin.owner}/${pin.repo}.git`, "HEAD"], { encoding: "utf8" });
    const full = line.split(/\s/)[0];
    if (!/^[0-9a-f]{40}$/.test(full)) throw new Error(`${entry.name}: could not read HEAD of ${pin.owner}/${pin.repo}`);
    const head = full.slice(0, PIN_LENGTH);
    if (head === pin.sha) { console.log(`${entry.name}: already at ${head}`); continue; }
    writeFileSync(mcpPath, readFileSync(mcpPath, "utf8").replace(pin.sha, head));
    console.log(`${entry.name}: ${pin.sha} -> ${head}  https://github.com/${pin.owner}/${pin.repo}/compare/${pin.sha}...${head}`);
  }
}
