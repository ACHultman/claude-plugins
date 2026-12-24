---
description: Check everything in the use-by list again, then report what has expired, what is broken and what is coming due, soonest first, with what happens if each lapses. Use when the user asks what is expiring, what needs renewing, or wants an expiry review.
argument-hint: "[days]"
---

Review what is expiring, using the use-by MCP tools.

Days to look ahead, if a number was given: $ARGUMENTS

If no number was given, use 60.

1. Call `check_items` with no arguments. It runs the checks over the network and records the results. If the list is empty, say so, say what kinds of thing can be tracked (domain, tls, eol, npm, actions, manual), and stop.
2. Call `whats_due` with `days` set to the number above.
3. Report what has expired or is broken first, then what is coming up, soonest first. For each item give the date, the id, and what happens if it lapses, as the tool states it. Say which dates were checked by a machine and which are dates the user typed in.
4. List every item that could not be verified, with the reason given. An item that could not be checked is not an item that is fine. Do not describe it as one.
5. Do not add, update or remove anything unless the user asks. Never put a key, token or password into a label or any other field: the server keeps the fact that something expires, not the thing itself.
