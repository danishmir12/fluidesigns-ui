// End-to-end check of the AI screen library in a real Chrome.
// Usage: npm run build && npm start (in another terminal), then
//   CHROME_PATH=/path/to/chrome npm run test:e2e
// The checks for the archived atoms / molecules / pages library live in archive/atomic-library/scripts/e2e.mjs.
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
const errors = [];
page.on("console", (m) => { if (["error", "warn"].includes(m.type())) errors.push(`[${m.type()}] ${m.text()}`); });
page.on("pageerror", (e) => errors.push(`[pageerror] ${e.message}`));
const ok = (name, cond) => { if (!cond) failures++; console.log(`${cond ? "PASS" : "FAIL"}  ${name}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const AR = "/data/annotation-review";
const card = "[data-preview-card] .fdar";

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
const panelState = () => page.$eval(card, (r) => ({
  pill: r.querySelector(".fdar-seg-head .fdar-pill")?.textContent,
  range: r.querySelector(".fdar-range")?.textContent,
  outcome: r.querySelector(".fdar-outcome")?.textContent,
  count: r.querySelector(".fdar-foot-count")?.textContent,
  selected: [...r.querySelectorAll(".fdar-seg--consensus")].findIndex((s) => s.hasAttribute("data-selected")),
  decisions: [...r.querySelectorAll(".fdar-seg--consensus")].map((s) => s.dataset.decision ?? "-").join(","),
}));
// A real pointer click, so focus lands inside the review and its shortcuts work.
const clickSegment = async (i) => (await page.$$(`${card} .fdar-seg--consensus`))[i].click();

/* ----------------------------- Annotation review ----------------------------- */
await page.setViewport({ width: 1440, height: 1000 });
await page.goto(`${BASE}${AR}`, { waitUntil: "networkidle0" });
await page.screenshot({ path: SHOTS + "/annotation-review-1440.png" });
{
  const r = await page.$eval(card, (r) => ({
    segs: r.querySelectorAll(".fdar-seg--consensus").length,
    tracks: r.querySelectorAll(".fdar-row[data-annotator]").length,
    agree: r.querySelector(".fdar-agree-copy strong")?.textContent,
    split: r.querySelectorAll(".fdar-seg--consensus[data-split]").length,
    differs: r.querySelectorAll(".fdar-seg[data-differs]").length,
    skipped: r.querySelectorAll(".fdar-seg[data-skipped]").length,
    title: r.querySelector(".fdar-title")?.textContent,
    position: r.querySelector(".fdar-eyebrow")?.textContent,
  }));
  ok(`review renders 7 consensus segments, 3 annotator tracks and ${r.agree} agreement`, r.segs === 7 && r.tracks === 3 && r.agree === "76%");
  ok(`disagreements are marked: ${r.split} split, ${r.differs} differing votes, ${r.skipped} skipped`, r.split === 1 && r.differs === 1 && r.skipped === 1);
  ok(`header shows the clip and queue position (${r.title}, ${r.position})`, r.title === "kettle_pour_0142.mp4" && r.position.includes("Item 12 of 48"));

  // Header and body edges line up: the title starts where the media starts.
  const edges = await page.$eval(card, (r) => ({ title: Math.round(r.querySelector(".fdar-title").getBoundingClientRect().left), media: Math.round(r.querySelector(".fdar-media").getBoundingClientRect().left) }));
  ok(`title and media share a left edge (${edges.title} vs ${edges.media})`, edges.title === edges.media);

  // Accept the majority on a disputed segment; the panel moves to the next open one.
  await clickSegment(2); await sleep(120);
  const s2 = await panelState();
  ok(`clicking a segment opens it in the panel (${s2.pill}, ${s2.range})`, s2.pill === "Grasp" && s2.range === "00:04.6–00:06.3" && s2.selected === 2);
  const votes = await page.$$eval(`${card} .fdar-votes li`, (li) => li.map((l) => l.textContent));
  ok(`the panel lists every vote and flags the one that differs (${votes.join(" | ")})`, votes.length === 3 && votes[1].includes("differs") && votes[1].includes("Reach"));
  await page.keyboard.press("a"); await sleep(150);
  const s3 = await panelState();
  ok(`A accepts and moves on (${s3.decisions}, now on ${s3.pill})`, s3.decisions.split(",")[2] === "accepted" && s3.selected === 3 && s3.count.startsWith("1 of 7"));

  // Fix: F, then a number key picks the label.
  await clickSegment(5); await sleep(120);
  await page.keyboard.press("f"); await sleep(120);
  const choices = await page.$$eval(`${card} .fdar-choice`, (c) => c.length);
  await page.keyboard.press("1"); await sleep(150);
  const s4 = await panelState();
  ok(`F opens ${choices} labels and 1 fixes the split segment as Reach`, choices === 5 && s4.decisions.split(",")[5] === "fixed");
  await clickSegment(5); await sleep(120);
  ok(`the fixed segment reports its new label ("${(await panelState()).outcome}")`, (await panelState()).outcome?.includes("Fixed as Reach"));

  // Reject needs a reason.
  await clickSegment(6); await sleep(120);
  await page.click(`${card} .fdar-btn[data-tone="reject"]`); await sleep(120);
  const disabled = await page.$eval(`${card} .fdar-reject .fdar-btn`, (b) => b.disabled);
  await page.click(`${card} .fdar-reason`); await sleep(80);
  await page.click(`${card} .fdar-reject .fdar-btn`); await sleep(150);
  const s5 = await panelState();
  ok(`reject waits for a reason (${disabled ? "disabled" : "enabled"} until one is picked), then records it`, disabled && s5.decisions.split(",")[6] === "rejected");
  const log = await page.$eval("[data-preview-info]", (e) => e.textContent);
  ok(`onDecision fires for each decision ("${log.split("·").length} logged")`, log.includes("v3: accepted as Grasp") && log.includes("v6: fixed as Reach") && log.includes("v7: rejected (Wrong boundaries)"));

  // Undo, J / K, Space.
  await clickSegment(6); await sleep(120);
  await page.click(`${card} .fdar-outcome .fdar-link-btn`); await sleep(120);
  ok("Undo clears a decision", (await panelState()).decisions.split(",")[6] === "-");
  await page.keyboard.press("j"); await sleep(120);
  const j = (await panelState()).selected;
  await page.keyboard.press("k"); await page.keyboard.press("k"); await sleep(120);
  ok(`J and K move between segments (6 -> ${j} -> ${(await panelState()).selected})`, j === 5 && (await panelState()).selected === 6);
  await page.$eval(`${card} .fdar-title`, (e) => { e.tabIndex = -1; e.focus(); });
  const t0 = await page.$eval(`${card} .fdar-clock strong`, (e) => e.textContent);
  await page.keyboard.press("Space"); await sleep(700);
  await page.keyboard.press("Space");
  const t1 = await page.$eval(`${card} .fdar-clock strong`, (e) => e.textContent);
  ok(`Space plays and pauses the clock (${t0} -> ${t1})`, t1 > t0);

  // Seek by clicking a track.
  const lane = await page.$eval(`${card} .fdar-row[data-annotator="ao"] .fdar-lane`, (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width * 0.5, y: r.top + r.height / 2 }; });
  await page.mouse.click(lane.x, lane.y); await sleep(100);
  const seek = await page.$eval(`${card} .fdar-clock strong`, (e) => e.textContent);
  ok(`clicking a track seeks the playhead (${seek})`, seek.startsWith("00:08") || seek.startsWith("00:09"));

  // Submit only when every segment has a decision.
  const submitText = () => page.$eval(`${card} .fdar-foot .fdar-btn`, (b) => ({ text: b.textContent, disabled: b.disabled }));
  const before = await submitText();
  for (let i = 0; i < 7; i++) {
    const st = await panelState();
    const open = st.decisions.split(",").findIndex((d) => d === "-");
    if (open < 0) break;
    await clickSegment(open); await sleep(80);
    await page.click(`${card} .fdar-btn[data-tone="accept"]`); await sleep(80);
    if (await page.$(`${card} .fdar-fix`)) { await page.click(`${card} .fdar-choice`); await sleep(80); }
  }
  const after = await submitText();
  await page.click(`${card} .fdar-foot .fdar-btn`); await sleep(150);
  const banner = await page.$eval(`${card} .fdar-banner`, (b) => b.textContent).catch(() => "");
  const locked = await page.$eval(`${card} .fdar-foot .fdar-btn`, (b) => b.disabled);
  ok(`submit is held until all are decided ("${before.text}" -> "${after.text}"), then locks the review ("${banner}")`, before.disabled && !after.disabled && after.text === "Submit review" && banner.startsWith("Review submitted") && locked);
  await page.screenshot({ path: SHOTS + "/annotation-review-submitted.png" });
}

// Variants, sizes, states and modality.
{
  await page.goto(`${BASE}${AR}`, { waitUntil: "networkidle0" });
  const trackH = () => page.$eval(`${card} .fdar-row[data-annotator] .fdar-lane`, (e) => e.getBoundingClientRect().height);
  const h0 = await trackH();
  await pick("size", "Compact"); const h1 = await trackH();
  await pick("size", "Roomy"); const h2 = await trackH();
  ok(`size changes track height (${h1} < ${h0} < ${h2})`, h1 < h0 && h2 > h0);
  await pick("size", "Default");
  await pick("variant", "Timeline only");
  ok("Timeline only drops the media surface", !(await page.$(`${card} .fdar-media`)) && (await page.$$(`${card} .fdar-seg--consensus`)).length === 7);
  await pick("variant", "Stacked");
  const stacked = await page.$eval(card, (r) => r.querySelector(".fdar-panel").getBoundingClientRect().top > r.querySelector(".fdar-timeline").getBoundingClientRect().bottom);
  ok("Stacked puts the panel under the timeline", stacked);
  await pick("variant", "Split");
  const split = await page.$eval(card, (r) => Math.abs(r.querySelector(".fdar-panel").getBoundingClientRect().top - r.querySelector(".fdar-work").getBoundingClientRect().top) < 1);
  ok("Split puts the panel beside the work", split);
  await pick("state", "Loading");
  ok("Loading shows skeletons and marks the review busy", await page.$eval(card, (r) => r.getAttribute("aria-busy") === "true" && r.querySelectorAll(".fdar-skel").length >= 3 && !r.querySelector(".fdar-seg--consensus")));
  await pick("state", "Save failed");
  ok("Save failed shows an alert with Retry", (await page.$eval(`${card} [role="alert"]`, (e) => e.textContent)).includes("Retry"));
  await page.click(`${card} [role="alert"] button`); await sleep(150);
  ok("Retry returns to reviewing", !(await page.$(`${card} [role="alert"]`)));
  await pick("state", "Submitted");
  const sub = await page.$eval(card, (r) => ({ banner: r.querySelector(".fdar-banner")?.textContent, buttons: r.querySelectorAll(".fdar-actions--main").length, decided: r.querySelectorAll(".fdar-seg--consensus[data-decision]").length }));
  ok(`Submitted is read-only with every decision shown (${sub.banner})`, sub.banner?.startsWith("Review submitted") && sub.buttons === 0 && sub.decided === 7);
  await pick("state", "Queue clear");
  ok("Queue clear shows the empty state", (await page.$eval(card, (r) => r.textContent)).includes("Queue clear"));
  await resetAxis("state");
  await page.evaluate(() => [...document.querySelectorAll('[role="radio"]')].find((b) => b.textContent === "Audio").click()); await sleep(200);
  const audio = await page.$eval(card, (r) => ({ wave: r.querySelectorAll(".fdar-wave rect").length, title: r.querySelector(".fdar-title").textContent }));
  ok(`Audio draws a waveform (${audio.wave} bars, ${audio.title})`, audio.wave > 100 && audio.title === "support_call_0388.wav");
  await page.evaluate(() => [...document.querySelectorAll('[role="radio"]')].find((b) => b.textContent === "Scene").click()); await sleep(200);
  ok("Scene shows a region for every segment", (await page.$$(`${card} .fdar-box`)).length === 5);
  await page.screenshot({ path: SHOTS + "/annotation-review-scene.png" });
  const tabs = await page.$$eval('[aria-label="Code format"] [role=tab]', (t) => t.map((x) => x.textContent).join());
  ok(`code is offered for tested formats only (${tabs})`, tabs === "React,Next.js,CSS,TypeScript");
  const url = new URL(page.url());
  ok(`the configuration is shared through the URL (${url.search.slice(0, 24)}…)`, url.searchParams.has("config"));
}

/* ------------------------------- Site structure ------------------------------ */
{
  await page.goto(`${BASE}/`, { waitUntil: "networkidle0" });
  const map = await page.$$eval("[data-system-map] h2", (hs) => hs.map((h) => h.textContent).join("|"));
  ok(`/ shows the four AI layers (${map})`, map === "Data for AI|Private AI and deployment|Testing and monitoring|Agents and decisions");
  const layers = await page.$$eval("aside [data-nav-level]", (els) => els.map((e) => e.dataset.navLevel).join());
  const navText = await page.$eval("aside nav", (n) => n.textContent);
  ok(`sidebar groups screens by layer (${layers})`, layers === "data,private-ai,evals,agents" && navText.includes("Annotation review") && !/Data Tables|Atoms|Molecules/.test(navText));
  await page.goto(`${BASE}/data`, { waitUntil: "networkidle0" });
  const cards = await page.$$eval("[data-level-grid] h2 a", (as) => as.map((a) => a.textContent));
  ok(`/data lists its screens, the built one first (${cards.join(", ")})`, cards[0] === "Annotation review" && cards.length === 4);
  await page.goto(`${BASE}/agents/human-approval`, { waitUntil: "networkidle0" });
  const brief = await page.$$eval("[data-brief] li", (li) => li.map((l) => l.textContent));
  ok(`planned screens show their brief (${brief.join("; ")})`, brief.length === 4 && brief.includes("Recorded for audit"));
  for (const old of ["/molecules/data-tables", "/atoms/buttons", "/pages/dashboard", "/components/modals"]) {
    const res = await fetch(`${BASE}${old}`, { redirect: "manual" });
    ok(`archived link ${old} lands on the overview (${res.status} ${res.headers.get("location")})`, [307, 308].includes(res.status) && new URL(res.headers.get("location"), BASE).pathname === "/");
  }
  // Cache Components streams the shell first, so the not-found page arrives in a 200 response.
  const missing = await (await fetch(`${BASE}/data/not-a-screen`)).text();
  ok("unknown screens render the not-found page", missing.includes("This page could not be found"));

  // Ctrl+K palette.
  await page.goto(`${BASE}/`, { waitUntil: "networkidle0" });
  await page.keyboard.down("Control"); await page.keyboard.press("k"); await page.keyboard.up("Control");
  await page.waitForSelector("[data-command-palette]");
  await page.keyboard.type("annotation"); await sleep(150);
  const first = await page.$eval('[data-command-palette] [role="option"][aria-selected="true"]', (e) => e.textContent);
  await page.keyboard.press("Enter"); await page.waitForFunction((p) => location.pathname === p, {}, AR);
  ok(`Ctrl+K finds and opens a screen ("${first}")`, first.startsWith("Annotation review"));
  const crumbs = await page.$eval('nav[aria-label="Breadcrumb"]', (n) => n.textContent.replace(/\s/g, ""));
  ok(`breadcrumb names the layer (${crumbs})`, crumbs === "DataforAI/Annotationreview");
  const pn = await page.$$eval("[data-prev-next] a", (as) => as.filter((a) => a.checkVisibility()).map((a) => a.getAttribute("href")).join());
  ok(`next stays within the layer (${pn})`, pn === "/data/dataset-catalog");

  // Collapsible sidebar.
  const asideWidth = () => page.$eval("aside", (a) => Math.round(a.getBoundingClientRect().width));
  const wOpen = await asideWidth();
  await page.click('button[aria-label="Collapse sidebar"]'); await sleep(350);
  const wCollapsed = await asideWidth();
  await page.reload({ waitUntil: "networkidle0" }); await sleep(350);
  ok(`sidebar collapses ${wOpen}px -> ${wCollapsed}px and stays collapsed after reload`, wOpen === 248 && wCollapsed === 56 && (await asideWidth()) === 56);
  const rail = await page.$$eval("aside nav a", (as) => as.map((a) => a.getAttribute("aria-label")).join("|"));
  ok(`the rail links every layer (${rail})`, rail.includes("Data for AI") && rail.includes("Agents and decisions"));
  await page.keyboard.down("Control"); await page.keyboard.press("\\"); await page.keyboard.up("Control"); await sleep(350);
  ok(`Ctrl+\\ expands it again (${await asideWidth()}px)`, (await asideWidth()) === 248);

  // Dark site.
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const [r, g, b] = bg.match(/\d+/g).map(Number);
  ok(`site is dark and tinted (${bg})`, r + g + b < 120 && b > r && b > g);
}

/* ---------------------------------- Previews --------------------------------- */
{
  await page.goto(`${BASE}/previews`, { waitUntil: "networkidle0" });
  const tabs = await page.$$eval("[data-preview-tab]", (els) => els.map((e) => e.dataset.previewTab).join());
  ok(`previews has a tab per built screen (${tabs})`, tabs === "annotation-review");
  await page.waitForFunction(() => document.querySelectorAll('[data-demo="annotation-review"] .fdar-seg--consensus[data-decision]').length > 0, { timeout: 15000 }).catch(() => {});
  const demo = await page.$eval('[data-demo="annotation-review"]', (e) => ({ playing: e.hasAttribute("data-playing"), step: e.querySelector("[data-demo-step]").textContent, decided: e.querySelectorAll(".fdar-seg--consensus[data-decision]").length }));
  ok(`the review demo autoplays (${demo.step}, ${demo.decided} decided)`, demo.playing && demo.decided >= 1);
  await page.click('[data-demo="annotation-review"] button[aria-label="Pause"]');
  const clips = await page.$$eval("[data-clip]", (els) => els.map((e) => `${e.dataset.clip}(${e.dataset.trigger})`));
  ok(`interaction clips are listed (${clips.join(", ")})`, clips.length === 2);
  await page.$eval('[data-clip="review-reject"]', (e) => e.scrollIntoView({ block: "center" }));
  await page.waitForFunction(() => document.querySelectorAll('[data-clip="review-reject"] .fdar-seg--consensus[data-decision="rejected"]').length > 0, { timeout: 15000 }).catch(() => {});
  const rejected = await page.$$eval('[data-clip="review-reject"] .fdar-seg--consensus[data-decision="rejected"]', (s) => s.length);
  ok(`the reject clip plays in view (${rejected} rejected)`, rejected === 1);
  await page.evaluate(() => [...document.querySelectorAll("[data-get-code]")].find((e) => e.checkVisibility()).click());
  await page.waitForSelector("[data-code-dialog]"); await sleep(800);
  const dlg = await page.$eval("[data-code-dialog]", (d) => ({ title: d.querySelector("h2")?.textContent, tabs: [...d.querySelectorAll('[aria-label="Code format"] [role=tab]')].map((t) => t.textContent).join(","), hasCode: d.textContent.includes("AnnotationReview") }));
  ok(`Get code opens the code (${dlg.title}: ${dlg.tabs})`, dlg.title === "Annotation review code" && dlg.tabs === "React,Next.js,CSS,TypeScript" && dlg.hasCode);
  await page.keyboard.press("Escape"); await sleep(300);
  ok("Escape closes the code modal", !(await page.$("[data-code-dialog]")));
}

/* --------------------------------- Responsive -------------------------------- */
for (const [w, h] of [[768, 1024], [390, 844]]) {
  await page.setViewport({ width: w, height: h });
  await page.goto(`${BASE}${AR}`, { waitUntil: "networkidle0" });
  await page.screenshot({ path: `${SHOTS}/annotation-review-${w}.png` });
  const r = await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth > window.innerWidth, stacked: (() => { const a = document.querySelector("[data-preview-card] .fdar-panel").getBoundingClientRect(); const t = document.querySelector("[data-preview-card] .fdar-timeline").getBoundingClientRect(); return a.top >= t.bottom; })() }));
  ok(`${w}px: no page overflow, the split layout stacks itself`, !r.overflow && r.stacked);
}

console.log("\nConsole errors/warnings:", errors.length ? "\n" + [...new Set(errors)].join("\n") : "none");
await browser.close();
if (failures || errors.length) process.exit(1);
