// Retakes the card screenshots:  node tools/shots.mjs && python3 tools/resize.py
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
const jobs = JSON.parse(readFileSync(new URL("shots.json", import.meta.url)));
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
mkdirSync("pages", { recursive: true });
const prof = mkdtempSync(tmpdir() + "/prof-");
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${prof}`, "--hide-scrollbars", "--use-angle=metal", "--window-size=1200,600"]);
const port = await new Promise(r => chrome.stderr.on("data", d => { const m = /ws:\/\/127\.0\.0\.1:(\d+)/.exec(d); if (m) r(m[1]); }));
const sleep = ms => new Promise(r => setTimeout(r, ms));
for (const j of jobs) {
  const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const wait = {};
  ws.onmessage = e => { const m = JSON.parse(e.data); wait[m.id]?.(m.result); };
  const send = (method, params = {}) => new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 600, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: j.url }); await sleep(j.wait ?? 7000);
  if (j.js) { await send("Runtime.evaluate", { expression: j.js, awaitPromise: true }); await sleep(j.after ?? 3000); }
  const s = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(j.out, Buffer.from(s.data, "base64"));
  await fetch(`http://127.0.0.1:${port}/json/close/${t.id}`); console.log(j.out);
}
chrome.kill();
