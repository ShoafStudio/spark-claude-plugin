---
name: study-creators
description: Study creators the user tracks in Spark and find what is breaking out. Use when they ask about competitors or model creators, what is trending in their niche, how a particular creator opens videos, or for examples of a topic or format.
---

1. Pick the route:
   - Everyone they track: `get_trends` for breakouts, or `list_tracked_creators` if trends are unavailable.
   - One creator: `get_creator_posts` with that handle and `sort: "outlier"`.
   - A topic or format: `search_videos` with a short keyword query.
2. Compare each video with that creator's own usual views, using the outlier score, not with other creators' totals.
3. Call `get_post` with the post id and the creator's `username` for the two or three most useful videos, to read a stored breakdown or transcript. Describe an opening line only when you have its text; don't guess from the title.
4. Explain the structure that makes the videos work and how the user could apply it to their own subject. Adapt the structure rather than copying wording.

Link every video: the original (`url`) and its page in Spark (`sparkUrl`). When the user wants to recreate one, go on with the make-a-video skill. Spark only returns creators and videos it has already stored, so if a creator is missing, tell the user to add them in Spark.
