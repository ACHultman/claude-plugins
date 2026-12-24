---
description: Audit an MCP server with mcp-pedant and report the findings. Use when the user has built or changed an MCP server and wants it reviewed, or asks to audit a server command or URL.
argument-hint: "[command or URL]"
---

Audit an MCP server with the pedant MCP tools and report what it found.

Target, if one was given: $ARGUMENTS

1. Work out the target. A URL goes in `url`. A command is split into `command` and `args`; it is not a shell line. If no target was given, find how the server in this repository starts (a `bin` or `start` entry in package.json, an `.mcp.json`, the README), build it first if it needs building, and say which command you chose before running it. Set `cwd` to the server's directory.
2. Call `audit_server` at its default level. It launches the command on this machine. Use `level: "static"` if the user says they do not trust the server. Use `level: "writes"` only if they ask for it by name.
3. Report the grade and every finding, highest severity first, each with its rule id and whether it is spec or opinion. Do not soften, merge or drop findings. Include what the audit says it did and did not call. If a finding is unclear, call `explain_rule` for it rather than guessing.
4. Do not change any code unless asked. If the user asks for fixes, make them, rebuild, and audit again. Disabling a rule is the user's decision, not yours.
