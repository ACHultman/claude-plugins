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
| `use-by` | [use-by](https://github.com/ACHultman/use-by) | `whats_due`, `list_items`, `check_items`, `add_item`, `update_item`, `remove_item` | `/use-by:review` |
| `right-of-access` | [right-of-access](https://github.com/ACHultman/right-of-access) | `which_law`, `draft_request`, `compute_deadline`, `list_requests`, `draft_follow_up`, `save_request`, `update_request` | `/right-of-access:check` |
| `permits-nearby` | [permits-nearby](https://github.com/ACHultman/permits-nearby) | `nearby_records`, `get_record`, `pending_hearings`, `changes_since`, `find_address`, `how_to_comment` | none |
| `noise-log` | [noise-log](https://github.com/ACHultman/noise-log) | `summarize_log`, `list_incidents`, `complaint_facts`, `get_rules` | none |
| `noise-baseline` | [noise-baseline](https://github.com/ACHultman/noise-baseline) | `describe_data`, `count_requests`, `area_profile`, `findings` | none |
| `before-consent` | [before-consent](https://github.com/ACHultman/before-consent) | `audit_page`, `get_report`, `compare_phases`, `explain_tracker`, `list_reports` | none |

Each plugin is a manifest, a `.mcp.json` that starts the server with `npx` from a pinned commit, and at most one skill. The servers have their own READMEs and those are the documentation. This repository is packaging.

## Install

```sh
claude plugin marketplace add ACHultman/claude-plugins
claude plugin install receipts@achultman
```

Swap `receipts` for any name in the first column, or run the second line eleven times. The same two commands work inside a session as `/plugin marketplace add ACHultman/claude-plugins` and `/plugin install receipts@achultman`.

You need `git` on your PATH and a recent Node: 22.18 or newer covers all eleven. Individually, `receipts` needs 22.13, `too-loud` needs 22.18, and the rest run on 22. No accounts and no API keys. One plugin wants a setting: `noise-log` reads a file you name, and says so below. One wants a browser: `before-consent` needs Playwright's Chromium, which you install yourself, and says so below.

Two things to know before the first session:

**The first launch compiles the server.** None of these is on npm, so `npx` clones the repository, installs the TypeScript toolchain and builds. With a cold npm cache that took 5 to 11 seconds per server on my machine for the first five, and Blame's README records 6 to 13. The five newer ones took 14 to 27 seconds each from a cold cache, on a day this machine was busy with other builds, which is close to the limit. `before-consent` took 7 seconds, started on its own. Claude Code gives an MCP server 30 seconds to start. If a server shows as failed the first time, start a new session: npm has cached the build by then and it comes up in a second or two. Or start the first session with `MCP_TIMEOUT=60000 claude`.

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

That session was on an earlier version. From 0.2.1 the server opens the same answer with a holiday-week warning for a date this close to Boxing Day, because the schedule feed does not carry holiday changes.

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

### use-by

One local list of things that expire. Some a machine can check: a domain registration, a TLS certificate, a runtime's end of life, a deprecated npm package, a retired GitHub Action. Some only you know, like a lease or a key somebody rotates by hand. They come out as one answer, soonest first, with what happens if each one lapses. It keeps the fact that a key expires and refuses to store the key. The checks go out to the network; internal addresses are refused.

`/use-by:review` runs every check again, then reads out what has expired, what is broken and what is due in the next 60 days, and lists what could not be verified. It does what the server's own `expiry-review` prompt does, under a name you can type, and takes a number of days: `/use-by:review 30`.

The tools called directly over stdio, against an empty scratch store, on 2026-12-24. This is not a model session:

```
> add_item {"kind":"eol","target":"nodejs@20"}
Tracking UNKNOWN no date nodejs 20 end of life [eol:nodejs@20]. It has no date until it is checked: call check_items.
> add_item {"kind":"manual","target":"Office lease","expires":"2027-01-31","lead_days":60,"if_lapsed":"We move out."}
Tracking DUE 2027-01-31 (in 37 days) Office lease [manual:office-lease].
> check_items {}
Checked 1 item.
EXPIRED 2026-04-30 (expired 238 days ago) nodejs 20 end of life [eol:nodejs@20]
  nodejs 20 (LTS) reaches end of life on 2026-04-30. Active support ends 2024-10-22. Latest is 20.20.2.
> whats_due {"days":60}
2 items of 2 expired, broken or expiring in the next 60 days:
EXPIRED 2026-04-30 (expired 238 days ago) nodejs 20 end of life [eol:nodejs@20]
  If it lapses: No more security fixes for this version.
DUE 2027-01-31 (in 37 days) Office lease [manual:office-lease]
  If it lapses: We move out.
```

The repository also has a CLI, a localhost dashboard and a GitHub Action. The plugin is only the MCP server. All of them read the same store.

### right-of-access

In Canada you can ask a company or a government office for the personal information it holds about you. This drafts the letter, counts the last day the law gives them to answer, and tracks who is late. It covers four laws: PIPEDA, the federal Privacy Act, BC PIPA and BC FIPPA. Not Alberta, not Quebec, not health-information laws, not the GDPR. It drafts and counts. It sends nothing and makes no network calls.

It is legal information, not legal advice. I am an engineer and no lawyer has reviewed it. `draft_request` takes your name and address as arguments, so they pass through the model you are talking to.

`/right-of-access:check` lists what is overdue and what is due in the next two weeks, and offers the follow-up letter for each overdue request. It does what the server's `check-my-requests` prompt does. It records nothing unless you ask.

One tool called directly over stdio, not a model session. Three "Unclear" notes are cut:

```
> compute_deadline {"regime":"bc_pipa","kind":"access","sent_on":"2027-01-04","received_on":"2027-01-04"}
The organization received the request on Monday, January 4, 2027. That day is not counted.
BC PIPA allows 30 days, and in that Act a day is not a Saturday, a Sunday or a holiday. Counting starts on Tuesday, January 5, 2027.
Holidays inside the count, which were skipped: Family Day (2027-02-15).
The last day for a response is Tuesday, February 16, 2027.
If there is no response by the end of the last day, you can ask OIPC BC for a review from Wednesday, February 17, 2027. The Act sets no time limit for asking when the problem is a failure to respond.
[...]
This is legal information, not legal advice, and I am an engineer, not a lawyer.
```

There is a [web app](https://achultman.github.io/right-of-access/) that does the same in a browser. The two do not share storage: export from one and import into the other.

### permits-nearby

Building permits the City of Vancouver has issued, Council's rezoning votes, and non-market housing projects near an address, from the city's open data. Unofficial. Every result links to the city's own record.

What it does not have: applications still under review, comment periods, or hearing dates. The city does not publish those as open data. A permit or a vote shows up here after the decision. The one exception is a rezoning that Council has referred to a public hearing, which `pending_hearings` lists without a date, because the data has none. `how_to_comment` says where the city keeps the rest.

No command. An address in a plain sentence reaches `nearby_records`.

The server reads static files from the project's own site, with a three-hour cache on disk. It does not call the city's API. Called directly over stdio, not a model session:

```
> nearby_records {"address":"453 W 12th Ave","radius_m":250,"limit":3}
4 records within 250 m of 453 W 12TH AV, showing the nearest 3.
BP-2026-02289  343 W 11TH AVENUE (140 m): Permit issued for a new building, Oct 16, 2026
BP-2026-02288  345 W 11TH AVENUE (140 m): Permit issued for a new building, Oct 16, 2026
DB-2026-02290  345 W 11TH AVENUE (140 m): Permit issued to demolish or deconstruct a building, Oct 16, 2026
Data built Dec 24, 2026, 1:22 p.m. Pacific.
This is not a City of Vancouver service. The city's own record, linked from each result, is the source of truth. Contains information licensed under the Open Government Licence – Vancouver.
```

### noise-log

[noise-log](https://achultman.github.io/noise-log/) is a phone web app for keeping a timestamped record of a noise problem. This plugin is the other half: a read-only server that reads a backup you exported from the app and answers questions about it. How many incidents after 10 p.m. in March, the facts for a letter to a strata council, what the Vancouver by-law says. It reads the one file and makes no network requests.

It needs to know where the file is. Export a backup in the app (Report, then "Download a backup") and start Claude Code with the path in the environment:

```sh
NOISE_LOG_FILE=~/Downloads/noise-log-backup-2026-12-24.zip claude
```

Without it the server still starts, and every tool that reads the log answers with that instruction.

Three limits, all from the app's own README. I have not yet run the app on a real phone. Levels are relative figures from an uncalibrated microphone, not sound pressure, and they cannot show that a by-law limit was exceeded. And the server sends nothing anywhere, but the assistant sees what the tools return, your notes included.

No command. Called directly over stdio against the invented sample log in the app's repository, not a model session:

```
> summarize_log {}
Period: 2026-03-02 to 2026-03-28 (27 days).
Entries: 14, on 13 of those days. 12 were logged while the sound was happening; 2 were written afterwards from memory.
Total logged time: 9 h 29 min. Longest entry: 1 h 35 min. Median: 37 min 30 s.
11 of 14 entries began in the night hours of the City of Vancouver by-law (Monday to Friday: before 7 am and from 10 pm. Saturday: before 7 am and from 10 pm. Sunday and holidays: before 10 am and from 10 pm). Logged time within those hours: 7 h 39 min.
[...]
For 11 measured entries the phone's microphone signal averaged 11 to 40 dB above the comparison level. These are relative figures from an uncalibrated phone, not sound pressure levels.
```

### noise-baseline

Counts of Vancouver 3-1-1 noise requests by local area, year, part of day and channel, from tables that ship inside the package. Read-only, no network. The pin fixes the data as well as the code, so check `data_through` in any answer.

The data records complaints. Nobody measured a sound, the hour is the hour a request was filed, and nothing is finer than one of the city's 22 local areas. Every result says so. A count from 1 to 9 is withheld, and the server does not rank areas.

No command. Called directly over stdio, not a model session. The closing attribution lines are cut:

```
> count_requests {"category":"noise","area":"Kitsilano","by":"daypart","year_from":2024,"year_to":2026}
Noise on private property, Kitsilano, 2024 to 2026, by daypart. From the table area_year_daypart.
  Night, 22:00 to 06:59: 396
  Morning, 07:00 to 11:59: 440
  Afternoon, 12:00 to 16:59: 352
  Evening, 17:00 to 21:59: 324
Total: 1,512
2026 is not a complete year: the data stops at 2026-12-23.
[...]
Complaints, not sound measurements. Hours are when a request was filed. Local area is the finest geography. Data through 2026-12-23.
```

The [explorer](https://achultman.github.io/noise-baseline/) and the written report are the better place to start.

### before-consent

Loads one public URL in a clean headless browser and records what the page sends, stores and loads in three phases: before any interaction, after rejecting on the consent notice, and after accepting in a second clean profile. It reads the consent state back and calls a rejection verified only when that state matches the click. An audit is three page loads and takes about a minute.

Read this before installing it. On real sites it mostly gets blocked. I ran it once against 16 large home pages: 8 could be audited at all, and 1 gave a verified rejection. Its adapters for six consent platforms pass on my own imitations of each platform and have not met a real deployment that loaded. The server's [field notes](https://github.com/ACHultman/before-consent/blob/main/docs/field-notes.md) have the whole count. It says what a browser did from your network, once. It never says a site broke a law.

It needs a browser, and it does not download one. Install Playwright's Chromium once:

```sh
npx playwright install chromium
```

Without it the server still starts, and `explain_tracker` still answers, because that is a lookup in a bundled list. `audit_page` answers with the instruction:

```
> audit_page {"url":"https://example.com/"}
The chromium browser is not installed. Run: npx playwright install chromium
```

The browser has to match the Playwright that npm resolved when it built the server. Today both are 1.66.1 and the command above fetched the right one. I have not tested what happens after they drift apart. If the message comes back with a browser installed, that is the first thing to suspect.

The server refuses private and loopback addresses, with no flag to change that, and returns no raw cookie or query values. Hostnames and cookie names in a result were chosen by the page, and every result says they are data, not instructions. The bundled tracker list is DuckDuckGo's and is CC BY-NC-SA 4.0, not MIT.

No command. Called directly over stdio, not a model session:

```
> explain_tracker {"domain":"doubleclick.net"}
doubleclick.net matches the list entry doubleclick.net. Owner: Google Ads (Google). Categories: Ad Motivated Tracking, Advertising. DuckDuckGo's default action: block.
```

The repository also has a CLI with an HTML report, a budget check for CI and a GitHub Action. The plugin is only the MCP server. [Fourteen reports from fixture sites](https://achultman.github.io/before-consent/) are online.

## Not here: howunique

[howunique](https://github.com/ACHultman/howunique) audits a dataset for re-identification risk and has an MCP mode, but it is a Rust binary, not something `npx` can build from a pin. A plugin for it would show a failed server to anyone who had not installed the binary first, and would have to guess which directory to let it read. So it is not in the marketplace. Install it as its README says, then add it yourself:

```sh
claude mcp add howunique -- howunique mcp --allow /path/to/data
```

## Pins

Each `.mcp.json` runs `npx -y --allow-git=all github:ACHultman/<repo>#<sha>` (`pedant` has two binaries, so it names the package with `-p` and then the one to run, and `use-by` and `before-consent` are CLIs, so they add the `mcp` argument), so installing a plugin today and installing it next month start the same code. The plugins themselves carry no `version`, which makes Claude Code use this repository's commit as the version: when I move a pin and push, you get it with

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

`bump.mjs` rewrites the SHA to the head of the server's default branch and prints a compare link. Read the diff before committing. The pins sit at release commits. With no argument `bump.mjs` moves every pin to its branch head, released or not, so name the plugins you mean to move. Two to be careful with: `noise-log`, whose branch has since gained a crowd-map layer that is built but switched off, and `noise-baseline`, whose branch gets a data refresh every week. If the tool list changed, `smoke.mjs` fails until `scripts/expected-tools.json` and the table above agree with it.

## How it is tested

CI runs on every push and once a week:

- `scripts/check.mjs` checks the marketplace structure, that entry and manifest names match, that every server is pinned, and that each pinned commit exists on GitHub. A pin that is behind its default branch is reported as a notice, not a failure.
- `scripts/validate.mjs` runs `claude plugin validate` on the marketplace and on each plugin. It accepts one warning, the missing `version`, because that is on purpose.
- `scripts/smoke.mjs` starts each server exactly as its `.mcp.json` says, on npm 10, 11 and 12, speaks MCP to it over stdio, and compares the tools it lists with the expected ones.

By hand, on Claude Code 2.1.358, with a throwaway `CLAUDE_CONFIG_DIR`: added the marketplace from GitHub, installed the first five plugins, and confirmed that `claude plugin details` lists each server and skill and that `claude mcp list` reports every server connected. Then ran each of those five in a real session with `--plugin-dir`. The exchanges under `receipts`, `blame`, `ferry`, `pedant` and `too-loud` are condensed from those sessions: the tool calls and tool output are verbatim apart from one shortened path, the model's prose is cut down.

The five newer plugins have had less. They pass the three scripts above, and with a throwaway `CLAUDE_CONFIG_DIR` they install from the marketplace, `claude plugin details` lists each server and skill, and `claude mcp list` reports each server connected. They have not been run in a model session, so `/use-by:review` and `/right-of-access:check` are untried as commands. Their examples are the servers' own output from direct tool calls and are labelled that way.

`before-consent` has had this: the three scripts, and a start from its pin on npm 10, 11 and 12 with an empty npm cache, a temporary home and an empty Playwright browser directory. It started in about 7 seconds each time and downloaded no browser. On npm 11 I then installed Chromium into that directory and ran `audit_page` on `https://example.com/` through the server, which worked. That was on macOS. CI starts the server on Linux and lists its tools, and never launches a browser. With a throwaway `CLAUDE_CONFIG_DIR` it installs from a local copy of the marketplace and `claude plugin details` lists the server. It has not been run in a model session.

Not tested: Windows, and anything other than Claude Code. The `.mcp.json` files call `npx` directly, which is the part most likely to need attention on Windows.

[CONTRIBUTING.md](CONTRIBUTING.md) says what a report or a change needs, [SECURITY.md](SECURITY.md) says how to report a vulnerability, and [CHANGELOG.md](CHANGELOG.md) says which pins moved.

## Remove

```sh
claude plugin uninstall receipts@achultman    # one plugin
claude plugin marketplace remove achultman    # the marketplace and everything installed from it
```

Uninstalling does not delete what the servers stored. The receipts ledger is at `~/.local/share/receipts/ledger.db`, the ferry schedule cache at `~/.cache/make-the-ferry`, the too-loud dose log at `~/.too-loud`, the use-by list at `~/.local/share/use-by`, the right-of-access requests at `~/.local/share/right-of-access`, and the permits-nearby cache at `~/.cache/permits-nearby`. `noise-log`, `noise-baseline` and `before-consent` store nothing; `before-consent` holds its reports in memory until the server exits. The Chromium you installed for it is Playwright's, under `~/Library/Caches/ms-playwright` on macOS or `~/.cache/ms-playwright` on Linux. npm keeps the built servers in its own cache under `~/.npm/_npx`.

## Related

- [mcp-pedant](https://github.com/ACHultman/mcp-pedant): the reviewer. It audits an MCP server and cites the spec for each finding.
- [mcp-stickler](https://github.com/ACHultman/mcp-stickler): the proxy. It sits between a client and a stdio server and enforces a policy.
- [careful-mcp-server](https://github.com/ACHultman/careful-mcp-server): the starter. It writes a TypeScript MCP server that passes the review.
- [claude-plugins](https://github.com/ACHultman/claude-plugins): the marketplace. It installs my MCP servers as Claude Code plugins.

## Licence

MIT. See [LICENSE](LICENSE). The servers are MIT as well, each in its own repository. One exception inside a server: the tracker list that `before-consent` bundles is CC BY-NC-SA 4.0.
