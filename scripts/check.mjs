#!/usr/bin/env node
// Structural check of the marketplace, and proof that every pinned commit exists.
//
//   node scripts/check.mjs            everything, including the GitHub lookups
//   node scripts/check.mjs --offline  skip the network
//
// `claude plugin validate` is the authority on the manifest formats and CI runs it too.
// This script covers what the validator cannot know: the rules this repository sets for itself.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { root, readJson, loadPlugins, pinOf } from "./lib.mjs";

const offline = process.argv.includes("--offline");
const errors = [];
const fail = (msg) => errors.push(msg);
const NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

const marketplace = readJson(join(root, ".claude-plugin", "marketplace.json"));
if (!NAME.test(marketplace.name ?? "")) fail(`marketplace name ${JSON.stringify(marketplace.name)} is not installable`);
if (!marketplace.owner?.name) fail("marketplace owner.name is required");
if (!marketplace.description) fail("marketplace description is missing");
if (!Array.isArray(marketplace.plugins) || marketplace.plugins.length === 0) fail("marketplace lists no plugins");

const seen = new Set();
const pins = [];
for (const { entry, dir, servers, skills } of loadPlugins()) {
  const at = `plugin ${entry.name}`;
  if (!NAME.test(entry.name ?? "")) fail(`${at}: name is not installable`);
  if (seen.has(entry.name)) fail(`${at}: listed twice`);
  seen.add(entry.name);
  if (entry.source !== `./plugins/${entry.name}`) fail(`${at}: source should be ./plugins/${entry.name}, got ${JSON.stringify(entry.source)}`);
  if (!entry.description) fail(`${at}: entry has no description`);

  const manifestPath = join(dir, ".claude-plugin", "plugin.json");
  if (!existsSync(manifestPath)) { fail(`${at}: no .claude-plugin/plugin.json`); continue; }
  const manifest = readJson(manifestPath);
  // Installing by the manifest name fails when it differs from the entry name.
  if (manifest.name !== entry.name) fail(`${at}: plugin.json name is ${JSON.stringify(manifest.name)}`);
  if (manifest.description !== entry.description) fail(`${at}: entry and plugin.json descriptions differ`);
  // No version on purpose. With one set, users stay on their cached copy until the string changes.
  // Without one, the version is the commit SHA, so a bumped pin reaches them on the next update.
  if ("version" in manifest || "version" in entry) fail(`${at}: remove "version" so installs track commits`);

  const names = Object.keys(servers);
  if (names.length !== 1) fail(`${at}: expected exactly one MCP server in .mcp.json, found ${names.length}`);
  for (const name of names) {
    const server = servers[name];
    const pin = pinOf(server);
    if (server.command !== "npx") fail(`${at}: server ${name} should run through npx`);
    if (!pin) { fail(`${at}: server ${name} needs exactly one github:OWNER/REPO#<12-char sha> argument`); continue; }
    if (!server.args.includes("-y")) fail(`${at}: server ${name} is missing -y, so npx would stop to ask`);
    if (!server.args.includes("--allow-git=all")) fail(`${at}: server ${name} is missing --allow-git=all, which npm 12 requires for git specs`);
    pins.push({ plugin: entry.name, ...pin });
  }

  for (const skill of skills) {
    const text = readFileSync(join(dir, "skills", skill, "SKILL.md"), "utf8");
    const frontmatter = /^---\n([\s\S]*?)\n---\n/.exec(text);
    if (!frontmatter) fail(`${at}: skills/${skill}/SKILL.md must open with frontmatter on line 1`);
    else if (!/^description: \S/m.test(frontmatter[1])) fail(`${at}: skills/${skill}/SKILL.md has no description`);
    if (!readFileSync(join(root, "README.md"), "utf8").includes(`/${entry.name}:${skill}`)) fail(`${at}: README does not mention /${entry.name}:${skill}`);
  }
}

if (!offline) {
  const headers = { accept: "application/vnd.github+json", "user-agent": "ACHultman/claude-plugins check" };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const api = async (path) => {
    const res = await fetch(`https://api.github.com${path}`, { headers });
    return { status: res.status, body: res.ok ? await res.json() : null };
  };
  for (const { plugin, owner, repo, sha } of pins) {
    const commit = await api(`/repos/${owner}/${repo}/commits/${sha}`);
    if (commit.status !== 200 || !commit.body.sha.startsWith(sha)) { fail(`plugin ${plugin}: ${owner}/${repo}@${sha} not found (HTTP ${commit.status})`); continue; }
    const head = await api(`/repos/${owner}/${repo}/commits/HEAD`);
    const behind = head.status === 200 && head.body.sha !== commit.body.sha;
    console.log(`ok  ${plugin}: ${owner}/${repo}@${sha} is commit ${commit.body.sha}${behind ? `, default branch is now at ${head.body.sha.slice(0, 12)}` : ", and is the default branch head"}`);
    // A stale pin is a decision, not a failure. Say so where the Actions summary will show it.
    if (behind && process.env.GITHUB_ACTIONS) console.log(`::notice title=Pin behind::${plugin} pins ${owner}/${repo}@${sha}; default branch is at ${head.body.sha.slice(0, 12)}. Run node scripts/bump.mjs ${plugin} to move it.`);
  }
}

if (errors.length) {
  for (const e of errors) console.error(`FAIL ${e}`);
  process.exit(1);
}
console.log(`ok  ${seen.size} plugins, ${pins.length} pinned servers${offline ? " (offline: pins not looked up)" : ""}`);
