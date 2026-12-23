---
name: make-a-video
description: Start a new video in Spark from one that did far better than usual. Finds or takes the reference, gives three ideas with a shot list, and prepares the post. Use when the user wants to make a video like another one, pastes a link to copy the style of, asks what to film for it, or wants a finished video ready to post.
---

**Find.** If the user pasted a link, use it. Otherwise look for a video that beat its creator's usual views by a lot: `search_videos`, `get_trends`, `get_creator_posts`, and `suggest_creators` for people they do not follow yet. Offer up to three, each with its link and how far above usual it was, and let them choose.

**Start.** `start_video` with that video. If the same one is already in `list_videos_in_progress`, go on with that project.

**Ideas.** Only when they have nothing filmed yet. Read `get_video_project`, `get_account` and their best posts (`list_my_posts` with `sort: "outlier"`), then write three ideas yourself and save them with `save_film_ideas`. Each keeps what made the reference work and is about the user's own subject. For every shot say what to film, what to say if anything, and for how long. Something one person can film with a phone today. When they pick one, call `choose_film_idea`.

**Film.** Give the link. In Spark they add their clips and press "Edit in Claude". Clips stay on their device; you get small pictures of them.

**Edit.** Use the edit-my-video skill.

**Post.** When they like the video, write a caption in their voice and call `prepare_post`. It fills in the Post step and posts nothing: they check it and press Post in Spark. Look at `list_scheduled_posts` before you suggest a time. Leave trial reels off unless they ask for one.
