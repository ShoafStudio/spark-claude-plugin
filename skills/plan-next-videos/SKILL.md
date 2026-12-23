---
name: plan-next-videos
description: Plan what the user should film or post next, and write hooks or scripts in their voice, from their Spark data. Use when they ask for video ideas, what to post next, a content plan, or hooks and scripts based on what already works for them.
---

1. Gather, in parallel where possible: `get_account` (niche, goals, voice profile), `list_my_posts` with `sort: "outlier"`, `list_ideas`, `list_hooks`, and `get_trends`.
2. Start from ideas the user already saved. Add new ones only where a proven post or a current trend supports them.
3. Recommend three videos unless they asked for another number. For each give the idea, an opening line, the format, and the evidence: the post of theirs or the trend it rests on.
4. Write in the user's voice. Use the voice profile if there is one; otherwise read a few of their scripts with `list_scripts` and `get_script`, or their captions.
5. Check `list_calendar` before suggesting dates, so you don't double-book a day.

Some of these tools need Spark's Pro plan. If one is refused, carry on with the rest and mention what was unavailable once. When the user wants to keep something, save it with `save_hook`, `save_idea` or `add_calendar_item`. Save only what they approved. If saving is turned off or those tools are missing, say so and leave the text for them to copy.

Write scripts yourself by default. `write_script` has Spark write one and spends the user's Spark credits, so use it only when they ask for that, and say the price in the tool's description first.
