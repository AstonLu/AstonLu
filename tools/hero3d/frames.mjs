// node frames.mjs render.html outdir query fps [t1,t2,...]
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync, mkdtempSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { tmpdir } from "node:os";
const [html, out, query, fps, only] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const prof = mkdtempSync(tmpdir() + "/prof-");
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${prof}`, "--use-angle=metal", "--allow-file-access-from-files"]);
const port = await new Promise(r => chrome.stderr.on("data", d => { const m = /ws:\/\/127\.0\.0\.1:(\d+)/.exec(d); if (m) r(m[1]); }));
const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const wait = {};
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.method === "Runtime.exceptionThrown") console.error(m.params.exceptionDetails.exception?.description); if (m.method === "Runtime.consoleAPICalled") console.error(...m.params.args.map(a => a.value ?? a.description)); wait[m.id]?.(m); };
const send = (method, params = {}) => new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const run = async expression => { const m = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (m.result.exceptionDetails) throw new Error(m.result.exceptionDetails.exception?.description); return m.result.result.value; };
await send("Runtime.enable");
await send("Page.navigate", { url: pathToFileURL(html).href + "?capture=1&" + query });
await new Promise(r => setTimeout(r, 1500));
await run("window.ready.then(()=>1)");
const times = only ? only.split(",").map(Number) : Array.from({ length: Math.round(12 * fps) }, (_, i) => i / fps);
let i = 0; const start = Date.now();
for (const s of times) {
  const url = await run(`(async()=>{await window.renderFrame(${s});return document.getElementById('c').toDataURL('image/png')})()`);
  writeFileSync(`${out}/f${String(i++).padStart(4, "0")}.png`, Buffer.from(url.split(",")[1], "base64"));
}
console.log(times.length, "frames", ((Date.now() - start) / 1000).toFixed(1) + "s");
chrome.kill(); process.exit(0);
