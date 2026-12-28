// End-to-end check of the component library in a real Chrome.
// Usage: npm run build && npm start (in another terminal), then
//   CHROME_PATH=/path/to/chrome npm run test:e2e
// Chrome needs H.264 or VP9 to play the sample footage (any stock build has one).
// The checks for the archived screens and components live in archive/screen-kits/scripts/e2e.mjs.
import puppeteer from "puppeteer-core";
import { mkdirSync } from "node:fs";
const SHOTS = process.env.SHOTS_DIR ?? "node_modules/.cache/e2e-shots";
mkdirSync(SHOTS, { recursive: true });
let failures = 0;
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome", args: ["--no-sandbox"], headless: true });
const ctx = browser.defaultBrowserContext();
await ctx.overridePermissions(BASE, ["clipboard-read", "clipboard-write", "clipboard-sanitized-write"]);
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1000 });
const errors = [];
page.on("console", (m) => { if (["error", "warn"].includes(m.type())) errors.push(`[${m.type()}] ${m.text()}`); });
page.on("pageerror", (e) => errors.push(`[pageerror] ${e.message}`));
const ok = (name, cond) => { if (!cond) failures++; console.log(`${cond ? "PASS" : "FAIL"}  ${name}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const card = "[data-preview-card]";
/** Every component on the site, in navigation order. A new one needs a line here. */
const PLAYGROUNDS = {
  "video-annotation": { root: ".fdva", title: "Video annotation", variants: [["Editor", "editor"], ["Filmstrip", "strip"], ["Frame only", "frame"]], states: ["Nothing labelled", "Loading", "Didn't load"] },
  "label-timeline": { root: ".fdlt", title: "Video label timeline", variants: [["Tracks", "tracks"], ["Compact", "compact"]], states: ["Reviewed", "Loading", "No labels yet"] },
  "call-timeline": { root: ".fdlt", title: "Call label timeline", variants: [["Tracks", "tracks"], ["Compact", "compact"]], states: ["Reviewed", "Loading", "No labels yet"] },
  "agreement-meter": { root: ".fdam", title: "Agreement meter", variants: [["Ring", "ring"], ["Bar", "bar"], ["Badge", "badge"]], states: ["Low agreement", "Loading"] },
  "transformation-trail": { root: ".fdtt", title: "Transformation trail", variants: [["Ribbon", "ribbon"], ["Rail", "rail"], ["Strip", "strip"]], states: ["Step edited later", "No steps yet", "Loading"] },
};
const PARTS = Object.keys(PLAYGROUNDS);
const text = (sel) => page.$eval(sel, (e) => e.textContent.trim());
const count = (sel) => page.$$eval(sel, (e) => e.length);
const open = async (path, config) => {
  const query = config ? `?config=${Buffer.from(JSON.stringify(config)).toString("base64url")}` : "";
  await page.goto(`${BASE}${path}${query}`, { waitUntil: "networkidle0" });
};

/** Preview and code sit behind one switch; the code is only on the page in Code view. */
async function showView(view) {
  await page.click(`[data-view="${view}"]`);
  await sleep(150);
}
const codeTabs = () => page.$$eval('[aria-label="Code format"] [role=tab]', (t) => t.map((x) => x.textContent).join());
const titles = (sel) => page.$$eval(sel, (els) => els.map((e) => e.textContent.trim()));

// Axis dropdowns (variant / size / state) in the playground toolbar.
async function openAxis(axis) {
  await page.click(`button[data-axis="${axis}"]`);
  await page.waitForSelector('[role="menuitemcheckbox"]');
  await sleep(80);
}
async function closeAxis() {
  if (await page.$('[role="menu"]')) { await page.keyboard.press("Escape"); await sleep(120); }
}
async function pick(axis, label) {
  await openAxis(axis);
  for (const item of await page.$$('[role="menuitemcheckbox"]')) {
    const [text, checked] = await item.evaluate((e) => [e.querySelector("span.flex-1 > span")?.textContent, e.getAttribute("aria-checked") === "true"]);
    if (text === label) { if (!checked) await item.click(); break; }
  }
  await sleep(150);
  await closeAxis();
}
async function resetAxis(axis) {
  await openAxis(axis);
  for (const item of await page.$$('[role="menuitem"]')) if ((await item.evaluate((e) => e.textContent)).startsWith("Reset to")) { await item.click(); break; }
  await sleep(150);
  await closeAxis();
}
const waitText = (sel, text, timeout = 4000) => page.waitForFunction((s, t) => document.querySelector(s)?.textContent.includes(t), { timeout }, sel, text).then(() => true, () => false);

/* ------------------------- Each component's playground ------------------------ */
for (const [slug, P] of Object.entries(PLAYGROUNDS)) {
  await open(`/components/${slug}`);
  const sel = `${card} ${P.root}`;
  const seen = [];
  for (const [label, value] of P.variants) {
    await pick("variant", label);
    seen.push((await page.$eval(sel, (e) => e.dataset.variant)) === value);
  }
  await pick("variant", P.variants[0][0]);
  const sizes = [];
  for (const label of ["Compact", "Roomy", "Default"]) { await pick("size", label); sizes.push(await page.$eval(sel, (e) => e.dataset.size)); }
  // Each state has to change what is shown, not only exist in the menu.
  const ready = await page.$eval(sel, (e) => e.outerHTML);
  let states = 0;
  for (const label of P.states) { await pick("state", label); if ((await page.$eval(sel, (e) => e.outerHTML).catch(() => ready)) !== ready) states++; }
  await resetAxis("state");
  await showView("code");
  const tabs = await codeTabs();
  const crumbs = await page.$$eval('nav[aria-label="Breadcrumb"]', (n) => n.find((x) => x.checkVisibility()).textContent.replace(/\s/g, ""));
  ok(`${slug}: ${P.variants.length} variants, sizes ${sizes.join("/")}, ${states} states, ${tabs}, ${crumbs}`, seen.every(Boolean) && sizes.join() === "sm,lg,md" && states === P.states.length && tabs === "React,Next.js,CSS,TypeScript" && crumbs === `Components${P.title}`.replace(/\s/g, ""));
}

/* ------------------------------- Video annotation ------------------------------ */
{
  await open("/components/video-annotation");
  await sleep(500);
  const root = `${card} .fdva`;
  const names = () => page.$$eval(`${root} .fdva-name`, (n) => n.map((e) => e.textContent).join());
  const clock = () => text(`${root} .fdva-clock`);
  const keys = () => count(`${root} li[data-selected] .fdva-key`);
  const box = (sel) => page.$eval(sel, (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const drag = async (from, to) => { await page.mouse.move(...from); await page.mouse.down(); await page.mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, { steps: 3 }); await page.mouse.move(...to, { steps: 3 }); await page.mouse.up(); await sleep(150); };
  await page.$eval(root, (e) => window.scrollBy(0, e.getBoundingClientRect().top - 60));
  const stage = await box(`${root} .fdva-stage`);
  const at = (x, y) => [stage.x + x * stage.w, stage.y + y * stage.h];

  const c0 = await clock(); await sleep(500);
  ok(`the footage waits for Play (${c0})`, (await clock()) === c0);

  // Draw a box on the second worker's hard hat, and name it.
  const before = await names();
  await drag(at(0.445, 0.19), at(0.502, 0.265));
  const menu = await page.$$eval(`${root} .fdva-menu button`, (b) => b.map((e) => e.textContent).join());
  await page.evaluate((r) => [...document.querySelectorAll(`${r} .fdva-menu button`)].find((b) => b.textContent === "Hard hat").click(), root); await sleep(100);
  const drawn = await names();
  ok(`dragging on the frame draws a box and asks for its label (${menu}; ${drawn})`, before === "Worker 1,Worker 2,Hard hat" && menu === "Worker,Hard hat,Vehicle,Bin,Spill" && drawn === "Worker 1,Worker 2,Hard hat 1,Hard hat 2");

  // Later in the clip, dragging the box to the hat again adds a keyframe; in between it interpolates.
  const strip = await box(`${root} .fdva-strip`);
  const scrub = async (f) => { await page.mouse.click(strip.x + strip.w * f, strip.y + strip.h / 2); await sleep(250); };
  const chosen = `${root} .fdva-box[data-selected]`;
  const start = await box(chosen);
  const k0 = await keys();
  await scrub(0.6);
  const c1 = await clock();
  const b1 = await box(chosen);
  await drag([b1.x + b1.w / 2, b1.y + b1.h / 2], [b1.x + b1.w / 2 + 100, b1.y + b1.h / 2]);
  const k1 = await keys();
  const end = await box(chosen);
  await page.click(`${root} .fdva-btn[aria-label="Previous keyframe"]`); await sleep(250);
  const back = await box(chosen);
  await scrub(0.52);
  const mid = await box(chosen);
  ok(`scrubbing seeks (${c0} -> ${c1}); moving the box adds a keyframe (${k0} -> ${k1}) and it travels between them`, c1.startsWith("0:06.9") && k0 === 1 && k1 === 2 && Math.abs(end.x - start.x - 100) < 2 && Math.abs(back.x - start.x) < 1 && mid.x > start.x + 20 && mid.x < end.x - 20);

  // Resize from a corner.
  await drag([mid.x + mid.w, mid.y + mid.h], [mid.x + mid.w + 30, mid.y + mid.h + 20]);
  const sized = await box(chosen);
  ok(`corners resize (${Math.round(mid.w)} -> ${Math.round(sized.w)})`, Math.abs(sized.w - mid.w - 30) < 2 && Math.abs(sized.x - mid.x) < 1);

  // Undo steps back; Delete removes; undo brings it back.
  await page.click(`${root} .fdva-btn[aria-label=Undo]`); await sleep(100);
  const undone = await box(chosen);
  await page.click(`${root} .fdva-tag button[aria-label^=Delete]`); await sleep(100);
  const gone = await names();
  await page.click(`${root} .fdva-btn[aria-label=Undo]`); await sleep(100);
  ok(`Undo takes back the resize and a delete (${gone})`, Math.abs(undone.w - mid.w) < 1 && gone === before && (await names()) === drawn);

  // Play runs the real video and the boxes with it; Pause stops both.
  const w1 = `${root} .fdva-box[data-box=w1]`;
  const p0 = await clock(); const x0 = (await box(w1)).x;
  await page.click(`${root} .fdva-play`); await sleep(1000); await page.click(`${root} .fdva-play`); await sleep(150);
  const p1 = await clock(); const x1 = (await box(w1)).x; const media = await page.$eval(`${root} video`, (v) => ({ t: v.currentTime, paused: v.paused }));
  await sleep(300);
  ok(`Play runs the footage and its boxes, Pause stops them (${p0} -> ${p1}, video at ${media.t.toFixed(1)})`, p0 !== p1 && x1 > x0 + 10 && media.paused && Math.abs(media.t - parseFloat(p1.slice(2))) < 0.2 && (await clock()) === p1);

  // Without a mouse: + Box adds one, arrows move it.
  await page.click(`${root} .fdva-new`); await sleep(100);
  await page.keyboard.press("Escape"); await sleep(80);
  await page.focus(chosen);
  const n0 = await box(chosen); await page.keyboard.press("ArrowRight"); await sleep(80); const n1 = await box(chosen);
  ok(`+ Box adds one without drawing, and the arrow keys nudge it (${(n1.x - n0.x).toFixed(1)}px)`, (await names()).split(",").length === 5 && n1.x > n0.x);
  ok("no key hints on the component", (await count(`${root} kbd`)) === 0);
  await page.screenshot({ path: `${SHOTS}/video-annotation.png` });

  // View only: nothing to edit with, and dragging draws nothing.
  await open("/components/video-annotation", { readOnly: true });
  await page.$eval(root, (e) => window.scrollBy(0, e.getBoundingClientRect().top - 60));
  const s2 = await box(`${root} .fdva-stage`);
  await drag([s2.x + s2.w * 0.7, s2.y + s2.h * 0.6], [s2.x + s2.w * 0.85, s2.y + s2.h * 0.8]);
  ok("view only: no + Box, Undo or handles, and dragging draws nothing", (await count(`${root} .fdva-new, ${root} [data-edge], ${root} [aria-label=Undo]`)) === 0 && (await names()) === before);
}

/* ------------------------------- Label timelines ------------------------------- */
{
  await open("/components/label-timeline");
  const clockT = () => page.$eval("[data-preview-card] .fdlt-clock", (e) => e.textContent);
  const c0 = await clockT();
  const ruler = await (await page.$("[data-preview-card] .fdlt-ruler")).boundingBox();
  await page.mouse.click(ruler.x + ruler.width * 0.9, ruler.y + 4); await sleep(100);
  const c1 = await clockT();
  ok(`clicking the ruler seeks (${c0} -> ${c1})`, c1.startsWith("00:16"));
  // Zoom: the ruler step shrinks, the lanes scroll, Fit comes back.
  const zstate = () => page.$eval(`${card} .fdlt`, (r) => ({ step: r.querySelector(".fdlt-step").textContent, canvas: r.querySelector(".fdlt-canvas").getBoundingClientRect().width, view: r.querySelector(".fdlt-scroll").clientWidth }));
  const z0 = await zstate();
  for (let i = 0; i < 4; i++) { await page.click(`${card} .fdlt-zbtn[aria-label="Zoom in"]`); await sleep(60); }
  const z1 = await zstate();
  ok(`zooming in shrinks the ruler step (${z0.step} -> ${z1.step}) and widens the lanes (${Math.round(z1.canvas / z1.view)}x)`, z0.step !== z1.step && z1.canvas > z0.canvas * 5);
  await page.$eval(`${card} .fdlt-zrange`, (el) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(el, "100"); el.dispatchEvent(new Event("input", { bubbles: true })); });
  await sleep(100);
  const zMax = await zstate();
  ok(`at full zoom the ruler reaches milliseconds (${zMax.step})`, /^\d ms$/.test(zMax.step));
  await page.click(`${card} .fdlt-zbtn[aria-label="Fit whole clip"]`); await sleep(100);
  const zFit = await zstate();
  ok(`Fit shows the whole clip again (${zFit.step})`, Math.abs(zFit.canvas - zFit.view) < 2);
  await (await page.$$(`${card} .fdlt-lane[data-kind=consensus] .fdlt-seg`))[5].click(); await sleep(100);
  const sel = await page.$$eval(`${card} .fdlt-lane[data-kind=consensus] .fdlt-seg`, (s) => s.findIndex((x) => x.getAttribute("aria-pressed") === "true"));
  await page.keyboard.press("ArrowLeft");
  const focused = await page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? "");
  ok(`segments select, arrows move along a track (${sel}; ${focused.slice(0, 30)})`, sel === 5 && focused.startsWith("Consensus: Stir"));
  ok("the video timeline has no waveform and no recording switch", (await count(`${card} .fdlt-wave rect`)) === 0 && (await count("[data-recording]")) === 0);

  // The support call has its own page: waveform, colour-only short spans, readout on hover.
  await open("/components/call-timeline");
  const call = await page.$eval(`${card} .fdlt`, (r) => ({ bars: r.querySelectorAll(".fdlt-wave rect").length, colorOnly: [...r.querySelectorAll(".fdlt-lane[data-kind=consensus] .fdlt-seg")].filter((s) => s.dataset.fit !== "full").length, clipped: [...r.querySelectorAll(".fdlt-seg-name")].filter((n) => n.scrollWidth > n.clientWidth + 1).length }));
  ok(`a call shows its waveform (${call.bars} bars), ${call.colorOnly} short spans colour-only, ${call.clipped} names clipped`, call.bars > 40 && call.colorOnly >= 2 && call.clipped === 0);
  await (await page.$$(`${card} .fdlt-lane[data-kind=consensus] .fdlt-seg[data-fit=color]`))[0].hover(); await sleep(100);
  const read = await page.$eval(`${card} .fdlt-readout`, (e) => e.textContent);
  ok(`hovering a colour-only span names it in the readout (${read.slice(0, 40)})`, read.includes("Overtalk") || read.includes("Greeting"));
  const clock = () => page.$eval("[data-preview-card] .fdlt-clock", (e) => e.textContent);
  const p0 = await clock(); await sleep(400); const p1 = await clock();
  await page.click("[data-preview-card] .fdlt-play"); await sleep(900);
  await page.click("[data-preview-card] .fdlt-play"); await sleep(100);
  const p2 = await clock(); await sleep(400); const p3 = await clock();
  ok(`Play runs the call and Pause stops it (${p0} still, ${p1} -> ${p2}, then ${p3})`, p0 === p1 && p2 !== p1 && p2 === p3);
  await (await page.$$("[data-preview-card] .fdlt-lane[data-kind=consensus] .fdlt-seg"))[2].hover(); await sleep(100);
  const readout = await page.$eval("[data-preview-card] .fdlt-readout", (e) => e.textContent);
  const tip = await page.$$eval("[data-preview-card] .fdlt-lane[data-kind=consensus] .fdlt-seg", (s) => s[2].title);
  ok(`readout is just label and time (${readout}); the transcript is in the tooltip`, !readout.includes("“") && !readout.includes("Consensus") && tip.startsWith("“"));
}

/* -------------------- Agreement meter, Transformation trail -------------------- */
{
  await open("/components/agreement-meter");
  const people = await page.$$(`${card} .fdam-person-row`);
  await people[people.length - 1].click(); await sleep(100);
  const opened = await count(`${card} .fdam-people li[data-open]`);
  const why = await text(`${card} .fdam-people li[data-open] .fdam-person-note`);
  await people[people.length - 1].click(); await sleep(100);
  ok(`clicking a person opens why they differ, clicking again closes it (${why})`, opened === 1 && why.length > 10 && (await count(`${card} .fdam-people li[data-open]`)) === 0);

  await open("/components/transformation-trail");
  await pick("state", "Step edited later");
  await page.click("[data-preview-card] .fdtt-btn");
  ok("an edited step breaks the chain, and the check names the step", await waitText("[data-preview-card] .fdtt-verdict", "Chain breaks at step 6, Quality checked"));
  await page.focus("[data-preview-card] .fdtt-compare input"); await page.keyboard.press("ArrowLeft"); await sleep(50);
  ok("the before and after handle moves with the arrow keys", (await page.$eval("[data-preview-card] .fdtt-compare", (e) => e.style.getPropertyValue("--at"))) === "49%");
}

/* ------------------------------- Site structure ------------------------------ */
{
  const cards = (sel) => page.$$eval(`${sel} [data-card]`, (els) => els.map((e) => e.dataset.card).join());
  await open("/");
  const home = await page.evaluate(() => ({ lead: !!document.querySelector('[data-home="lead"] .fdva'), sidebar: !!document.querySelector("aside nav") }));
  const others = await cards('[data-home="components"]');
  ok(`/ leads with a working Video annotation, then the other ${others.split(",").length}; no sidebar`, home.lead && others === PARTS.slice(1).join() && !home.sidebar);

  await open("/components");
  ok(`/components lists all ${PARTS.length}`, (await cards('[data-library="components"]')) === PARTS.join());
  const still = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
  ok(`nothing in the gallery moves by itself (${still} running)`, still === 0);
  const reachable = await page.evaluate(() => [...document.querySelectorAll("[data-card] button, [data-card] input, [data-card] a")].filter((e) => !e.closest("[inert]") && !e.closest("h3, h2") && !e.matches("[data-card] > a")).length);
  ok(`previews inside cards take no focus (${reachable} reachable)`, reachable === 0);

  const nav = await titles('aside [data-nav-list="components"] a');
  const navText = await text("aside nav");
  ok(`sidebar lists the components in order (${nav.join()})`, nav.join() === Object.values(PLAYGROUNDS).map((p) => p.title).join() && !/Screens|Overview|Data for AI/.test(navText));
  for (const path of ["/", "/previews", "/components"]) {
    await open(path);
    ok(`${path} has no "soon" items`, !(await page.evaluate(() => /\bsoon\b|\bto come\b|not built yet/i.test(document.body.innerText))));
  }

  // Links from before still land somewhere useful.
  const lands = async (from, to) => {
    const res = await fetch(`${BASE}${from}`, { redirect: "manual" });
    const at = res.headers.get("location");
    return [307, 308].includes(res.status) && new URL(at, BASE).pathname === to;
  };
  const lost = [];
  for (const [from, to] of [
    ["/components/annotation-player", "/components/video-annotation"], ["/previews/annotation-player", "/previews/video-annotation"],
    ["/data/label-timeline", "/components/label-timeline"], ["/data/annotation-player", "/components/video-annotation"],
    ...["/components/review-decision", "/components/run-meter", "/screens", "/screens/annotation-review", "/category/data", "/data", "/data/annotation-review", "/agents", "/molecules/data-tables", "/atoms/buttons", "/pages/dashboard"].map((p) => [p, "/components"]),
  ]) if (!(await lands(from, to))) lost.push(from);
  ok(`earlier addresses redirect${lost.length ? ` (not: ${lost.join(", ")})` : ""}`, lost.length === 0);
  // Cache Components streams the shell first, so the not-found page arrives in a 200 response.
  const missing = await (await fetch(`${BASE}/components/not-a-component`)).text();
  ok("an unknown component renders the not-found page", missing.includes("This page could not be found"));

  // Ctrl+K palette.
  await open("/");
  await page.keyboard.down("Control"); await page.keyboard.press("k"); await page.keyboard.up("Control");
  await page.waitForSelector("[data-command-palette]");
  await page.keyboard.type("call"); await sleep(150);
  const first = await text('[data-command-palette] [role="option"][aria-selected="true"]');
  await page.keyboard.press("Enter"); await page.waitForFunction(() => location.pathname === "/components/call-timeline");
  ok(`Ctrl+K finds and opens a component ("${first}")`, first.startsWith("Call label timeline"));
  await open("/components/call-timeline");
  const related = await cards("[data-related]");
  ok(`a component leads on to others (${related})`, related.split(",").length >= 2 && !related.includes("call-timeline"));

  // Collapsible sidebar.
  const asideWidth = () => page.$eval("aside", (a) => Math.round(a.getBoundingClientRect().width));
  const wOpen = await asideWidth();
  await page.click('button[aria-label="Collapse sidebar"]'); await sleep(350);
  const wCollapsed = await asideWidth();
  await page.reload({ waitUntil: "networkidle0" }); await sleep(350);
  ok(`sidebar collapses ${wOpen}px -> ${wCollapsed}px and stays collapsed after reload`, wOpen === 256 && wCollapsed === 56 && (await asideWidth()) === 56);
  const rail = await page.$$eval("aside nav a", (as) => as.map((a) => a.getAttribute("aria-label")).join("|"));
  ok(`the rail links ${rail}`, rail === "Components|Previews");
  await page.keyboard.down("Control"); await page.keyboard.press("\\"); await page.keyboard.up("Control"); await sleep(350);
  ok(`Ctrl+\\ expands it again (${await asideWidth()}px)`, (await asideWidth()) === 256);

  // Light, neutral site.
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const [r, g, b] = bg.match(/\d+/g).map(Number);
  ok(`site is light and neutral (${bg})`, r + g + b > 720 && Math.max(r, g, b) - Math.min(r, g, b) <= 2);
}

/* ---------------------------------- Previews --------------------------------- */
{
  await open("/previews");
  const tabs = await page.$$eval("[data-preview-tab]", (els) => els.map((e) => e.dataset.previewTab).join());
  ok(`previews has a tab per component (${tabs})`, tabs === PARTS.join());
  await open("/previews/video-annotation");
  const demo = '[data-demo="video-annotation"]';
  await sleep(1500);
  ok("the demo waits for Play", !(await page.$eval(demo, (e) => e.hasAttribute("data-playing"))));
  await page.click(`${demo} button[aria-label="Play"]`);
  const drew = await page.waitForFunction((d) => document.querySelectorAll(`${d} .fdva-name`).length > 3, { timeout: 15000 }, demo).then(() => true, () => false);
  ok("pressing Play runs it, and it adds a box", drew);
  await page.click(`${demo} button[aria-label="Pause"]`);
  await page.evaluate(() => [...document.querySelectorAll("[data-get-code]")].find((e) => e.checkVisibility()).click());
  await page.waitForSelector("[data-code-dialog]"); await sleep(800);
  const dlg = await page.$eval("[data-code-dialog]", (d) => ({ title: d.querySelector("h2")?.textContent, tabs: [...d.querySelectorAll('[aria-label="Code format"] [role=tab]')].map((t) => t.textContent).join(","), hasCode: d.textContent.includes("VideoAnnotation") }));
  ok(`Get code opens the code (${dlg.title}: ${dlg.tabs})`, dlg.title === "Video annotation code" && dlg.tabs === "React,Next.js,CSS,TypeScript" && dlg.hasCode);
  await page.keyboard.press("Escape"); await sleep(300);
  ok("Escape closes the code modal", !(await page.$("[data-code-dialog]")));
}

/* --------------------------------- Responsive -------------------------------- */
for (const [w, h] of [[768, 1024], [390, 844]]) {
  await page.setViewport({ width: w, height: h });
  const wide = [];
  for (const path of ["/", "/components", "/previews", ...PARTS.map((p) => `/components/${p}`)]) {
    await open(path);
    if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) wide.push(path);
  }
  ok(`${w}px: no page overflows${wide.length ? ` (${wide.join(", ")})` : ""}`, wide.length === 0);
  await open("/components/video-annotation");
  const cut = await page.$$eval(`${card} .fdva-name span`, (n) => n.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent).join());
  ok(`${w}px: object names fit${cut ? ` (cut: ${cut})` : ""}`, cut === "");
}

console.log("\nConsole errors/warnings:", errors.length ? "\n" + [...new Set(errors)].join("\n") : "none");
await browser.close();
if (failures || errors.length) process.exit(1);
