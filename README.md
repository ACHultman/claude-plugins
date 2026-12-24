# claude-plugins

[![CI](https://github.com/ACHultman/claude-plugins/actions/workflows/ci.yml/badge.svg)](https://github.com/ACHultman/claude-plugins/actions/workflows/ci.yml)

A Claude Code plugin marketplace for the MCP servers I have written. One plugin per server, so you can install the ferry one without also agreeing to have your predictions scored.

<picture>
  <source media="(prefers-color-scheme: dark) and (max-width: 640px)" srcset=".github/readme/hero-dark-narrow.svg">
  <source media="(prefers-color-scheme: dark)" srcset=".github/readme/hero-dark.svg">
  <source media="(max-width: 640px)" srcset=".github/readme/hero-light-narrow.svg">
  <img src=".github/readme/hero-light.svg" width="836" alt="A terminal. Two commands, claude plugin marketplace add ACHultman/claude-plugins and claude plugin install pedant@achultman, each answered with a tick and a line saying it succeeded. Then, in a Claude Code session, the slash command /pedant:audit node dist/index.js: the model calls the plugin's audit_server tool on the Blame server and reports grade A, 100 out of 100, with no findings.">
</picture>

| Plugin | Server | Tools | Command |
| --- | --- | --- | --- |
| `receipts` | [receipts-mcp](https://github.com/ACHultman/receipts-mcp) | `predict`, `resolve`, `list_predictions`, `scorecard` | `/receipts:reckoning` |
| `blame` | [Blame](https://github.com/ACHultman/Blame) | `who_to_blame`, `parse_email_headers`, `draft_abuse_report` | `/blame:report` |
| `ferry` | [make-the-ferry](https://github.com/ACHultman/make-the-ferry) | `list_terminals`, `next_sailings`, `leave_by` | none |
| `pedant` | [mcp-pedant](https://github.com/ACHultman/mcp-pedant) | `audit_server`, `list_rules`, `explain_rule` | `/pedant:audit` |
| `too-loud` | [too-loud](https://github.com/ACHultman/too-loud) | `measure_loudness`, `compare_targets`, `listening_time`, `noise_dose`, `log_exposure`, `todays_dose`, `clear_dose_log` | none |

Each plugin is a manifest, a `.mcp.json` that starts the server with `npx` from a pinned commit, and at most one skill. The servers have their own READMEs and those are the documentation. This repository is packaging.

## Install

```sh
claude plugin marketplace add ACHultman/claude-plugins
claude plugin install receipts@achultman
```

Swap `receipts` for `blame`, `ferry`, `pedant` or `too-loud`, or run the second line five times. The same two commands work inside a session as `/plugin marketplace add ACHultman/claude-plugins` and `/plugin install receipts@achultman`.

You need `git` on your PATH and a recent Node: 22.18 or newer covers all five. Individually, `blame`, `ferry` and `pedant` run on 22, `receipts` on 22.13, and `too-loud` on 22.18. No accounts, no API keys, nothing to configure.

Two things to know before the first session:

**The first launch compiles the server.** None of these is on npm, so `npx` clones the repository, installs the TypeScript toolchain and builds. With a cold npm cache that took 5 to 11 seconds per server on my machine, and Blame's README records 6 to 13. Claude Code gives an MCP server 30 seconds to start. If a server shows as failed the first time, start a new session: npm has cached the build by then and it comes up in a second or two. Or start the first session with `MCP_TIMEOUT=60000 claude`.

**npm 12 refuses git specs unless told otherwise.** The plugins pass `--allow-git=all` for you. npm 10 and 11 accept the flag and ignore it. I mention it because if you copy the `npx` line somewhere else and drop the flag, npm 12 answers `EALLOWGIT`.

## The plugins

### receipts

A prediction ledger. You say "80% this ships by Friday", it gets written down with a date, and later you mark it true or false. The server keeps a Brier score and a calibration table, for you and for the model separately, and declines to conclude anything from fewer than 10 resolved predictions. Data is one SQLite file on your machine.

`/receipts:reckoning` settles everything overdue, one at a time and as written, then reads the scorecard. It does what the server's own `weekly-reckoning` prompt does, under a name you can type, and takes an optional tag: `/receipts:reckoning estimates`.

From a real session, against a scratch ledger I seeded with three overdue predictions:

```
> /receipts:reckoning

Three predictions are overdue. Taking them oldest first.

#1 (yours, due 2026-12-20, 4 days overdue)
"The plugin marketplace repo passes CI on the first push", 80%

What actually happened: did CI pass on the first push, or not?

> The first one: no, CI failed on the first push, a YAML indentation error. [...]

  resolve {"id":1,"outcome":"false","note":"CI failed on the first push: YAML indentation error."}
  #1 resolved false. You said 80%, so this one scores 0.64 (0 is perfect, 1 is as wrong as it gets).
  [two more]
  scorecard {}

You: 2 resolved predictions. That is an anecdote, not a track record. Conclusions start at 10.
```

### blame

Give it a domain, an IP address, an email address or a URL and it tells you who is responsible for it and where their abuse desk is, from RDAP, with a source and a confidence level for each contact. It reads public registration data. It never connects to the thing you are asking about.

`/blame:report` takes whatever you paste, including defanged URLs and raw email headers, and walks the three tools in order: find the delivering IP if there are headers, look up who to report to, ask you for the evidence it does not have, then draft the report. The skill tells the model not to open the link itself and not to invent evidence. Nothing is sent. You get text and an address.

From a real session. The target is the IANA documentation domain and the incident is invented:

```
> /blame:report hxxps://example[.]com/login

  who_to_blame {"target":"hxxps://example[.]com/login"}

Cloudflare, Inc. (hosting network abuse contact): confidence medium
  abuse@cloudflare.com
  Why only medium: Cloudflare is a reverse proxy here. The content sits on an origin
  server that only Cloudflare can identify, so the report should ask them to pass it on.
Registrar: no usable contact. example.com is a reserved documentation domain. If you
  meant a different site and used this as a placeholder, give me the real target.

What I need to draft the report: incident type, what you observed, when, with a timezone.

> It is phishing. I got a text message with that link at 2026-12-23 14:05 PST.
  The page asks for online banking credentials. That is all I have.

  draft_abuse_report {"target":"hxxps://example[.]com/login","incident_type":"phishing", ...}

To: abuse@cloudflare.com
Subject: Abuse report: phishing content involving example[.]com
[the report: what happened, evidence, how the recipient was identified, requested action]

Nothing has been sent; sending it is up to you.
```

### ferry

BC ferry schedules from the published GTFS feed: the next sailings between two terminals, and when you have to leave the house to make one, worked back from the terminal's check-in cutoff and your own drive time. Unofficial, schedules only. It does not know about delays, cancellations, or whether the 3:00 is full.

No command. The server has three tools and the model picks the right one from a plain sentence, so a wrapper would be filler.

From a real session:

```
> I have a booking on the 3pm from Tsawwassen to Swartz Bay on Dec 28 and I'm 40 minutes
  from the terminal. When do I have to leave?

  leave_by {"from":"tsawwassen","to":"swartz bay","drive_minutes":40,"date":"2026-12-28",
            "sailing_time":"15:00","has_booking":true}

Leave by 1:40 pm on Dec 28. Check-in closes at 2:30 pm. That is 2:30 minus your 40-minute
drive and a 10-minute buffer. No point leaving before 1:20 pm: booking check-in only opens
60 minutes before sailing.

This comes from the published schedule only, which doesn't show delays, cancellations or
holiday-specific changes.
```

### pedant

A reviewer for MCP servers. It connects to a server as a client, reads what the server declares, calls only the tools declared read-only, sends them arguments their own schema rejects to see how they refuse, and reports findings with a rule id, a reason, a fix and a spec reference. Deterministic, no model involved. Auditing a stdio server means running its command on your machine, so only point it at commands you would run yourself.

`/pedant:audit` takes a command or a URL, or with no argument works out how the server in the current repository starts. It runs the audit at the default level, reports every finding without softening it, and leaves your code alone unless you ask for fixes.

From a real session, auditing my own receipts server at 0.1.0. That finding is fixed in 0.1.1, which scores 100:

```
> /pedant:audit node /src/receipts-mcp/dist/index.js

  audit_server {"command":"node","args":["/src/receipts-mcp/dist/index.js"],
                "cwd":"/src/receipts-mcp"}

receipts 0.1.0: grade A (97/100). 0 high, 0 medium, 1 low, 0 info.

tools/inputs-unbounded (low, opinion): three parameters have no limit: predict.claim,
predict.tags and resolve.note.
Fix: declare maxLength on the strings and maxItems on the array, using the limits the
handler already enforces.

Called: list_predictions and scorecard. Not called: predict and resolve, because they are
not declared read-only.

No code was changed.
```

### too-loud

Two things that are easy to confuse and that it keeps apart. It measures an audio file (integrated loudness in LUFS, loudness range, true peak, per BS.1770 and EBU R 128) and says what the streaming services will do with it. And it does hearing-exposure arithmetic: give it a level in dBA and a duration and it works out the NIOSH dose, the OSHA dose and the WHO-ITU weekly allowance. It will not turn a file's LUFS into sound pressure unless you tell it how your playback chain is calibrated. Local, no network. WAV, AIFF and FLAC are decoded natively; anything else needs `ffmpeg`.

No command. As with `ferry`, a plain sentence reaches the right tool.

From a real session:

```
> Rehearsal was an hour at about 97 dBA, then 90 minutes on the train with earbuds at
  roughly 85. How much of my day is that, and how long can I still listen at 80?

  noise_dose {"segments":[{"label":"rehearsal","level_dba":97,"minutes":60},
              {"label":"train, earbuds","level_dba":85,"minutes":90}],"then_level_dba":80}

You've already used about 219% of a day's allowance under the NIOSH recommended limit, so
by that standard there's no time left at 80 dBA today. NIOSH allows only 30 minutes at
97 dBA, so that hour alone was two days' worth.

Under the more lenient legal workplace limit (OSHA), you're at about 42% of the day, with
roughly 18 hours left at 80 dBA.

This is arithmetic from published exposure limits using your estimated levels, not a
medical assessment of your hearing.
```

## Pins

Each `.mcp.json` runs `npx -y --allow-git=all github:ACHultman/<repo>#<sha>` (`pedant` has two binaries, so it names the package with `-p` and then the one to run), so installing a plugin today and installing it next month start the same code. The plugins themselves carry no `version`, which makes Claude Code use this repository's commit as the version: when I move a pin and push, you get it with

```sh
claude plugin marketplace update achultman
claude plugin update receipts@achultman
```

The SHA is 12 characters, not 40, and that is deliberate. `npx` on npm 10.9 fails on a full-length SHA with `GitFetcher requires an Arborist constructor to pack a tarball` and is fine with an abbreviated one. npm 11 and 12 take either. Node 22 ships npm 10, so the short form is the one that works everywhere.

To move a pin:

```sh
node scripts/bump.mjs receipts   # or no argument, for all of them
node scripts/smoke.mjs           # start each server from its pin and list its tools
```

`bump.mjs` rewrites the SHA to the head of the server's default branch and prints a compare link. Read the diff before committing. If the tool list changed, `smoke.mjs` fails until `scripts/expected-tools.json` and the table above agree with it.

## How it is tested

CI runs on every push and once a week:

- `scripts/check.mjs` checks the marketplace structure, that entry and manifest names match, that every server is pinned, and that each pinned commit exists on GitHub. A pin that is behind its default branch is reported as a notice, not a failure.
- `scripts/validate.mjs` runs `claude plugin validate` on the marketplace and on each plugin. It accepts one warning, the missing `version`, because that is on purpose.
- `scripts/smoke.mjs` starts each server exactly as its `.mcp.json` says, on npm 10, 11 and 12, speaks MCP to it over stdio, and compares the tools it lists with the expected ones.

By hand, on Claude Code 2.1.358, with a throwaway `CLAUDE_CONFIG_DIR`: added the marketplace from GitHub, installed all five plugins, and confirmed that `claude plugin details` lists each server and skill and that `claude mcp list` reports every server connected. Then ran each plugin in a real session with `--plugin-dir`. The exchanges above are condensed from those sessions: the tool calls and tool output are verbatim apart from one shortened path, the model's prose is cut down.

Not tested: Windows, and anything other than Claude Code. The `.mcp.json` files call `npx` directly, which is the part most likely to need attention on Windows.

## Remove

```sh
claude plugin uninstall receipts@achultman    # one plugin
claude plugin marketplace remove achultman    # the marketplace and everything installed from it
```

Uninstalling does not delete what the servers stored. The receipts ledger is at `~/.local/share/receipts/ledger.db`, the ferry schedule cache at `~/.cache/make-the-ferry`, and the too-loud dose log at `~/.too-loud`. npm keeps the built servers in its own cache under `~/.npm/_npx`.

## Related

- [mcp-pedant](https://github.com/ACHultman/mcp-pedant): the reviewer. It audits an MCP server and cites the spec for each finding.
- [mcp-stickler](https://github.com/ACHultman/mcp-stickler): the proxy. It sits between a client and a stdio server and enforces a policy.
- [careful-mcp-server](https://github.com/ACHultman/careful-mcp-server): the starter. It writes a TypeScript MCP server that passes the review.
- [claude-plugins](https://github.com/ACHultman/claude-plugins): the marketplace. It installs my MCP servers as Claude Code plugins.

## Licence

MIT. See [LICENSE](LICENSE). The servers are MIT as well, each in its own repository.
