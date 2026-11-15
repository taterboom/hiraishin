// Real-browser smoke test: loads the unpacked extension into Chrome for Testing,
// drives it over the DevTools protocol and checks core flows end to end.
// Keep browser-only integration and safety checks here; pure logic belongs in tests/.
// Colours, pixel sizes, icon alignment and hint timing are reviewed visually.
//
//   npm run smoke                          # headless: no window, never takes the desktop's focus
//   HEADFUL=1 npm run smoke                # a visible window, to watch or debug the run
//   CHROME=/path/to/Chromium npm run smoke
//
// Branded Google Chrome ignores --load-extension since v137, so a Chrome for Testing or
// Chromium binary is required (Playwright / Puppeteer caches are searched by default).
import { createHash } from 'node:crypto';
import http from 'node:http';
import { readFile, mkdtemp, cp, rm, writeFile, readdir, realpath } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const WWW_DIR = fileURLToPath(new URL('./smoke/', import.meta.url));
const PORT = 9333;
const CDP = `http://127.0.0.1:${PORT}`;
const WWW = 'http://127.0.0.1:8766';
const results = [];
let overlayInputTrace = null;
const pass = (name) => { results.push(['PASS', name]); console.log('PASS', name); };
const fail = (name, detail) => { results.push(['FAIL', name, detail]); console.log('FAIL', name, '—', detail); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const roots = [path.join(os.homedir(), 'Library/Caches/ms-playwright'), path.join(os.homedir(), '.cache/ms-playwright'), path.join(os.homedir(), '.cache/puppeteer/chrome')];
  const found = [];
  async function walk(dir, depth) {
    if (depth > 6) return;
    let entries;
    try { entries = await readdir(dir, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isFile() && ['Google Chrome for Testing', 'Chromium'].includes(entry.name) && full.includes('/MacOS/')) found.push(full);
      else if (entry.isFile() && entry.name === 'chrome' && /chrome-linux/.test(full)) found.push(full);
      else if (entry.isDirectory()) await walk(full, depth + 1);
    }
  }
  for (const dir of roots) await walk(dir, 0);
  found.sort();
  if (!found.length) throw new Error('No Chrome for Testing / Chromium found. Set CHROME=/path/to/binary.');
  return found[found.length - 1];
}

// Smoke build: the shipped manifest as is. Site access is granted at install, so the wheel, page
// shortcuts and adapters must work here without anything granted by hand: this is a fresh install.
// Chrome derives the unpacked extension id from the canonical path (macOS /var → /private/var).
import { buildAll, OUT_DIR } from './build.mjs';
await buildAll();
const EXT_DIR = await realpath(await mkdtemp(path.join(os.tmpdir(), 'hiraishin-smoke-')));
await cp(OUT_DIR, EXT_DIR, { recursive: true });
// The harness drives the controller through the worker, which stays alive for the whole run.
// Routing through a page instead is unreliable: this popup lives in a background tab (a real one
// closes on blur), and a backgrounded renderer stops evaluating, which looks like a hang.
await writeFile(path.join(EXT_DIR, 'src/background.js'), await readFile(path.join(EXT_DIR, 'src/background.js'), 'utf8') +
  `\nglobalThis.__hiraishinTest = message => controller.handleMessage(message, { id: chrome.runtime.id, url: chrome.runtime.getURL('popup.html') })\n` +
  `  .then(result => ({ ok: true, ...(result ?? {}) }), error => ({ ok: false, error: error.message || '操作失败，请重试。' }));\n` +
  // Counts embedded-frame relays: a pointer moving with no key held must open none.
  `globalThis.__relayConnects = 0;\nglobalThis.__relayEvents = [];\nchrome.runtime.onConnect.addListener(port => {\n`
  + `  if (port.name !== 'hiraishin-relay') return;\n  globalThis.__relayConnects++;\n`
  + `  const source = { tabId: port.sender?.tab?.id, frameId: port.sender?.frameId, documentId: port.sender?.documentId };\n`
  + `  const record = kind => globalThis.__relayEvents.push({ at: Date.now(), kind, ...source });\n`
  + `  record('connect');\n  port.onMessage.addListener(message => record(message.kind));\n  port.onDisconnect.addListener(() => record('disconnect'));\n});\n`);
// The assertions read the Chinese copy, and Chrome for Testing's UI language depends on the
// machine. Make Chinese the default preference in this copy only; a test that saves an explicit
// locale still switches, and one that saves settings without a locale gets Chinese back.
const settingsFile = path.join(EXT_DIR, 'src/settings.js');
const settingsSource = await readFile(settingsFile, 'utf8');
if (!settingsSource.includes("locale: 'auto',")) throw new Error('smoke: default locale marker not found in settings.js');
await writeFile(settingsFile, settingsSource.replace("locale: 'auto',", "locale: 'zh',"));
const PROFILE = await realpath(await mkdtemp(path.join(os.tmpdir(), 'hiraishin-profile-')));

const server = http.createServer(async (req, res) => {
  try {
    const file = path.join(WWW_DIR, new URL(req.url, 'http://x').pathname.replace(/^\/+/, ''));
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(await readFile(file));
  } catch { res.statusCode = 404; res.end('not found'); }
});
await new Promise(r => server.listen(8766, '127.0.0.1', r));
// Last resort: never let a wedged browser hold the suite (or CI) open.
setTimeout(async () => { console.log('FAIL smoke watchdog — the run exceeded 8 minutes'); await cleanup().catch(() => {}); process.exit(1); }, 8 * 60 * 1000).unref();

// A Chrome left over from an earlier run keeps the debugging port, and this script would then
// drive that stale browser instead of the one it just launched: every tab assertion fails against
// somebody else's tabs. Refuse to start rather than produce a confusing red suite.
if (await fetch(`${CDP}/json/version`).then(() => true, () => false)) {
  server.close();
  throw new Error(`port ${PORT} is already serving a browser; close it first `
    + `(lsof -ti tcp:${PORT} | xargs kill -9)`);
}

const chromeBinary = await findChrome();
console.log('chrome:', chromeBinary);
const chrome = spawn(chromeBinary, [
  // Headless by default, so a run never pulls focus away from whoever is working on the machine.
  // (Older builds wedged the headless renderer once input was dispatched; chromium-1228 does not.)
  // The window is sized like a laptop's so the wheel is never squeezed against the edges.
  ...(process.env.HEADFUL ? [] : ['--headless=new', '--window-size=1200,900']), '--disable-gpu', `--remote-debugging-port=${PORT}`, '--remote-allow-origins=*',
  `--user-data-dir=${PROFILE}`, `--load-extension=${EXT_DIR}`, `--disable-extensions-except=${EXT_DIR}`,
  // A second host name for the same server, so an embedded frame is cross-site (its own process).
  '--host-resolver-rules=MAP frames.test 127.0.0.1, MAP nested.test 127.0.0.1',
  '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });
async function cleanup() {
  server.close();
  const exited = new Promise(resolve => chrome.once('exit', resolve));
  chrome.kill('SIGTERM');
  await Promise.race([exited, sleep(3000).then(() => chrome.kill('SIGKILL'))]);
  await sleep(200);
  await rm(EXT_DIR, { recursive: true, force: true }).catch(() => {});
  await rm(PROFILE, { recursive: true, force: true }).catch(() => {});
}
for (let i = 0; ; i++) {
  try { await fetch(`${CDP}/json/version`); break; } catch { await sleep(250); }
  if (i >= 80) { await cleanup(); throw new Error('Chrome did not open the DevTools port.'); }
}

function extensionId(dir) {
  const hex = createHash('sha256').update(dir).digest('hex').slice(0, 32);
  return [...hex].map(c => String.fromCharCode('a'.charCodeAt(0) + parseInt(c, 16))).join('');
}
const EXT = extensionId(EXT_DIR);

class Session {
  constructor(url, label = 'page') {
    this.label = label; this.ws = new WebSocket(url); this.id = 0; this.pending = new Map(); this.events = []; this.exceptions = [];
    this.ready = new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = rej; });
    this.ws.onmessage = ({ data }) => { const msg = JSON.parse(data); if (msg.id) { const p = this.pending.get(msg.id); this.pending.delete(msg.id); msg.error ? p.reject(new Error(JSON.stringify(msg.error))) : p.resolve(msg.result); }
      else { this.events.push(msg); if (msg.method === 'Runtime.exceptionThrown') this.exceptions.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text); if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') this.exceptions.push('console.error: ' + msg.params.args.map(a => a.value ?? a.description).join(' ')); } };
  }
  // A headless renderer can stop answering (a backgrounded page, a busy compositor). Every call
  // gets a deadline so that shows up as one named failure instead of a suite that hangs forever.
  send(method, params = {}, timeout = 25000) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      setTimeout(() => { if (this.pending.delete(id)) reject(new Error(`${method} timed out on ${this.label}`)); }, timeout).unref?.();
    });
  }
  async eval(expression, { userGesture = false, timeout = 25000 } = {}) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture }, timeout)
      .catch(error => { throw new Error(`${error.message} — ${expression.replace(/\s+/g, ' ').slice(0, 70)}`); });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  }
  close() { this.ws.close(); }
}

async function targets() { return (await fetch(`${CDP}/json/list`)).json(); }
async function waitTarget(predicate, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) { const t = (await targets()).find(predicate); if (t) return t; await sleep(250); }
  throw new Error('target not found');
}
async function attach(target) {
  const s = new Session(target.webSocketDebuggerUrl, target.title || target.url);
  await s.ready;
  await s.send('Runtime.enable');
  if (target.type === 'page') {
    // Keep debugger input unbuffered: background/headless pages otherwise spend five seconds
    // hit-testing each trusted mouse event. This enables the protocol domain, not a visual overlay.
    // https://github.com/puppeteer/puppeteer/issues/4868
    await s.send('DOM.enable');
    await s.send('Overlay.enable');
  }
  return s;
}

/** Fail fast instead of hanging when a page stops answering (an action may have moved the tab). */
function withTimeout(promise, ms, what) {
  return Promise.race([promise, sleep(ms).then(() => { throw new Error(`timed out: ${what}`); })]);
}

/** Walk the page including closed shadow roots; page scripts cannot read one, the DOM domain can. */
async function piercedRows(session, match) {
  await session.send('DOM.enable');
  const { root } = await session.send('DOM.getDocument', { depth: -1, pierce: true });
  const rows = [];
  const walk = node => {
    const attributes = node.attributes ?? [];
    const entry = {};
    for (let i = 0; i < attributes.length; i += 2) entry[attributes[i]] = attributes[i + 1];
    if (match) { if (match(entry)) rows.push({ nodeId: node.nodeId, ...entry }); }
    else if (entry['data-action']) rows.push({ nodeId: node.nodeId, id: entry['data-action'], active: entry['data-active'] });
    for (const child of [...(node.children ?? []), ...(node.shadowRoots ?? []), ...(node.pseudoElements ?? [])]) walk(child);
    if (node.contentDocument) walk(node.contentDocument);
  };
  walk(root);
  return rows;
}

/** Measure the in-page wheel through one of its slots: where its centre is, how many sectors it
 *  drew, and how much room the centre leaves against each edge. */
async function wheelBox(session) {
  const rows = await piercedRows(session);
  if (!rows.length) return { sectors: 0, missing: true };
  const { object } = await session.send('DOM.resolveNode', { nodeId: rows[0].nodeId });
  const { result } = await session.send('Runtime.callFunctionOn', {
    objectId: object.objectId, returnByValue: true,
    functionDeclaration: `function () {
      const wheel = this.closest('.wheel');
      const r = wheel.getBoundingClientRect();
      return { sectors: wheel.querySelectorAll('.sector').length,
        filled: wheel.querySelectorAll('[data-action]').length,
        centerX: Math.round(r.left + r.width / 2), centerY: Math.round(r.top + r.height / 2),
        radius: Math.round(r.width / 2), viewWidth: window.innerWidth, viewHeight: window.innerHeight };
    }`,
  });
  return result.value;
}

/** Where one action's badge sits on screen. Flicking at it is what a person does, and it needs no
 *  assumption about where the wheel centred itself. */
async function slotPointOf(session, actionId) {
  const row = (await piercedRows(session)).find(item => item.id === actionId);
  if (!row) throw new Error(`no wheel slot for ${actionId}`);
  const { object } = await session.send('DOM.resolveNode', { nodeId: row.nodeId });
  const { result } = await session.send('Runtime.callFunctionOn', {
    objectId: object.objectId, returnByValue: true,
    functionDeclaration: `function () {
      const r = this.getBoundingClientRect();
      return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
    }`,
  });
  return result.value;
}

/** Click through real browser input, so React sees a trusted event just as a user would. */
async function clickAt(session, selector) {
  const point = await session.eval(`(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    if (!element) throw new Error('clickAt: no element for ' + ${JSON.stringify(selector)});
    const r = element.getBoundingClientRect();
    return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
  })()`);
  const base = { ...point, button: 'left', buttons: 1, clickCount: 1 };
  await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point, buttons: 0 });
  await session.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...base });
  await session.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...base, buttons: 0 });
}

/** A freshly opened page can race extension registration or stop answering while three content
 *  scripts are injected into it; reload until it answers, the same way extension pages are handled. */
async function waitRendered(session, selector, timeout = 12000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const ready = await session.eval(`Boolean(document.querySelector(${JSON.stringify(selector)}))`, { timeout: 2500 }).catch(() => false);
    if (ready) return;
    await session.send('Page.enable').catch(() => {});
    await session.send('Page.reload', { ignoreCache: true }).catch(() => {});
    await sleep(900);
  }
  throw new Error(`page never rendered ${selector}`);
}
// Fixture pages must finish loading before tab URLs are visible and scripts can be injected.
let sw;
async function waitLoaded(windowId, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const tabs = await sw.eval(`chrome.tabs.query({ windowId: ${windowId} }).then(t => t.map(x => [x.status, x.url]))`);
    if (tabs.length && tabs.every(([status, url]) => status === 'complete' && url)) return;
    await sleep(200);
  }
  throw new Error('fixture tabs did not finish loading');
}

// ------------------------------------------------------------------ service worker
await fetch(`${CDP}/json/new?chrome-extension://${EXT}/popup.html`, { method: 'PUT' }).catch(() => {});
let swTarget;
try { swTarget = await waitTarget(t => t.type === 'service_worker' && t.url.includes(`${EXT}/src/background.js`)); }
catch { console.log('targets:', (await targets()).map(t => t.type + ' ' + t.url).join('\n')); await cleanup(); throw new Error('service worker target missing'); }
sw = await attach(swTarget);
console.log('service worker attached', swTarget.url);

const swScript = (body) => `(async () => { const WWW = ${JSON.stringify(WWW)}; const sleep = ms => new Promise(r => setTimeout(r, ms)); ${body} })()`;
// The popup is attached for its own layout assertions; messages go through the worker (see msg).
const popupTarget = await waitTarget(t => t.type === 'page' && t.url === `chrome-extension://${EXT}/popup.html`);
const popup = await attach(popupTarget);
await popup.send('Page.enable').catch(() => {});
await popup.send('Page.bringToFront').catch(() => {});
await popup.send('Emulation.setFocusEmulationEnabled', { enabled: true }).catch(() => {});
await sleep(800);
await waitRendered(popup, '.popup-wheel-stage .sector');
// Transitions do not advance reliably in a headless page; assert target values, not animation frames.
await popup.eval(`(() => {
  const style = document.createElement('style');
  style.textContent = '*, *::before, *::after { transition: none !important; animation: none !important; }';
  document.head.append(style);
})()`);
const msg = async (m) => {
  const r = await sw.eval(`globalThis.__hiraishinTest(${JSON.stringify(m)})`);
  if (!r.ok) throw new Error(r.error);
  return r;
};

try {
  const popupSettings = await msg({ type: 'get-settings' });
  const popupWindow = await sw.eval(`chrome.tabs.query({ url: chrome.runtime.getURL('popup.html') }).then(t => t[0])`);
  await msg({ type: 'save-settings', settings: { ...popupSettings.settings, pinnedActions: [],
    overlay: { ...popupSettings.settings.overlay, enabled: false,
      slots: ['copy-links', ...popupSettings.settings.overlay.slots.slice(1)] } } });
  await popup.send('Page.reload');
  await waitRendered(popup, '.popup-wheel-stage .sector');
  const popupInfo = await popup.eval(`({
    actions: document.querySelectorAll('.sector[role="menuitem"]').length,
    settings: Boolean(document.querySelector('[aria-label="打开设置"]'))
  })`);
  (popupInfo.actions === popupSettings.settings.overlay.slots.length && popupInfo.settings)
    ? pass('popup renders the configured wheel with web gestures disabled')
    : fail('popup wheel', JSON.stringify(popupInfo));
  const popupClick = selector => clickAt(popup, selector);
  await popupClick('.slot[data-action="copy-links"]');
  await sleep(500);
  const popupCopy = await popup.eval(`document.querySelector('.status')?.textContent ?? ''`);
  popupCopy.includes('已复制') ? pass('clicking a popup sector executes its action') : fail('popup click execution', popupCopy);
  const popupCandidates = await sw.eval(`Promise.all([1, 2].map(i => chrome.tabs.create({ windowId: ${popupWindow.windowId},
    url: '${WWW}/fixture.html?title=PopupClose' + i, active: false }))).then(t => t.map(x => x.id))`);
  const popupRemaining = () => sw.eval(`chrome.tabs.query({ windowId: ${popupWindow.windowId} })
    .then(t => t.filter(x => ${JSON.stringify(popupCandidates)}.includes(x.id)).length)`);
  await sw.eval(`chrome.tabs.update(${popupWindow.id}, { active: true })`);
  await popup.send('Page.reload');
  await waitRendered(popup, '.popup-wheel-stage .sector');
  const preparePopup = async () => {
    await popupClick('.slot[data-action="close-right"]');
    await waitRendered(popup, '.confirmation-card');
    for (let i = 0; i < 30 && await popup.eval(`document.querySelector('.confirmation-close')?.disabled`); i++) await sleep(100);
  };
  await preparePopup();
  const popupConfirmation = await popup.eval(`(() => {
    const r = document.querySelector('.confirmation-card').getBoundingClientRect();
    const s = document.querySelector('.popup-wheel-stage').getBoundingClientRect();
    return { text: document.querySelector('.confirmation-card').textContent,
      focused: document.activeElement.textContent,
      centred: Math.abs((r.left+r.right-s.left-s.right)/2)<1 && Math.abs((r.top+r.bottom-s.top-s.bottom)/2)<1 };
  })()`);
  (popupConfirmation.centred && popupConfirmation.focused === '取消'
    && popupConfirmation.text.includes('将关闭右侧 2 个标签页') && await popupRemaining() === 2)
    ? pass('popup dangerous action opens a centred confirmation without closing tabs')
    : fail('popup close preview', JSON.stringify(popupConfirmation));
  await popup.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await popup.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  (await popupRemaining() === 2 && !await popup.eval(`Boolean(document.querySelector('.confirmation-card'))`))
    ? pass('Escape cancels popup close confirmation') : fail('popup Escape confirmation');
  await preparePopup();
  await popupClick('.confirmation-close');
  await sleep(500);
  await popupRemaining() === 0 ? pass('popup closes tabs only after explicit confirmation') : fail('popup confirmed close');
  await msg({ type: 'save-settings', settings: popupSettings.settings });

  // The popup's own assertions end here. A real popup closes on blur; left open in a background
  // tab it wedges the extension renderer, and every other extension page shares that process.
  await sw.eval(`chrome.tabs.query({ url: chrome.runtime.getURL('popup.html') }).then(t => Promise.all(t.map(x => chrome.tabs.remove(x.id))))`);
  popup.close();

  // Window with A, B, C
  const setup = await sw.eval(swScript(`
    const win = await chrome.windows.create({ url: WWW + '/fixture.html?title=A', focused: true });
    const a = win.tabs[0].id;
    await sleep(300);
    const b = (await chrome.tabs.create({ windowId: win.id, url: WWW + '/fixture.html?title=B', active: true })).id; await sleep(300);
    const c = (await chrome.tabs.create({ windowId: win.id, url: WWW + '/fixture.html?title=C', active: true })).id; await sleep(600);
    return { windowId: win.id, a, b, c };`));
  const { windowId, a, b, c } = setup;
  await waitLoaded(windowId);
  const state = async () => (await msg({ type: 'get-state', windowId })).state;
  const ids = s => s.entries.map(e => e.tabId).join();
  let s = await state();
  ids(s) === [a, b, c].join() ? pass('history records A → B → C') : fail('history records A → B → C', ids(s));
  await Promise.all([-1, -1, 1].map(direction => msg({ type: 'navigate', direction, windowId })));
  await sleep(300); s = await state();
  (s.cursor === 1 && s.canBack && s.canForward && ids(s) === [a, b, c].join()) ? pass('rapid back/back/forward keeps trail, cursor on B') : fail('rapid navigation', JSON.stringify({ cursor: s.cursor, ids: ids(s) }));

  // Chrome may leave lastAccessed unchanged for API activations in an unfocused window.
  // Assert the browser's reported MRU, then establish A explicitly for the independent move tests.
  const priorTabs = await sw.eval(`chrome.tabs.query({ windowId: ${windowId} }).then(t => t.filter(x => !x.active)
    .map(x => ({ id: x.id, accessed: x.lastAccessed ?? 0 })))`);
  const latestAccess = Math.max(...priorTabs.map(tab => tab.accessed));
  const expectedPrevious = priorTabs.filter(tab => tab.accessed === latestAccess).map(tab => tab.id);
  let r = await msg({ type: 'run-action', id: 'switch-previous-tab', windowId }); await sleep(300);
  const activeIn = async w => sw.eval(`chrome.tabs.query({ windowId: ${w}, active: true }).then(t => t[0].id)`);
  const orderIn = async w => sw.eval(`chrome.tabs.query({ windowId: ${w} }).then(t => t.sort((x,y)=>x.index-y.index).map(x => x.id))`);
  let active = await activeIn(windowId);
  expectedPrevious.includes(active) ? pass('switch-previous-tab activates the most recently used other tab (lastAccessed)') : fail('switch-previous-tab', JSON.stringify({ r, active, expectedPrevious }));
  await sw.eval(`chrome.tabs.update(${a}, { active: true })`); await sleep(200);

  // duplicate-tab (source A)
  r = await msg({ type: 'run-action', id: 'duplicate-tab', windowId }); await sleep(500);
  let order = await orderIn(windowId); active = await activeIn(windowId);
  const dup = order[1];
  (order.length === 4 && order[0] === a && active === dup && order[2] === b) ? pass('duplicate-tab puts an active copy right of the source') : fail('duplicate-tab', JSON.stringify({ order, active, a }));

  // moves
  r = await msg({ type: 'run-action', id: 'move-tab-left', windowId }); await sleep(200);
  order = await orderIn(windowId);
  order.join() === [dup, a, b, c].join() ? pass('move-tab-left swaps with the left neighbour') : fail('move-tab-left', order.join());
  // Group B+C and move B-and-right to a new window. Boundary cases live in tab-ops.test.js.
  await sw.eval(`(async () => { const g = await chrome.tabs.group({ tabIds: [${b}, ${c}] }); await chrome.tabGroups.update(g, { title: 'Research', color: 'blue' }); })()`);
  await sw.eval(`chrome.tabs.update(${b}, { active: true })`); await sleep(200);
  r = await msg({ type: 'run-action', id: 'move-with-right-to-new-window', windowId }); await sleep(800);
  const win2 = r.windowId;
  const moved = await sw.eval(`(async () => { const tabs = await chrome.tabs.query({ windowId: ${win2} }); tabs.sort((x,y)=>x.index-y.index); const groups = [...new Set(tabs.map(t=>t.groupId).filter(g=>g>=0))]; const info = await Promise.all(groups.map(g => chrome.tabGroups.get(g))); return { ids: tabs.map(t=>t.id), groupIds: tabs.map(t=>t.groupId), info: info.map(i => [i.title, i.color]), active: tabs.find(t=>t.active)?.id, left: (await chrome.tabs.query({ windowId: ${windowId} })).sort((x,y)=>x.index-y.index).map(t=>t.id) }; })()`);
  (r.status === 'ok' && moved.ids.join() === [b, c].join() && moved.info.length === 1 && moved.info[0][0] === 'Research' && moved.groupIds[0] === moved.groupIds[1] && moved.groupIds[0] >= 0 && moved.active === b && moved.left.join() === [dup, a].join())
    ? pass('move-with-right-to-new-window keeps order, rebuilds the group and activates the source')
    : fail('move-with-right-to-new-window', JSON.stringify({ r, moved }));

  // close-right in the new window: [b, c, d] with b active and pinned a copy? keep simple: pin nothing
  const d = await sw.eval(`chrome.tabs.create({ windowId: ${win2}, url: '${WWW}/fixture.html?title=D', active: false }).then(t => t.id)`); await waitLoaded(win2);
  await sw.eval(`chrome.tabs.update(${b}, { active: true })`); await sleep(150);
  r = await msg({ type: 'run-action', id: 'close-right', windowId: win2 }); await sleep(300);
  const remaining = await orderIn(win2);
  (r.status === 'ok' && remaining.join() === String(b)) ? pass(`close-right closes tabs right of the anchor (${r.message})`) : fail('close-right', JSON.stringify({ r, remaining, d }));

  // copy links via offscreen
  r = await msg({ type: 'run-action', id: 'copy-links-markdown', windowId: win2 }).catch(e => ({ error: e.message }));
  r.status === 'ok' ? pass(`copy-links via offscreen document (${r.message})`) : fail('copy-links offscreen (may be a headless clipboard limitation)', JSON.stringify(r));

  // ---------------- custom target transfer (generic adapter), in the original window ----------------
  const fixtureTargets = [
    { id: 'fixture', name: 'Fixture Chat', openUrl: WWW + '/chat.html', match: [WWW + '/chat.html*'], capability: 'send', selectors: { input: '#prompt', submit: '#send' } },
    { id: 'fixture-fill', name: 'Fixture Fill', openUrl: WWW + '/chat.html', match: [WWW + '/chat.html*'], capability: 'fill', selectors: { input: '#prompt', submit: '' } },
  ];
  const settingsView = await msg({ type: 'save-settings', settings: { version: 2, returnAfterSend: false, defaultTargetId: 'fixture', targets: { custom: fixtureTargets } } });
  const fixtureTab = dup; // a duplicate of A: h1 reads "A"
  const select = async (tabId, selector) => {
    for (let attempt = 0; ; attempt++) {
      try {
        return await sw.eval(`chrome.scripting.executeScript({ target: { tabId: ${tabId} }, func: () => { window.getSelection().selectAllChildren(document.querySelector(${JSON.stringify(selector)})); } })`);
      } catch (error) {
        if (attempt >= 4) throw error;
        await sleep(200);
      }
    }
  };
  // A duplicated tab can still be a lazy restored document; establish a committed fixture origin.
  await sw.eval(`chrome.tabs.update(${fixtureTab}, { url: '${WWW}/fixture.html?title=A', active: true })`);
  await waitLoaded(windowId);
  await select(fixtureTab, '#text');
  r = await msg({ type: 'run-action', id: 'target:send-fixture', windowId }); await sleep(500);
  const chat = await sw.eval(`(async () => { const tabs = await chrome.tabs.query({ windowId: ${windowId} }); tabs.sort((x,y)=>x.index-y.index); const t = tabs.find(x => x.url.includes('chat.html')); const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: t.id }, func: () => ({ msgs: [...document.querySelectorAll('.msg')].map(m => m.textContent), prompt: document.getElementById('prompt').value }) }); return { tabId: t.id, index: t.index, fixtureIndex: tabs.find(x => x.id === ${fixtureTab}).index, active: tabs.find(x => x.active).id, ...result }; })()`);
  (r.status === 'sent' && chat.msgs.length === 1 && chat.msgs[0].includes('第一行内容\n第二行内容') && chat.index === chat.fixtureIndex + 1 && chat.active === chat.tabId)
    ? pass('send: new target right of source, selection keeps line breaks, stays on target')
    : fail('send to custom target', JSON.stringify({ r, chat }));
  const chatTab = chat.tabId;
  const promptOf = async () => sw.eval(`chrome.scripting.executeScript({ target: { tabId: ${chatTab} }, func: () => document.getElementById('prompt').value }).then(x => x[0].result)`);
  const setPrompt = async value => sw.eval(`chrome.scripting.executeScript({ target: { tabId: ${chatTab} }, func: v => { document.getElementById('prompt').value = v; }, args: [${JSON.stringify(value)}] })`);

  await setPrompt('my draft');
  await sw.eval(`chrome.tabs.update(${fixtureTab}, { active: true })`); await sleep(200);
  await select(fixtureTab, 'h1');
  r = await msg({ type: 'run-action', id: 'target:fill-fixture-fill', windowId }); await sleep(300);
  let promptValue = await promptOf();
  (r.status === 'filled' && promptValue === 'my draft\n\nA') ? pass('fill appends to an existing draft with a blank line') : fail('fill append', JSON.stringify({ r, promptValue }));
  await sw.eval(`chrome.tabs.update(${fixtureTab}, { active: true })`); await sleep(200);
  await select(fixtureTab, 'h1');
  r = await msg({ type: 'run-action', id: 'target:send-fixture', windowId }); await sleep(300);
  const tasks = (await msg({ type: 'list-tasks' })).tasks;
  (r.status === 'draft' && tasks.length === 1 && tasks[0].text === 'A') ? pass('send with a non-empty draft stops, keeps the draft and retains the selection as a task') : fail('draft handling', JSON.stringify({ r, tasks }));

  await msg({ type: 'save-settings', settings: { ...settingsView.settings, returnAfterSend: true } });
  await setPrompt('');
  await sw.eval(`chrome.tabs.update(${fixtureTab}, { active: true })`); await sleep(200);
  await select(fixtureTab, 'h1');
  r = await msg({ type: 'run-action', id: 'target:send-fixture', windowId }); await sleep(500);
  active = await activeIn(windowId);
  s = (await msg({ type: 'get-state', windowId })).state;
  const tail = s.entries.slice(-3).map(e => e.tabId).join();
  (r.status === 'sent' && r.returned === true && active === fixtureTab && tail === [fixtureTab, chatTab, fixtureTab].join())
    ? pass('return-after-send comes back to the source; history shows A → chat → A')
    : fail('return after send', JSON.stringify({ r, active, fixtureTab, entries: s.entries.map(e => e.tabId) }));

  r = await msg({ type: 'retry-task', taskId: tasks[0].id, windowId }); await sleep(300);
  promptValue = await promptOf();
  const pending = (await msg({ type: 'list-tasks' })).tasks;
  (r.status === 'filled' && promptValue === 'A' && pending.length === 0)
    ? pass('retry fills the saved selection and removes its pending task')
    : fail('retry task', JSON.stringify({ r, promptValue, pending }));

  // ---------------- in-page wheel (hold Option/Alt, flick, release) ----------------
  await msg({ type: 'save-settings', settings: { ...settingsView.settings, overlay: { enabled: true, holdCode: 'auto', holdMs: 0 } } });
  await sleep(700);
  const overlayTab = await sw.eval(`chrome.tabs.create({ windowId: ${windowId}, url: '${WWW}/fixture.html?title=Overlay', active: true }).then(t => t.id)`);
  await waitLoaded(windowId);
  const overlayTarget = await waitTarget(t => t.type === 'page' && t.url.includes('title=Overlay'));
  const overlayPage = await attach(overlayTarget);
  await overlayPage.send('Page.enable').catch(() => {});
  await overlayPage.send('Page.bringToFront').catch(() => {});
  await sleep(600);

  // The default gesture key is Option on macOS, Alt elsewhere. Chrome derives
  // event.metaKey / event.altKey from the modifiers bitmask, so it has to be set on the press.
  const mac = settingsView.status.platform === 'mac';
  await overlayPage.eval(`(() => {
    window.__inputTrace = [];
    for (const type of ['focus', 'blur', 'visibilitychange', 'keydown', 'keyup', 'mousemove', 'mousedown']) {
      window.addEventListener(type, event => {
        window.__inputTrace.push({ at: Math.round(performance.now()), type, key: event.key, code: event.code,
          alt: event.altKey, x: event.clientX, y: event.clientY, trusted: event.isTrusted,
          focused: document.hasFocus(), visible: document.visibilityState });
        if (window.__inputTrace.length > 150) window.__inputTrace.shift();
      }, true);
    }
  })()`);
  overlayInputTrace = () => overlayPage.eval('window.__inputTrace');
  let hold = { key: 'Alt', code: 'AltLeft', windowsVirtualKeyCode: 18, modifiers: 1 };
  let pointerModifiers = 0;
  const holdKey = async (type) => {
    pointerModifiers = type === 'keyDown' ? hold.modifiers : 0;
    return overlayPage.send('Input.dispatchKeyEvent', {
      type, key: hold.key, code: hold.code, windowsVirtualKeyCode: hold.windowsVirtualKeyCode,
      modifiers: pointerModifiers,
    });
  };
  // Real input events, the same ones a user produces. Building a MouseEvent inside an evaluate
  // wedges this headless renderer, and a synthetic event would not exercise the real path anyway.
  const movePointer = (x, y) => overlayPage.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, buttons: 0, modifiers: pointerModifiers });
  const clickPointer = (x, y, button) => overlayPage.send('Input.dispatchMouseEvent',
    { type: 'mousePressed', x, y, button: button === 2 ? 'right' : 'left', buttons: button === 2 ? 2 : 1, clickCount: 1 });

  // Registering a dynamic content script and having it reach an open tab is asynchronous, so the
  // gesture is retried a few times before it counts as a failure.
  const readHost = () => overlayPage.eval(`(() => {
    const host = document.querySelector('[data-hiraishin-overlay]');
    return { present: Boolean(host), shown: host && host.style.display, closedShadow: host ? host.shadowRoot === null : null,
      hosts: document.querySelectorAll('[data-hiraishin-overlay]').length };
  })()`);
  const view = await overlayPage.eval('({ w: window.innerWidth, h: window.innerHeight })');
  const openSpace = { x: Math.round(view.w / 2), y: Math.round(view.h / 2) };
  /** Escape closes an open wheel without running whatever is under the pointer. */
  const pressEscape = async () => {
    for (const type of ['rawKeyDown', 'keyUp']) {
      await overlayPage.send('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    }
  };

  /** Hold, then flick: holding alone is deliberately inert, so the reveal needs both. `to` is
   *  where the flick ends, which is also what picks a sector. Every attempt starts from a known
   *  state — nothing open, key released — because the whole gesture hinges on that. */
  const summon = async (at, to = { x: at.x + 10, y: at.y }) => {
    let host = { shown: 'none' };
    for (let attempt = 0; attempt < 3 && host.shown !== 'block'; attempt++) {
      await pressEscape();
      await holdKey('keyUp');
      await sleep(250);
      // Let the pointer move finish before the key: dispatching both in the same instant wedges
      // a headless renderer, and no real user produces them without a gap either.
      await movePointer(at.x, at.y);
      await sleep(250);
      await holdKey('keyDown');
      await sleep(400);
      await movePointer(to.x, to.y);
      await sleep(300);
      host = await readHost();
    }
    return host;
  };
  const summoned = await summon(openSpace);
  // Exactly one host: the script is injected on page load and again on every settings sync.
  (summoned.present && summoned.shown === 'block' && summoned.closedShadow && summoned.hosts === 1)
    ? pass('holding the key summons one in-page wheel inside a closed shadow root')
    : fail('overlay summon', JSON.stringify(summoned));

  // SHOT_OVERLAY=<path> captures the summoned wheel in a real page, for eyeballing the visuals.
  if (process.env.SHOT_OVERLAY) {
    // Flick on to a sector first: the wheel is worth looking at in its selected state.
    const shotAt = await withTimeout(slotPointOf(overlayPage, 'switch-previous-tab'), 5000, 'find a badge for the shot');
    await movePointer(shotAt.x, shotAt.y);
    await sleep(300);
    // A screencast frame rather than Page.captureScreenshot: the latter waits on this window's
    // compositor surface and never answers unless the window is frontmost, which it is not while
    // another one has focus. A diagnostic aid either way, so a failure here never fails the suite.
    await overlayPage.send('Page.bringToFront').catch(() => {});
    const shot = await withTimeout((async () => {
      const seen = overlayPage.events.length;
      await overlayPage.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 });
      for (let i = 0; i < 60; i++) {
        const frame = overlayPage.events.slice(seen).find(event => event.method === 'Page.screencastFrame');
        if (frame) { await overlayPage.send('Page.stopScreencast').catch(() => {}); return frame.params.data; }
        await sleep(100);
      }
      await overlayPage.send('Page.stopScreencast').catch(() => {});
      return null;
    })(), 20000, 'screencast a frame').catch(error => {
      console.log('overlay screenshot skipped —', error.message);
      return null;
    });
    if (shot) {
      await writeFile(process.env.SHOT_OVERLAY, Buffer.from(shot, 'base64'));
      console.log('overlay screenshot →', process.env.SHOT_OVERLAY);
    }
    // Back to the middle, so the steps after this one start from the same state with or without
    // a screenshot: a release with a sector selected would run it.
    await movePointer(openSpace.x, openSpace.y);
    await sleep(250);
  }

  // One sector per configured slot, drawn around the pointer.
  const slots = settingsView.settings.overlay.slots;
  const wheel = await withTimeout(wheelBox(overlayPage), 5000, 'measure the wheel');
  (wheel.sectors === slots.length && wheel.filled === slots.filter(Boolean).length
    && Math.abs(wheel.centerX - openSpace.x) <= 2 && Math.abs(wheel.centerY - openSpace.y) <= 2)
    ? pass(`the wheel opens around the pointer with ${wheel.sectors} sectors`)
    : fail('overlay wheel', JSON.stringify({ wheel, slots, openSpace }));

  // Holding the key without touching the mouse must show nothing at all: that is what keeps the
  // gesture out of the way of ⌘-key shortcuts. Escape first, so the open wheel closes without
  // running whatever happens to be under the pointer.
  await pressEscape();
  await sleep(200);
  await holdKey('keyUp');
  await sleep(500);
  await holdKey('keyDown');
  await sleep(700);
  const stillHidden = await readHost();
  (stillHidden.shown === 'none')
    ? pass('holding the key without moving the mouse shows nothing')
    : fail('overlay idle hold', JSON.stringify(stillHidden));
  await holdKey('keyUp');
  await sleep(400);

  if (mac) {
    await overlayPage.send('Input.dispatchKeyEvent', {
      type: 'keyDown', key: 'Meta', code: 'MetaLeft', windowsVirtualKeyCode: 91, modifiers: 4,
    });
    await movePointer(openSpace.x + 80, openSpace.y + 80);
    await sleep(300);
    const withCommand = await readHost();
    await overlayPage.send('Input.dispatchKeyEvent', {
      type: 'keyUp', key: 'Meta', code: 'MetaLeft', windowsVirtualKeyCode: 91, modifiers: 0,
    });
    withCommand.shown === 'none'
      ? pass('holding Command while moving the mouse does not trigger the default Option wheel')
      : fail('Command conflicts with the default wheel key', JSON.stringify(withCommand));
  }

  // A flick that never leaves the middle selects nothing, so releasing there must be a no-op.
  const tabsBefore = await sw.eval(`chrome.tabs.query({ windowId: ${windowId} }).then(t => t.length)`);
  await summon(openSpace, { x: openSpace.x + 12, y: openSpace.y + 8 });
  const inDeadZone = (await withTimeout(piercedRows(overlayPage), 5000, 'read dead zone')).filter(row => row.active === 'true');
  await holdKey('keyUp');
  await sleep(800);
  const tabsAfterDeadZone = await sw.eval(`chrome.tabs.query({ windowId: ${windowId} }).then(t => t.length)`);
  (inDeadZone.length === 0 && tabsAfterDeadZone === tabsBefore)
    ? pass('a flick that stays in the dead zone selects nothing and runs nothing')
    : fail('overlay dead zone', JSON.stringify({ inDeadZone, tabsBefore, tabsAfterDeadZone }));

  // Flick towards one sector, then release: that action, and only that one, must run.
  const wanted = slots.indexOf('duplicate-tab');
  // Reveal first, then aim at the badge this wheel actually drew: computing a target from where
  // the test believes the pointer was would make the assertion depend on input timing.
  const reopened = await summon(openSpace);
  if (reopened.shown !== 'block') fail('overlay re-summon', JSON.stringify(reopened));
  const aim = await withTimeout(slotPointOf(overlayPage, 'duplicate-tab'), 5000, 'find the duplicate badge');
  await movePointer(aim.x, aim.y);
  await sleep(300);
  const highlighted = (await withTimeout(piercedRows(overlayPage), 5000, 'read highlight')).filter(row => row.active === 'true');
  (highlighted.length === 1 && highlighted[0].id === 'duplicate-tab')
    ? pass('flicking towards a sector highlights that one action')
    : fail('overlay flick', JSON.stringify({ highlighted, wanted, aim }));
  await holdKey('keyUp');
  await sleep(900);
  const tabsAfter = await sw.eval(`chrome.tabs.query({ windowId: ${windowId} }).then(t => t.length)`);
  const closed = await withTimeout(overlayPage.eval(`document.querySelector('[data-hiraishin-overlay]').style.display`), 5000, 'read overlay state')
    .catch(() => 'unreadable');
  (tabsAfter === tabsBefore + 1 && closed === 'none')
    ? pass('releasing the key runs the action the flick selected and closes the wheel')
    : fail('overlay release', JSON.stringify({ tabsBefore, tabsAfter, closed }));
  // Put the window back the way it was before the next steps.
  await sw.eval(`(async () => { const tabs = await chrome.tabs.query({ windowId: ${windowId} });
    const extra = tabs.filter(t => t.url.includes('title=Overlay'));
    if (extra.length > 1) await chrome.tabs.remove(extra[extra.length - 1].id);
    await chrome.tabs.update(${overlayTab}, { active: true }); })()`);
  await overlayPage.send('Page.bringToFront').catch(() => {});

  // Drawing a circle with no key held summons the wheel for one hand (spec R53). It stays put: a
  // click runs, a click well outside it, any key, or a while idle puts it away.
  {
    const saveCircle = on => msg({ type: 'save-settings', settings: { ...settingsView.settings,
      overlay: { enabled: true, holdCode: 'auto', holdMs: 0, circle: on } } });
    await saveCircle(true);
    await holdKey('keyUp');
    await sleep(700);
    const tabCount = () => sw.eval(`chrome.tabs.query({ windowId: ${windowId} }).then(t => t.length)`);
    const clickAt = async (x, y) => {
      for (const type of ['mousePressed', 'mouseReleased']) {
        await overlayPage.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount: 1 });
      }
    };
    /** A circle and a half, 15° a sample, as fast as input can be dispatched: well inside 800ms. */
    const drawCircle = async (center = openSpace) => {
      let host = { shown: 'none' };
      for (let attempt = 0; attempt < 3 && host.shown !== 'block'; attempt++) {
        await pressEscape();
        await sleep(250);
        for (let i = 0; i <= 40; i++) {
          const angle = (2 * Math.PI * i) / 24;
          await movePointer(Math.round(center.x + 40 * Math.cos(angle)), Math.round(center.y + 40 * Math.sin(angle)));
        }
        await sleep(400);
        host = await readHost();
      }
      return host;
    };
    const hintText = async () => {
      const [row] = await piercedRows(overlayPage, entry => entry.class === 'hub-hint');
      if (!row) return null;
      const { object } = await overlayPage.send('DOM.resolveNode', { nodeId: row.nodeId });
      const { result } = await overlayPage.send('Runtime.callFunctionOn', { objectId: object.objectId, returnByValue: true,
        functionDeclaration: 'function () { return this.textContent; }' });
      return result.value;
    };
    await overlayPage.eval(`window.__pageClicks = 0; document.addEventListener('click', () => { window.__pageClicks++; })`);

    const before = await tabCount();
    const drawn = await drawCircle();
    (drawn.shown === 'block')
      ? pass('drawing a circle and a half with no key held summons the wheel')
      : fail('circle summon', JSON.stringify(drawn));
    const aim = await withTimeout(slotPointOf(overlayPage, 'duplicate-tab'), 5000, 'find the duplicate badge after a circle');
    await movePointer(aim.x, aim.y);
    await sleep(1300);
    const hint = await withTimeout(hintText(), 5000, 'read the circle hint');
    const stillOpen = await readHost();
    (stillOpen.shown === 'block' && /click|点击|クリック/i.test(hint ?? ''))
      ? pass('a circle-summoned wheel stays open without a key and its hint says click, not release')
      : fail('circle hint', JSON.stringify({ stillOpen, hint }));
    await clickAt(aim.x, aim.y);
    await sleep(900);
    const ran = await tabCount();
    const closedAfterRun = (await readHost()).shown;
    (ran === before + 1 && closedAfterRun === 'none')
      ? pass('clicking a sector of a circle-summoned wheel runs it and closes the wheel')
      : fail('circle click run', JSON.stringify({ before, ran, closedAfterRun }));
    await sw.eval(`(async () => { const tabs = await chrome.tabs.query({ windowId: ${windowId} });
      const extra = tabs.filter(t => t.url.includes('title=Overlay'));
      if (extra.length > 1) await chrome.tabs.remove(extra[extra.length - 1].id);
      await chrome.tabs.update(${overlayTab}, { active: true }); })()`);
    await overlayPage.send('Page.bringToFront').catch(() => {});
    await sleep(500);

    await drawCircle();
    const clicksBefore = await overlayPage.eval('window.__pageClicks');
    await movePointer(10, 10);
    await sleep(200);
    await clickAt(10, 10);
    await sleep(600);
    const outside = { shown: (await readHost()).shown, tabs: await tabCount(), clicks: await overlayPage.eval('window.__pageClicks') - clicksBefore };
    (outside.shown === 'none' && outside.tabs === before && outside.clicks === 0)
      ? pass('a click well outside a circle-summoned wheel cancels it, runs nothing, and never reaches the page')
      : fail('circle outside click', JSON.stringify(outside));

    await drawCircle();
    for (const type of ['keyDown', 'keyUp']) {
      await overlayPage.send('Input.dispatchKeyEvent', { type, key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, text: type === 'keyDown' ? 'a' : undefined });
    }
    await sleep(400);
    const afterKey = (await readHost()).shown;
    (afterKey === 'none')
      ? pass('any key puts a circle-summoned wheel away')
      : fail('circle key cancel', JSON.stringify({ afterKey }));

    const reopened = await drawCircle();
    await sleep(5600);
    const afterIdle = (await readHost()).shown;
    (reopened.shown === 'block' && afterIdle === 'none' && await tabCount() === before)
      ? pass('a circle-summoned wheel left alone for 5 seconds closes by itself and runs nothing')
      : fail('circle idle close', JSON.stringify({ reopened, afterIdle }));

    await saveCircle(false);
    await sleep(700);
    await pressEscape();
    await sleep(250);
    for (let i = 0; i <= 40; i++) {
      const angle = (2 * Math.PI * i) / 24;
      await movePointer(Math.round(openSpace.x + 40 * Math.cos(angle)), Math.round(openSpace.y + 40 * Math.sin(angle)));
    }
    await sleep(400);
    const off = (await readHost()).shown;
    (off === 'none')
      ? pass('with circle summoning off, drawing a circle shows nothing')
      : fail('circle off', JSON.stringify({ off }));
    await movePointer(openSpace.x, openSpace.y);
    await sleep(250);
  }

  // Scrolling while a stepping sector is selected: one notch is one more step, the target shows in
  // the tab strip as part of the selection without being activated, and release jumps once.
  {
    await sw.eval(`(async () => { const tabs = await chrome.tabs.query({ windowId: ${windowId} });
      for (let i = tabs.length; i < 4; i++) await chrome.tabs.create({ windowId: ${windowId}, url: '${WWW}/fixture.html?title=Pad' + i, active: false, index: 0 });
      await chrome.tabs.update(${overlayTab}, { active: true }); })()`);
    await overlayPage.send('Page.bringToFront').catch(() => {});
    await sleep(500);
    const strip = () => sw.eval(`chrome.tabs.query({ windowId: ${windowId} }).then(tabs => ({
      active: tabs.find(t => t.active).id, selected: tabs.filter(t => t.highlighted).map(t => t.id).sort((a, b) => a - b), ids: tabs.map(t => t.id) }))`);
    const before = await strip();
    const at = before.ids.indexOf(overlayTab);
    const expected = before.ids[(((at - 2) % before.ids.length) + before.ids.length) % before.ids.length];
    // Up is further on a horizontal sector; with macOS natural scrolling that is a positive delta.
    const notch = () => overlayPage.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: openSpace.x, y: openSpace.y,
      deltaX: 0, deltaY: mac ? 100 : -100, modifiers: pointerModifiers });

    const cueRows = () => withTimeout(piercedRows(overlayPage, entry => entry.class === 'hub-scroll'), 5000, 'find the scroll cue');
    await summon(openSpace);
    const leftAim = await withTimeout(slotPointOf(overlayPage, 'activate-left-tab'), 5000, 'find the left-tab badge');
    await movePointer(leftAim.x, leftAim.y);
    await sleep(500);
    const cueEarly = (await cueRows()).length;
    await sleep(800);
    const cueShown = (await cueRows()).length;
    (cueEarly === 0 && cueShown === 1)
      ? pass('resting on a stepping sector adds the scroll cue under its hint, once the hint shows')
      : fail('scroll cue shown', JSON.stringify({ cueEarly, cueShown }));
    const neighbour = before.ids[(at - 1 + before.ids.length) % before.ids.length];
    const selectedOnly = await strip();
    (selectedOnly.active === overlayTab && selectedOnly.selected.join() === [overlayTab, neighbour].sort((a, b) => a - b).join())
      ? pass('selecting the left-tab sector already selects its neighbour in the strip, before any scrolling')
      : fail('wheel selection preview', JSON.stringify({ selectedOnly, neighbour }));
    await notch();
    await sleep(500);
    const previewed = await strip();
    (previewed.active === overlayTab && previewed.selected.join() === [overlayTab, expected].sort((a, b) => a - b).join())
      ? pass('scrolling one notch selects the tab two to the left in the strip without switching to it')
      : fail('wheel scroll preview', JSON.stringify({ before, previewed, expected }));
    const cueAfterScroll = (await cueRows()).length;
    (cueAfterScroll === 0)
      ? pass('scrolling replaces the hint and its cue with the number')
      : fail('scroll cue after scrolling', JSON.stringify({ cueAfterScroll }));
    await holdKey('keyUp');
    await sleep(900);
    const landed = await strip();
    (landed.active === expected && landed.selected.join() === String(expected))
      ? pass('releasing after scrolling jumps straight to the previewed tab and leaves no extra selection')
      : fail('wheel scroll release', JSON.stringify({ landed, expected }));

    await sw.eval(`chrome.tabs.update(${overlayTab}, { active: true })`);
    await overlayPage.send('Page.bringToFront').catch(() => {});
    await sleep(500);
    await summon(openSpace);
    const leftAgain = await withTimeout(slotPointOf(overlayPage, 'activate-left-tab'), 5000, 'find the left-tab badge again');
    await movePointer(leftAgain.x, leftAgain.y);
    await sleep(250);
    await notch();
    await sleep(500);
    await pressEscape();
    await holdKey('keyUp');
    await sleep(700);
    const cancelled = await strip();
    (cancelled.active === overlayTab && cancelled.selected.join() === String(overlayTab))
      ? pass('cancelling a scrolled wheel clears the tab strip selection')
      : fail('wheel scroll cancel', JSON.stringify({ cancelled }));

    // The selection is the user's: one they made before the gesture survives a cancelled preview.
    const userPick = before.ids.find(id => id !== overlayTab && id !== neighbour);
    await sw.eval(`(async () => { const tabs = await chrome.tabs.query({ windowId: ${windowId} });
      const index = id => tabs.find(t => t.id === id).index;
      await chrome.tabs.highlight({ windowId: ${windowId}, tabs: [index(${overlayTab}), index(${userPick})] }); })()`);
    await sleep(300);
    const picked = await strip();
    await summon(openSpace);
    const leftOnce = await withTimeout(slotPointOf(overlayPage, 'activate-left-tab'), 5000, 'find the left-tab badge for the selection check');
    await movePointer(leftOnce.x, leftOnce.y);
    await sleep(500);
    const duringPreview = await strip();
    await sleep(800);
    const cueAgain = (await cueRows()).length;
    (cueAgain === 1)
      ? pass('the scroll cue keeps showing on later gestures, nothing is remembered')
      : fail('scroll cue on a later gesture', JSON.stringify({ cueAgain }));
    await pressEscape();
    await holdKey('keyUp');
    await sleep(700);
    const restored = await strip();
    const userSelection = [overlayTab, userPick].sort((a, b) => a - b).join();
    (picked.selected.join() === userSelection && duringPreview.selected.join() === [overlayTab, neighbour].sort((a, b) => a - b).join()
      && restored.active === overlayTab && restored.selected.join() === userSelection)
      ? pass('a cancelled preview gives back the tabs the user had selected')
      : fail('wheel preview restores selection', JSON.stringify({ picked, duringPreview, restored, userPick, neighbour }));
    await sw.eval(`chrome.tabs.update(${overlayTab}, { active: true })`);

    // Control as the trigger: every scroll then carries ctrlKey, which must not pass for a pinch.
    await msg({ type: 'save-settings', settings: { ...settingsView.settings, overlay: { enabled: true, holdCode: 'Control', holdMs: 0 } } });
    await sleep(700);
    const optionHold = hold;
    hold = { key: 'Control', code: 'ControlLeft', windowsVirtualKeyCode: 17, modifiers: 2 };
    await summon(openSpace);
    const leftControl = await withTimeout(slotPointOf(overlayPage, 'activate-left-tab'), 5000, 'find the left-tab badge under Control');
    await movePointer(leftControl.x, leftControl.y);
    await sleep(500);
    await notch();
    await sleep(500);
    const underControl = await strip();
    await pressEscape();
    await holdKey('keyUp');
    hold = optionHold;
    await msg({ type: 'save-settings', settings: { ...settingsView.settings, overlay: { enabled: true, holdCode: 'auto', holdMs: 0 } } });
    await sleep(700);
    (underControl.active === overlayTab && underControl.selected.join() === [overlayTab, expected].sort((a, b) => a - b).join())
      ? pass('with Control as the trigger, scrolling still adds steps instead of being taken for a pinch')
      : fail('wheel scroll under Control', JSON.stringify({ underControl, expected }));
  }

  // Trial over: the wheel still opens, but says why and runs nothing. It used to rely on a system
  // notification alone, and with those switched off a release did nothing without a word.
  const savedLicense = await sw.eval(`chrome.storage.local.get('license').then(r => r.license ?? null)`);
  await sw.eval(`chrome.storage.local.set({ license: { version: 1, trialStartedAt: Date.now() - 15 * 86400000 } })`);
  try {
    await summon(openSpace);
    const lockAim = await withTimeout(slotPointOf(overlayPage, 'duplicate-tab'), 5000, 'find the duplicate badge while locked');
    await movePointer(lockAim.x, lockAim.y);
    await sleep(300);
    const [hub] = await withTimeout(piercedRows(overlayPage, entry => entry.class === 'hub'), 5000, 'find the hub');
    const hubText = hub ? await (async () => {
      const { object } = await overlayPage.send('DOM.resolveNode', { nodeId: hub.nodeId });
      const { result } = await overlayPage.send('Runtime.callFunctionOn', { objectId: object.objectId, returnByValue: true,
        functionDeclaration: 'function () { return this.textContent; }' });
      return result.value;
    })() : null;
    const badge = (await piercedRows(overlayPage, entry => entry['data-action'] === 'duplicate-tab'))[0];
    await holdKey('keyUp');
    await sleep(800);
    const tabsWhileLocked = await sw.eval(`chrome.tabs.query({ windowId: ${windowId} }).then(t => t.length)`);
    const { DICTIONARIES } = await import('../src/locales/index.js');
    const expired = Object.values(DICTIONARIES).map(dictionary => dictionary['popup.license.expired']);
    (expired.some(text => hubText?.includes(text)) && badge?.['data-disabled'] === 'true' && tabsWhileLocked === tabsBefore)
      ? pass('after the trial ends, the wheel says so in its centre and a release runs nothing')
      : fail('locked wheel', JSON.stringify({ hubText, expired, disabled: badge?.['data-disabled'], tabsBefore, tabsWhileLocked }));
  } finally {
    await sw.eval(savedLicense ? `chrome.storage.local.set({ license: ${JSON.stringify(savedLicense)} })`
      : `chrome.storage.local.remove('license')`);
  }

  // Pages that are almost entirely one iframe (an artifact, a hosted demo): the pointer is over the
  // frame, and focus is either still on the page or inside the frame after a click. The keys and
  // moves then reach the frame alone, and its relay must hand the gesture to the top frame's wheel.
  const frameCases = [
    ['cross-site', 'http://frames.test:8766/fixture.html?title=InnerCross', false],
    ['cross-site', 'http://frames.test:8766/fixture.html?title=InnerCross', true],
    ['same-origin', `${WWW}/fixture.html?title=InnerSame`, true],
    // A frame inside a frame, each from another site (three processes).
    ['nested cross-site', `http://frames.test:8766/frames.html?title=Middle&src=${encodeURIComponent('http://nested.test:8766/fixture.html?title=InnerNested')}`, true],
    ['nested cross-site', `http://frames.test:8766/frames.html?title=Middle&src=${encodeURIComponent('http://nested.test:8766/fixture.html?title=InnerNested')}`, false],
    // The inner frame has no URL of its own (srcdoc).
    ['nested inline', 'http://frames.test:8766/frames.html?title=Middle&srcdoc=1', true],
  ];
  for (const [kind, src, focusInside] of frameCases) {
    const label = `${kind} frame, focus ${focusInside ? 'inside it' : 'on the page'}`;
    await overlayPage.send('Page.navigate', { url: `${WWW}/frames.html?title=Frames&src=${encodeURIComponent(src)}` });
    await sleep(1500);
    const view = await overlayPage.eval(`({ width: innerWidth, height: innerHeight })`);
    const start = { x: Math.round(view.width / 2), y: Math.round(view.height / 2) + 20 };
    const connectsBefore = await sw.eval('globalThis.__relayConnects');
    const relayMark = await sw.eval('globalThis.__relayEvents.length');
    await holdKey('keyUp');
    for (let i = 0; i < 20; i++) await movePointer(start.x - 100 + i * 10, start.y);
    const idleConnects = (await sw.eval('globalThis.__relayConnects')) - connectsBefore;
    if (focusInside) {
      await overlayPage.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: start.x, y: start.y, button: 'left', buttons: 1, clickCount: 1 });
      await overlayPage.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: start.x, y: start.y, button: 'left', buttons: 0, clickCount: 1 });
    }
    let box = { missing: true };
    for (let attempt = 0; attempt < 3 && box.missing; attempt++) {
      await pressEscape();
      await holdKey('keyUp');
      await movePointer(start.x, start.y);
      await sleep(250);
      await holdKey('keyDown');
      await sleep(300);
      // The flick starts over the frame; once the page is covered, the rest of it lands on the page.
      for (const dx of [10, 16, 22]) { await movePointer(start.x + dx, start.y); await sleep(250); }
      await sleep(200);
      box = await withTimeout(wheelBox(overlayPage), 5000, `measure the ${label} wheel`).catch(() => ({ missing: true }));
    }
    const gestureRelays = await sw.eval(`globalThis.__relayEvents.slice(${relayMark}).filter(event => event.tabId === ${overlayTab} && event.frameId > 0)`);
    const relayedGesture = gestureRelays.some(event => event.kind === 'flick' && gestureRelays.some(connect =>
      connect.kind === 'connect' && connect.frameId === event.frameId && connect.documentId === event.documentId));
    // With focus inside, the frame saw the key go down and the flick starts where the pointer
    // rested; with focus on the page, the frame learns of the key from the first move, which is
    // also where the top frame's own wheel would begin.
    const began = focusInside ? start : { x: start.x + 10, y: start.y };
    const offset = box.missing ? null : Math.round(Math.hypot(box.centerX - began.x, box.centerY - began.y));
    let ran = false;
    let tabsBeforeRun = null;
    let tabsAfterRun = null;
    if (!box.missing) {
      tabsBeforeRun = await sw.eval(`chrome.tabs.query({ windowId: ${windowId} }).then(t => t.length)`);
      const aim = await withTimeout(slotPointOf(overlayPage, 'duplicate-tab'), 5000, 'find the duplicate badge over a frame');
      await movePointer(aim.x, aim.y);
      await sleep(300);
      await holdKey('keyUp');
      await sleep(900);
      tabsAfterRun = await sw.eval(`chrome.tabs.query({ windowId: ${windowId} }).then(t => t.length)`);
      ran = tabsAfterRun === tabsBeforeRun + 1;
    }
    (idleConnects === 0 && relayedGesture && offset !== null && offset <= 10 && ran)
      ? pass(`a wheel gesture over a ${label} opens where it began and runs on release`)
      : fail(`wheel over a ${label}`, JSON.stringify({ idleConnects, relayedGesture, gestureRelays, box, began, offset, tabsBeforeRun, tabsAfterRun }));
    await sw.eval(`(async () => { const tabs = await chrome.tabs.query({ windowId: ${windowId} });
      for (const extra of tabs.filter(t => t.id !== ${overlayTab} && t.url.includes('title=Frames'))) await chrome.tabs.remove(extra.id);
      await chrome.tabs.update(${overlayTab}, { active: true }); })()`);
    await overlayPage.send('Page.bringToFront').catch(() => {});
    await sleep(300);
  }

  // A wheel summoned on the page itself, then pointed past its rim at a spot over a cross-site
  // frame: selection only looks at direction, so it must keep following the pointer there.
  {
    await overlayPage.send('Page.navigate', { url: `${WWW}/frames.html?title=Frames&src=${encodeURIComponent('http://frames.test:8766/fixture.html?title=InnerUnder')}` });
    await sleep(1500);
    const opened = await summon({ x: 300, y: 20 }, { x: 310, y: 20 });
    const box = await withTimeout(wheelBox(overlayPage), 5000, 'measure the wheel above a frame').catch(() => ({ missing: true }));
    let highlighted = null;
    if (!box.missing) {
      // Straight right of the centre and well outside the wheel: over the frame, pointing at the
      // right-hand sector.
      await movePointer(box.centerX + 300, box.centerY);
      await sleep(300);
      highlighted = (await withTimeout(piercedRows(overlayPage), 5000, 'read the highlight above a frame'))
        .filter(row => row.active === 'true').map(row => row.id);
    }
    await pressEscape();
    await holdKey('keyUp');
    (opened.shown === 'block' && highlighted?.length === 1 && highlighted[0] === 'activate-right-tab')
      ? pass('a wheel opened on the page keeps following the pointer over a cross-site frame')
      : fail('wheel above a cross-site frame', JSON.stringify({ opened, box, highlighted }));
  }

  // A frame that disappears mid-gesture must not leave the page covered.
  {
    await overlayPage.send('Page.navigate', { url: `${WWW}/frames.html?title=Frames&src=${encodeURIComponent('http://frames.test:8766/fixture.html?title=InnerGone')}` });
    const waitForRemovalSetup = async (label, read, ready) => {
      let observed;
      const deadline = Date.now() + 8000;
      do {
        observed = await read();
        if (ready(observed)) return observed;
        await sleep(100);
      } while (Date.now() < deadline);
      throw new Error(`frame removal setup: ${label} — ${JSON.stringify(observed)}`);
    };
    // Read the real child in the extension's isolated world. Record trusted input without
    // synthesizing events or opening a relay ourselves: a top-frame wheel cannot pass setup.
    const childState = () => sw.eval(`chrome.scripting.executeScript({ target: { tabId: ${overlayTab}, allFrames: true }, func: async () => {
      if (!location.href.includes('title=InnerGone')) return null;
      if (!globalThis.__removalInput) {
        globalThis.__removalInput = {};
        for (const type of ['mousemove', 'keydown']) document.addEventListener(type, event => {
          globalThis.__removalInput[type] = { at: Date.now(), trusted: event.isTrusted, x: event.clientX, y: event.clientY, key: event.key, code: event.code, alt: event.altKey };
        }, true);
      }
      const config = (await chrome.storage.local.get('pageConfig')).pageConfig;
      return { loaded: document.readyState === 'complete', injected: Boolean(globalThis.__hiraishinShortcuts), enabled: Boolean(config?.overlay?.enabled), focused: document.hasFocus(), input: globalThis.__removalInput };
    } }).then(frames => frames.find(frame => frame.result))`);
    const child = await waitForRemovalSetup('loaded child and registered relay listener', childState,
      frame => frame?.result.loaded && frame.result.injected && frame.result.enabled);
    const bounds = await overlayPage.eval(`(() => { const r = document.getElementById('embed').getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; })()`);
    const start = { x: Math.round(bounds.x + bounds.width / 2), y: Math.round(bounds.y + bounds.height / 2) };
    await pressEscape();
    await holdKey('keyUp');
    await movePointer(start.x - 20, start.y);
    const moveInChild = x => frame => frame?.result.input.mousemove?.trusted
      && Math.abs(frame.result.input.mousemove.x - (x - bounds.x)) <= 1
      && Math.abs(frame.result.input.mousemove.y - (start.y - bounds.y)) <= 1;
    await waitForRemovalSetup('pointer arrived inside child before clicking', childState, moveInChild(start.x - 20));
    await overlayPage.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: start.x, y: start.y, button: 'left', buttons: 1, clickCount: 1 });
    await overlayPage.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: start.x, y: start.y, button: 'left', buttons: 0, clickCount: 1 });
    await waitForRemovalSetup('child received focus', childState, frame => frame?.result.focused);
    await movePointer(start.x, start.y);
    await waitForRemovalSetup('pointer origin reached child', childState, moveInChild(start.x));
    const relayMark = await sw.eval('globalThis.__relayEvents.length');
    await holdKey('keyDown');
    await waitForRemovalSetup('trusted Alt keydown reached child', childState,
      frame => frame?.result.input.keydown?.trusted && frame.result.input.keydown.code === hold.code && frame.result.input.keydown.alt);
    for (const dx of [10, 16, 22]) { await movePointer(start.x + dx, start.y); await sleep(250); }
    const relayEvents = () => sw.eval(`globalThis.__relayEvents.slice(${relayMark}).filter(event => event.tabId === ${overlayTab} && event.frameId === ${child.frameId} && event.documentId === ${JSON.stringify(child.documentId)})`);
    const beforeRemoval = await waitForRemovalSetup('the child connected and relayed its flick', relayEvents,
      events => events.some(event => event.kind === 'connect') && events.some(event => event.kind === 'flick'));
    const opened = await waitForRemovalSetup('relayed wheel opened', readHost, host => host.shown === 'block');
    const removalFocus = await overlayPage.eval(`(() => {
      const frame = document.getElementById('embed');
      const focused = { document: document.hasFocus(), frame: document.activeElement === frame, activeElement: document.activeElement?.tagName };
      frame.remove();
      return focused;
    })()`);
    await sleep(800);
    const after = await readHost();
    const afterRemoval = await relayEvents();
    await holdKey('keyUp');
    (opened.shown === 'block' && after.shown === 'none')
      ? pass('removing the frame a gesture began in closes the wheel')
      : fail('wheel after its frame is removed', JSON.stringify({ opened, after, removalFocus, beforeRemoval, afterRemoval }));
  }
  await overlayPage.send('Page.navigate', { url: `${WWW}/fixture.html?title=Overlay` });
  await sleep(1200);
  await sleep(400);

  // A destructive wheel gesture only opens a confirmation. Exercise both release and click,
  // then Escape, outside-click and tab-switch cancellation before explicitly approving it.
  const closeTargets = await sw.eval(`Promise.all([1, 2].map(i => chrome.tabs.create({ windowId: ${windowId},
    url: '${WWW}/fixture.html?title=CloseCandidate' + i, active: false }))).then(tabs => tabs.map(t => t.id))`);
  const remainingCloseTargets = () => sw.eval(`chrome.tabs.query({ windowId: ${windowId} })
    .then(tabs => tabs.filter(t => ${JSON.stringify(closeTargets)}.includes(t.id)).length)`);
  const confirmationBox = async () => {
    const [node] = await piercedRows(overlayPage, attrs => 'data-confirm-card' in attrs);
    if (!node) return null;
    const { object } = await overlayPage.send('DOM.resolveNode', { nodeId: node.nodeId });
    const { result } = await overlayPage.send('Runtime.callFunctionOn', {
      objectId: object.objectId, returnByValue: true,
      functionDeclaration: `function () {
        const button = this.querySelector('.confirmation-close');
        const rect = button.getBoundingClientRect();
        const card = this.getBoundingClientRect();
        return { text: this.textContent, disabled: button.disabled,
          bounds: { left: card.left, right: card.right, top: card.top, bottom: card.bottom },
          viewport: { width: innerWidth, height: innerHeight },
          focused: this.getRootNode().activeElement?.textContent,
          x: rect.x + rect.width / 2, y: rect.y + rect.height / 2,
          left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
      }`,
    });
    return result.value;
  };
  const fullClick = async (x, y) => {
    await movePointer(x, y);
    await clickPointer(x, y, 0);
    await overlayPage.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
  };
  const prepareWheelClose = async (byClick = false) => {
    await summon(openSpace);
    const wheel = await wheelBox(overlayPage);
    const point = await slotPointOf(overlayPage, 'close-right');
    await movePointer(point.x, point.y);
    if (byClick) await fullClick(point.x, point.y);
    await holdKey('keyUp');
    let card;
    for (let i = 0; i < 20; i++) {
      card = await confirmationBox();
      if (card && !card.disabled) break;
      await sleep(100);
    }
    return { card, point, center: { x: wheel.centerX, y: wheel.centerY } };
  };
  let approval = await prepareWheelClose();
  if (approval.card) {
    const { bounds, viewport } = approval.card;
    const dx = Math.abs((bounds.left + bounds.right) / 2 - approval.center.x);
    const dy = Math.abs((bounds.top + bounds.bottom) / 2 - approval.center.y);
    (dx < 1 && dy < 1
      && bounds.left >= 16 && bounds.top >= 16
      && bounds.right <= viewport.width - 16 && bounds.bottom <= viewport.height - 16)
      ? pass('close confirmation shares the wheel centre and stays inside the viewport')
      : fail('close confirmation placement', JSON.stringify(approval));
  }
  (approval.card?.text.includes('将关闭右侧 2 个标签页') && approval.card.focused === '取消'
    && await remainingCloseTargets() === 2
    && !(approval.point.x >= approval.card.left && approval.point.x <= approval.card.right
      && approval.point.y >= approval.card.top && approval.point.y <= approval.card.bottom))
    ? pass('destructive release shows the count, focuses Cancel, and keeps Confirm away from the pointer')
    : fail('overlay close confirmation', JSON.stringify(approval));
  await pressEscape();
  ((await readHost()).shown === 'none' && await remainingCloseTargets() === 2)
    ? pass('Escape cancels a pending close without removing tabs') : fail('close Escape cancellation');

  approval = await prepareWheelClose(true);
  (approval.card && await remainingCloseTargets() === 2)
    ? pass('the click and key release opening confirmation cannot also approve it') : fail('close click-through protection');
  await fullClick(8, 8);
  ((await readHost()).shown === 'none' && await remainingCloseTargets() === 2)
    ? pass('clicking outside the confirmation cancels without removing tabs') : fail('close outside cancellation');

  await prepareWheelClose();
  await sw.eval(`chrome.tabs.update(${closeTargets[0]}, { active: true })`);
  await sleep(200);
  await sw.eval(`chrome.tabs.update(${overlayTab}, { active: true })`);
  await overlayPage.send('Page.bringToFront');
  ((await readHost()).shown === 'none' && await remainingCloseTargets() === 2)
    ? pass('switching tabs dismisses pending close confirmation') : fail('close blur cancellation');

  approval = await prepareWheelClose();
  if (process.env.SHOT_CONFIRM && approval.card) {
    const shot = await overlayPage.send('Page.captureScreenshot', { format: 'png' });
    await writeFile(process.env.SHOT_CONFIRM, Buffer.from(shot.data, 'base64'));
  }
  if (!approval.card) throw new Error('missing close confirmation');
  await fullClick(approval.card.x, approval.card.y);
  await sleep(500);
  const afterApproval = { host: await readHost(), remaining: await remainingCloseTargets(), card: await confirmationBox() };
  (afterApproval.host.shown === 'none' && afterApproval.remaining === 0)
    ? pass('only an explicit confirmation closes the previewed tabs') : fail('close explicit confirmation', JSON.stringify(afterApproval));

  // Summoned in a corner, the centre moves inwards so a flick in any direction still has room.
  await summon({ x: 4, y: 4 });
  const corner = await withTimeout(wheelBox(overlayPage), 5000, 'measure the corner wheel');
  (corner.centerX >= corner.radius && corner.centerY >= corner.radius
    && corner.centerX <= corner.viewWidth - corner.radius && corner.centerY <= corner.viewHeight - corner.radius)
    ? pass('summoned at the very corner, the wheel keeps a full radius of room on every side')
    : fail('overlay clamp', JSON.stringify(corner));
  await clickPointer(150, 170, 2);
  await sleep(300);
  await holdKey('keyUp');
  await sleep(300);
  const afterCancel = await withTimeout(overlayPage.eval(`document.querySelector('[data-hiraishin-overlay]').style.display`), 5000, 'read cancel state');
  afterCancel === 'none' ? pass('right-click cancels the panel') : fail('overlay cancel', afterCancel);

  // A freshly opened page has never seen the mouse, so the position is unknown when the key goes
  // down. The wheel must open where the movement began, not at (0, 0) pushed into the top-left.
  const freshWheelTab = await sw.eval(`chrome.tabs.create({ windowId: ${windowId}, url: '${WWW}/fixture.html?title=FreshWheel', active: true }).then(t => t.id)`);
  const freshWheel = await attach(await waitTarget(t => t.type === 'page' && t.url.includes('title=FreshWheel')));
  await freshWheel.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  for (let i = 0; i < 40 && !(await freshWheel.eval(`Boolean(document.querySelector('[data-hiraishin-overlay]')) || document.readyState === 'complete'`)); i++) await sleep(100);
  await sleep(300);
  const freshKey = type => freshWheel.send('Input.dispatchKeyEvent', { type, key: hold.key, code: hold.code,
    windowsVirtualKeyCode: hold.windowsVirtualKeyCode, modifiers: type === 'keyDown' ? hold.modifiers : 0 });
  const freshMove = (x, y) => freshWheel.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, buttons: 0, modifiers: hold.modifiers });
  await freshKey('keyDown');
  await freshMove(openSpace.x, openSpace.y);
  await sleep(60);
  await freshMove(openSpace.x + 12, openSpace.y + 2);
  await sleep(400);
  const freshBox = await withTimeout(wheelBox(freshWheel), 5000, 'measure the fresh-page wheel');
  await freshWheel.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, modifiers: hold.modifiers });
  await freshKey('keyUp');
  (Math.abs(freshBox.centerX - openSpace.x) <= 3 && Math.abs(freshBox.centerY - openSpace.y) <= 3)
    ? pass('on a page the mouse has not moved over yet, the wheel opens where the flick began')
    : fail('fresh-page wheel origin', JSON.stringify({ freshBox, expected: openSpace }));
  // Close it through the protocol: awaiting chrome.tabs.remove from the worker hangs here.
  await freshWheel.send('Page.close', {}, 5000).catch(() => {});
  freshWheel.close();
  void freshWheelTab;
  await sw.eval(`chrome.tabs.update(${overlayTab}, { active: true })`);
  await overlayPage.send('Page.bringToFront');
  await sleep(300);

  // Modifier gestures work in editors, but holding without moving remains inert. Add the other
  // editing surfaces here so the shared fixture stays unchanged for the rest of the suite.
  // The blur/visibility cancellation checks above use real focus. Keep this editor-only section
  // focused, like the popup checks, so switching desktop apps cannot cancel a test gesture.
  await overlayPage.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await overlayPage.eval(`(() => {
    const textarea = document.createElement('textarea');
    textarea.id = 'wheel-textarea';
    const editable = document.createElement('div');
    editable.id = 'wheel-editable';
    editable.contentEditable = 'true';
    editable.textContent = 'Editable text';
    document.body.append(textarea, editable);
  })()`);
  const editors = ['input', '#wheel-textarea', '#wheel-editable'];
  for (const selector of editors) {
    await overlayPage.eval(`document.querySelector(${JSON.stringify(selector)}).focus({ preventScroll: true })`);
    await movePointer(openSpace.x, openSpace.y);
    // As in summon(), let the mouse event reach the page before capturing the gesture origin.
    await sleep(250);
    await holdKey('keyDown');
    await sleep(400);
    const held = await readHost();
    await movePointer(openSpace.x + 12, openSpace.y + 8);
    await sleep(400);
    const moved = await readHost();
    await pressEscape();
    await holdKey('keyUp');
    (held.shown === 'none' && moved.shown === 'block')
      ? pass(`Option/Alt opens the wheel in ${selector} only after moving the mouse`)
      : fail('modifier gesture in editor', JSON.stringify({ selector, held, moved }));
  }

  const pressOtherKey = async () => {
    for (const type of ['rawKeyDown', 'keyUp']) {
      await overlayPage.send('Input.dispatchKeyEvent', {
        type, key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: hold.modifiers,
      });
    }
  };
  await overlayPage.eval(`document.querySelector('input').focus({ preventScroll: true })`);
  await movePointer(openSpace.x, openSpace.y);
  await sleep(250);
  await holdKey('keyDown');
  await pressOtherKey();
  await movePointer(openSpace.x + 80, openSpace.y + 80);
  await sleep(300);
  const comboBeforeOpen = await readHost();
  await pressEscape();
  await holdKey('keyUp');
  comboBeforeOpen.shown === 'none'
    ? pass('typing another key in an editor disarms the modifier gesture before it opens')
    : fail('editor shortcut disarms gesture', JSON.stringify(comboBeforeOpen));

  const tabsBeforeEditorCancel = await sw.eval(`chrome.tabs.query({ windowId: ${windowId} }).then(t => t.length)`);
  await summon(openSpace);
  const editorDuplicate = await slotPointOf(overlayPage, 'duplicate-tab');
  await movePointer(editorDuplicate.x, editorDuplicate.y);
  const editorSelection = (await piercedRows(overlayPage)).filter(row => row.active === 'true');
  await pressOtherKey();
  const comboAfterOpen = await readHost();
  // Check cancellation before Escape, then clean up safely even if that assertion will fail.
  await pressEscape();
  await holdKey('keyUp');
  await sleep(400);
  const tabsAfterEditorCancel = await sw.eval(`chrome.tabs.query({ windowId: ${windowId} }).then(t => t.length)`);
  (editorSelection.length === 1 && editorSelection[0].id === 'duplicate-tab'
    && comboAfterOpen.shown === 'none' && tabsAfterEditorCancel === tabsBeforeEditorCancel)
    ? pass('typing another key closes an editor wheel without executing its selected action')
    : fail('editor shortcut cancels open wheel', JSON.stringify({ editorSelection, comboAfterOpen,
      tabsBeforeEditorCancel, tabsAfterEditorCancel }));

  // One printable trigger covers native typing in each editing surface and opening outside it.
  const trigger = { key: 'z', code: 'KeyZ', windowsVirtualKeyCode: 90 };
  await msg({ type: 'save-settings', settings: { ...settingsView.settings,
    overlay: { enabled: true, holdCode: trigger.code, holdMs: 0 } } });
  await sleep(700);
  const triggerKey = type => overlayPage.send('Input.dispatchKeyEvent', {
    type, ...trigger, modifiers: 0, ...(type === 'keyDown' ? { text: trigger.key, unmodifiedText: trigger.key } : {}),
  });
  for (const selector of editors) {
    await overlayPage.eval(`(() => {
      const editor = document.querySelector(${JSON.stringify(selector)});
      if (editor.isContentEditable) editor.textContent = ''; else editor.value = '';
      editor.focus({ preventScroll: true });
    })()`);
    await movePointer(openSpace.x, openSpace.y);
    await sleep(250);
    await triggerKey('keyDown');
    await sleep(250);
    await movePointer(openSpace.x + 80, openSpace.y + 80);
    await sleep(300);
    const host = await readHost();
    const typed = await overlayPage.eval(`(() => {
      const editor = document.querySelector(${JSON.stringify(selector)});
      return editor.isContentEditable ? editor.textContent : editor.value;
    })()`);
    await pressEscape();
    await triggerKey('keyUp');
    (host.shown === 'none' && typed === trigger.key)
      ? pass(`${trigger.code} types normally in ${selector} without opening the wheel`)
      : fail('printable trigger in editor', JSON.stringify({ selector, trigger, host, typed }));
  }
  await overlayPage.eval(`document.activeElement.blur()`);
  await movePointer(openSpace.x, openSpace.y);
  await sleep(250);
  await triggerKey('keyDown');
  await sleep(250);
  await movePointer(openSpace.x + 12, openSpace.y + 8);
  await sleep(400);
  const outsideEditor = await readHost();
  await pressEscape();
  await triggerKey('keyUp');
  outsideEditor.shown === 'block'
    ? pass(`${trigger.code} still opens the wheel outside an editor`)
    : fail('printable gesture outside editor', JSON.stringify({ trigger, outsideEditor }));
  await overlayPage.send('Emulation.setFocusEmulationEnabled', { enabled: false });
  // Preserve diagnostics before detaching; reading a closed CDP session would time out.
  const inputTrace = await overlayInputTrace().catch(error => ({ error: String(error) }));
  overlayInputTrace = async () => inputTrace;
  overlayPage.close();
  await msg({ type: 'save-settings', settings: { ...settingsView.settings, overlay: { enabled: false, holdCode: 'auto', holdMs: 0 } } });

  // ---------------- web shortcuts end to end ----------------
  // The recorder produces the device-specific combo: the physical Control key is "MacCtrl" on macOS.
  const os = await sw.eval(`chrome.runtime.getPlatformInfo().then(i => i.os)`);
  const combo = os === 'mac' ? 'MacCtrl+Minus' : 'Ctrl+Minus';
  await msg({ type: 'set-web-binding', actionId: 'history-back', combo });
  await sw.eval(`chrome.tabs.update(${fixtureTab}, { active: true })`); await sleep(400);
  // Fresh page to make sure the registered script runs; dispatch a trusted Ctrl+- there.
  const freshTab = await sw.eval(`chrome.tabs.create({ windowId: ${windowId}, url: '${WWW}/fixture.html?title=Fresh', active: true }).then(t => t.id)`);
  await waitLoaded(windowId).catch(() => {});
  const freshTarget = await waitTarget(t => t.type === 'page' && t.url.includes('title=Fresh'));
  await sleep(500);
  const fresh = await attach(freshTarget);
  await fresh.send('Input.dispatchKeyEvent', { type: 'keyDown', modifiers: 2, key: '-', code: 'Minus', windowsVirtualKeyCode: 189 });
  await fresh.send('Input.dispatchKeyEvent', { type: 'keyUp', modifiers: 2, key: '-', code: 'Minus', windowsVirtualKeyCode: 189 });
  await sleep(600);
  active = await activeIn(windowId);
  active === fixtureTab ? pass('trusted Ctrl+- in the page navigates history back through the web shortcut') : fail('web shortcut keypress', JSON.stringify({ active, expected: fixtureTab, freshTab }));
  fresh.close();

  // ---------------- options page ----------------
  const optionsTab = await sw.eval(`chrome.tabs.create({ windowId: ${windowId}, url: chrome.runtime.getURL('options.html'), active: true }).then(t => t.id)`);
  await sleep(1200);
  const optTarget = await waitTarget(t => t.type === 'page' && t.url === `chrome-extension://${EXT}/options.html`);
  const opt = await attach(optTarget);
  await opt.send('Page.bringToFront').catch(() => {});
  await sleep(500);
  const optInfo = await opt.eval(`(() => {
    const table = document.querySelector('.shortcut-table');
    const rows = [...table.querySelectorAll('tbody tr:not(.group-row)')];
    return {
      rows: rows.length,
      webKbd: table.querySelector('tr[data-action-id="history-back"] td:last-child .kbd-button')?.textContent,
      // Keep the known table regression: flex th/td breaks colSpan and row alignment.
      fullSpan: [...table.querySelectorAll('.group-row th')].every(cell =>
        cell.getBoundingClientRect().width >= table.getBoundingClientRect().width * 0.95),
      aligned: rows.every(row => new Set([...row.children].map(cell =>
        Math.round(cell.getBoundingClientRect().bottom))).size === 1)
    };
  })()`);
  (optInfo.rows >= 20 && optInfo.fullSpan && optInfo.aligned
    && optInfo.webKbd === (os === 'mac' ? '⌃-' : 'Ctrl+-'))
    ? pass('options renders the saved web binding in an intact action table')
    : fail('options action table', JSON.stringify(optInfo));

  // Targets and send behaviour live in a dialog opened from the AI group row.
  const dialogInfo = await opt.eval(`(async () => {
    const trigger = document.querySelector('.group-row .group-action');
    if (!trigger) return { missing: true };
    trigger.click();
    for (let i = 0; i < 40 && !document.querySelector('dialog[open]'); i++) await new Promise(r => setTimeout(r, 50));
    const dialog = document.querySelector('dialog[open]');
    const info = { open: Boolean(dialog), cards: dialog ? dialog.querySelectorAll('.target-card').length : 0,
      toggles: dialog ? dialog.querySelectorAll('.toggle input').length : 0,
      hasDefaultSelect: dialog ? dialog.querySelectorAll('select').length > 0 : false };
    dialog?.close();
    // close() clears the open attribute before its close event lets React unmount the dialog.
    // Wait for that unmount before another test tries to set targetsOpen back to true.
    for (let i = 0; i < 40 && document.querySelector('dialog[aria-labelledby="targets-heading"]'); i++) await new Promise(r => setTimeout(r, 50));
    return { ...info, closed: !document.querySelector('dialog[aria-labelledby="targets-heading"]') };
  })()`);
  (dialogInfo.open && dialogInfo.cards === 4 && dialogInfo.toggles === 1 && dialogInfo.hasDefaultSelect && dialogInfo.closed)
    ? pass(`the AI group row opens a dialog with ${dialogInfo.cards} targets and ${dialogInfo.toggles} behaviour toggles`)
    : fail('targets dialog', JSON.stringify(dialogInfo));
  const failedSave = await opt.eval(`(async () => {
    document.querySelector('.group-row .group-action').click();
    for (let i = 0; i < 40 && !document.querySelector('dialog[open]'); i++) await new Promise(r => setTimeout(r, 50));
    const dialog = document.querySelector('dialog[open]');
    if (!dialog) throw new Error('Targets dialog did not reopen for the failed-save check');
    [...dialog.querySelectorAll('button')].find(button => button.textContent === '编辑').click();
    await new Promise(r => setTimeout(r, 150));
    const form = dialog.querySelector('form');
    const before = [...form.querySelectorAll('input, textarea')].map(input => input.value);
    const original = chrome.runtime.sendMessage;
    chrome.runtime.sendMessage = function(message, ...rest) {
      return message.type === 'save-settings' ? Promise.resolve({ ok: false, error: 'Simulated storage failure' }) : original.call(this, message, ...rest);
    };
    let result;
    try {
      form.requestSubmit();
      await new Promise(r => setTimeout(r, 200));
      result = { before, after: [...form.querySelectorAll('input, textarea')].map(input => input.value),
        error: dialog.querySelector('.form-error')?.textContent,
        open: dialog.querySelector('details.advanced').open,
        enabled: !form.querySelector('button[type=submit]').disabled };
    } finally { chrome.runtime.sendMessage = original; dialog.close(); }
    return result;
  })()`);
  (failedSave.open && failedSave.enabled && failedSave.error?.includes('内容已保留')
    && JSON.stringify(failedSave.before) === JSON.stringify(failedSave.after))
    ? pass('failed custom-target saves keep all form input and allow retry')
    : fail('failed target save recovery', JSON.stringify(failedSave));
  // The settings page renders the wheel component itself, not a drawing of it, and picking a
  // sector goes through the same sectorAt the gesture uses.
  const editor = await opt.eval(`(async () => {
    const toggle = document.querySelector('.overlay-toggle input');
    toggle.click();
    for (let i = 0; i < 30 && !document.querySelector('.wheel-stage'); i++) await new Promise(r => setTimeout(r, 100));
    const stage = document.querySelector('.wheel-stage');
    const box = stage.getBoundingClientRect();
    // The centre of sector 2, clockwise from twelve o'clock, for whatever sector count is set.
    const count = document.querySelectorAll('.wheel-stage .sector').length;
    const angle = (2 * (360 / count) * Math.PI) / 180;
    stage.dispatchEvent(new MouseEvent('click', { bubbles: true,
      clientX: box.left + box.width / 2 + 90 * Math.sin(angle),
      clientY: box.top + box.height / 2 - 90 * Math.cos(angle) }));
    await new Promise(r => setTimeout(r, 150));
    const info = { sectors: document.querySelectorAll('.wheel-stage .sector').length,
      chosen: document.querySelector('.action-picker-trigger')?.dataset.value ?? '' };
    // Replacing an early sector with an action used later, then changing it back, must not
    // leave a stale icon behind. Actions may repeat; the sector is the identity of a slot.
    const initial = [...document.querySelectorAll('.wheel-stage .slot')].map(node => node.dataset.action);
    const assign = async value => {
      document.querySelector('.action-picker-trigger').click();
      for (let i = 0; i < 30 && !document.querySelector('.action-picker-panel'); i++) {
        await new Promise(r => setTimeout(r, 100));
      }
      const choices = [...document.querySelectorAll('.action-choice')];
      choices.find(node => node.dataset.value === value).click();
      for (let i = 0; i < 30 && document.querySelector('.action-picker-trigger')?.dataset.value !== value; i++) {
        await new Promise(r => setTimeout(r, 100));
      }
    };
    await assign(initial[5]);
    info.repeatedActions = [...document.querySelectorAll('.wheel-stage .slot')].map(node => node.dataset.action);
    info.repeatedPositions = [...document.querySelectorAll('.shortcut-table tr[data-action-id]')]
      .find(row => row.dataset.actionId === initial[5]).querySelectorAll('.wheel-position').length;
    await assign(initial[2]);
    info.restoredActions = [...document.querySelectorAll('.wheel-stage .slot')].map(node => node.dataset.action);
    info.restoredPositions = [...document.querySelectorAll('.shortcut-table tr[data-action-id]')]
      .find(row => row.dataset.actionId === initial[5]).querySelectorAll('.wheel-position').length;
    info.initialActions = initial;
    info.iconPositions = [...document.querySelectorAll('.wheel-stage .slot')].map(node => node.style.left + ',' + node.style.top);
    toggle.click();
    for (let i = 0; i < 30 && document.querySelector('#wheel-settings'); i++) await new Promise(r => setTimeout(r, 100));
    info.gestureHidden = !document.querySelector('#wheel-settings');
    info.editorRemains = Boolean(document.querySelector('.wheel-stage'));
    return info;
  })()`);
  (editor.sectors === settingsView.settings.overlay.slots.length && editor.chosen === editor.initialActions[2]
    && editor.gestureHidden && editor.editorRemains)
    ? pass('the wheel editor keeps working with web gestures disabled')
    : fail('wheel editor', JSON.stringify(editor));
  const repeatedActions = [...editor.initialActions];
  repeatedActions[2] = repeatedActions[5];
  (JSON.stringify(editor.repeatedActions) === JSON.stringify(repeatedActions)
    && JSON.stringify(editor.restoredActions) === JSON.stringify(editor.initialActions)
    && new Set(editor.iconPositions).size === editor.iconPositions.length
    && editor.repeatedPositions === 2 && editor.restoredPositions === 1)
    ? pass('reassigning repeated actions updates list positions without duplicating wheel icons')
    : fail('wheel repeated action replacement', JSON.stringify(editor));
  const positionSettings = await msg({ type: 'get-settings' });
  const positionTabsBefore = await sw.eval('chrome.tabs.query({}).then(t => t.length)');
  const positionPicker = await opt.eval(`(async () => {
    const waitFor = async test => {
      for (let i = 0; i < 40; i++) { if (test()) return; await new Promise(r => setTimeout(r, 100)); }
      throw new Error('Position picker did not update');
    };
    const row = () => document.querySelector('tr[data-action-id="close-right"]');
    const open = async () => { row().querySelector('.wheel-position-button').click(); await waitFor(() => document.querySelector('.position-dialog[open]')); };
    const activate = async index => {
      const sector = document.querySelector('.position-dialog .sector[data-slot="' + index + '"]');
      sector.focus();
      sector.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await waitFor(() => !document.querySelector('.position-dialog'));
    };
    const before = row().querySelectorAll('.wheel-position').length;
    await open();
    const allSectors = document.querySelectorAll('.position-dialog .sector[role="menuitem"]').length;
    document.querySelector('.position-dialog .icon-close').click();
    await waitFor(() => !document.querySelector('.position-dialog'));
    const cancelUnchanged = row().querySelectorAll('.wheel-position').length === before;
    await open();
    await activate(0);
    const replaced = row().querySelectorAll('.wheel-position').length === before + 1;
    // Empty one sector with the existing editor, then fill it from the action's position column.
    document.querySelector('.action-picker-trigger').click();
    await waitFor(() => document.querySelector('.action-choice[data-value=""]'));
    document.querySelector('.action-choice[data-value=""]').click();
    await waitFor(() => document.querySelector('.action-picker-trigger').dataset.value === '');
    await open();
    const emptySelectable = document.querySelector('.position-dialog .sector[data-slot="2"]').getAttribute('role') === 'menuitem';
    await activate(2);
    const assignedEmpty = document.querySelector('.action-picker-trigger').dataset.value === 'close-right';
    return { allSectors, cancelUnchanged, replaced, emptySelectable, assignedEmpty };
  })()`);
  const positionTabsAfter = await sw.eval('chrome.tabs.query({}).then(t => t.length)');
  (positionPicker.allSectors === editor.sectors && positionPicker.cancelUnchanged && positionPicker.replaced
    && positionPicker.emptySelectable && positionPicker.assignedEmpty
    && positionTabsBefore === positionTabsAfter)
    ? pass('dedicated position column assigns occupied and empty sectors, allows cancellation, and never executes dangerous actions')
    : fail('action position chooser', JSON.stringify(positionPicker));
  await msg({ type: 'save-settings', settings: positionSettings.settings });

  // Delay the first save response so a second control is changed while React still has the old
  // view. This reproduced the lost-edit bug before the options page serialized its mutations.
  const rapidSettings = await opt.eval(`(async () => {
    const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
    window.dispatchEvent(new Event('focus'));
    await sleep(300);
    const toggle = document.querySelector('.overlay-toggle input');
    if (!toggle.checked) toggle.click();
    for (let i = 0; i < 40 && !document.querySelector('.hold-select'); i++) await sleep(100);
    const send = chrome.runtime.sendMessage.bind(chrome.runtime);
    let delayed = false;
    chrome.runtime.sendMessage = async message => {
      const result = await send(message);
      if (message.type === 'save-settings' && !delayed) { delayed = true; await sleep(600); }
      return result;
    };
    try {
      const hold = document.querySelector('.hold-select');
      hold.value = 'Control'; hold.dispatchEvent(new Event('change', { bubbles: true }));
      document.querySelector('input[name="slot-count"][value="8"]').click();
      let saved;
      for (let i = 0; i < 40; i++) {
        saved = (await send({ type: 'get-settings' })).settings.overlay;
        if (saved.holdCode === 'Control' && saved.slots.length === 8
          && document.querySelectorAll('.wheel-preview .sector').length === 8) break;
        await sleep(100);
      }
      return saved;
    } finally { chrome.runtime.sendMessage = send; }
  })()`);
  (rapidSettings.holdCode === 'Control' && rapidSettings.slots.length === 8)
    ? pass('rapid changes to hold key and sector count both survive a delayed save')
    : fail('rapid settings edits', JSON.stringify(rapidSettings));

  await msg({ type: 'reset-usage' });
  const countedSuccess = await msg({ type: 'run-action', id: 'copy-links', windowId });
  const countedFailure = await msg({ type: 'retry-task', taskId: 'missing-smoke-task', windowId })
    .catch(error => ({ ok: false, error: error.message }));
  const usageUi = await opt.eval(`(async () => {
    for (let i = 0; i < 40 && !document.querySelector('.usage-stats summary').textContent.includes('2 次'); i++)
      await new Promise(resolve => setTimeout(resolve, 100));
    const area = document.querySelector('.usage-stats'); area.open = true;
    area.scrollIntoView({ block: 'start' });
    return { text: area.textContent, rows: [...area.querySelectorAll('tbody tr')].map(row => row.textContent),
      overflow: document.documentElement.scrollWidth > innerWidth };
  })()`);
  (countedSuccess.status === 'ok' && countedFailure.ok === false && usageUi.rows.length === 2
    && usageUi.rows.includes('复制链接1') && usageUi.rows.includes('重试填入1') && !usageUi.overflow)
    ? pass('local statistics update live for successful and failed operations without layout overflow')
    : fail('usage UI', JSON.stringify({ countedSuccess, countedFailure, usageUi }));
  const usageReset = await opt.eval(`(async () => {
    const area = document.querySelector('.usage-stats');
    const button = text => [...area.querySelectorAll('button')].find(node => node.textContent === text);
    const wait = () => new Promise(resolve => setTimeout(resolve, 100));
    button('清空统计').click(); await wait();
    const before = (await chrome.runtime.sendMessage({ type: 'get-usage' })).usage.actions;
    button('取消').click(); await wait();
    const cancelled = (await chrome.runtime.sendMessage({ type: 'get-usage' })).usage.actions;
    button('清空统计').click(); await wait(); button('确认清空').click();
    for (let i = 0; i < 40 && !area.textContent.includes('还没有操作记录'); i++) await wait();
    return { before, cancelled, empty: area.textContent.includes('还没有操作记录'),
      stored: (await chrome.runtime.sendMessage({ type: 'get-usage' })).usage.actions };
  })()`);
  (Object.keys(usageReset.before).length === 2 && JSON.stringify(usageReset.before) === JSON.stringify(usageReset.cancelled)
    && usageReset.empty && Object.keys(usageReset.stored).length === 0)
    ? pass('clearing local statistics requires confirmation and immediately resets the UI')
    : fail('usage reset', JSON.stringify(usageReset));

  opt.exceptions.length === 0 ? pass('options page: no exceptions') : fail('options page exceptions', opt.exceptions.join(' | '));
  opt.close();

  // Language: a saved preference switches the popup, the service worker's action names, the
  // context menu and the page config the in-page wheel reads, in one save.
  const localeSettings = (await msg({ type: 'get-settings' })).settings;
  const localeResults = {};
  for (const [locale, label, action] of [['ja', '設定を開く', 'タブ履歴を戻る'], ['en', 'Open settings', 'Tab history back']]) {
    const view = await msg({ type: 'save-settings', settings: { ...localeSettings, locale } });
    // A fresh, foreground popup tab: the original one sits behind the overlay tests' pages by now,
    // and a backgrounded extension page stops answering the protocol.
    await sw.eval(`chrome.tabs.create({ url: chrome.runtime.getURL('popup.html?locale=${locale}'), active: true })`);
    const localePopup = await attach(await waitTarget(t => t.type === 'page' && t.url.endsWith(`popup.html?locale=${locale}`)));
    await waitRendered(localePopup, '.popup-wheel-stage .sector');
    localeResults[locale] = {
      button: await localePopup.eval(`Boolean(document.querySelector('[aria-label=${JSON.stringify(label)}]'))`),
      lang: await localePopup.eval('document.documentElement.lang'),
      action: view.actions.find(item => item.id === 'history-back')?.name === action,
      page: (await sw.eval(`chrome.storage.local.get('pageConfig').then(r => r.pageConfig.locale)`)) === locale,
    };
    // Close through the protocol; awaiting chrome.tabs.remove from the worker can hang.
    await localePopup.send('Page.close', {}, 5000).catch(() => {});
    localePopup.close();
  }
  await msg({ type: 'save-settings', settings: localeSettings });
  const localeOk = Object.values(localeResults).every(result => result.button && result.action && result.page)
    && localeResults.ja.lang === 'ja' && localeResults.en.lang === 'en';
  localeOk ? pass('switching the language updates the popup, action names and the in-page wheel config')
    : fail('language switch', JSON.stringify(localeResults));
} catch (error) {
  fail('smoke aborted', error.stack ?? String(error));
  const snapshot = await sw.eval(`chrome.tabs.query({}).then(t => t.map(x => [x.id, x.windowId, x.index, x.active, x.status, x.url]))`).catch(e => String(e));
  console.log('tabs at failure:', JSON.stringify(snapshot));
}
if (results.some(result => result[0] === 'FAIL') && overlayInputTrace) {
  console.log('overlay input trace:', JSON.stringify(await overlayInputTrace().catch(error => ({ error: String(error) }))));
}
// HIRAISHIN_TRACE=1 builds record wheel gestures (ui/overlay/trace.ts); the flicks above must be among them.
if (process.env.HIRAISHIN_TRACE === '1') {
  const traces = await sw.eval(`chrome.storage.local.get(null).then(all => Object.entries(all)
    .filter(([key]) => key.startsWith('hiraishin-trace:')).map(([, value]) => value))`).catch(() => []);
  traces.some(trace => trace.end?.kind === 'release' && trace.end.action && trace.samples.length > 1)
    ? pass(`gesture recorder stored ${traces.length} wheel gestures`)
    : fail('gesture recorder', JSON.stringify(traces).slice(0, 500));
}
popup.exceptions.length === 0 ? pass('popup: no exceptions') : fail('popup exceptions', popup.exceptions.join(' | '));
sw.exceptions.length === 0 ? pass('service worker: no exceptions') : fail('service worker exceptions', sw.exceptions.join(' | '));
popup.close(); sw.close();
await cleanup();
const failed = results.filter(r => r[0] === 'FAIL').length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
