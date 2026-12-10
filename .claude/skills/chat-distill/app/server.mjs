// Dependency-free local server for the branching study view.
//   - serves index.html
//   - /api/share   fetches a ChatGPT share link (browsers can't: CORS)
//   - /api/ask     answers via the user's own Claude Code (`claude -p`), model selectable
//   - /api/saved   saves/restores branched trees under ./data
// Run: node server.mjs   -> http://localhost:8787
import http from "node:http";
import { spawn } from "node:child_process";
import { readFile, writeFile, readdir, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";

const PORT = Number(process.env.PORT) || 8787;
const DATA = new URL("./data/", import.meta.url);
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36";
const MAX_BODY = 20 * 1024 * 1024;
const fail = (status, message) => Object.assign(new Error(message), { status });

const TUTOR = `You are a patient study tutor. The student is learning a topic by reading a conversation another learner had with an AI, and is now asking their own follow-up question from some point in that conversation. Use the conversation as context, answer the new question directly and accurately, keep it as short as the question allows, and use examples. Do not use tools or touch files. If the question reveals a likely misunderstanding, say so gently.`;

/* ---------- ChatGPT share link -> messages ---------- */
function extract(data) {
  const { mapping } = data;
  const chain = [];
  for (let n = data.current_node; n && mapping[n]; n = mapping[n].parent) chain.push(mapping[n]);
  const messages = [];
  for (const n of chain.reverse()) {
    const m = n.message;
    if (!m || m.metadata?.is_visually_hidden_from_conversation) continue;
    const role = m.author?.role;
    if (role !== "user" && role !== "assistant") continue;
    const c = m.content || {};
    if (c.content_type !== "text" && c.content_type !== "multimodal_text") continue;
    const text = (c.parts || []).filter((p) => typeof p === "string").join("\n").trim();
    if (text) messages.push({ role, text });
  }
  return { title: data.title || "Untitled", messages };
}

async function share(urlParam) {
  // Only the id is taken from the user's URL; the upstream host is fixed (no SSRF).
  const id = (urlParam || "").match(/chatgpt\.com\/share\/(?:e\/)?([0-9a-f-]{20,})/i)?.[1];
  if (!id) throw fail(400, "Not a chatgpt.com/share/<id> link");
  const r = await fetch(`https://chatgpt.com/backend-api/share/${id}`, { headers: { "user-agent": UA } });
  if (!r.ok) throw fail(502, `ChatGPT returned ${r.status} for that link`);
  const out = extract(await r.json());
  if (!out.messages.length) throw fail(502, "No messages found in that conversation");
  return { id, ...out };
}

/* ---------- ask the user's Claude Code ---------- */
function ask({ history, prompt, model }) {
  if (model && !/^[A-Za-z0-9._\-\[\]]{1,60}$/.test(model)) throw fail(400, "Bad model name");
  if (typeof prompt !== "string" || !prompt.trim()) throw fail(400, "Empty question");
  const transcript = (history || []).map((m) => `${m.role === "user" ? "USER" : "ASSISTANT ANSWER"}:\n${m.text}`).join("\n\n---\n\n");
  const input = `${transcript ? `Conversation so far:\n\n${transcript}\n\n=====\n\n` : ""}Student's new question:\n${prompt}`;
  const args = ["-p", "--output-format", "json", "--tools", "", "--no-session-persistence", "--system-prompt", TUTOR];
  if (model && model !== "default") args.push("--model", model);

  return new Promise((resolve, reject) => {
    // shell:true is needed for the npm .cmd shim on Windows; every arg is fixed or validated above,
    // and the user's text goes through stdin, never the command line.
    const p = spawn("claude", args, { shell: true, cwd: tmpdir(), windowsHide: true });
    let out = "", err = "";
    const timer = setTimeout(() => { p.kill(); reject(fail(504, "Claude took too long (5 min)")); }, 300000);
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    p.on("error", (e) => { clearTimeout(timer); reject(fail(500, "Could not start `claude`: " + e.message)); });
    p.on("close", (code) => {
      clearTimeout(timer);
      try {
        const j = JSON.parse(out);
        if (j.is_error || typeof j.result !== "string") throw new Error(j.result || "Claude returned an error");
        resolve({ text: j.result });
      } catch (e) { reject(fail(502, (err.trim() || e.message || `claude exited ${code}`).slice(0, 500))); }
    });
    p.stdin.end(input);
  });
}

/* ---------- saved trees ---------- */
const ID = /^[0-9a-f-]{20,}$/i;
const fileFor = (id) => { if (!ID.test(id)) throw fail(400, "Bad id"); return new URL(`${id}.json`, DATA); };

async function readBody(req) {
  let size = 0; const chunks = [];
  for await (const c of req) { size += c.length; if (size > MAX_BODY) throw fail(413, "Too large"); chunks.push(c); }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"); } catch { throw fail(400, "Bad JSON"); }
}

/* ---------- http ---------- */
const ORIGIN_OK = new Set([`http://localhost:${PORT}`, `http://127.0.0.1:${PORT}`]);

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const send = (status, body, type = "application/json") => { res.writeHead(status, { "content-type": type }); res.end(type === "application/json" ? JSON.stringify(body) : body); };
  try {
    // Other websites must not be able to drive this local server (CSRF / DNS rebinding).
    if (!ORIGIN_OK.has(`http://${req.headers.host}`)) throw fail(403, "Bad host");
    if (req.headers.origin && !ORIGIN_OK.has(req.headers.origin)) throw fail(403, "Bad origin");

    if (url.pathname === "/") return send(200, await readFile(new URL("./index.html", import.meta.url)), "text/html; charset=utf-8");
    if (url.pathname === "/api/share") return send(200, await share(url.searchParams.get("url")));
    if (url.pathname === "/api/ask" && req.method === "POST") return send(200, await ask(await readBody(req)));

    if (url.pathname === "/api/saved" && req.method === "GET") {
      await mkdir(DATA, { recursive: true });
      const list = [];
      for (const f of await readdir(DATA)) {
        if (!f.endsWith(".json")) continue;
        try { const d = JSON.parse(await readFile(new URL(f, DATA), "utf8")); list.push({ id: d.id, title: d.title, url: d.url, updated: d.updated, nodes: Object.keys(d.nodes || {}).length }); } catch {}
      }
      return send(200, list.sort((a, b) => (b.updated || "").localeCompare(a.updated || "")));
    }
    const m = url.pathname.match(/^\/api\/saved\/([^/]+)$/);
    if (m && req.method === "GET") {
      try { return send(200, JSON.parse(await readFile(fileFor(m[1]), "utf8"))); } catch (e) { if (e.status) throw e; throw fail(404, "Not saved"); }
    }
    if (m && req.method === "PUT") {
      const b = await readBody(req);
      if (!b.nodes || !b.rootId) throw fail(400, "Not a tree");
      await mkdir(DATA, { recursive: true });
      await writeFile(fileFor(m[1]), JSON.stringify({ ...b, id: m[1], updated: new Date().toISOString() }));
      return send(200, { ok: true });
    }
    send(404, { error: "not found" });
  } catch (e) { send(e.status || 500, { error: e.message }); }
}).listen(PORT, "127.0.0.1", () => console.log(`http://localhost:${PORT}`));
