---
description: Settle the overdue predictions in the receipts ledger one at a time, then read out the calibration scorecard. Use when the user wants to settle up, review overdue predictions, or run the weekly reckoning.
argument-hint: "[tag]"
---

Run the reckoning on the receipts ledger, using the receipts MCP tools.

Tag filter, if one was given: $ARGUMENTS

If a tag was given, pass it as `tag` to every `list_predictions` and `scorecard` call below. Otherwise cover the whole ledger.

1. Call `list_predictions` with `status: "overdue"`. If nothing is overdue, say so, call it again with `status: "open"` to show what is still open and when it comes due, and go to step 4.
2. Take the overdue predictions one at a time, oldest first. Quote the claim and the probability exactly as logged. For `me`, ask what actually happened and wait for the answer. For `model`, check whatever you can verify yourself first, then confirm with the user.
3. `resolve` each one as `true`, `false`, or `void`, with a short note if the story is worth keeping. Judge the claim as written. If it really is ambiguous, void it; do not let it be reinterpreted into a win. If the outcome is not known yet, leave it open and move on. Never guess an outcome to clear the list.
4. Call `scorecard` and report the result plainly. If it says there is too little data to conclude anything, say that and stop. Do not fill the gap with interpretation or encouragement.
