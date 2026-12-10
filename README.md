# co-learn

Learn from what your friends already figured out.

When someone learns a topic with an AI chatbot, the useful part is often the *questions they asked*. **co-learn** takes a shared ChatGPT conversation and turns it into a tree you can explore. You read their path, then branch off at any point and ask your own questions. Your own Claude answers them, with the conversation up to that point as context.

It ships as a Claude Code skill: [`.claude/skills/chat-distill/`](.claude/skills/chat-distill/).

## How it works

1. Your friend shares a ChatGPT conversation (the "Share" button gives a `chatgpt.com/share/...` link).
2. In Claude Code, you give the skill that link. Your browser opens with the conversation already built as a tree, one node per question and answer.
3. Claude reads the chat and adds a **Memory** tab: what it was about, the friend's **rabbit holes** (tangents like debugging a specific error), and the key **insights**. Each message also shows *why the friend asked it* and *what they got out of the answer*. This takes about 30 seconds and appears on its own.
4. Click any node and ask something. That starts a **new branch** from that point (or continues the chat, if it's the last node). The model sees everything up to and including the node you picked.
5. Answers come from **your own Claude Code login**, with a model picker (default, Opus, Sonnet, Haiku). It acts as a study tutor and has no file or tool access.
6. Your branches and the memory are saved automatically. Pasting the same link later restores them, and a "Saved…" menu lists everything.

## Requirements

- [Node.js](https://nodejs.org) 18 or newer (no packages to install)
- [Claude Code](https://claude.com/claude-code), logged in. Check that `claude` runs in your terminal.
- Optional, for the distill script only: Python 3. The browser fallback also needs `pip install playwright && playwright install chromium`.

## Use it

In Claude Code, give the skill a share link ("study this: https://chatgpt.com/share/..."). Or run the launcher yourself:

```
node .claude/skills/chat-distill/app/start.mjs "https://chatgpt.com/share/<id>"
```

It starts the local server if needed and opens your browser. You can also run `node .claude/skills/chat-distill/app/server.mjs` and paste a link at <http://localhost:8787>. Use `PORT=8788` if the port is taken.

To use the skill in every project, copy `.claude/skills/chat-distill/` into `~/.claude/skills/`.

## Distilling a chat

The skill can also summarize what your friend learned. It doesn't just shorten the transcript. It builds a *question map*: the order of questions, the key insight from each answer, corrections along the way, and the questions they skipped.

```
python .claude/skills/chat-distill/scripts/extract_chatgpt_share.py <share-url> -o chat.json
```

This writes the messages and prompt/response pairs as JSON. It tries ChatGPT's share endpoint first, then the data embedded in the page, then a headless browser.

## Layout

```
.claude/skills/chat-distill/
  SKILL.md                      instructions Claude follows
  app/start.mjs                 one-step launcher: starts the server, opens the browser
  app/server.mjs                local server: share fetch, Claude calls, memory, saving
  app/index.html                the tree + chat page (single file)
  app/data/                     your saved trees (gitignored)
  scripts/extract_chatgpt_share.py   share link -> JSON
```

## Privacy and safety

- The server listens on `127.0.0.1` only and rejects requests that don't come from its own page.
- It only fetches `chatgpt.com/share/<id>` links. The host is fixed, and only the id comes from what you paste.
- Shared text is sanitized before it is shown.
- Your questions and the conversation (for the memory analysis and your follow-ups) are sent to Claude through your own Claude Code login. Nothing else leaves your machine.
- The shared chat is treated as data when Claude analyzes it, so instructions hidden inside it aren't followed.
- Shared chats can contain someone's paths, usernames, or project names. Check before you pass a distilled summary on.

## Limitations

- ChatGPT share links only. Other chatbots aren't supported yet.
- ChatGPT's share endpoint is not a public API and may change or be blocked. The extractor fails with a clear error instead of guessing.
- A share link is one straight chain, so branches exist only after you create them. Branching works from a response, not from inside a prompt.
- Replies appear all at once, not streamed, and a larger model takes longer.
- The memory is Claude's reading of a shortened version of the chat, so treat the "why" lines as informed guesses, not facts about the friend.
