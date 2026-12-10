---
name: chat-distill
description: Study from someone else's shared ChatGPT conversation. Given a chatgpt.com/share link, opens a tree view of the chat where the user can branch from any node and ask follow-up questions, answered by the user's own Claude Code. Also can distill the chat into a question map.
---

# chat-distill

## Study view (default when the user gives a share link)

1. Start the local app (keep it running; needs only Node):
   `node .claude/skills/chat-distill/app/server.mjs`  → http://localhost:8787
2. Tell the user to open it and paste the share link. The page shows the chat as a tree;
   clicking a node and asking a question branches from it (or continues, if it's the last node).
3. Answers come from `claude -p` on the user's own login. The user picks the model in the header.
   The model gets the conversation up to the selected node as context and acts as a study tutor.
4. Trees (including the user's branches) are saved in `app/data/` and restored when the same link is pasted again.

Port busy? `PORT=8788 node ...`. If answers fail, check that `claude` runs in a terminal.

## Distill (when asked to summarize what the friend learned)

1. `python .claude/skills/chat-distill/scripts/extract_chatgpt_share.py <url> -o out.json`
   (browser fallback needs `pip install playwright && playwright install chromium`).
2. Read `pairs`. Don't summarize the transcript — produce a question map:
   the order of questions and why each followed, the key insight per answer (1–2 lines),
   corrections/misconceptions, and questions the friend skipped.
3. Drop filler turns ("continue", "ok") and strip paths, usernames and account names.

If extraction fails, report the error — never invent content.
