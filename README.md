# co-learn
Know the things you didnt know you didnt know 
Learn from what your friends already figured out.

When someone learns a topic with an AI chatbot, the most useful part is often the *questions* they ended up asking. You can't ask about something you've never heard of. **co-learn** takes a friend's shared ChatGPT conversation and turns it into questions worth exploring, then opens each one for you.

The app is in [`app/`](app/). It ships with a Claude Code skill ([`.claude/skills/co-learn/`](.claude/skills/co-learn/)), and `AGENTS.md` and a Cursor rule point other agents at the same app.

## How it works

1. Your friend shares a ChatGPT conversation (the "Share" button gives a `chatgpt.com/share/...` link). Claude shares (`claude.ai/share/...`) work too, with one extra step (see below).
2. In Claude Code, you give the skill that link. Your browser opens, and within seconds questions start to appear:
   - what your friend **asked**
   - **rabbit holes** they went down
   - things that were **not what they expected**
   - things **neither of you has asked** (suggested by Claude, and labelled that way)
3. Click a question. The answer streams in, and ends with **where it leads** next, so there is never a blank box to start from.
4. Each question can show how your friend got there: why they asked, what they came away with, and the original exchange.
5. **Map** shows the tree of what you've explored and what is still waiting. **Their chat** is the original conversation, and you can branch from any answer in it.

Tell it how well you know the topic (new, basics, used it before) to change how answers are explained. Mark questions "I already know this" to put them away. Everything is saved, so you can pick up where you left off.

Answers come from **your own Claude Code login** by default, with a model picker and no API key. It also works with your Codex login, OpenRouter and any OpenAI-compatible endpoint (see below).

## Requirements

- [Node.js](https://nodejs.org) 18 or newer (no packages to install)
- An AI backend, any one of: [Claude Code](https://claude.com/claude-code) logged in (check that `claude` runs in your terminal), an OpenRouter key, or an OpenAI-compatible endpoint such as Ollama. See "Other agents and models".
- An internet connection in the browser (the page loads its Markdown renderer from a CDN).
- Optional, for the distill script only: Python 3. The browser fallback also needs `pip install playwright && playwright install chromium`.

## Use it

In Claude Code, give the skill a share link ("study this: https://chatgpt.com/share/..."). Or run the launcher yourself:

```
node app/start.mjs "https://chatgpt.com/share/<id>"
```

It starts the local server if needed and opens your browser. You can also run `node app/server.mjs` and paste a link at <http://localhost:8787>. Use `PORT=8788` if the port is taken.

The skill is just a pointer to `app/`, so run it from a clone of this repo.

## Other agents and models

**Any coding agent can run it.** It's one Node command, so Cursor, OpenCode, Codex, Copilot, Gemini CLI and the rest only need to know when to use it:

- [`AGENTS.md`](AGENTS.md) is the cross-agent convention. OpenCode, Codex and Copilot read it.
- [`.cursor/rules/co-learn.mdc`](.cursor/rules/co-learn.mdc) is the rule Cursor picks up.
- **OpenCode** also finds the skill itself: per its docs it reads `.claude/skills/` (and `~/.claude/skills/`) in addition to its own `.opencode/skills/`, so the skill is offered to the model with no setup. If OpenCode asks permission to load it, allow it.
- You can also run the command in a plain terminal, with no agent at all.

The agent launches the page, and it can say who it is (`node app/start.mjs --host opencode "<link>"`; `claude` is detected on its own). Then the answers and the model box use that agent's own models. Without `--host`, the first backend below that works answers.

**Any model can answer.** The app uses the first backend that works, or the one you force:

| Backend | How to enable |
|---|---|
| Claude Code | Install it and sign in. Used automatically when `claude` runs. No key. |
| OpenCode | Install it and connect a model. The model box lists `opencode models`, and the default is your OpenCode default. Runs with no shell, edits or web access. |
| Codex | Install the Codex CLI and run `codex login`. Used with `--host codex`, when `claude` isn't available, or with `CO_LEARN_PROVIDER=codex`. No key. Runs read-only with nothing saved; answers arrive all at once, not word by word. |
| OpenRouter | Set `OPENROUTER_API_KEY`. Pick any of its models in the box at the top right (default `openrouter/auto`). |
| OpenAI-compatible (OpenAI, Ollama, LM Studio, Groq…) | Set `CO_LEARN_BASE_URL`, plus `CO_LEARN_API_KEY` if it needs one. A running local Ollama is detected with no setup. |

Put settings in your environment or in `app/.env` (gitignored; copy `.env.example`). `CO_LEARN_PROVIDER=claude|codex|opencode|openrouter|openai` forces a choice, and `CO_LEARN_MODEL` sets the default model. The start page tells you which backend is in use, or what to set up if there is none.

## Writing a summary instead

The skill can also write up what your friend learned. It builds a question map in text: the order of questions, the key insight from each answer, corrections along the way, and the questions they skipped.

```
python scripts/extract_chatgpt_share.py <share-url> -o chat.json
```

This writes the messages and prompt/response pairs as JSON.

## Layout

```
app/
  start.mjs                     one-step launcher: starts the server, opens the browser
  server.mjs                    local server: share fetch, questions, answers, saving, backends
  .env.example                  settings for OpenRouter / other endpoints
  index.html                    the study page (single file)
  data/                         your saved topics (gitignored)
scripts/extract_chatgpt_share.py   share link -> JSON
.claude/skills/co-learn/SKILL.md     tells Claude Code how to launch the app
AGENTS.md, .cursor/rules/           the same for other agents
```

## Privacy and safety

- The server listens on `127.0.0.1` only and rejects requests that don't come from its own page.
- It only fetches `chatgpt.com/share/<id>` links. Claude pages are never fetched by the app: you save the page yourself and it is read in your browser, as inert HTML. The host is fixed, and only the id comes from what you paste.
- A shared chat is untrusted text. Claude is started with **no tools and no connectors**, and the server stops the run if any are present. The chat is passed as data, and everything shown in the page is sanitized.
- The conversation and your questions go to whichever backend answers: Claude through your own Claude Code login (the session is not saved to your history), or the provider behind your OpenRouter or endpoint key. The start page names it. Keys stay in your environment or the gitignored `.env`, never in the page.
- Shared chats can contain someone's paths, usernames, or project names. Check before you pass anything on.

## Limitations

- ChatGPT and Claude share links only. Other chatbots aren't supported yet.
- Claude shares need a manual step, because claude.ai blocks other programs from reading share pages: open the link, save the page (Ctrl+S, "Webpage, Complete"), and drop the `.html` file onto the start page. The page walks you through it.
- ChatGPT's share endpoint is not a public API and may change or be blocked.
- The questions, and the notes on why your friend asked them, are a model's reading of a shortened version of the chat. Treat them as informed guesses. Small models write noticeably weaker questions, and may not follow the output format.
- Only the Claude Code backend and the fake-server tests have been run here. The OpenCode backend was run for real with a free OpenCode model, including a check that a prompt asking for a shell command or an outside file gets neither. The Codex backend was tested only against a stand-in `codex` and the real CLI while signed out (it gives the "run codex login" message); it has not answered a real question. OpenRouter and Ollama chat answers have not been tried with a real key or model. OpenCode's discovery of the skill was checked with `opencode debug skill`, and the Cursor rule follows Cursor's documentation; neither agent has been run through a full session here.
- One conversation per topic for now. Combining several friends' chats isn't built.
- Branching works from an answer, not from inside a prompt.
