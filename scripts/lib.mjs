// Shared by check.mjs, smoke.mjs and bump.mjs. No dependencies.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));

// "github:OWNER/REPO#<12 hex>" is the only npx spec this repo ships.
// Twelve characters, not forty: npx on npm 10 fails on a full SHA ("GitFetcher requires an Arborist
// constructor to pack a tarball") and is fine with an abbreviated one. npm 11 and 12 take either.
export const PIN_LENGTH = 12;
export const PIN = new RegExp(`^github:([A-Za-z0-9-]+)/([A-Za-z0-9._-]+)#([0-9a-f]{${PIN_LENGTH}})$`);

export function loadPlugins() {
  const marketplace = readJson(join(root, ".claude-plugin", "marketplace.json"));
  return marketplace.plugins.map((entry) => {
    const dir = join(root, entry.source);
    const mcpPath = join(dir, ".mcp.json");
    const servers = existsSync(mcpPath) ? (readJson(mcpPath).mcpServers ?? {}) : {};
    const skillsDir = join(dir, "skills");
    const skills = existsSync(skillsDir) ? readdirSync(skillsDir).filter((d) => existsSync(join(skillsDir, d, "SKILL.md"))) : [];
    return { entry, dir, mcpPath, servers, skills };
  });
}

export function pinOf(server) {
  const specs = (server.args ?? []).map((a) => PIN.exec(a)).filter(Boolean);
  if (specs.length !== 1) return null;
  const [, owner, repo, sha] = specs[0];
  return { owner, repo, sha };
}
