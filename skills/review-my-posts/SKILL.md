---
name: review-my-posts
description: Review how the user's own social posts are performing with Spark data. Use when they ask what worked, why a video did well or badly, how their Instagram, TikTok or YouTube is doing, or for a weekly or monthly content review.
---

1. Call `list_my_posts` with `sort: "outlier"` and `days` matching the period they asked about (30 if they gave none). If they have several connected accounts and didn't name one, use the default and say which account it is.
2. Judge posts by outlier score, which compares views with the user's own typical post: 2.0 means twice their usual. Raw views mislead across accounts of different sizes.
3. Call `get_post` for the top three and the weakest one or two to read any saved breakdown and transcript. If a post has none, work from its caption and stats and say so.
4. Name what the winners share and the weak posts lack: topic, opening line, format, length. Point to the specific posts. Treat a pattern seen in only one or two posts as a guess.
5. End with one thing to repeat and one thing to change.

Link each post you discuss. Check `account.dataUpdatedAt`: if the data is more than a week old, tell the user, because this connector reads what Spark has stored and can't refresh it.
