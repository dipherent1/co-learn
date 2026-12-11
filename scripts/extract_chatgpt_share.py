#!/usr/bin/env python3
"""Extract a ChatGPT share link into a simple JSON file.

Usage: extract_chatgpt_share.py <share-url> [-o out.json]

Output: {"source","url","title","messages":[{"role":"user|assistant","text":...}],
         "pairs":[{"prompt":...,"response":...}]}
Strategy (first that works wins):
  1. backend-api/share/<id> JSON (mapping + current_node)
  2. __NEXT_DATA__ embedded in the HTML
  3. Headless browser (Playwright) reading [data-message-author-role] from the DOM
Fails loudly if none work. No names/emails are collected (shares are anonymous).
"""
import argparse, datetime, html, json, re, sys, urllib.request

UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36"}


def get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8", "replace")


def share_id(url):
    m = re.search(r"/share/(?:e/)?([0-9a-f-]{20,})", url)
    if not m:
        sys.exit("Not a ChatGPT share URL (expected .../share/<id>)")
    return m.group(1)


def from_mapping(data):
    """Walk current_node back to the root: main thread only, no abandoned branches."""
    mapping, node = data["mapping"], data.get("current_node")
    chain = []
    while node:
        chain.append(mapping[node])
        node = mapping[node].get("parent")
    msgs = []
    for n in reversed(chain):
        m = n.get("message")
        if not m or m.get("metadata", {}).get("is_visually_hidden_from_conversation"):
            continue
        role = m["author"]["role"]
        if role not in ("user", "assistant"):
            continue
        content = m.get("content", {})
        if content.get("content_type") not in ("text", "multimodal_text"):
            continue
        text = "\n".join(p for p in content.get("parts", []) if isinstance(p, str)).strip()
        text = html.unescape(text)
        if text:
            msgs.append({"role": role, "text": text})
    return data.get("title") or "Untitled", msgs


def try_api(sid):
    return from_mapping(json.loads(get(f"https://chatgpt.com/backend-api/share/{sid}")))


def try_next_data(url):
    html = get(url)
    m = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', html, re.S)
    if not m:
        raise ValueError("no __NEXT_DATA__")
    d = json.loads(m.group(1))["props"]["pageProps"]["serverResponse"]["data"]
    return from_mapping(d)


def try_browser(url):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch()
        page = b.new_page(user_agent=UA["User-Agent"])
        page.goto(url, wait_until="networkidle", timeout=60000)
        page.wait_for_selector("[data-message-author-role]", timeout=30000)
        title = page.title()
        msgs = page.eval_on_selector_all(
            "[data-message-author-role]",
            "els => els.map(e => ({role: e.dataset.messageAuthorRole, text: e.innerText.trim()}))")
        b.close()
    return title, [m for m in msgs if m["role"] in ("user", "assistant") and m["text"]]


def pairs(msgs):
    out, i = [], 0
    while i < len(msgs):
        if msgs[i]["role"] == "user":
            nxt = msgs[i + 1] if i + 1 < len(msgs) and msgs[i + 1]["role"] == "assistant" else None
            out.append({"prompt": msgs[i]["text"], "response": nxt["text"] if nxt else ""})
            i += 2 if nxt else 1
        else:
            i += 1
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("url")
    ap.add_argument("-o", "--out")
    ap.add_argument("--branching-chat", action="store_true",
                    help="write the format Branching-chat's import dialog accepts")
    a = ap.parse_args()
    sid, errors, result = share_id(a.url), [], None
    for name, fn in (("api", lambda: try_api(sid)), ("next_data", lambda: try_next_data(a.url)),
                     ("browser", lambda: try_browser(a.url))):
        try:
            result = fn()
            if result[1]:
                print(f"extracted via {name}", file=sys.stderr)
                break
        except Exception as e:
            errors.append(f"{name}: {e}")
    if not result or not result[1]:
        sys.exit("All extraction strategies failed:\n  " + "\n  ".join(errors))
    title, msgs = result
    doc = {"source": "chatgpt-share", "url": a.url, "title": title, "messages": msgs, "pairs": pairs(msgs)}
    if a.branching_chat:
        now = datetime.datetime.now(datetime.timezone.utc).isoformat()
        doc = {"metadata": {"title": title, "user": {"name": "Shared chat", "email": ""},
                            "dates": {"created": now, "updated": now, "exported": now}},
               "messages": [{"role": "Prompt" if m["role"] == "user" else "Response", "say": m["text"]}
                            for m in msgs]}
    out = json.dumps(doc, indent=2, ensure_ascii=False)
    if a.out:
        open(a.out, "w", encoding="utf-8").write(out)
        print(f"wrote {a.out}: {len(pairs(msgs))} pairs", file=sys.stderr)
    else:
        print(out)


if __name__ == "__main__":
    main()
