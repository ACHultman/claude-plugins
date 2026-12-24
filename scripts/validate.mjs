#!/usr/bin/env node
// Run Claude Code's own validator over the marketplace and each plugin, and fail on anything
// it reports except the one warning this repository earns on purpose: no "version".
// (`--strict` would fail on that warning too. See check.mjs for why there is no version.)
//
// Needs the `claude` CLI on PATH. It does not need a login.
import { spawnSync } from "node:child_process";
import { root, loadPlugins } from "./lib.mjs";

const tolerated = (w) => /version$/.test(w.path ?? "") && /^No version specified/.test(w.message ?? "");
let failed = false;
for (const target of [root, ...loadPlugins().map((p) => p.dir)]) {
  const run = spawnSync("claude", ["plugin", "validate", target, "--json"], { encoding: "utf8" });
  if (run.error || run.status === 2 || !run.stdout.trim()) {
    console.error(`FAIL ${target}: validator did not run. ${run.error?.message ?? run.stderr}`);
    failed = true;
    continue;
  }
  const report = JSON.parse(run.stdout);
  const results = [report.manifest, ...(report.contents ?? [])].filter(Boolean);
  const errors = results.flatMap((r) => (r.errors ?? []).map((e) => ({ file: r.file, ...e })));
  const warnings = results.flatMap((r) => (r.warnings ?? []).map((w) => ({ file: r.file, ...w }))).filter((w) => !tolerated(w));
  for (const p of [...errors, ...warnings]) console.error(`FAIL ${p.file}: ${p.path}: ${p.message}`);
  if (!report.success || errors.length || warnings.length) failed = true;
  else console.log(`ok  claude plugin validate ${target.slice(root.length) || "."}`);
}
process.exit(failed ? 1 : 0);
