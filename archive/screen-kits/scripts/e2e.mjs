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
const AR = "/screens/annotation-review";
const KIT = ["review-queue-bar", "annotation-player", "label-timeline", "review-decision", "guideline-card", "agreement-meter"];
const PT = "/screens/provenance-trail";
const KIT2 = ["licence-record", "transformation-trail", "access-ledger", "evidence-pack"];
const DC = "/screens/deployment-console";
const KIT_DC = ["model-placement", "trust-check", "traffic-split", "live-logs"];
const SA = "/screens/security-access";
const KIT_SA = ["sign-on-policy", "role-matrix", "residency-map", "key-custody", "certification-shelf", "audit-export"];
const UC = "/screens/usage-cost";
const KIT3 = ["spend-forecast", "spend-limit", "cost-breakdown", "spend-alerts"];
const AG = "/screens/agent-run";
const KIT4 = ["run-controls", "run-steps", "step-reasoning", "run-meter"];
/** Every kit on the site, in navigation order. A new kit needs one line here; the structure checks below read it. */
const SCREENS = [
  { base: "/category/data", layer: "Data for AI", slug: "annotation-review", title: "Annotation review", parts: KIT },
  { base: "/category/data", layer: "Data for AI", slug: "provenance-trail", title: "Provenance and licence trail", parts: KIT2 },
  { base: "/category/private-ai", layer: "Private AI and deployment", slug: "deployment-console", title: "Deployment console", parts: KIT_DC },
  { base: "/category/private-ai", layer: "Private AI and deployment", slug: "security-access", title: "Security and access", parts: KIT_SA },
  { base: "/category/evals", layer: "Testing and monitoring", slug: "usage-cost", title: "Usage and cost", parts: KIT3 },
  { base: "/category/agents", layer: "Agents and decisions", slug: "agent-run", title: "Agent run", parts: KIT4 },
];
const BASES = [...new Set(SCREENS.map((s) => s.base))];
const PARTS = SCREENS.flatMap((s) => s.parts);
const ex = "[data-kit-example]";

/** Preview and code sit behind one switch; the code is only on the page in Code view. */
async function showView(view) {
  await page.click(`[data-view="${view}"]`);
  await sleep(150);
}
const codeTabs = () => page.$$eval('[aria-label="Code format"] [role=tab]', (t) => t.map((x) => x.textContent).join());
const titles = (sel) => page.$$eval(sel, (els) => els.map((e) => e.textContent.trim()));
const sorted = (list) => [...list].sort((a, b) => a.localeCompare(b)).join();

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
const key = async (k, mod) => { if (mod) await page.keyboard.down(mod); await page.keyboard.press(k); if (mod) await page.keyboard.up(mod); await sleep(120); };
const waitText = (sel, text, timeout = 4000) => page.waitForFunction((s, t) => document.querySelector(s)?.textContent.includes(t), { timeout }, sel, text).then(() => true, () => false);

/* ------------------------- Annotation review: the kit ------------------------- */
await page.setViewport({ width: 1440, height: 1000 });
await page.goto(`${BASE}${AR}`, { waitUntil: "networkidle0" });
await page.screenshot({ path: SHOTS + "/annotation-review-kit-1440.png", fullPage: true });
{
  const cards = await page.$$eval("[data-kit-grid] [data-card]", (as) => as.map((a) => a.dataset.card));
  ok(`kit page lists its 6 components (${cards.join(", ")})`, cards.join() === KIT.join());
  const parts = await page.$eval(ex, (r) => [".fdrq", ".fdap", ".fdlt", ".fdrd", ".fdgc", ".fdam"].filter((c) => r.querySelector(c)).length);
  ok(`the example screen is composed from all 6 (${parts})`, parts === 6);
  await sleep(1200);
  const moving = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").map((a) => a.animationName ?? a.transitionProperty ?? "?"));
  ok(`nothing on the kit page moves by itself (${moving.length} running)`, moving.length === 0);
  const auto = await page.$eval(`${ex} .fdrq-switch input`, (i) => i.checked);
  ok("auto-advance starts off", auto === false);
  const tl = await page.$eval(ex, (r) => ({
    segs: r.querySelectorAll(".fdlt-lane[data-kind=consensus] .fdlt-seg").length,
    people: r.querySelectorAll(".fdlt-lane[data-kind=person]").length,
    flagged: r.querySelectorAll(".fdlt-lane[data-kind=consensus] .fdlt-seg[data-flagged]").length,
    settle: r.querySelector(".fdlt-chip--flag")?.textContent,
    boxes: r.querySelectorAll(".fdap-box").length,
  }));
  ok(`timeline: 7 consensus segments, 3 people, ${tl.flagged} to settle (${tl.settle})`, tl.segs === 7 && tl.people === 3 && tl.flagged === 3 && tl.settle === "3 to settle");
  ok(`player shows the box for the selected span (${tl.boxes})`, tl.boxes === 1);

  const side = () => page.$eval(ex, (r) => ({
    label: r.querySelector(".fdars-span-label")?.textContent,
    time: r.querySelector(".fdars-span-time")?.textContent,
    guide: r.querySelector(".fdgc-label")?.textContent,
    progress: r.querySelector(".fdrq-progress-text strong")?.textContent,
    outcome: r.querySelector(".fdrd-outcome")?.textContent,
    statuses: [...r.querySelectorAll(".fdlt-lane[data-kind=consensus] .fdlt-seg")].map((s) => s.dataset.status ?? "-").join(","),
    submit: r.querySelector(".fdrq-submit")?.disabled,
  }));
  const consensusSeg = async (i) => (await page.$$(`${ex} .fdlt-lane[data-kind=consensus] .fdlt-seg`))[i];
  await (await consensusSeg(1)).click(); await sleep(150);
  let s1 = await side();
  ok(`selecting a segment updates the side panel (${s1.label} ${s1.time}, guideline ${s1.guide})`, s1.label === "Reach" && s1.time.startsWith("00:02.2") && s1.guide === "Reach");
  await (await consensusSeg(2)).click(); await sleep(150);
  s1 = await side();
  ok(`a disputed span is flagged on the timeline (${s1.label})`, s1.label === "Grasp" && (await page.$eval(ex, (r) => r.querySelectorAll(".fdlt-lane[data-kind=consensus] .fdlt-seg")[2].hasAttribute("data-flagged"))));
  const people = await page.$$(`${ex} .fdam-person-row`);
  await people[1].click(); await sleep(100);
  const note = await page.$eval(ex, (r) => ({ open: r.querySelectorAll(".fdam-people li[data-open]").length, text: r.querySelector(".fdam-person-note")?.textContent ?? "" }));
  ok(`clicking a person on the agreement meter opens why (${note.text})`, note.open === 1 && note.text.includes("Differs on") && note.text.includes("below target"));
  await people[1].click(); await sleep(100);
  ok("clicking again closes it", (await page.$$(`${ex} .fdam-people li[data-open]`)).length === 0);
  await page.click(`${ex} .fdrq-switch input`); await sleep(50);
  ok("Submit is disabled until every span is decided", s1.submit === true && s1.progress === "0 of 7");

  const act = async (tone) => { await page.click(`${ex} .fdrd-btn[data-tone=${tone}]`); await sleep(120); };
  const pick = async (name) => { await page.evaluate((n) => [...document.querySelectorAll("[data-kit-example] .fdrd-label")].find((b) => b.textContent.startsWith(n)).click(), name); };
  await act("accepted"); await sleep(600);
  s1 = await side();
  ok(`Accept counts in the queue and review moves on the queue counts it and review moves on (${s1.progress}, now ${s1.label})`, s1.statuses.split(",")[2] === "accepted" && s1.progress === "1 of 7" && s1.label === "Pour");
  await act("fixed"); await pick("Reach"); await sleep(600);
  s1 = await side();
  ok(`Fix, then Reach, fixes Pour to Reach (${s1.statuses})`, s1.statuses.split(",")[3] === "fixed" && s1.label === "Stir");
  await act("rejected");
  await page.evaluate(() => [...document.querySelectorAll("[data-kit-example] .fdrd-reason")].find((b) => b.textContent === "Wrong boundaries").click()); await sleep(80);
  await page.click(`${ex} .fdrd-confirm`); await sleep(600);
  s1 = await side();
  ok(`Reject asks for a reason, then rejects (${s1.statuses})`, s1.statuses.split(",")[4] === "rejected" && s1.label === "No consensus");
  await act("accepted"); await pick("Pour"); await sleep(600); // no consensus: Accept opens the picker
  for (let i = 0; i < 3; i++) { await act("accepted"); await sleep(600); }
  s1 = await side();
  ok(`every span decided unlocks Submit (${s1.progress}, ${s1.statuses})`, s1.progress === "7 of 7" && s1.submit === false && !s1.statuses.includes("-"));
  await key("Enter", "Control");
  ok("Ctrl+Enter submits", await waitText(`${ex} .fdrq-submit`, "Submitted"));

  // Player and timeline share one clock.
  const clock = () => page.$eval(ex, (r) => [r.querySelector(".fdap-time strong").textContent, r.querySelector(".fdlt-clock").textContent]);
  const before = await clock();
  await page.click(`${ex} .fdap-play`); await sleep(900); await page.click(`${ex} .fdap-play`);
  const after = await clock();
  ok(`play advances the player and the timeline together (${before[0]} -> ${after[0]} / ${after[1]})`, after[0] !== before[0] && after[0] === after[1]);
  await showView("code");
  const tabs = await codeTabs();
  const code = await page.evaluate(() => document.body.textContent.includes("export function AnnotationReviewScreen"));
  ok(`example code is offered for React and Next.js (${tabs})`, tabs === "React,Next.js" && code);
}

/* ------------------- Provenance and licence trail: the kit ------------------- */
{
  await page.goto(`${BASE}${PT}`, { waitUntil: "networkidle0" });
  await page.screenshot({ path: SHOTS + "/provenance-trail-kit-1440.png", fullPage: true });
  const cards = await page.$$eval("[data-kit-grid] [data-card]", (as) => as.map((a) => a.dataset.card).join());
  const parts = await page.$eval(ex, (r) => [".fdlr", ".fdtt", ".fdal", ".fdep"].filter((c) => r.querySelector(c)).length);
  ok(`provenance kit lists its 4 components and the example uses all ${parts}`, cards === KIT2.join() && parts === 4);
  await sleep(1000);
  const moving = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
  ok(`nothing on the provenance page moves by itself (${moving} running)`, moving === 0);
  const text = (sel) => page.$eval(sel, (e) => e.textContent);
  const count = (sel) => page.$$eval(sel, (e) => e.length);

  // Licence record: versions and the terms that changed.
  await (await page.$$(`${ex} .fdlr-versions button`))[0].click(); await sleep(100);
  const old = await page.$eval(`${ex} .fdlr`, (r) => ({ first: r.querySelector(".fdlr-term-label").textContent, signed: r.querySelector(".fdlr-signed").textContent, changed: r.querySelectorAll(".fdlr-term-word s").length }));
  ok(`v2.0 shows its own terms, nothing to compare with (${old.first}; ${old.signed})`, old.first.includes("Research models only") && old.signed.startsWith("1,248") && old.changed === 0);

  // Trail: a step's consent chip opens that version in the licence record.
  await (await page.$$(`${ex} .fdtt-row`))[2].click(); await sleep(100);
  const removed = await page.$$eval(`${ex} [data-kind=removed] dd strong`, (e) => e.map((x) => Number(x.textContent.replace(",", ""))));
  ok(`opening a step closes the last one and says what was left out (${removed.join(" + ")})`, (await count(`${ex} .fdtt-detail`)) === 1 && removed.reduce((a, b) => a + b, 0) === 908);
  await page.click(`${ex} .fdtt-consent`); await sleep(100);
  const now = await page.$eval(`${ex} .fdlr`, (r) => ({ v: r.querySelector(".fdlr-versions [aria-pressed=true] strong").textContent, changed: r.querySelectorAll(".fdlr-term-word s").length }));
  ok(`the consent chip opens ${now.v} in the licence record, ${now.changed} terms marked as changed`, now.v === "v3.2" && now.changed === 2);
  await page.click(`${ex} .fdtt-btn`);
  ok("the chain check passes on an untouched trail", await waitText(`${ex} .fdtt-verdict`, "All 7 steps link up"));

  // Ledger: drag a range, filter, clear.
  const rows = () => count(`${ex} .fdal-row`);
  const all = await rows();
  const days = await page.$$(`${ex} .fdal-days button`);
  await days[0].scrollIntoView();
  const a = await days[14].boundingBox();
  const b = await days[17].boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 });
  await page.mouse.up(); await sleep(100);
  const ranged = await text(`${ex} .fdal-head p`);
  ok(`dragging across days filters the ledger (${ranged})`, all === 14 && ranged === "4 of 14 entries, 15 Dec to 18 Dec" && (await rows()) === 4);
  await page.click(`${ex} .fdal-chips [data-action=denied]`); await sleep(80);
  await page.click(`${ex} .fdal-row`); await sleep(80);
  ok("a refused entry says which clause refused it", (await rows()) === 1 && (await text(`${ex} .fdal-details`)).includes("Clause 6.1"));
  await page.click(`${ex} .fdal-clear`); await sleep(80);
  ok("Clear brings every entry back", (await rows()) === all);

  // Evidence pack: building one is itself logged.
  await (await page.$$(`${ex} .fdep-sections label`))[4].click(); await sleep(80);
  const size = await text(`${ex} .fdep-build span`);
  await page.click(`${ex} .fdep-build`);
  const done = await waitText(`${ex} .fdep`, "kitchen-actions-v4-evidence.pdf");
  ok(`leaving out a part shortens the pack (${size}); building shows a receipt and adds a ledger entry`, size === "35 pages" && done && (await rows()) === all + 1 && (await text(`${ex} .fdal-row`)).includes("Evidence pack"));

  // On their own playgrounds.
  await page.goto(`${BASE}/components/transformation-trail`, { waitUntil: "networkidle0" });
  await pick("state", "Step edited later");
  await page.click("[data-preview-card] .fdtt-btn");
  ok("an edited step breaks the chain, and the check names the step", await waitText("[data-preview-card] .fdtt-verdict", "Chain breaks at step 6, Quality checked"));
  await page.focus("[data-preview-card] .fdtt-compare input"); await page.keyboard.press("ArrowLeft"); await sleep(50);
  ok("the before and after handle moves with the arrow keys", (await page.$eval("[data-preview-card] .fdtt-compare", (e) => e.style.getPropertyValue("--at"))) === "49%");
  await page.goto(`${BASE}/components/evidence-pack`, { waitUntil: "networkidle0" });
  const hidden = await count("[data-preview-card] .fdep-redacted");
  await page.click("[data-preview-card] .fdep-switch"); await sleep(80);
  ok("Black out names covers the signature, and switching it off shows it", hidden === 1 && (await count("[data-preview-card] .fdep-redacted")) === 0 && (await text("[data-preview-card] .fdep-cover")).includes("Priya Nair"));
}

/* --------------------------- Deployment console: the kit --------------------- */
{
  await page.goto(`${BASE}${DC}`, { waitUntil: "networkidle0" });
  await page.screenshot({ path: SHOTS + "/deployment-console-kit-1440.png", fullPage: true });
  const cards = await page.$$eval("[data-kit-grid] [data-card]", (as) => as.map((a) => a.dataset.card).join());
  const parts = await page.$eval(ex, (r) => [".fdmp", ".fdtc", ".fdts", ".fdll"].filter((c) => r.querySelector(c)).length);
  await sleep(1500);
  const moving = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
  ok(`deployment kit lists its 4 components, the example uses all ${parts}, nothing moves by itself (${moving} running)`, cards === KIT_DC.join() && parts === 4 && moving === 0);
  const text = (sel) => page.$eval(sel, (e) => e.textContent);
  const count = (sel) => page.$$eval(sel, (e) => e.length);
  const clickText = (sel, t) => page.evaluate((s, x) => [...document.querySelectorAll(s)].find((e) => e.checkVisibility() && e.textContent.includes(x)).click(), sel, t);

  // Picking a model on the plan swaps everything below.
  await clickText(`${ex} .fdmp-model`, "Policy search"); await sleep(150);
  const search = { h: await text(`${ex} .fddc-model`), v: await text(`${ex} .fdts-name strong`), off: await count(`${ex} .fdtc-layers li:not([data-on])`) };
  ok(`picking a model on the plan swaps versions and encryption (${JSON.stringify(search)})`, search.h === "Policy search" && search.v === "v5.0" && search.off === 1);
  await page.click(`${ex} .fdmp-alert`); await sleep(150);
  ok("the warning jumps to the model that needs a look", (await text(`${ex} .fddc-model`)) === "Ward notes");

  // Logs: level filter, folded repeats, details, a moment on the chart.
  await clickText(`${ex} .fdll-levels button`, "Errors"); await sleep(80);
  const errorLines = await count(`${ex} .fdll-lines li`);
  await page.click(`${ex} button.fdll-line`); await sleep(80);
  ok(`Errors folds 7 errors into ${errorLines} line(s) and opens one for its numbers`, errorLines === 1 && (await text(`${ex} .fdll-count`)) === "7 times" && (await text(`${ex} .fdll-facts`)).includes("Memory needed"));
  await clickText(`${ex} .fdll-filtered button`, "Clear"); await sleep(80);
  await page.evaluate(() => [...document.querySelectorAll("[data-kit-example] .fdll-bars button")].find((b) => b.title.includes("errors")).click()); await sleep(80);
  const picked = await text(`${ex} .fdll-filtered`);
  ok(`picking a bar shows only that moment (${picked})`, /^\d of 54 lines, 14:/.test(picked));
  await clickText(`${ex} .fdll-filtered button`, "Clear"); await sleep(80);

  // Traffic: keyboard draft, reset, then roll back.
  await page.focus(`${ex} .fdts-edge`); await key("PageUp");
  const draft = await text(`${ex} .fdts-foot p`);
  await clickText(`${ex} .fdts-quiet`, "Reset"); await sleep(80);
  ok(`moving the edge is only a draft (${draft})`, draft === "Not applied yet: v2.4 20%, v2.3 80%" && (await text(`${ex} .fdts-share`)) === "10%");
  const e = await (await page.$(`${ex} .fdts-edge`)).boundingBox();
  const barBox = await (await page.$(`${ex} .fdts-bar`)).boundingBox();
  await page.mouse.move(e.x + e.width / 2, e.y + e.height / 2); await page.mouse.down();
  await page.mouse.move(barBox.x + barBox.width / 2, e.y + e.height / 2, { steps: 5 }); await page.mouse.up(); await sleep(80);
  ok("the edge can be dragged", (await text(`${ex} .fdts-share`)) === "50%");
  await clickText(`${ex} .fdts-quiet`, "Reset");
  await page.click(`${ex} [aria-label="Roll back to v2.3"]`); await sleep(80);
  ok("rolling back asks first", (await text(`${ex} .fdts-ask strong`)) === "Send all traffic to v2.3?" && (await text(`${ex} .fdts-share`)) !== "0%");
  await clickText(`${ex} .fdts-main`, "Roll back");
  const rolled = await waitText(`${ex} .fdts-foot p`, "All traffic is on v2.3.");
  const plan = await text(`${ex} .fdmp-head`);
  const lines = await text(`${ex} .fdll-lines`);
  ok("rolling back clears the warning on the plan and is written to the log", rolled && plan.includes("All 5 healthy") && lines.includes("Moved traffic: 100% to v2.3"));
  await clickText(`${ex} .fdts-quiet`, "Undo");
  ok("Undo brings the split back", (await waitText(`${ex} .fdts-foot p`, "Back to the split before.")) && (await text(`${ex} .fdts-share`)) === "10%");

  // Attestation and following, on their own playgrounds.
  await page.click(`${ex} .fdtc-check`); await sleep(100);
  const asking = await text(`${ex} .fdtc-verdict strong`);
  ok(`Check again asks the machine and updates the time (${asking})`, asking.startsWith("Asking") && (await waitText(`${ex} .fdtc-verdict`, "Checked just now")));
  await page.goto(`${BASE}/components/trust-check`, { waitUntil: "networkidle0" });
  await pick("state", "Build changed");
  ok("a changed build is named and drawn in red", (await text("[data-preview-card] .fdtc-verdict strong")) === "This is not the build you approved" && (await count("[data-preview-card] .fdtc-cells [data-differs]")) > 20);
  await page.goto(`${BASE}/components/live-logs`, { waitUntil: "networkidle0" });
  const card = "[data-preview-card]";
  const total = () => page.$$eval(`${card} .fdll-levels span`, (s) => s.reduce((n, x) => n + Number(x.textContent), 0));
  const n0 = await total(); await sleep(1500); const n1 = await total();
  await page.click(`${card} .fdll-follow`); await sleep(1500);
  await page.$eval(`${card} .fdll-scroll`, (el) => { el.scrollTop = 0; });
  const jump = await page.waitForSelector(`${card} .fdll-jump`, { timeout: 4000 }).then(() => true, () => false);
  const held = await page.$eval(`${card} .fdll-scroll`, (el) => el.scrollTop);
  await page.click(`${card} .fdll-follow`); await sleep(100);
  const n2 = await total(); await sleep(1500); const n3 = await total();
  ok(`Follow adds lines only until Pause (${n0}, ${n1}, then ${n2}, ${n3}) and holds still when scrolled up`, n0 === n1 && n2 > n1 && n2 === n3 && jump && held === 0);
}

/* ----------------------- Security and access: the kit ----------------------- */
{
  await page.goto(`${BASE}${SA}`, { waitUntil: "networkidle0" });
  await page.screenshot({ path: SHOTS + "/security-access-kit-1440.png", fullPage: true });
  const cards = await page.$$eval("[data-kit-grid] [data-card]", (as) => as.map((a) => a.dataset.card).join());
  const parts = await page.$eval(ex, (r) => [".fdsp", ".fdpm", ".fdzm", ".fdkc", ".fdcs", ".fdax"].filter((c) => r.querySelector(c)).length);
  ok(`security kit lists its 6 components and the example uses all ${parts}`, cards === KIT_SA.join() && parts === 6);
  await sleep(1000);
  const moving = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
  ok(`nothing on the security page moves by itself (${moving} running)`, moving === 0);
  const text = (sel) => page.$eval(sel, (e) => e.textContent);
  const count = (sel) => page.$$eval(sel, (e) => e.length);
  const clickText = (sel, t) => page.evaluate((s, x) => [...document.querySelectorAll(s)].find((b) => b.checkVisibility() && b.textContent.includes(x)).click(), sel, t);
  const logged = () => page.$eval(`${ex} .fdax-go span`, (e) => Number(e.textContent.replace(/\D/g, "")));
  const atStart = await logged();

  // Sign-on: the answer follows the email, the rule and the domain.
  const answer = () => page.$eval(`${ex} .fdsp-check`, (e) => `${e.dataset.tone}: ${[...e.querySelectorAll(".fdsp-path li")].map((l) => l.lastElementChild.textContent).join(" > ")}`);
  const a1 = await answer();
  await clickText(`${ex} .fdsp-rule label`, "Can use it"); await sleep(80);
  const a2 = await answer();
  await page.click(`${ex} .fdsp-field button`); await page.focus(`${ex} .fdsp-field input`); await page.keyboard.type("sam@gmail.com"); await sleep(80);
  const a3 = await answer();
  await page.click(`${ex} .fdsp-field button`); await page.focus(`${ex} .fdsp-field input`); await page.keyboard.type("jonas.lind@calder-research.eu"); await sleep(80);
  const a4 = await answer();
  await clickText(`${ex} .fdsp-btn`, "Verify"); await sleep(80); await clickText(`${ex} .fdsp-btn`, "Check record");
  await page.waitForFunction((s) => document.querySelectorAll(s).length === 2, { timeout: 4000 }, `${ex} .fdsp-domains [data-tone=ok]`); await sleep(80);
  const a5 = await answer();
  ok(`the email check answers (${[a1, a2, a3, a4, a5].join("; ")})`, a1 === "ok: Amara Okafor > Entra ID > Reviewer" && a2.includes("Entra ID or password") && a3.startsWith("blocked") && a4.includes("Email link") && a5 === "warn: Jonas Lind > Entra ID or password > Member");
  ok("changing the rule and verifying a domain are both in the audit log", (await logged()) === atStart + 2);

  // Roles: a sensitive change warns with the number of people, Undo drops it, Save logs it.
  const cell = (label) => `${ex} .fdpm-cell[aria-label^="${label}"]`;
  await page.click(cell("Member, Read others' chats")); await sleep(80);
  const bar = await text(`${ex} .fdpm-bar`);
  await clickText(`${ex} .fdpm-bar button`, "Undo"); await sleep(80);
  const undone = (await count(`${ex} .fdpm-bar`)) === 0;
  await page.click(cell("Builder, Export the audit log")); await sleep(60);
  await clickText(`${ex} .fdpm-bar button`, "Save");
  await page.waitForFunction((s) => !document.querySelector(s), { timeout: 4000 }, `${ex} .fdpm-bar`);
  const label = await page.$eval(cell("Builder, Export the audit log"), (e) => e.getAttribute("aria-label"));
  ok(`role changes wait, warn and save (${bar}; ${label})`, bar.includes("1 change for 358 people") && bar.includes("opens on approval to 358 people") && undone && label.endsWith("Needs approval") && (await logged()) === atStart + 3);

  // Map: data shows its route, a closed place what was stopped.
  await clickText(`${ex} .fdzm-data button`, "Audit log"); await sleep(80);
  const route = await text(`${ex} .fdzm-line`);
  const arc = await count(`${ex} .fdzm-arc`);
  await clickText(`${ex} .fdzm-closed button`, "Virginia"); await sleep(80);
  const closed = await text(`${ex} .fdzm-line`);
  ok(`the map draws a route (${route}) and explains a closed place (${closed})`, arc === 1 && route.includes("Stored in Stockholm, backed up in Rotterdam") && closed.includes("11 attempts stopped"));

  // Keys: rotating cuts new teeth; cutting access asks, then can be undone.
  const teeth = () => page.$eval(`${ex} .fdkc-key`, (e) => [...e.querySelectorAll("rect")].map((x) => x.getAttribute("height")).join());
  const t0 = await teeth();
  await page.click(`${ex} .fdkc-acts button`);
  await waitText(`${ex} .fdkc-keys li`, "New key in 90 days");
  const t1 = await teeth();
  await (await page.$$(`${ex} .fdkc-acts [data-quiet]`))[1].click(); await sleep(80);
  const asks = await text(`${ex} .fdkc-confirm`);
  await page.click(`${ex} .fdkc-confirm [data-danger]`);
  const cut = await waitText(`${ex} li[data-suspended]`, "Tuned model weights can't be read");
  await clickText(`${ex} .fdkc-acts button`, "Restore access");
  await page.waitForFunction((s) => !document.querySelector(s), { timeout: 4000 }, `${ex} li[data-suspended]`);
  ok(`rotating changes the key's teeth; cutting access asks first and can be restored`, t0 !== t1 && asks.includes("can't be read by anyone") && cut && (await logged()) === atStart + 6);

  // Certificates: dates in words, scope, and asking for a report.
  await clickText(`${ex} .fdcs-item`, "SOC 2"); await sleep(80);
  const soc = await text(`${ex} li[data-open] .fdcs-item`);
  await clickText(`${ex} .fdcs-btn`, "Ask for the report");
  ok(`a certificate opens with its scope and the report can be asked for (${soc})`, soc.includes("Ends in 40 days") && (await waitText(`${ex} .fdcs-ask`, "Asked for")));

  // Export: the file that downloads is the file described.
  await page.evaluate(() => {
    window.__blobs = [];
    const make = URL.createObjectURL;
    URL.createObjectURL = (b) => { window.__blobs.push(b); return make.call(URL, b); };
    HTMLAnchorElement.prototype.click = function () { window.__name = this.download; };
  });
  await clickText(`${ex} .fdax-cats button`, "Sign-ins"); await page.click(`${ex} .fdax-hide input`); await sleep(80);
  const wanted = await logged();
  await page.click(`${ex} .fdax-go`);
  await waitText(`${ex} .fdax-receipt`, "SHA-256");
  const file = await page.evaluate(async () => {
    const t = await window.__blobs[0].text();
    const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
    return { t, hash, name: window.__name, shown: document.querySelector("[data-kit-example] .fdax-receipt code").title };
  });
  const lines = file.t.trim().split("\n");
  ok(`the exported file matches (${file.name}, ${lines.length - 1} events)`, lines.length - 1 === wanted && lines[0] === "time,actor,action,target,result,ip" && !file.t.includes("session.started") && !/\d+\.\d+\.\d+\.\d+/.test(file.t) && file.t.includes("role.updated") && file.shown.endsWith(file.hash) && file.name.endsWith(".csv"));

  // The boundary switch sits outside the stage and swaps the map.
  await page.goto(`${BASE}/components/residency-map`, { waitUntil: "networkidle0" });
  await page.click("[data-preview-top] [data-region=in]"); await sleep(200);
  const india = await text("[data-preview-card] .fdzm");
  await pick("state", "Outside the boundary");
  ok("the boundary switch sits above the card; a stray backup is called out", india.includes("Everything stays in India") && india.includes("Mumbai") && (await text("[data-preview-card] .fdzm-head")).includes("1 kind of data outside India"));
}

/* --------------------------- Usage and cost: the kit -------------------------- */
{
  await page.goto(`${BASE}${UC}`, { waitUntil: "networkidle0" });
  await page.screenshot({ path: SHOTS + "/usage-cost-kit-1440.png", fullPage: true });
  const text = (sel) => page.$eval(sel, (e) => e.textContent);
  const cards = await page.$$eval("[data-kit-grid] [data-card]", (as) => as.map((a) => a.dataset.card).join());
  const parts = await page.$eval(ex, (r) => [".fdusf", ".fdul", ".fducb", ".fdual"].filter((c) => r.querySelector(c)).length);
  ok(`usage kit lists its 4 components and the example uses all ${parts}`, cards === KIT3.join() && parts === 4);
  await sleep(1000);
  const moving = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
  ok(`nothing on the usage page moves by itself (${moving} running)`, moving === 0);

  // Every split adds up to the same total.
  const splits = [];
  for (const tab of await page.$$(`${ex} .fducb-tabs button`)) {
    await tab.click(); await sleep(60);
    splits.push(await page.$$eval(`${ex} .fducb-row > strong`, (e) => e.reduce((a, x) => a + Number(x.textContent.replace(/\D/g, "")), 0)));
  }
  const spent = Number((await text(`${ex} .fdul-amount strong`)).replace(/\D/g, ""));
  ok(`model, team and feature all add up to the amount spent (${splits.join(", ")}; ${spent})`, splits.length === 3 && splits.every((s) => s === spent));

  // Dragging the limit moves the date, the forecast's line and the alerts.
  const pace0 = await text(`${ex} .fdul-pace`);
  const over0 = await text(`${ex} .fdusf-sub`);
  const handle = await page.$(`${ex} .fdul-handle`);
  await handle.scrollIntoView();
  const h = await handle.boundingBox();
  await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
  await page.mouse.down();
  await page.mouse.move(h.x + h.width / 2 - 40, h.y + h.height / 2, { steps: 6 });
  await page.mouse.up(); await sleep(100);
  const dragged = Number(await page.$eval(`${ex} .fdul-handle`, (e) => e.getAttribute("aria-valuenow")));
  const line = await text(`${ex} .fdusf-limit`);
  ok(`dragging the limit down (${dragged}) brings the date forward and moves the forecast's line (${pace0} -> ${await text(`${ex} .fdul-pace`)}; ${line})`, dragged < 20000 && dragged % 500 === 0 && (await text(`${ex} .fdul-pace`)) !== pace0 && line.replace(/\D/g, "") === String(dragged) && (await text(`${ex} .fdusf-sub`)) !== over0);
  await page.focus(`${ex} .fdul-handle`);
  for (let i = 0; i < 3; i++) await key("PageUp");
  ok(`Page Up raises the limit until the month is on track (${await text(`${ex} .fdul-pace`)})`, (await text(`${ex} .fdul-pace`)).startsWith("On track") && (await text(`${ex} .fdusf-sub`)).includes("under the limit"));

  // The breakdown filters the forecast; an alert's button does the same.
  const title = () => text(`${ex} .fdusf h3`);
  await (await page.$$(`${ex} .fducb-row`))[0].click(); await sleep(80);
  const t1 = await title();
  await (await page.$$(`${ex} .fducb-row`))[0].click(); await sleep(80);
  const t2 = await title();
  await page.click(`${ex} .fdual-go`); await sleep(120);
  const t3 = await title();
  const tab = await text(`${ex} .fducb-tabs [aria-pressed=true]`);
  ok(`opening an item shows its own forecast (${t1}), closing it goes back (${t2}), an alert opens its cause (${t3}, ${tab})`, t1 !== "All spend" && t2 === "All spend" && t3 === "Task planner" && tab === "Feature" && !!(await page.$(`${ex} .fducb-parts`)));

  // On their own playgrounds.
  await page.goto(`${BASE}/components/spend-forecast`, { waitUntil: "networkidle0" });
  const card = "[data-preview-card]";
  await page.focus(`${card} .fdusf-plot`);
  for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowLeft");
  await sleep(80);
  const tip = await text(`${card} .fdusf-tip`);
  ok(`arrow keys walk the days, and the marked one says why (${tip})`, tip.startsWith("16 Dec") && tip.includes("1,900 times"));
  await page.keyboard.press("Escape");
  await page.evaluate(() => [...document.querySelectorAll("[data-preview-card] .fdusf-views button")][1].click()); await sleep(80);
  const bars = await page.$$eval(`${card} .fdusf-bars span`, (b) => [b.length, b.filter((x) => x.hasAttribute("data-expected")).length].join());
  ok(`Per day shows 31 bars, 9 of them expected (${bars})`, bars === "31,9");

  await page.goto(`${BASE}/components/spend-alerts`, { waitUntil: "networkidle0" });
  const bells = () => page.$$eval(`${card} .fdual-point`, (b) => b.map((x) => x.getAttribute("aria-valuenow")).join());
  const b0 = await bells();
  const bell = await (await page.$$(`${card} .fdual-point`))[1].boundingBox();
  const rail = await (await page.$(`${card} .fdual-track`)).boundingBox();
  await page.mouse.move(bell.x + 14, bell.y + 14); await page.mouse.down();
  await page.mouse.move(rail.x + rail.width * 0.65, bell.y + 14, { steps: 6 }); await page.mouse.up(); await sleep(80);
  const b1 = await bells();
  await page.click(`${card} .fdual-add`); await sleep(80);
  const b2 = await bells();
  await page.click(`${card} .fdual-remove`); await sleep(80);
  ok(`bells drag in steps of five (${b0} -> ${b1}), Add places one (${b2}), Remove takes it away`, b1 === "50,65,95" && b2.split(",").length === 4 && (await bells()) === b1);
  while (await page.$(`${card} .fdual-done`)) { await page.click(`${card} .fdual-done`); await sleep(50); }
  ok("Done clears the alerts", (await text(`${card} .fdual`)).includes("Nothing needs you right now"));

  await page.goto(`${BASE}/components/spend-limit`, { waitUntil: "networkidle0" });
  await pick("state", "No limit set");
  await page.click(`${card} .fdul-set`); await sleep(80);
  ok(`Set a limit starts above what is expected (${await text(`${card} .fdul-amount`)})`, (await text(`${card} .fdul-pace`)).startsWith("On track"));
}

/* ----------------------------- Agent run: the kit ---------------------------- */
{
  await page.goto(`${BASE}${AG}`, { waitUntil: "networkidle0" });
  await page.screenshot({ path: SHOTS + "/agent-run-kit-1440.png", fullPage: true });
  const text = (sel) => page.$eval(sel, (e) => e.textContent);
  const count = (sel) => page.$$eval(sel, (e) => e.length);
  const click = async (sel, wait = 100) => { await page.click(sel); await sleep(wait); };
  const cards = await page.$$eval("[data-kit-grid] [data-card]", (as) => as.map((a) => a.dataset.card).join());
  const parts = await page.$eval(ex, (r) => [".fdrc", ".fdrs", ".fdsr", ".fdrm"].filter((c) => r.querySelector(c)).length);
  ok(`agent run kit lists its 4 components and the example uses all ${parts}`, cards === KIT4.join() && parts === 4);
  const look = () => page.$eval(ex, (r) => r.textContent);
  const a = await look(); await sleep(1200);
  const moving = await page.evaluate(() => document.getAnimations().filter((x) => x.playState === "running").length);
  ok(`the run waits for Resume (${moving} animations)`, a === (await look()) && moving === 0 && (await text(`${ex} .fdrc-text strong`)) === "Skipper is paused");

  // Reasoning: sources, and another pick changes the plan.
  await click(`${ex} .fdsr-fact`);
  ok("marked words open the source they rest on", (await text(`${ex} .fdsr-source`)).includes("Oakline contract, page 4"));
  await click(`${ex} .fdsr-use[aria-label^="Use Blue Passage"]`);
  const steps = () => page.$$eval(`${ex} .fdrs-list > li`, (l) => l.map((x) => `${x.querySelector("strong").textContent}:${x.dataset.state}`));
  ok("picking another sailing changes the step ahead", (await steps())[5] === "Book Blue Passage:current" && (await text(`${ex} .fdsr-picked`)) === "Picked by Mara");

  // Steps, reasoning and meter share the open step.
  await (await page.$$(`${ex} .fdrs-row`))[3].click(); await sleep(100);
  const calls = await page.$$eval(`${ex} .fdrs-detail > ul > li`, (l) => l.map((x) => x.dataset.state).join());
  ok(`the retried step shows its failed call and a loop (${calls})`, calls === "done,failed,done" && (await count(`${ex} .fdrs-loop`)) === 1);
  ok("the reasoning and the meter follow the open step", (await text(`${ex} .fdsr h3`)) === "Compared other sailings" && (await text(`${ex} .fdrm-figure[data-kind=time]`)) === "48sCompared other sailings");

  // Resume, take over, mark done, hand back.
  await click(`${ex} .fdrc-btn[data-kind=pause]`, 1200);
  ok("Resume moves the run on, opens the step in hand and locks the pick", (await text(`${ex} .fdsr h3`)) === "Book Blue Passage" && (await count(`${ex} .fdrs-detail li[data-state=current]`)) === 1 && (await count(`${ex} .fdsr-use`)) === 0);
  await click(`${ex} .fdrc-switch [data-side=person]`);
  const held = await look(); await sleep(700);
  ok("Take over holds the run", held === (await look()) && (await text(`${ex} .fdrc-text strong`)) === "You have control");
  await click(`${ex} .fdrs-action[data-kind=done]`);
  ok("a step done by hand carries the person's name", (await text(`${ex} .fdrs-list > li:nth-child(6)`)).includes("Done by Mara Lindqvist"));
  await click(`${ex} .fdrc-switch [data-side=agent]`);
  await page.type(`${ex} .fdrc-drawer textarea`, "Booked by phone.");
  await click(`${ex} .fdrc-drawer [data-kind=primary]`);
  ok("handing back passes the note on", (await text(`${ex} .fdrc-text`)).includes("Booked by phone."));

  // Stop after this step, then run again to the end.
  await click(`${ex} .fdrc-btn[data-kind=stop]`);
  ok("Stop says what stays done first", (await text(`${ex} .fdrc-drawer`)).includes("3 of 3 containers booked"));
  await page.evaluate(() => [...document.querySelectorAll("[data-kit-example] .fdrc-drawer button")].find((b) => b.textContent === "Stop after this step").click());
  ok("it finishes the step, then stops", (await waitText(`${ex} .fdrc-text`, "Run stopped", 8000)) && (await steps()).slice(-2).join() === "Told the customers:done,Update the delivery dates:skipped");
  await page.evaluate(() => [...document.querySelectorAll("[data-kit-example] .fdrc-btn")].find((b) => b.textContent === "Run again").click());
  for (let i = 0; i < 2; i++) await click(`${ex} .fdrm-stepper button:first-child`, 60);
  ok("the run pauses at its cost limit", (await waitText(`${ex} .fdrm-limit`, "Limit reached", 15000)) && (await text(`${ex} .fdrc-text`)).includes("Reached the cost limit"));
  for (let i = 0; i < 2; i++) await click(`${ex} .fdrm-stepper button:last-child`, 60);
  await click(`${ex} .fdrc-btn[data-kind=pause]`);
  ok("raising the limit lets it finish", (await waitText(`${ex} .fdrc-text`, "Skipper is done", 20000)) && (await text(`${ex} .fdrs-head p`)) === "8 of 8 done");

  // The playground's own Play control.
  await page.goto(`${BASE}/components/run-steps`, { waitUntil: "networkidle0" });
  const s0 = await text("[data-preview-card] .fdrs"); await sleep(500);
  const still = s0 === (await text("[data-preview-card] .fdrs"));
  await click("[data-preview-top] [data-run-player]", 900);
  ok("Run steps plays only when asked, from a button outside the stage", still && s0 !== (await text("[data-preview-card] .fdrs")));
}

/* ------------------------- Each component's playground ------------------------ */
const PLAYGROUNDS = {
  "review-queue-bar": { root: ".fdrq", variants: [["Bar", "bar"], ["Floating", "floating"], ["Minimal", "minimal"]], states: ["Ready to submit", "Submitting", "Submitted", "Submit failed"] },
  "annotation-player": { root: ".fdap", variants: [["Default", "default"], ["Overlay", "overlay"], ["Minimal", "minimal"]], states: ["Loading", "Couldn't load"] },
  "label-timeline": { root: ".fdlt", variants: [["Tracks", "tracks"], ["Compact", "compact"]], states: ["Reviewed", "Loading", "No labels yet"] },
  "review-decision": { root: ".fdrd", variants: [["Buttons", "buttons"], ["Segmented", "segmented"], ["Compact", "compact"]], states: ["Decided", "Saving", "Disabled"] },
  "guideline-card": { root: ".fdgc", variants: [["Card", "card"], ["Inline", "inline"], ["Callout", "callout"]], states: ["Rule changed", "Loading"] },
  "agreement-meter": { root: ".fdam", variants: [["Ring", "ring"], ["Bar", "bar"], ["Badge", "badge"]], states: ["Low agreement", "Loading"] },
  "licence-record": { root: ".fdlr", variants: [["Deed", "deed"], ["Panel", "panel"], ["Strip", "strip"]], states: ["Ending soon", "Withdrawn", "Loading"] },
  "transformation-trail": { root: ".fdtt", variants: [["Ribbon", "ribbon"], ["Rail", "rail"], ["Strip", "strip"]], states: ["Step edited later", "No steps yet", "Loading"] },
  "access-ledger": { root: ".fdal", variants: [["Table", "table"], ["Feed", "feed"], ["Recent", "recent"]], states: ["No entries yet", "Loading"] },
  "evidence-pack": { root: ".fdep", variants: [["Builder", "builder"], ["Panel", "panel"], ["Bar", "bar"]], states: ["Building", "Built", "Failed"] },
  "model-placement": { root: ".fdmp", variants: [["Floor plan", "plan"], ["List", "list"], ["Panel", "panel"]], states: ["All healthy", "A model is down", "Nothing deployed", "Loading"] },
  "trust-check": { root: ".fdtc", variants: [["Card", "card"], ["Rows", "rows"], ["Badge", "badge"]], states: ["Build changed", "Check ran out", "Memory not encrypted", "Checking", "Loading"] },
  "traffic-split": { root: ".fdts", variants: [["Flow", "flow"], ["List", "list"], ["Bar", "bar"]], states: ["One version live", "Change fails", "View only", "Loading"] },
  "live-logs": { root: ".fdll", variants: [["Console", "console"], ["Errors", "errors"], ["Tail", "tail"]], states: ["No errors", "Connection lost", "No lines yet", "Loading"] },
  "sign-on-policy": { root: ".fdsp", variants: [["Panel", "panel"], ["Email check", "check"], ["Strip", "strip"]], states: ["Certificate ending", "Not connected", "Loading"] },
  "role-matrix": { root: ".fdpm", variants: [["Matrix", "matrix"], ["One role", "single"], ["Compare", "compare"]], states: ["Read only", "Loading"] },
  "residency-map": { root: ".fdzm", variants: [["Map", "map"], ["Ledger", "ledger"], ["Mini", "mini"]], states: ["Outside the boundary", "Loading"] },
  "key-custody": { root: ".fdkc", variants: [["List", "list"], ["Cards", "cards"], ["Compact", "compact"]], states: ["Rotation overdue", "Loading"] },
  "certification-shelf": { root: ".fdcs", variants: [["Timeline", "timeline"], ["Seals", "seals"], ["Row", "row"]], states: ["One expired", "Loading"] },
  "audit-export": { root: ".fdax", variants: [["Panel", "panel"], ["Split", "split"], ["Bar", "bar"]], states: ["Nothing logged", "Loading"] },
  "spend-forecast": { root: ".fdusf", variants: [["Chart", "chart"], ["Tile", "tile"], ["Inline", "inline"]], states: ["Early in the month", "Nothing spent", "Loading"] },
  "spend-limit": { root: ".fdul", variants: [["Meter", "meter"], ["Dial", "dial"], ["Strip", "strip"]], states: ["On track", "Over the limit", "No limit set", "Loading"] },
  "cost-breakdown": { root: ".fducb", variants: [["Ribbon", "ribbon"], ["Bars", "bars"], ["Receipt", "receipt"]], states: ["Nothing spent", "Loading"] },
  "spend-alerts": { root: ".fdual", variants: [["Rail", "rail"], ["Inbox", "inbox"], ["Banner", "banner"]], states: ["All clear", "No alerts set", "Loading"] },
  "run-controls": { root: ".fdrc", variants: [["Bar", "bar"], ["Panel", "panel"], ["Pill", "pill"]], states: ["Paused", "You have control", "Stopped", "Done"] },
  "run-steps": { root: ".fdrs", variants: [["Thread", "thread"], ["Table", "table"], ["Now", "now"]], states: ["Paused", "You have control", "Step failed", "Finished", "No steps yet", "Loading"] },
  "step-reasoning": { root: ".fdsr", variants: [["Note", "note"], ["Margin", "margin"], ["Line", "line"]], states: ["Changed by a person", "Loading"] },
  "run-meter": { root: ".fdrm", variants: [["Ribbon", "ribbon"], ["Receipt", "receipt"], ["Line", "line"]], states: ["Close to the limit", "Limit reached", "Finished", "Nothing used yet", "Loading"] },
};
for (const [slug, P] of Object.entries(PLAYGROUNDS)) {
  const screen = SCREENS.find((s) => s.parts.includes(slug));
  await page.goto(`${BASE}/components/${slug}`, { waitUntil: "networkidle0" });
  const sel = `[data-preview-card] ${P.root}`;
  const seen = [];
  for (const [label, value] of P.variants) {
    await pick("variant", label);
    seen.push((await page.$eval(sel, (e) => e.dataset.variant)) === value);
  }
  await pick("variant", P.variants[0][0]);
  const sizes = [];
  for (const label of ["Compact", "Roomy", "Default"]) { await pick("size", label); sizes.push(await page.$eval(sel, (e) => e.dataset.size)); }
  let states = 0;
  for (const label of P.states) { await pick("state", label); if (await page.$(sel)) states++; }
  await resetAxis("state");
  await showView("code");
  const tabs = await codeTabs();
  const crumbs = await page.$eval('nav[aria-label="Breadcrumb"]', (n) => n.textContent.replace(/\s/g, ""));
  ok(`${slug}: ${P.variants.length} variants, sizes ${sizes.join("/")}, ${states} states, ${tabs}, ${crumbs}`, seen.every(Boolean) && sizes.join() === "sm,lg,md" && states === P.states.length && tabs === "React,Next.js,CSS,TypeScript" && crumbs.startsWith(`Components${screen.layer}`.replace(/\s/g, "")));
}

// Component behaviour.
{
  await page.goto(`${BASE}/components/review-decision`, { waitUntil: "networkidle0" });
  const card = "[data-preview-card]";
  const out = () => page.$eval(`${card} .fdrd`, (r) => r.querySelector(".fdrd-outcome-line")?.textContent ?? "");
  const by = () => page.$eval(`${card} .fdrd`, (r) => r.querySelector(".fdrd-by")?.textContent ?? "");
  const undoBtn = async () => { await page.click(`${card} .fdrd-undo`); await sleep(80); };
  const hints = await page.$$eval(`${card} .fdrd kbd`, (k) => k.length);
  await page.click(`${card} .fdrd-btn[data-tone=accepted]`); await sleep(80);
  const a = await out(); const who = await by();
  await undoBtn(); const u = await out();
  await page.click(`${card} .fdrd-btn[data-tone=fixed]`);
  await page.evaluate(() => [...document.querySelectorAll("[data-preview-card] .fdrd-label")].find((b) => b.textContent.startsWith("Reach")).click()); await sleep(80);
  const f = await out();
  await undoBtn();
  await page.click(`${card} .fdrd-btn[data-tone=rejected]`);
  await page.evaluate(() => [...document.querySelectorAll("[data-preview-card] .fdrd-reason")].find((b) => b.textContent === "Privacy issue").click());
  await page.click(`${card} .fdrd-confirm`); await sleep(100);
  const r = await out();
  ok(`decision by click: "${a}" (${who}), Undo, "${f}", "${r}"`, a === "Accepted asGrasp" && who.startsWith("Priya Nair") && u === "" && f === "Fixed toReach" && r === "RejectedPrivacy issue");
  await undoBtn();
  await page.keyboard.press("a"); await page.keyboard.press("r"); await sleep(80);
  ok(`no key hints and no letter shortcuts (${hints} hints)`, hints === 0 && (await out()) === "" && !(await page.$(`${card} .fdrd-drawer`)));

  await page.goto(`${BASE}/components/label-timeline`, { waitUntil: "networkidle0" });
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
  // Call recording: waveform, colour-only short spans, readout on hover.
  await page.evaluate(() => [...document.querySelectorAll("button, [role=radio]")].find((b) => b.checkVisibility() && b.textContent.trim() === "Support call").click()); await sleep(250);
  const call = await page.$eval(`${card} .fdlt`, (r) => ({ bars: r.querySelectorAll(".fdlt-wave rect").length, colorOnly: [...r.querySelectorAll(".fdlt-lane[data-kind=consensus] .fdlt-seg")].filter((s) => s.dataset.fit !== "full").length, clipped: [...r.querySelectorAll(".fdlt-seg-name")].filter((n) => n.scrollWidth > n.clientWidth + 1).length }));
  ok(`a call shows its waveform (${call.bars} bars), ${call.colorOnly} short spans colour-only, ${call.clipped} names clipped`, call.bars > 40 && call.colorOnly >= 2 && call.clipped === 0);
  await (await page.$$(`${card} .fdlt-lane[data-kind=consensus] .fdlt-seg[data-fit=color]`))[0].hover(); await sleep(100);
  const read = await page.$eval(`${card} .fdlt-readout`, (e) => e.textContent);
  ok(`hovering a colour-only span names it in the readout (${read.slice(0, 40)})`, read.includes("Overtalk") || read.includes("Greeting"));
  await page.evaluate(() => [...document.querySelectorAll("button, [role=radio]")].find((b) => b.checkVisibility() && b.textContent.trim() === "Video clip").click()); await sleep(250);
  await (await page.$$("[data-preview-card] .fdlt-lane[data-kind=consensus] .fdlt-seg"))[5].click(); await sleep(100);
  const sel = await page.$$eval("[data-preview-card] .fdlt-lane[data-kind=consensus] .fdlt-seg", (s) => s.findIndex((x) => x.getAttribute("aria-pressed") === "true"));
  await page.keyboard.press("ArrowLeft");
  const focused = await page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? "");
  ok(`segments select, arrows move along a track (${sel}; ${focused.slice(0, 30)})`, sel === 5 && focused.startsWith("Consensus: Stir"));

  await page.goto(`${BASE}/components/annotation-player`, { waitUntil: "networkidle0" });
  const t0 = await page.$eval("[data-preview-card] .fdap-time strong", (e) => e.textContent);
  await page.click("[data-preview-card] .fdap-play"); await sleep(800); await page.click("[data-preview-card] .fdap-play");
  const t1 = await page.$eval("[data-preview-card] .fdap-time strong", (e) => e.textContent);
  await page.focus("[data-preview-card] .fdap-scrub"); await page.keyboard.press("ArrowRight");
  const frames = await page.$eval("[data-preview-card] .fdap-frame", (e) => e.textContent);
  const boxes = await page.$$eval("[data-preview-card] .fdap-box-tag", (b) => b.map((x) => x.textContent).join());
  ok(`player plays (${t0} -> ${t1}), steps frames (${frames}), labels boxes (${boxes})`, t0 !== t1 && /^F\d+$/.test(frames) && boxes.length > 0);

  await page.goto(`${BASE}/components/review-queue-bar`, { waitUntil: "networkidle0" });
  const dis = await page.$eval("[data-preview-card] .fdrq-submit", (b) => b.disabled);
  await pick("state", "Ready to submit");
  await page.click("[data-preview-card] .fdrq-submit");
  ok("queue bar: Submit unlocks when complete and submits", dis && (await waitText("[data-preview-card] .fdrq-submit", "Submitted")));
  const kbds = await page.$$eval("[data-preview-card] .fdrq kbd", (k) => k.length);
  ok(`queue bar shows no key chips (${kbds})`, kbds === 0);
  // Floating: a dark pill with a real width (it used to collapse and render light).
  const fcfg = Buffer.from(JSON.stringify({ variant: "floating" })).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  await page.goto(`${BASE}/components/review-queue-bar?config=${fcfg}`, { waitUntil: "networkidle0" }); await sleep(150);
  const fl = await page.$eval("[data-preview-card] .fdrq", (r) => {
    const rgb = getComputedStyle(r).backgroundColor.match(/\d+/g).map(Number);
    const title = r.querySelector(".fdrq-title").getBoundingClientRect();
    return { variant: r.dataset.variant, w: Math.round(r.getBoundingClientRect().width), dark: rgb[0] + rgb[1] + rgb[2] < 200, title: Math.round(title.width), overlap: r.querySelector(".fdrq-progress").getBoundingClientRect().left < title.right };
  });
  ok(`floating bar is a dark pill ${fl.w}px wide, title ${fl.title}px, nothing overlaps`, fl.variant === "floating" && fl.dark && fl.w > 500 && fl.title > 80 && !fl.overlap);
}

/* ------------------------------ Recording switch ----------------------------- */
{
  await page.goto(`${BASE}/components/label-timeline`, { waitUntil: "networkidle0" });
  const group = "[data-preview-top] [role=radiogroup][aria-label=Recording]";
  const sw = await page.$$eval(`${group} [role=radio]`, (b) => b.map((x) => `${x.dataset.recording}:${x.getAttribute("aria-checked")}`).join());
  const inside = await page.$$eval("[data-preview-card] [role=radiogroup][aria-label=Recording]", (g) => g.length);
  const swBox = await (await page.$(group)).boundingBox();
  const cardBox = await (await page.$("[data-preview-card]")).boundingBox();
  const closedAtFirst = !(await page.$("[data-customise-panel]"));
  await page.click("[data-customise]"); await sleep(150);
  await page.click(`${group} [data-recording=call]`); await sleep(250);
  const afterCall = await page.$eval("[data-preview-card] .fdlt", (r) => r.querySelectorAll(".fdlt-wave rect").length);
  const panel = await page.evaluate(() => [...document.querySelectorAll("[role=radio], button")].filter((b) => b.checkVisibility() && b.textContent.trim() === "Support call" && !b.closest("[data-preview-top]")).map((b) => b.getAttribute("aria-checked") ?? b.getAttribute("aria-pressed") ?? b.dataset.state).join());
  ok(`Video / Call switch sits above the card, outside the stage (${sw}, ${inside} inside), and swaps the recording (${afterCall} bars); the Customise panel is closed until asked for and follows (${panel})`, closedAtFirst && sw === "video:true,call:false" && inside === 0 && swBox.y + swBox.height <= cardBox.y && afterCall > 40 && /true|on|checked/.test(panel));
  // Play runs the playhead until Pause; nothing moves before that.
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
  await page.click(`${group} [data-recording=video]`); await sleep(250);
  const backVideo = await page.$eval("[data-preview-card] .fdlt", (r) => r.querySelectorAll(".fdlt-wave rect").length);
  const share = await page.evaluate(() => [...document.querySelectorAll("button")].some((b) => /Share configuration/.test(b.textContent)));
  ok(`back to the video clip (${backVideo} bars); no Share configuration button`, backVideo === 0 && !share);
}

/* ------------------------------- Site structure ------------------------------ */
{
  await page.goto(`${BASE}/`, { waitUntil: "networkidle0" });
  const home = await page.evaluate(() => ({
    components: document.querySelectorAll('[data-home="components"] [data-card]').length,
    screens: [...document.querySelectorAll('[data-home="screens"] [data-card]')].map((e) => e.dataset.card).join(),
    sidebar: !!document.querySelector("aside nav"),
  }));
  ok(`/ shows ${home.components} components and every screen, with no sidebar`, home.components === 6 && home.screens === SCREENS.map((s) => s.slug).join() && !home.sidebar);

  await page.goto(`${BASE}/components`, { waitUntil: "networkidle0" });
  const cards = (sel) => page.$$eval(`${sel} [data-card]`, (els) => els.map((e) => e.dataset.card).join());
  ok(`/components lists all ${PARTS.length}`, (await cards('[data-library="components"]')) === PARTS.join());
  const still = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
  ok(`nothing in the gallery moves by itself (${still} running)`, still === 0);
  const reachable = await page.evaluate(() => [...document.querySelectorAll("[data-card] button, [data-card] input, [data-card] a")].filter((e) => !e.closest("[inert]") && !e.closest("h3, h2") && !e.matches("[data-card] > a")).length);
  ok(`previews inside cards take no focus (${reachable} reachable)`, reachable === 0);

  // Sidebar: every component in one alphabetical list, the other groups folded.
  const list = (id) => titles(`aside [data-nav-list="${id}"] a`);
  const shown = () => page.$$eval("aside [data-nav-list]", (els) => els.filter((e) => e.checkVisibility()).map((e) => e.dataset.navList).join());
  const names = await list("components");
  const navText = await page.$eval("aside nav", (n) => n.textContent);
  ok(`sidebar lists all ${names.length} components alphabetically`, names.length === PARTS.length && names.join() === sorted(names) && !/Overview|Data Tables|Atoms|Molecules/.test(navText));
  const screensNav = await list("screens");
  ok(`and the ${screensNav.length} screens`, screensNav.join() === sorted(SCREENS.map((s) => s.title)));
  const atStart = await shown();
  await page.click('aside [data-nav-toggle="screens"]'); await sleep(60);
  const opened = await shown();
  await page.click('aside [data-nav-toggle="screens"]'); await page.click('aside [data-nav-toggle="components"]'); await sleep(60);
  ok(`groups fold (${atStart}; ${opened}; "${await shown()}")`, atStart === "components" && opened === "screens,components" && (await shown()) === "");
  await page.goto(`${BASE}${AR}`, { waitUntil: "networkidle0" });
  const current = await page.$eval('aside a[aria-current="page"]', (a) => `${a.textContent}:${a.checkVisibility()}`);
  ok(`a screen's page opens its group and marks it (${current})`, current === "Annotation review:true");

  const pages = ["/", "/previews", "/components", "/screens", ...BASES, ...SCREENS.map((s) => `/screens/${s.slug}`)];
  for (const path of pages) {
    await page.goto(`${BASE}${path}`, { waitUntil: "networkidle0" });
    const soon = await page.evaluate(() => /\bsoon\b|\bto come\b|not built yet/i.test(document.body.innerText));
    ok(`${path} has no "soon" items`, !soon);
  }
  for (const base of BASES) {
    const mine = SCREENS.filter((s) => s.base === base);
    await page.goto(`${BASE}${base}`, { waitUntil: "networkidle0" });
    const got = await cards(`[data-category="${base.split("/").pop()}"]`);
    ok(`${base} lists its components, then its screens`, got === [...mine.flatMap((s) => s.parts), ...mine.map((s) => s.slug)].join());
  }

  // Links from before the move still work.
  const lands = async (from, to) => {
    const res = await fetch(`${BASE}${from}`, { redirect: "manual" });
    const at = res.headers.get("location");
    return [307, 308].includes(res.status) && new URL(at, BASE).pathname === to;
  };
  const moved = [];
  for (const s of SCREENS) {
    const old = s.base.replace("/category", "");
    if (!(await lands(old, s.base))) moved.push(old);
    if (!(await lands(`${old}/${s.slug}`, `/screens/${s.slug}`))) moved.push(`${old}/${s.slug}`);
    for (const p of s.parts) if (!(await lands(`${old}/${p}`, `/components/${p}`))) moved.push(`${old}/${p}`);
  }
  ok(`every earlier address redirects to its new page${moved.length ? ` (not: ${moved.join(", ")})` : ""}`, moved.length === 0);
  for (const old of ["/molecules/data-tables", "/atoms/buttons", "/pages/dashboard"]) ok(`archived link ${old} lands on the components page`, await lands(old, "/components"));
  // Cache Components streams the shell first, so the not-found page arrives in a 200 response.
  for (const path of ["/components/not-a-component", "/screens/not-a-screen", "/components/modals"]) {
    const missing = await (await fetch(`${BASE}${path}`)).text();
    ok(`${path} renders the not-found page`, missing.includes("This page could not be found"));
  }

  // Ctrl+K palette.
  await page.goto(`${BASE}/`, { waitUntil: "networkidle0" });
  await page.keyboard.down("Control"); await page.keyboard.press("k"); await page.keyboard.up("Control");
  await page.waitForSelector("[data-command-palette]");
  await page.keyboard.type("annotation review"); await sleep(150);
  const first = await page.$eval('[data-command-palette] [role="option"][aria-selected="true"]', (e) => e.textContent);
  await page.keyboard.press("Enter"); await page.waitForFunction((p) => location.pathname === p, {}, AR);
  ok(`Ctrl+K finds and opens a screen ("${first}")`, first.startsWith("Annotation review"));
  await page.waitForSelector('nav[aria-label="Breadcrumb"]');
  const crumb = () => page.$$eval('nav[aria-label="Breadcrumb"]', (n) => n.find((x) => x.checkVisibility()).textContent.replace(/\s/g, ""));
  const screenCrumbs = await crumb();
  const more = await cards("[data-more-screens]");
  ok(`a screen's breadcrumb names its category (${screenCrumbs}) and the page leads to other screens (${more})`, screenCrumbs === "ScreensDataforAIAnnotationreview" && more.split(",").length === 2 && !more.includes("annotation-review"));
  await page.goto(`${BASE}/components/label-timeline`, { waitUntil: "networkidle0" });
  const kidCrumbs = await crumb();
  const related = await cards("[data-related]");
  ok(`a component leads back to its screen and its neighbours (${kidCrumbs}; ${related})`, kidCrumbs === "ComponentsDataforAILabeltimeline" && related.startsWith("annotation-review,annotation-player,review-decision"));

  // Collapsible sidebar.
  const asideWidth = () => page.$eval("aside", (a) => Math.round(a.getBoundingClientRect().width));
  const wOpen = await asideWidth();
  await page.click('button[aria-label="Collapse sidebar"]'); await sleep(350);
  const wCollapsed = await asideWidth();
  await page.reload({ waitUntil: "networkidle0" }); await sleep(350);
  ok(`sidebar collapses ${wOpen}px -> ${wCollapsed}px and stays collapsed after reload`, wOpen === 256 && wCollapsed === 56 && (await asideWidth()) === 56);
  const rail = await page.$$eval("aside nav a", (as) => as.map((a) => a.getAttribute("aria-label")).join("|"));
  ok(`the rail links ${rail}`, rail === "Previews|Screens|Components");
  await page.keyboard.down("Control"); await page.keyboard.press("\\"); await page.keyboard.up("Control"); await sleep(350);
  ok(`Ctrl+\\ expands it again (${await asideWidth()}px)`, (await asideWidth()) === 256);

  // Light, neutral site.
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const [r, g, b] = bg.match(/\d+/g).map(Number);
  ok(`site is light and neutral (${bg})`, r + g + b > 720 && Math.max(r, g, b) - Math.min(r, g, b) <= 2);
}

/* ---------------------------------- Previews --------------------------------- */
{
  await page.goto(`${BASE}/previews`, { waitUntil: "networkidle0" });
  const tabs = await page.$$eval("[data-preview-tab]", (els) => els.map((e) => e.dataset.previewTab).join());
  ok(`previews has a tab per component (${tabs})`, tabs === PARTS.join());
  await page.goto(`${BASE}/previews/review-decision`, { waitUntil: "networkidle0" });
  await sleep(2500);
  const idle = await page.$eval('[data-demo="review-decision"]', (e) => ({ playing: e.hasAttribute("data-playing"), outcome: !!e.querySelector(".fdrd-outcome") }));
  ok("the decision demo waits for Play (no autoplay)", !idle.playing && !idle.outcome);
  await page.click('[data-demo="review-decision"] button[aria-label="Play"]');
  await page.waitForFunction(() => document.querySelector('[data-demo="review-decision"] .fdrd-outcome'), { timeout: 15000 }).catch(() => {});
  const demo = await page.$eval('[data-demo="review-decision"]', (e) => ({ playing: e.hasAttribute("data-playing"), step: e.querySelector("[data-demo-step]").textContent, outcome: !!e.querySelector(".fdrd-outcome") }));
  ok(`pressing Play runs it (${demo.step})`, demo.playing && demo.outcome);
  await page.click('[data-demo="review-decision"] button[aria-label="Pause"]');
  const clips = await page.$$eval("[data-clip]", (els) => els.map((e) => `${e.dataset.clip}(${e.dataset.trigger})`));
  ok(`interaction clips are listed (${clips.join(", ")})`, clips.length === 1);
  await page.evaluate(() => [...document.querySelectorAll("[data-get-code]")].find((e) => e.checkVisibility()).click());
  await page.waitForSelector("[data-code-dialog]"); await sleep(800);
  const dlg = await page.$eval("[data-code-dialog]", (d) => ({ title: d.querySelector("h2")?.textContent, tabs: [...d.querySelectorAll('[aria-label="Code format"] [role=tab]')].map((t) => t.textContent).join(","), hasCode: d.textContent.includes("ReviewDecision") }));
  ok(`Get code opens the code (${dlg.title}: ${dlg.tabs})`, dlg.title === "Review decision code" && dlg.tabs === "React,Next.js,CSS,TypeScript" && dlg.hasCode);
  await page.keyboard.press("Escape"); await sleep(300);
  ok("Escape closes the code modal", !(await page.$("[data-code-dialog]")));
}

/* --------------------------------- Responsive -------------------------------- */
for (const [w, h] of [[768, 1024], [390, 844]]) {
  await page.setViewport({ width: w, height: h });
  await page.goto(`${BASE}${AR}`, { waitUntil: "networkidle0" });
  await page.screenshot({ path: `${SHOTS}/annotation-review-kit-${w}.png`, fullPage: true });
  const r = await page.evaluate(() => {
    const side = document.querySelector("[data-kit-example] .fdars-side").getBoundingClientRect();
    const work = document.querySelector("[data-kit-example] .fdars-work").getBoundingClientRect();
    return { overflow: document.documentElement.scrollWidth > window.innerWidth, stacked: side.top >= work.bottom };
  });
  ok(`${w}px: kit page has no overflow and the review column moves under the work`, !r.overflow && r.stacked);
  const wide = [];
  const paths = ["/", "/components", "/screens", "/previews", ...BASES, ...PARTS.map((p) => `/components/${p}`), ...SCREENS.map((s) => `/screens/${s.slug}`)];
  for (const slug of paths) {
    await page.goto(`${BASE}${slug}`, { waitUntil: "networkidle0" });
    if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) wide.push(slug);
  }
  ok(`${w}px: no page overflows${wide.length ? ` (${wide.join(", ")})` : ""}`, wide.length === 0);
}

console.log("\nConsole errors/warnings:", errors.length ? "\n" + [...new Set(errors)].join("\n") : "none");
await browser.close();
if (failures || errors.length) process.exit(1);
