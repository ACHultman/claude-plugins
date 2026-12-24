#!/usr/bin/env node
// Redraws the picture at the top of the README from the real thing: the two
// install commands, then a slash command in a real session.
//
//   node scripts/render-hero.mjs <directory of a built MCP server>
//   node scripts/render-hero.mjs ../Blame
//
// What it runs:
//   1. `claude plugin marketplace add` and `claude plugin install`, against
//      GitHub, with a throwaway CLAUDE_CONFIG_DIR so your own setup is left
//      alone. What they print is drawn as printed, minus the progress lines.
//   2. `claude -p "/pedant:audit node dist/index.js"` in the directory you
//      name, with the pedant plugin loaded from this checkout by --plugin-dir.
//      This is a real session: it uses your login and costs a little, and the
//      model will run whatever your own permission settings let it. The
//      audit_server call is drawn with the arguments the model chose, then the
//      opening of its answer.
//
// What is cut is marked with a "..." line: the commands' progress output, any
// steps the model took before the audit, and the rest of its answer. Your home
// directory is shortened to ~. Markdown bold in the answer is drawn bold, as
// Claude Code draws it. The tick is green; nothing else is coloured.
//
// --session <file> redraws from a saved `--output-format stream-json` capture
// of step 2 and does not start a session.
//
// Not checked in CI. It needs a login and the network, and a model does not
// say the same thing twice. Run it by hand when the install output or the
// command changes, look at the result, and commit it.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { root } from "./lib.mjs";
import { BLANK, ELLIPSIS, prompt, styled, writeHero } from "./lib/terminal-svg.mjs";

const argv = process.argv.slice(2);
const saved = argv.includes("--session") ? argv.splice(argv.indexOf("--session"), 2)[1] : null;
const serverDir = argv[0] ? resolve(argv[0]) : null;
if (!saved && !serverDir) {
  console.error("usage: node scripts/render-hero.mjs <directory of a built MCP server> | --session <stream.jsonl>");
  process.exit(2);
}

const PLUGIN = "pedant";
const SLASH = ["/pedant:audit", "node dist/index.js"];
const tilde = (text) => text.replaceAll(homedir(), "~");

function claude(args, options = {}) {
  const run = spawnSync("claude", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, ...options });
  if (run.error || run.status !== 0) {
    console.error(`claude ${args.join(" ")} failed:\n${run.error?.message ?? run.stderr ?? ""}${run.stdout ?? ""}`);
    process.exit(1);
  }
  return run.stdout;
}

// 1. The install commands, somewhere that is not your real configuration.
const config = mkdtempSync(join(tmpdir(), "claude-plugins-hero-"));
const env = { ...process.env, CLAUDE_CONFIG_DIR: config };
const installs = [
  ["plugin", "marketplace", "add", "ACHultman/claude-plugins"],
  ["plugin", "install", `${PLUGIN}@achultman`],
].map((args) => ({ args, out: claude(args, { env }).trimEnd().split("\n") }));
rmSync(config, { recursive: true, force: true });

// 2. The slash command, in a real session.
const stream =
  saved !== null
    ? readFileSync(saved, "utf8")
    : claude(
        ["-p", SLASH.join(" "), "--plugin-dir", join(root, "plugins", PLUGIN), "--output-format", "stream-json", "--verbose", "--max-turns", "10",
          "--allowedTools", `mcp__plugin_${PLUGIN}_${PLUGIN}__audit_server,mcp__plugin_${PLUGIN}_${PLUGIN}__explain_rule`],
        { cwd: serverDir },
      );
const events = stream.split("\n").filter(Boolean).map((line) => JSON.parse(line));
const uses = events.filter((e) => e.type === "assistant").flatMap((e) => e.message.content.filter((c) => c.type === "tool_use"));
const audit = uses.findIndex((use) => use.name.endsWith("__audit_server"));
const result = events.find((e) => e.type === "result");
if (audit === -1 || result?.subtype !== "success") {
  console.error("The session did not call audit_server, or did not finish.");
  process.exit(1);
}
const answer = result.result.trim().split(/\n{2,}/);

/** `**bold**` drawn bold, the way Claude Code draws it. */
function markdown(text) {
  return text.split(/\*\*(.+?)\*\*/).flatMap((part, i) => (part ? [{ text: part, bold: i % 2 === 1 }] : []));
}

const TICK = [{ re: /\u2714/, color: "green" }];
const lines = [];
for (const { args, out } of installs) {
  lines.push(prompt("$", "claude", args.join(" ")));
  // Everything before the last line is progress.
  if (out.length > 1) lines.push(ELLIPSIS);
  lines.push(styled(out.at(-1), TICK));
}
lines.push(BLANK, prompt(">", SLASH[0], SLASH[1]));
if (audit > 0) lines.push(ELLIPSIS);
lines.push([{ text: "  audit_server", bold: true }, { text: ` ${tilde(JSON.stringify(uses[audit].input))}`, color: "muted" }]);
lines.push(BLANK, markdown(tilde(answer[0])));
if (answer.length > 1) lines.push(BLANK, markdown(tilde(answer[1])));
if (answer.length > 2) lines.push(ELLIPSIS);

const ok = await writeHero({
  dir: join(root, ".github", "readme"),
  title: "claude-plugins",
  label:
    "A terminal. Two commands add this marketplace to Claude Code and install the pedant plugin from it, and each reports success. Then, inside a session, the plugin's slash command /pedant:audit is run against a server: the model calls the audit_server tool and reports the grade.",
  build: () => lines,
});
process.exit(ok ? 0 : 1);
