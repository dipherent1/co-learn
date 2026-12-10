---
name: chat-distill
description: Study from someone else's shared ChatGPT conversation. The user gives a chatgpt.com/share link; this opens their browser with the chat as a tree they can branch from and ask follow-ups on (answered by their own Claude Code), plus a memory view of why the friend asked each question, the insights they got, and their rabbit holes.
---

# chat-distill

## When the user gives a share link (the normal case)

Run one command — it starts the local app if needed and opens the user's browser with the chat loading:

```
node .claude/skills/chat-distill/app/start.mjs "<share link>"
```

Then tell the user, briefly:
- The tree appears right away; the **Memory** tab fills in about 30 seconds later (Claude reads the chat for the friend's reasons, insights and rabbit holes).
- Click any node and ask a question to branch from it. Answers come from their own Claude Code; the model is chosen in the header.
- Branches and memory are saved in `app/data/`; pasting the same link restores them.

If the user pasted conversation text instead of a link, ask for the chatgpt.com/share link (the Share button in ChatGPT). Only that link type is supported. If start.mjs says the port is busy, retry with `PORT=8788`. If answers fail, check that `claude` runs in a terminal.

Don't paste the friend's chat into this conversation yourself; the app does the reading.

## Writing a summary instead (when asked what the friend learned)

1. `python .claude/skills/chat-distill/scripts/extract_chatgpt_share.py <url> -o out.json`
   (browser fallback needs `pip install playwright && playwright install chromium`).
2. Read `pairs`. Produce a question map, not a transcript summary: the order of questions and why each followed,
   the key insight per answer (1–2 lines), corrections, rabbit holes, and questions the friend skipped.
3. Drop filler turns ("continue", "ok") and strip paths, usernames and account names.

If extraction fails, report the error — never invent content.
