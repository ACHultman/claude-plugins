# Contributing

This is a marketplace for MCP servers I wrote, so there is one thing it does not take: plugins for other people's servers. Everything else is welcome, and the most useful report is a plugin that does not start.

## A server shows as failed

Before opening an issue, start a new session once. The first launch clones and compiles the server, and on a cold npm cache that can run past the 30 seconds Claude Code allows; the second launch takes about a second. The README says more under Install.

If it still fails, open an issue with:

- the plugin name,
- `node --version`, `npm --version` and `claude --version`,
- your operating system (Windows is untested and the most likely to need work),
- the output of `node scripts/smoke.mjs <plugin>` from a checkout of this repository, which starts the server exactly as the plugin does and prints what went wrong.

If the server starts and then does something wrong, that belongs in the server's repository. The table at the top of the README links each one.

## What a change here looks like

Each plugin is a directory under `plugins/` with a manifest, a `.mcp.json` and at most one skill, plus an entry in `.claude-plugin/marketplace.json`. The rules the repository sets for itself are in `scripts/check.mjs`: entry and manifest names match, every server is pinned to a 12-character SHA, and the pinned commit exists.

```sh
node scripts/check.mjs            # structure and pins; --offline skips the GitHub lookups
node scripts/validate.mjs         # claude plugin validate on the marketplace and each plugin
node scripts/smoke.mjs            # start each server from its pin and list its tools
node scripts/smoke.mjs blame      # or just one
```

There is no `package.json` and nothing to install. The scripts need `git`, Node 22.18 or newer (that is what the servers need; the scripts themselves ask for less), and for `validate.mjs` the `claude` CLI on your PATH (it does not need a login). `smoke.mjs` keeps the servers' data and cache directories in a temporary directory, so it does not touch your own. A cold run compiles eleven servers; allow a few minutes.

CI runs all three on every push and once a week, the smoke test on npm 10, 11 and 12.

## Moving a pin

```sh
node scripts/bump.mjs receipts
node scripts/smoke.mjs receipts
```

`bump.mjs` rewrites the SHA to the head of the server's default branch and prints a compare link. Read the diff. With no argument it moves every pin, released or not, so name the ones you mean. The pins are meant to sit at or just after a release. If the tool list changed, `smoke.mjs` fails until `scripts/expected-tools.json` and the table in the README agree with it.

A moved pin gets a line in `CHANGELOG.md` with the release it moved to, and the table at the bottom of that file updated.

## Skills

A skill here is a short prompt that uses the plugin's own tools. It contains no scripts. If the server ships a prompt for the same job, the skill mirrors it. A skill that has not been run in a real session is labelled that way in the README's "How it is tested" section; do not remove the label without running it.

## The README picture

The terminal picture at the top is drawn by `scripts/render-hero.mjs` from the real install commands and a real `/pedant:audit` session. That session uses your Claude login and costs a little, so it is not run in CI. `--session <file>` redraws from a saved capture without starting one. The header of the script says what is cut.

## Not wanted

Plugins for servers that are not mine. Hooks. A `version` field in the plugin manifests: its absence is on purpose and the README says why.
