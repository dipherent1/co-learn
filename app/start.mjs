// One-step launcher: node start.mjs [--host claude|codex|opencode] <chatgpt-or-claude-share-url>
// --host says which agent is running this, so the page answers with that agent's own models.
// Starts the local server if it isn't running, then opens the browser with the chat loading.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const PORT = Number(process.env.PORT) || 8787;
const base = `http://localhost:${PORT}`;
const argv = process.argv.slice(2);
const hi = argv.indexOf("--host");
const given = hi >= 0 ? (argv.splice(hi, 2)[1] || "").toLowerCase() : "";
const host = given || (process.env.CLAUDECODE ? "claude" : "");   // Claude Code marks its child processes
const link = argv[0];
if (link && !/^https:\/\/(www\.)?(chatgpt\.com|claude\.ai)\/share\//i.test(link)) {
  console.error("Expected a https://chatgpt.com/share/<id> or https://claude.ai/share/<id> link");
  process.exit(1);
}

const up = () => fetch(`${base}/api/saved`).then((r) => r.ok).catch(() => false);

if (!(await up())) {
  spawn(process.execPath, [fileURLToPath(new URL("./server.mjs", import.meta.url))], {
    detached: true, stdio: "ignore", windowsHide: true, env: { ...process.env, PORT: String(PORT) },
  }).unref();
  for (let i = 0; i < 30 && !(await up()); i++) await new Promise((r) => setTimeout(r, 200));
  if (!(await up())) { console.error(`Server didn't start on port ${PORT} (is the port in use?)`); process.exit(1); }
}

// Tell the (possibly already running) server which agent this is. An empty host goes back to auto-detect.
await fetch(`${base}/api/host`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ host }) }).catch(() => {});

const target = link ? `${base}/?url=${encodeURIComponent(link)}` : base;
const [cmd, args] = process.platform === "win32" ? ["cmd", ["/c", "start", "", target.replace(/&/g, "^&")]]
  : process.platform === "darwin" ? ["open", [target]] : ["xdg-open", [target]];
spawn(cmd, args, { detached: true, stdio: "ignore" }).unref();
console.log(`Opened ${target}`);
