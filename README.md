# SparkPosts

SparkPosts (Spark) is a creator-intelligence app for Instagram, TikTok and YouTube. This plugin connects Claude to your Spark account. You can go from a trending video to your own finished post without opening Spark, and Claude's advice comes from your real numbers and the creators you follow.

## Install

In Claude Code, type:

```
/plugin install sparkposts --marketplace ShoafStudio/spark-claude-plugin
```

Then type `/mcp`, choose Spark and sign in with your Spark account.

## Use it

With the plugin added, connect Spark under Connectors, and sign in with your Spark account. In the Claude desktop app, open Customize (or Plugins), then Connectors, and check that Spark is connected. In a chat, select +, then Connectors, and switch Spark on. You need an active Spark plan. Then ask, for example:

- "What is breaking out for the creators I follow? Show me the links."
- "I want to recreate the second one."
- "Here are my clips, in Downloads/kitchen. Edit them."
- "Make the hook bigger and cut the pause at the start."
- "Post it on my Instagram tomorrow at 6 pm."
- "Make me 5 versions of it."
- "Which of my posts beat my usual views last month, and what do they have in common?"
- "What should I film next?"
- "What's working for the creators I track, and how do they open their videos?"

The plugin includes five skills: making and posting a video, editing it, reviewing your posts, planning your next videos, and studying the creators you track.

## From a video you like to your own post

1. Ask for videos that work. Claude shows them with links.
2. Say which one you want to recreate. Spark breaks it down and plans your version. This costs credits, and Claude tells you the price first.
3. Film your clips and tell Claude where they are.
4. Claude edits them, looks at the result and gives you a finished MP4. Say what to change.
5. Tell Claude where and when to post it. It shows you the account, the caption and the time, and posts after you say yes.

Editing with Claude uses your Claude plan and costs no Spark credits. Versions of a video are extra: Claude tells you how many are possible and what they cost.

## What you need

- In Claude Code: Node 22 or later, and Google Chrome or Microsoft Edge. Spark's video engine runs in a separate browser without a window, with an empty profile, and closes when it is done. Your own browser and its sign-ins are not touched.
- To edit with other tools instead: those tools, for example ffmpeg. A transcriber on your computer, such as Whisper, gives Claude the words for captions.
- To post: turn on "Let assistants post" in Spark's Settings. It is off until you do, and Claude cannot turn it on. You connect each account once by signing in through a link. If posting is not open for your account yet, Claude saves the video for you.

In a normal Claude chat there is no access to the files on your computer. There, add your clips in Spark, press "Edit in Claude", tell Claude what to do, and export in Spark.

## Data

The plugin talks to www.sparkposts.ai and signs you in there. A finished video goes to Spark's file storage. Claude can read your own Spark data: your profile and connected accounts, posts and stats, scheduled posts, saved hooks, scripts, ideas and reports, and the creators you track.

Your clips stay on your computer. Spark keeps small pictures of them, and the words if Claude has them, so that Claude can edit; they go when you delete the project. A finished video is sent to Spark when posting is on and Claude exports it, or when you post a file of your own.

When you ask, Claude can also start videos, save edits, save hooks and ideas, and plan your calendar. It can have Spark write scripts, analyze videos, plan ideas and make versions, which cost Spark credits; Claude tells you the price first. It can publish and schedule posts and cancel scheduled ones, but only with "Let assistants post" on and your yes to each summary. To make it read-only, turn off "Let assistants save to Spark" too. It cannot delete anything that is published.

The plugin notes on your computer where the clips of a project are, in the folder .sparkposts in your home folder. Setup help is at https://www.sparkposts.ai/connect and the privacy policy is at https://www.sparkposts.ai/privacy.

## Support

Email admin@sparkposts.ai.
