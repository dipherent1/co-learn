# co-learn: instructions for coding agents

This repo has one tool. Use it when the user pastes a `chatgpt.com/share/...` or `claude.ai/share/...` link, or says they want to learn from a friend's AI conversation.

## Run it

```
node .claude/skills/chat-distill/app/start.mjs "<the share link>"
```

Needs Node 18+. It starts a local server and opens the user's browser. Do not read the shared chat yourself or paste it into this conversation; the page does the reading.

Tell the user, briefly: questions appear in a few seconds, one click answers each, the **Map** and **Their chat** tabs show what they've explored and the original, and everything is saved.

If the user pasted chat text instead of a link, ask for the share link (the Share button in ChatGPT). Only `chatgpt.com/share` and `claude.ai/share` links are supported. For a Claude link the page asks the user to save the shared page from their browser (Ctrl+S, "Webpage, Complete") and drop the file in; claude.ai blocks programs from reading it, so do not try to fetch it or get around that. If the port is busy, run it with `PORT=8788`.

## Which AI answers

The app picks the first that works:

1. **Claude Code**, if `claude` runs in the terminal (uses the user's own login, no key).
2. **OpenRouter**, if `OPENROUTER_API_KEY` is set.
3. **Any OpenAI-compatible endpoint**: `CO_LEARN_BASE_URL`, `CO_LEARN_API_KEY`, `CO_LEARN_MODEL`. A local Ollama is detected automatically.

Force one with `CO_LEARN_PROVIDER=claude|openrouter|openai`. The page says which backend it is using, and what to set up if none is found.

## Rules

- Put keys in the environment or in `.claude/skills/chat-distill/app/.env` (gitignored; see `.env.example`). Never write a key into a tracked file.
- Do not edit `.claude/skills/chat-distill/app/data/`; it holds the user's saved progress.
- Do not run the app's server with extra tools or connectors enabled; it deliberately starts Claude with none, because shared chats are untrusted text.
