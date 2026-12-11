# co-learn
Know the things you didnt know you didnt know 
Learn from what your friends already figured out.

When someone learns a topic with an AI chatbot, the most useful part is often the *questions* they ended up asking. You can't ask about something you've never heard of. **co-learn** takes a friend's shared ChatGPT conversation and turns it into questions worth exploring, then opens each one for you.

It ships as a Claude Code skill: [`.claude/skills/chat-distill/`](.claude/skills/chat-distill/).

## How it works

1. Your friend shares a ChatGPT conversation (the "Share" button gives a `chatgpt.com/share/...` link).
2. In Claude Code, you give the skill that link. Your browser opens, and within seconds questions start to appear:
   - what your friend **asked**
   - **rabbit holes** they went down
   - things that were **not what they expected**
   - things **neither of you has asked** (suggested by Claude, and labelled that way)
3. Click a question. The answer streams in, and ends with **where it leads** next, so there is never a blank box to start from.
4. Each question can show how your friend got there: why they asked, what they came away with, and the original exchange.
5. **Map** shows the tree of what you've explored and what is still waiting. **Their chat** is the original conversation, and you can branch from any answer in it.

Tell it how well you know the topic (new, basics, used it before) to change how answers are explained. Mark questions "I already know this" to put them away. Everything is saved, so you can pick up where you left off.

Answers come from **your own Claude Code login**, with a model picker. No API key is needed.

## Requirements

- [Node.js](https://nodejs.org) 18 or newer (no packages to install)
- [Claude Code](https://claude.com/claude-code), logged in. Check that `claude` runs in your terminal.
- An internet connection in the browser (the page loads its Markdown renderer from a CDN).
- Optional, for the distill script only: Python 3. The browser fallback also needs `pip install playwright && playwright install chromium`.

## Use it

In Claude Code, give the skill a share link ("study this: https://chatgpt.com/share/..."). Or run the launcher yourself:

```
node .claude/skills/chat-distill/app/start.mjs "https://chatgpt.com/share/<id>"
```

It starts the local server if needed and opens your browser. You can also run `node .claude/skills/chat-distill/app/server.mjs` and paste a link at <http://localhost:8787>. Use `PORT=8788` if the port is taken.

To use the skill in every project, copy `.claude/skills/chat-distill/` into `~/.claude/skills/`.

## Writing a summary instead

The skill can also write up what your friend learned. It builds a question map in text: the order of questions, the key insight from each answer, corrections along the way, and the questions they skipped.

```
python .claude/skills/chat-distill/scripts/extract_chatgpt_share.py <share-url> -o chat.json
```

This writes the messages and prompt/response pairs as JSON.

## Layout

```
.claude/skills/chat-distill/
  SKILL.md                      instructions Claude follows
  app/start.mjs                 one-step launcher: starts the server, opens the browser
  app/server.mjs                local server: share fetch, questions, answers, saving
  app/index.html                the study page (single file)
  app/data/                     your saved topics (gitignored)
  scripts/extract_chatgpt_share.py   share link -> JSON
```

## Privacy and safety

- The server listens on `127.0.0.1` only and rejects requests that don't come from its own page.
- It only fetches `chatgpt.com/share/<id>` links. The host is fixed, and only the id comes from what you paste.
- A shared chat is untrusted text. Claude is started with **no tools and no connectors**, and the server stops the run if any are present. The chat is passed as data, and everything shown in the page is sanitized.
- The conversation and your questions are sent to Claude through your own Claude Code login. The session is not saved to your Claude Code history.
- Shared chats can contain someone's paths, usernames, or project names. Check before you pass anything on.

## Limitations

- ChatGPT share links only. Other chatbots aren't supported yet.
- ChatGPT's share endpoint is not a public API and may change or be blocked.
- The questions, and the notes on why your friend asked them, are Claude's reading of a shortened version of the chat. Treat them as informed guesses.
- One conversation per topic for now. Combining several friends' chats isn't built.
- Branching works from an answer, not from inside a prompt.
