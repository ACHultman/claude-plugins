---
description: Go through the tracked personal-data access requests, say which are overdue and which are due in the next two weeks, and offer the follow-up letter for each overdue one. Use when the user asks about the status of their data requests or who has not answered.
---

Check the tracked requests, using the right-of-access MCP tools.

1. Call `list_requests`. If nothing is tracked, say so and stop. Do not offer to invent one.
2. Report, most urgent first, which requests are overdue and which are due in the next two weeks. For each give the organization, the law, the last day for a response, and the id. Repeat any "Unclear" notes exactly as the tool gives them.
3. For each overdue request, offer to draft the follow-up with `draft_follow_up`, and wait for a yes. Offer the draft for the regulator only where the tool's output says that step is open.
4. Do not call `save_request` or `update_request` unless the user asks for something to be recorded. Nothing is sent by these tools or by you. The user sends the letters.
5. Keep the tool's own closing line: this is legal information, not legal advice. Do not say whether a refusal was lawful or whether an exemption applies.
