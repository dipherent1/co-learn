---
name: chat-distill
description: Help the user find what they didn't know to ask, using someone else's shared ChatGPT or Claude conversation. Given a chatgpt.com/share or claude.ai/share link, opens their browser with questions worth exploring (what the friend asked, their rabbit holes and surprises, and gaps nobody asked), answered by the user's own AI (Claude Code, OpenRouter, or any OpenAI-compatible endpoint).
---

# chat-distill

## When the user gives a share link (the normal case)

Run one command. It starts the local app if needed and opens the user's browser with the chat loading. The path is relative to **this skill's folder** (the directory that holds this SKILL.md; agents report it when they load the skill), so it works whether the skill lives in a project or is installed globally:

```
node "<this skill's folder>/app/start.mjs" "<share link>"
```

In this repo that folder is `.claude/skills/chat-distill`.

Then tell the user, briefly:
- Questions appear in a few seconds. One click answers each, and each answer offers where to go next.
- **Map** shows what they've explored; **Their chat** is the original, with branching from any answer.
- Everything is saved; pasting the same link again resumes.

If the user pasted conversation text instead of a link, ask for the chatgpt.com/share or claude.ai/share link (the Share button in ChatGPT). Only those link types are supported. For a Claude link, tell the user the page will ask them to save the shared page from their own browser (Ctrl+S, "Webpage, Complete") and drop the file in, because claude.ai blocks programs from reading it. Do not try to fetch it or work around the block. If start.mjs says the port is busy, retry with `PORT=8788`.

The page answers with Claude Code if it runs, otherwise OpenRouter (`OPENROUTER_API_KEY`) or any OpenAI-compatible endpoint (`CO_LEARN_BASE_URL`, `CO_LEARN_API_KEY`, `CO_LEARN_MODEL`; local Ollama is auto-detected). It tells the user which one, and what to set if none is found. Keys go in the environment or `app/.env`, never in tracked files.

Don't paste the friend's chat into this conversation yourself; the app does the reading.

## Writing a summary instead (when asked what the friend learned)

1. `python .claude/skills/chat-distill/scripts/extract_chatgpt_share.py <url> -o out.json`
   (browser fallback needs `pip install playwright && playwright install chromium`).
2. Read `pairs`. Produce a question map, not a transcript summary: the order of questions and why each followed,
   the key insight per answer (1–2 lines), corrections, rabbit holes, and questions the friend skipped.
3. Drop filler turns ("continue", "ok") and strip paths, usernames and account names.

If extraction fails, report the error — never invent content.
