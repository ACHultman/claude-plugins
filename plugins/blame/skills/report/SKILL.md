---
description: Take a suspicious URL, domain, IP address, email address, or pasted raw email headers, find who is responsible for it, and draft an abuse report addressed to them. Use when the user asks who to report something to, or wants an abuse report written.
argument-hint: "<url | domain | ip | email | raw headers>"
---

Work out who to report this to and draft the report, using the blame MCP tools.

What the user pasted: $ARGUMENTS

If that is empty, ask for a URL, domain, IP address, email address, or raw email headers, and stop.

Do not open, fetch, or search for the target yourself, with any tool. The blame tools read public registration data only, and that is the whole point.

1. If the input contains raw email headers (`Received:` lines), call `parse_email_headers` with the full block first. The target is the origin IP it reports, not the From address. Say how confident the tool was.
2. Call `who_to_blame` with the target exactly as pasted. Defanged input is fine. Tell the user who the contacts are, what each one can act on, and the confidence of each. Keep the caveats. If the tool refuses the target, relay its explanation and stop.
3. Check the evidence. `draft_abuse_report` needs an incident type, a summary of what the user observed, and at least one piece of evidence: URLs, timestamps with a timezone, headers, or log lines. Use only what the user has given you. If something is missing, ask for it once, in one message, and wait. Do not invent or infer any of it.
4. Call `draft_abuse_report`. Leave `send_to` on its default unless the user named a recipient. Pass headers through as evidence if you have them.
5. Show the draft in full, with the recipient address. Say that nothing has been sent, and that sending it is up to them.
