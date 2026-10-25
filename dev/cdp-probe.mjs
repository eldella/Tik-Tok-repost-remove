// Drives headless Chrome over CDP in real time: opens a preview state, then at
// given delays reads DOM state and saves a screenshot.
//
// Usage: node dev/cdp-probe.mjs <state> [ms ...]
//   e.g. node dev/cdp-probe.mjs activating 900 2000 5000
// Screenshots go to $OUT (default: <os tmp>/repost-cdp). Prefer this over
// `chrome --screenshot --virtual-time-budget`: virtual time freezes CSS/WAAPI
// motion mid-way and produces false bugs (empty labels, wrong colors).
import { spawn } from "node:child_process";
import { writeFileSync, mkdtempSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const [state = "activating", ...times] = process.argv.slice(2);
const delays = times.length ? times.map(Number) : [500, 1500, 2500, 4000, 7000];
const OUT = process.env.OUT || join(tmpdir(), "repost-cdp");
mkdirSync(OUT, { recursive: true });
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const port = 9300 + Math.floor(Math.random() * 500);
const prof = mkdtempSync(join(OUT, "cdp-prof-"));
const chrome = spawn(CHROME, [
  "--headless=new", "--allow-file-access-from-files", "--hide-scrollbars",
  `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, "--window-size=380,620", "about:blank",
]);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let targets;
for (let i = 0; i < 50; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(200); }
}
const page = targets.find((t) => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0;
const pending = new Map();
const logs = [];
ws.addEventListener("message", (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  if (msg.method === "Runtime.consoleAPICalled") logs.push(msg.params.args.map((a) => a.value ?? a.description).join(" "));
  if (msg.method === "Runtime.exceptionThrown") logs.push("EXC " + JSON.stringify(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text));
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });

await send("Runtime.enable");
await send("Page.enable");
const url = `file:///D:/Claude%20code/google/reposts-cleaner-v4.3/dev/popup-preview-frame.html?state=${state}`;
await send("Page.navigate", { url });
const t0 = Date.now();

const probe = `(() => {
  const q = (s) => document.querySelector(s);
  const op = (el) => el ? getComputedStyle(el).opacity : null;
  const wrap = q('.wrap');
  return JSON.stringify({
    badge: q('#badgeTag')?.textContent, badgeCls: q('#badgeTag')?.className,
    startLabel: q('#startBtnLabel')?.textContent, startLabelOpacity: op(q('#startBtnLabel')),
    startDisabled: q('#startBtn')?.disabled,
    wrapCls: wrap?.className, wrapOpacity: op(wrap), wrapTransform: wrap && getComputedStyle(wrap).transform,
    overlay: !!q('#payOverlay') && !q('#payOverlay').hidden, overlayCls: q('#payOverlay')?.className,
    unlockHidden: q('#unlockCard')?.hidden ?? q('.unlock')?.hidden, donateHidden: q('#donateCard')?.hidden,
    msg: q('#activateMsg')?.textContent,
    anims: document.getAnimations().map(a => (a.effect?.target?.id || a.effect?.target?.className || '?') + ':' + a.playState).slice(0, 12)
  });
})()`;

for (const d of delays) {
  await sleep(Math.max(0, d - (Date.now() - t0)));
  const r = await send("Runtime.evaluate", { expression: probe, returnByValue: true });
  console.log(`t=${Date.now() - t0}ms`, r.result?.result?.value);
  const shot = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(OUT, `cdp-${state}-${d}.png`), Buffer.from(shot.result.data, "base64"));
}
console.log("LOGS:", logs.slice(0, 20));
ws.close();
chrome.kill();
process.exit(0);
