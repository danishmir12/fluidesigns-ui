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
  "label-timeline": { root: ".fdlt", title: "Video label timeline", variants: [["Full", "full"], ["Timeline only", "strip"]], states: ["All settled", "Loading", "No labels yet"] },
  "call-timeline": { root: ".fdlt", title: "Call label timeline", variants: [["Full", "full"], ["Timeline only", "strip"]], states: ["All settled", "Loading", "No labels yet"] },
  "agreement-meter": { root: ".fdam", title: "Agreement meter", variants: [["Full", "full"], ["Compact", "compact"], ["Badge", "badge"]], states: ["Low agreement", "Everyone agrees", "Loading", "No answers yet"] },
  "transformation-trail": { root: ".fdtt", title: "Transformation trail", variants: [["Full", "full"], ["Compact", "compact"]], states: ["Step changed later", "No steps yet", "Loading"] },
  "dataset-table": { root: ".fdds", title: "Dataset table", variants: [["Full", "full"], ["Compact", "compact"]], states: ["Loading", "No datasets yet", "Didn't load"] },
  "data-table": { root: ".fddt", title: "Data table", variants: [["Full", "full"], ["Rows only", "rows"]], states: ["Loading", "No datasets yet", "Didn't load"] },
  "audit-log": { root: ".fdal", title: "Audit log", variants: [["Full", "full"], ["Compact", "compact"]], states: ["Nothing to check", "Loading", "No changes yet", "Didn't load"] },
  "access-table": { root: ".fdat", title: "Access table", variants: [["Full", "full"], ["Compact", "compact"]], states: ["Everyone is safe", "Loading", "No one yet", "Didn't load"] },
  "sign-in-rules": { root: ".fdsr", title: "Sign-in rules", variants: [["Full", "full"], ["Compact", "compact"]], states: ["Everyone follows", "Loading", "No rules yet", "Didn't load"] },
  "deployment-console": { root: ".fddc", title: "Deployment console", variants: [["Full", "full"], ["Compact", "compact"]], states: ["All running well", "Loading", "Nothing deployed yet", "Didn't load"] },
  "model-catalog": { root: ".fdmc", title: "Model catalog", variants: [["Full", "full"], ["Compact", "compact"]], states: ["None picked", "Loading", "No models yet", "Didn't load"] },
  "model-playground": { root: ".fdmp", title: "Model playground", variants: [["Side by side", "columns"], ["Stacked", "rows"]], states: ["Not asked yet", "No model picked", "Loading", "Didn't load"] },
  "usage-cost": { root: ".fduc", title: "Usage and cost", variants: [["Full", "full"], ["Days only", "days"]], states: ["Over the limit", "No limit", "Loading", "Nothing spent yet", "Didn't load"] },
  "chat-interface": { root: ".fdch", title: "Chat interface", variants: [["Lines", "lines"], ["Bubbles", "bubbles"]], states: ["New chat", "Answer broke off", "Loading", "Didn't load"] },
  "document-review-grid": { root: ".fddg", title: "Document review grid", variants: [["Full", "full"], ["Compact", "compact"]], states: ["All checked", "Loading", "No documents yet", "Didn't load"] },
  "agent-builder": { root: ".fdab", title: "Agent builder", variants: [["Full", "full"], ["Steps only", "steps"]], states: ["Live", "Not finished", "Loading", "No steps yet", "Didn't load"] },
  "agent-run": { root: ".fdar", title: "Agent run", variants: [["Full", "full"], ["Steps only", "steps"]], states: ["Working", "Got stuck", "Done", "Loading", "Didn't load"] },
};
const ALL = Object.keys(PLAYGROUNDS);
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
  const menu = await page.$$eval(`${root} .fdva-menu [role=menuitemradio]`, (b) => b.map((e) => e.textContent).join());
  await page.evaluate((r) => [...document.querySelectorAll(`${r} .fdva-menu [role=menuitemradio]`)].find((b) => b.textContent === "Hard hat").click(), root); await sleep(100);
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

  await page.evaluate((r) => document.querySelector(`${r} li[data-selected] .fdva-name`) || document.querySelectorAll(`${r} .fdva-name`)[3].click(), root); await sleep(150);
  const press = async (sel) => { await page.click(`${root} ${sel}`); await sleep(100); };
  // A new label, with its own colour, goes on the box and into the list; it can be changed, and Undo takes it off.
  await press(".fdva-tag[data-current] button");
  const had = await count(`${root} .fdva-menu [role=menuitemradio]`);
  await press(".fdva-add");
  await page.keyboard.type("BIN"); await sleep(60);
  const refused = await page.$eval(`${root} .fdva-save`, (b) => b.disabled);
  for (let i = 0; i < 20; i++) await page.keyboard.press("Backspace");
  await page.keyboard.type("Near miss, 2.");
  await press(".fdva-colors button:nth-child(7)");
  await page.focus(`${root} .fdva-field input`); await page.keyboard.press("Enter"); await sleep(300);
  const tagged = await page.$eval(`${root} li[data-selected] .fdva-name`, (b) => `${b.textContent} ${getComputedStyle(b.querySelector("i")).backgroundColor}`);
  await press(".fdva-tag[data-current] button");
  const more = await count(`${root} .fdva-menu [role=menuitemradio]`);
  await page.$eval(`${root} .fdva-option:last-child .fdva-edit`, (b) => b.click()); await sleep(60);
  const kept = await page.$$eval(`${root} .fdva-actions button`, (b) => b.map((e) => e.textContent).join());
  await page.$eval(`${root} .fdva-field input`, (e) => e.select()); await page.keyboard.type("Near miss");
  await press(".fdva-colors button:nth-child(2)"); await press(".fdva-save"); await page.keyboard.press("Escape"); await sleep(300);
  const renamed = await page.$eval(`${root} li[data-selected] .fdva-name`, (b) => `${b.textContent} ${getComputedStyle(b.querySelector("i")).backgroundColor}`);
  ok(`video annotation: a new label takes its own colour (${tagged}), and can be renamed and recoloured (${renamed})`, refused && more === had + 1 && kept === "Cancel,Save" && tagged === "Near miss, 2. rgb(95, 224, 207)" && renamed === "Near miss rgb(255, 216, 74)" && (await names()).split(",").length === 4);
  await press(".fdva-btn[aria-label=Undo]");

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
  ok(`Add box adds one without drawing, and the arrow keys nudge it (${(n1.x - n0.x).toFixed(1)}px)`, (await names()).split(",").length === 5 && n1.x > n0.x);
  ok("no key hints on the component", (await count(`${root} kbd`)) === 0);
  await page.screenshot({ path: `${SHOTS}/video-annotation.png` });

  // View only: nothing to edit with, and dragging draws nothing.
  await open("/components/video-annotation", { readOnly: true });
  await page.$eval(root, (e) => window.scrollBy(0, e.getBoundingClientRect().top - 60));
  const s2 = await box(`${root} .fdva-stage`);
  await drag([s2.x + s2.w * 0.7, s2.y + s2.h * 0.6], [s2.x + s2.w * 0.85, s2.y + s2.h * 0.8]);
  ok("view only: no Add box, Undo or handles, and dragging draws nothing", (await count(`${root} .fdva-new, ${root} [data-edge], ${root} [aria-label=Undo]`)) === 0 && (await names()) === before);
}

/* -------------------------------- Dataset table -------------------------------- */
{
  await open("/components/dataset-table");
  await sleep(400);
  const root = `${card} .fdds`;
  const names = () => page.$$eval(`${root} .fdds-row [aria-expanded] > span`, (n) => n.map((e) => e.textContent).join());
  const press = async (sel) => { await page.click(`${root} ${sel}`); await sleep(120); };
  const row = async (name) => { await page.$$eval(`${root} .fdds-row [aria-expanded]`, (b, n) => b.find((e) => e.textContent === n).click(), name); await sleep(350); };
  const inside = () => page.$eval(`${root} .fdds-inside`, (e) => e.textContent).catch(() => "");
  const all = await names();

  // Headings sit exactly over what is under them.
  const edge = (sel, side) => page.$eval(`${root} ${sel}`, (e, s) => { const r = document.createRange(); r.selectNodeContents(e); return Math.round(r.getBoundingClientRect()[s]); }, side);
  const off = [
    (await edge("th[data-col=left] button", "left")) - (await edge("td[data-col=left] span", "left")),
    (await edge("th[data-col=labelled] button", "left")) - (await edge("td[data-col=labelled] > div", "left")),
    (await edge("th[data-col=updatedAt] button", "left")) - (await edge("td[data-col=updatedAt] > div", "left")),
    (await edge("th[data-col=name] button", "left")) - (await page.$eval(`${root} .fdds-thumb`, (e) => Math.round(e.getBoundingClientRect().left))),
  ];
  ok(`dataset table: headings line up with their columns (off by ${off})`, off.every((d) => Math.abs(d) <= 1));

  const who = await text(`${root} td[data-col=updatedAt]`);
  ok(`dataset table: says who updated it and when (${await text(`${root} th[data-col=updatedAt]`)}: ${who})`, who === "Amara28 Dec" && (await text(`${root} th[data-col=updatedAt]`)) === "Last updated by" && (await text(`${root} .fdds-head strong`)) === "2 of 9 datasets ready to use");

  // One row open at a time, each saying what is left to do and how the labels are spread.
  const kitchens = await inside();
  await row("Warehouse floor"); const ready = await inside(); const get = await text(`${root} .fdds-labels header button`);
  await row("Clinic bookings"); const fresh = await inside(); const media = await count(`${root} .fdds-inside :is(img:not(.fdds-give img, .fdds-menu img), .fdds-wave)`);
  await row("Clinic bookings"); const shut = await count(`${root} .fdds-inside`);
  await press(".fdds-row:nth-child(2) td[data-col=left]"); const byRow = await count(`${root} .fdds-inside`);
  ok("dataset table: rows open to what is left to do, one at a time, and close again", kitchens.includes("1,875 clips without a label") && kitchens.includes("212 clips people disagree on") && kitchens.includes("Assigned to Kenji") && kitchens.includes("Wash up187Too few") && !kitchens.includes("1,217Too few") && ready.includes("Walk through611") && !ready.includes("To do") && get === "Download labels" && fresh.includes("812 calls without a label") && !fresh.includes("Labels so far") && media === 0 && shut === 0 && byRow === 1);

  // Work can be given to someone from the keyboard, and taken back.
  await row("Home kitchens");
  const looks = await page.$$eval(`${root} .fdds-tasks .fdds-btn`, (b) => b.map((e) => { const c = getComputedStyle(e); return `${c.backgroundColor} ${c.color} ${c.boxShadow}`; }));
  ok(`dataset table: the ${looks.length} tasks have the same outlined button`, looks.length === 2 && looks[0] === looks[1] && looks[0].endsWith("inset"));
  const heads = await page.$$eval(`${root} .fdds-tasks li:first-child > span`, (s) => s.map((e) => `${e.textContent} ${Math.round(e.getBoundingClientRect().x)}`));
  const cells = await page.$$eval(`${root} .fdds-tasks li:nth-child(2) > *`, (s) => s.map((e) => Math.round(e.getBoundingClientRect().x)));
  ok(`dataset table: every column of tasks has a title over it (${heads.join(", ")})`, heads.join() === ["To do", "Assigned to", "Action"].map((h, i) => `${h} ${cells[i]}`).join());
  const list = await page.$eval(`${root} .fdds-tasks`, (e) => { const r = e.getBoundingClientRect(); return [r.x, r.width]; });
  const along = (cells[1] - list[0]) / list[1];
  ok(`dataset table: who a task is given to sits near the middle, not against the button (${Math.round(along * 100)}% along)`, along > 0.35 && along < 0.55);
  const give = `${root} .fdds-tasks li:nth-child(3) .fdds-give`;
  const pick = async (key) => { await page.focus(give); await page.keyboard.press("Enter"); await page.waitForSelector(".fdds-menu"); await sleep(100); await page.keyboard.press(key); await sleep(50); await page.keyboard.press("Enter"); await sleep(200); return text(give); };
  const given = await pick("End"); const taken = await pick("End");
  await press(".fdds-tasks li:nth-child(2) .fdds-btn");
  ok(`dataset table: gives a task to someone (${given}), to nobody again (${taken}), and starts it`, given === "Assigned to Lucía" && taken === "Assigned to No one yet" && (await page.evaluate(() => document.body.textContent.includes("“Start labelling” is where you would open the clips in Home kitchens."))));

  // Closing a row above leaves the pressed one where it is.
  const place = (n) => page.$$eval(`${root} .fdds-row [aria-expanded]`, (b, t) => b.find((e) => e.textContent === t).getBoundingClientRect().top, n);
  await page.evaluate(() => scrollBy({ top: 450, behavior: "instant" })); await sleep(150);
  const before = await place("Returned orders"); await row("Returned orders"); const jump = Math.round((await place("Returned orders")) - before);
  // Back up, out from under the site's sticky header.
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await sleep(150);
  ok(`dataset table: the pressed row stays put when the one above closes (moved ${jump})`, Math.abs(jump) <= 1);

  // Sort, filter and search.
  await press("th[data-col=left] button"); const most = await names();
  await press("th[data-col=left] button"); await press("th[data-col=labelled] button"); await press("th[data-col=labelled] button"); await press("th[data-col=left] button"); await press("th[data-col=left] button"); const least = await names();
  const sorted = await page.$eval(`${root} th[data-col=left]`, (e) => e.getAttribute("aria-sort"));
  ok(`dataset table: sorts both ways (${most.split(",")[0]}, ${least.split(",")[2]})`, most.startsWith("Refund emails") && least.startsWith("Reviews in Spanish,Street crossings,Returned orders") && sorted === "ascending");
  await page.type(`${root} .fdds-search input`, "video"); await sleep(100); const videos = await names();
  await page.type(`${root} .fdds-search input`, " ware"); await sleep(100); const one = await names();
  const left = await page.$eval(`${root} td[data-col=labelled]`, (e) => e.getBoundingClientRect().left);
  await page.type(`${root} .fdds-search input`, "zz"); await sleep(100); const none = await text(`${root} .fdds-none p`);
  await press(".fdds-none button");
  const same = await page.$eval(`${root} td[data-col=labelled]`, (e) => e.getBoundingClientRect().left);
  ok(`dataset table: finds a kind (${videos}) and a name in it (${one}), says when nothing matches (${none}), and columns stay put`, videos === "Warehouse floor,Home kitchens" && one === "Warehouse floor" && none === "Nothing matches “video warezz”." && (await names()).split(",").length === all.split(",").length && left === same);

  // Try again copies it in.
  await row("Reviews in Spanish"); const why = await inside();
  await press(".fdds-about button");
  const copying = await waitText(`${root} .fdds-inside`, "once everything is in"); const done = await waitText(`${root} .fdds-inside`, "14,870 reviews without a label", 8000);
  ok("dataset table: says why one couldn't be copied in, and Try again does it", why.includes("Row 4,112") && copying && done);

  // The row menu, from the keyboard. It moves the focus a moment after the arrow key, so Enter waits for it.
  await page.focus(`${root} [aria-label="Actions for Shop shelves"]`);
  await page.keyboard.press("Enter"); await page.waitForSelector(".fdds-menu"); await sleep(100);
  await page.keyboard.press("ArrowDown"); await sleep(50); await page.keyboard.press("Enter"); await sleep(200);
  const deleted = !(await names()).includes("Shop shelves");
  await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent === "Undo" && b.checkVisibility()).click()); await sleep(100);
  await press(".fdds-head > .fdds-btn");
  const now = await names();
  ok("dataset table: Delete from the row menu, Undo, and New dataset", deleted && now.includes("Shop shelves") && now.includes("Untitled dataset"));
}

/* ---------------------------------- Data table --------------------------------- */
{
  await open("/components/data-table");
  await sleep(300);
  const root = `${card} .fddt`;
  const press = async (sel) => { await page.click(`${root} ${sel}`); await sleep(120); };
  const type = async (t, where = "") => { await page.type(`${root} ${where} .fddt-search input`, t); await sleep(120); };
  const sets = () => page.$$eval(`${root} [data-set] td[data-col=name] > :is(button, b)`, (n) => n.map((e) => e.textContent).join());
  const cells = (n) => page.$$eval(`${root} .fddt-grid tbody tr > td:nth-child(${n})`, (c) => c.map((e) => e.textContent));
  const enter = async (id) => { await press(`[data-set="${id}"] td[data-col=count]`); await sleep(300); };
  const active = () => page.evaluate(() => document.activeElement.getAttribute("aria-label") ?? document.activeElement.textContent);

  // The list: search goes through column names, and a broken file can be read again.
  await press("th[data-col=bytes] button"); const big = await sets();
  await type("price"); const priced = await sets(); const marks = await count(`${root} mark`);
  await press("[aria-label='Clear search']"); await type("zzz"); const none = await text(`${root} .fddt-none p`); await press(".fddt-none button");
  const shut = await count(`${root} [data-set=set_suppliers] td[data-col=name] button`);
  await press("[data-set=set_suppliers] .fddt-btn"); const fixed = await text(`${root} [data-set=set_suppliers] td[data-col=count]`);
  ok(`data table: sorts by size, finds columns (${priced}), and Try again reads a broken file`, big.startsWith("Website visits") && priced === "Supplier prices,Products" && marks >= 2 && none.includes("“zzz”") && shut === 0 && fixed === "4");

  // Inside one: headings over their numbers, sorting with empty ones last, more rows.
  await enter("set_tickets");
  const over = await page.$eval(`${root} .fddt-grid`, (t) => { const right = (e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().right; }; const i = [...t.querySelectorAll("th")].findIndex((h) => h.textContent.startsWith("Hours")); return Math.round(right(t.querySelectorAll("th")[i].querySelector("button > span")) - right(t.querySelector(`tbody tr:nth-child(2) td:nth-child(${i + 1})`))); });
  await press(".fddt-grid th:nth-child(6) button"); const up = await cells(6);
  await press(".fddt-grid th:nth-child(6) button"); const down = await cells(6);
  const ordered = (list, f) => { const n = list.filter((x) => x !== "Empty").map(Number); return n.every((x, i) => !i || f(n[i - 1], x)) && list.slice(n.length).every((x) => x === "Empty") && n.length < list.length; };
  await press(".fddt-end button"); const more = (await cells(1)).length; const foot = await text(`${root} .fddt-inside .fddt-title`);
  ok(`data table: numbers line up (off by ${over}), sort both ways with empty ones last, and more rows load (${foot})`, Math.abs(over) <= 1 && ordered(up, (a, b) => a <= b) && ordered(down, (a, b) => a >= b) && more === 80);

  // They open in the list, one dataset at a time. A row opens in full, steps on, and Escape returns to it.
  const listed = (await sets()).split(",").length; const under = await page.$eval(`${root} .fddt-inside`, (e) => e.previousElementSibling.dataset.set);
  await enter("set_tickets"); const folded = await count(`${root} .fddt-inside`);
  await enter("set_tickets"); await page.evaluate(() => document.querySelector("[data-preview-card] .fddt-inside").scrollIntoView({ block: "center", behavior: "instant" })); await sleep(150);
  const top = () => page.$eval(`${root} [data-set=set_assistant_tests]`, (e) => e.getBoundingClientRect().top);
  await page.evaluate(() => document.querySelector("[data-preview-card] [data-set=set_assistant_tests]").scrollIntoView({ block: "center", behavior: "instant" })); await sleep(150);
  const was = await top(); await page.$eval(`${root} [data-set=set_assistant_tests] button`, (b) => b.click()); await sleep(350); const moved = Math.round((await top()) - was);
  ok(`data table: rows open in the list under their dataset, one at a time, and the pressed one stays put (moved ${moved})`, listed === 7 && under === "set_tickets" && folded === 0 && (await count(`${root} .fddt-inside`)) === 1 && Math.abs(moved) <= 1);
  await page.focus(`${root} [data-row="2"] button`); await page.keyboard.press("Enter"); await sleep(120);
  const full = await text(`${root} .fddt-detail`);
  await press(".fddt-detail [aria-label='Next row']"); const next = await text(`${root} .fddt-detail strong`);
  await page.keyboard.press("Escape"); await sleep(120); const closed = await count(`${root} .fddt-detail`);
  ok(`data table: a row opens in full, steps to the next (${next}), and Escape goes back to it`, full.includes("Yes. It takes five to seven days and costs $9.") && full.includes("City") && !full.includes("{") && next === "Row 4" && closed === 0 && (await active()).startsWith("Row 4,"));
  await press(".fddt-inside .fddt-tools [data-kind=link]");
  ok("data table: the open rows can be downloaded", await page.evaluate(() => document.body.textContent.includes("This is where Assistant test questions would download.")));
  await type("blanket", ".fddt-inside"); const hits = await text(`${root} .fddt-inside .fddt-title`);
  ok(`data table: searching rows marks what it finds (${hits})`, /^\d+ of 40 rows$/.test(hits) && (await count(`${root} .fddt-grid mark`)) > 0);
}

/* ---------------------------------- Resizing ----------------------------------- */
{
  const box = (sel) => page.$eval(`${card} ${sel}`, (e) => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, r: b.right, b: b.bottom }; });
  const near = (a, b) => Math.abs(a - b) <= 2;
  // Presses the edge of a cell, moves it, lets go.
  const show = async (sel) => { await page.$eval(`${card} ${sel}`, (e) => e.scrollIntoView({ block: "center", behavior: "instant" })); await sleep(60); };
  const pull = async (sel, along, by) => {
    await show(sel); const b = await box(sel); const x = along === "x" ? b.r - 1 : b.x + 60; const y = along === "x" ? b.y + b.h / 2 : b.b - 1;
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + (along === "x" ? by / 2 : 0), y + (along === "y" ? by / 2 : 0)); await page.mouse.move(x + (along === "x" ? by : 0), y + (along === "y" ? by : 0)); await page.mouse.up(); await sleep(120);
  };
  const twice = async (sel, along) => { await show(sel); const b = await box(sel); await page.mouse.click(along === "x" ? b.r - 1 : b.x + 60, along === "x" ? b.y + b.h / 2 : b.b - 1, { count: 2 }); await sleep(120); };
  const shift = async (sel, key) => { await page.focus(`${card} ${sel}`); await page.keyboard.down("Shift"); await page.keyboard.press(key); await page.keyboard.up("Shift"); await sleep(80); };
  for (const [slug, root, head, next, row, opened] of [
    ["dataset-table", ".fdds", "th[data-col=name]", "th[data-col=count]", ".fdds-row:nth-child(4)", ".fdds-inside"],
    ["data-table", ".fddt", "th[data-col=format]", "th[data-col=count]", "[data-set=set_customers]", ".fddt-inside"],
    ["audit-log", ".fdal", "th[data-col=by]", "th[data-col=area]", ".fdal-row:nth-child(5)", ".fdal-inside"],
    ["deployment-console", ".fddc", "th[data-col=name]", "th[data-col=version]", ".fddc-row:last-child", ".fddc-inside"],
    ["model-catalog", ".fdmc", "th[data-col=input]", "th[data-col=output]", ".fdmc-row:nth-child(5)", ".fdmc-row[data-open]"],
    ["access-table", ".fdat", "th[data-col=name]", "th[data-col=role]", ".fdat-row:nth-child(4)", ".fdat-inside"],
    ["sign-in-rules", ".fdsr", "th[data-col=name]", "th[data-col=who]", ".fdsr-row:last-child", ".fdsr-inside"],
    ["usage-cost", ".fduc", "th[data-col=name]", "th[data-col=requests]", ".fduc-row:last-child", ".fduc-inside"],
    ["document-review-grid", ".fddg", "th:nth-child(3)", "th:nth-child(4)", ".fddg-row:nth-child(4)", ".fddg-inside"],
    ["agent-run", ".fdar", "th[data-col=name]", "th[data-col=when]", ".fdar-row:last-child", ".fdar-inside"],
  ]) {
    await open(`/components/${slug}`); await sleep(400);
    const [c, n, r] = [`${root} ${head}`, `${root} ${next}`, `${root} ${row}`];
    const was = [await box(c), await box(n), await box(r), await box(`${root} table`)];
    const opens = await count(`${card} ${opened}`);
    await pull(c, "x", 12); await pull(r, "y", 40);
    const now = [await box(c), await box(n), await box(r), await box(`${root} table`)];
    const sorted = await page.$eval(`${card} ${c}`, (e) => e.getAttribute("aria-sort"));
    const dragged = near(now[0].w, was[0].w + 12) && near(now[1].w, was[1].w - 12) && near(now[2].h, was[2].h + 40) && near(now[3].w, was[3].w) && !sorted && (await count(`${card} ${opened}`)) === opens;
    await twice(c, "x"); await twice(r, "y");
    const reset = near((await box(c)).w, was[0].w) && near((await box(r)).h, was[2].h);
    await shift(`${c} :is(button, [role=separator])`, "ArrowLeft"); await shift(`${r} td button`, "ArrowDown");
    const keys = near((await box(c)).w, was[0].w - 16) && near((await box(r)).h, was[2].h + 8);
    ok(`${slug}: columns and rows are dragged to size (${Math.round(was[0].w)} to ${Math.round(now[0].w)}, ${was[2].h} to ${now[2].h}), put back, and sized from the keyboard`, dragged && reset && keys);
  }
  // Pulled as narrow as it goes, a heading still shows its first four letters, or all of a short one.
  const letters = (sel) => page.$eval(`${card} ${sel} button > span`, (e) => {
    const t = e.firstChild; const r = document.createRange(); r.setStart(t, 0); r.setEnd(t, t.length > 5 ? 4 : t.length);
    return { name: t.textContent, fits: r.getBoundingClientRect().width + (t.length > 5 ? 10 : 0) <= e.getBoundingClientRect().width + 0.5 };
  });
  const narrow = async (sel) => { await pull(sel, "x", -600); return letters(sel); };
  await open("/components/data-table"); await sleep(400);
  const seen = [await narrow(".fddt-list th[data-col=name]"), await narrow(".fddt-list th[data-col=format]")];
  await open("/components/data-table"); await sleep(400);
  await page.click(`${card} [data-set=set_orders] button`); await sleep(400);
  for (const i of [2, 3, 5]) seen.push(await narrow(`.fddt-grid th:nth-child(${i})`));
  const slim = (await box(".fddt-grid th:nth-child(3)")).w;
  ok(`data table: columns stop where the heading can still be read (${seen.map((s) => s.name).join(", ")}; Customer at ${Math.round(slim)})`, seen.every((s) => s.fits) && slim < 110);
  await open("/components/data-table"); await sleep(400);
  await page.click(`${card} [data-set=set_orders] button`); await sleep(400);
  const [c, n, r] = [".fddt-grid th:nth-child(3)", ".fddt-grid th:nth-child(4)", '.fddt-grid [data-row="2"]'];
  const was = [await box(c), await box(n), await box(r)];
  await pull(c, "x", 50); await pull(r, "y", 30);
  const now = [await box(c), await box(n), await box(r)];
  ok(`data table: a column of data gets wider without squeezing the next (${Math.round(was[0].w)} to ${Math.round(now[0].w)}), and one row taller`, near(now[0].w, was[0].w + 50) && near(now[1].w, was[1].w) && near(now[2].h, was[2].h + 30) && (await count(`${card} .fddt-detail`)) === 0);
  // Nothing hangs loose: the table reaches the frame, headings sit in a band, every row has a line, and an open row is one band with its panels inside.
  for (const [slug, p, open_, first, panel] of [["dataset-table", ".fdds", ".fdds-row[data-open]", ".fdds-thumb", ".fdds-tasks"], ["data-table", ".fddt", ".fddt-list tr[data-open]", ".fddt-list tr[data-open] button > span", ".fddt-inside .fddt-body"]]) {
    await open(`/components/${slug}`); await sleep(400);
    if (slug === "data-table") { await page.click(`${card} [data-set=set_orders] button`); await sleep(400); }
    const [frame, table, top, held, inner, start] = [await box(p), await box(`${p} table`), await box(open_), await box(`${p}-inside > td`), await box(panel), await box(first)];
    const paint = await page.evaluate((c, r, o) => {
      const at = (sel, pseudo) => getComputedStyle(document.querySelector(`${c} ${sel}`), pseudo);
      const rows = [...document.querySelectorAll(`${c} ${r} table > tbody > tr`)].filter((t) => t.closest("table") === document.querySelector(`${c} ${r} table`));
      return { band: at(`${r} thead th`).backgroundColor, row: at(`${o} > td`, "::before").backgroundColor, held: at(`${r}-inside > td`).backgroundColor, lines: rows.slice(0, -1).every((t) => t.hasAttribute("data-open") || getComputedStyle(t.lastElementChild).borderBottomWidth === "1px") };
    }, card, p, open_);
    const fits = near(table.x, frame.x + 1) && near(table.r, frame.r - 1) && near(table.b, frame.b - 1);
    const apart = paint.row !== paint.band;
    ok(`${slug}: the table fills its frame, and an open row is one block, not the grey of the headings, with its panel lined up (${paint.row} under ${paint.band})`, fits && paint.lines && apart && paint.row === paint.held && near(held.y, top.b) && near(inner.x, start.x) && near(inner.x - frame.x, frame.r - inner.r));
  }
}

/* --------------------------- Logs, access and models --------------------------- */
{
  // The same heading bar as the Dataset table, grey only for headings, and one blue tint for what is open or picked.
  const bars = [];
  for (const slug of ["dataset-table", "audit-log", "access-table", "sign-in-rules", "deployment-console", "model-catalog", "model-playground", "usage-cost", "document-review-grid", "agent-run"]) {
    await open(`/components/${slug}`); await page.waitForSelector(`${card} ${PLAYGROUNDS[slug].root}-head button`);
    bars.push(await page.$eval(`${card} ${PLAYGROUNDS[slug].root}`, (root, p) => {
      const css = (e) => getComputedStyle(e); const at = (e) => e.getBoundingClientRect(); const f = at(root);
      const title = root.querySelector(`${p}-head strong`); const main = [...root.querySelectorAll("button:not([role=switch])")].filter((b) => css(b).backgroundColor === "rgb(42, 75, 215)"); const block = root.querySelector(`${p}-inside > td, ${p}-play`) ?? root.querySelector(`${p}-row[data-open]`);
      return { bar: `${Math.round(at(title).left - f.left)} ${css(title).fontSize} ${css(title).fontWeight}, ${main.length} ${Math.round(f.right - at(main[0]).right)} ${root.querySelector(`${p}-head`).contains(main[0])}`, grey: css(root.querySelector("thead th, .fdmp-panel > header")).backgroundColor, open: block.matches("tr") ? getComputedStyle(block.firstElementChild, "::before").backgroundColor : css(block).backgroundColor, edge: Math.abs(at(block).left - f.left) <= 1.5 && Math.abs(f.right - at(block).right) <= 1.5 };
    }, PLAYGROUNDS[slug].root));
  }
  const [table, ...rest] = bars;
  ok(`the other tables: the same heading bar and grey headings, and blue for what is open (${JSON.stringify(rest[0])})`, rest.every((b) => b.bar === table.bar && b.grey === table.grey && b.open === rest[0].open && b.open !== b.grey && b.edge));

  const said = (t) => page.waitForFunction((x) => document.body.textContent.includes(x), { timeout: 3000 }, t).then(() => true, () => false);
  const undo = async () => { await page.evaluate(() => [...document.querySelectorAll("button")].filter((b) => b.textContent === "Undo" && b.checkVisibility() && !b.closest("[data-preview-card] section")).pop().click()); await sleep(150); };
  /** Everything one component's checks need, with its own root and class prefix. */
  const on = (root) => {
    const at = `${card} ${root}`;
    return {
      at,
      press: async (sel) => { await page.click(`${at} ${sel}`); await sleep(150); },
      button: async (name, where = "") => { await page.$$eval(`${at} ${where} button`, (b, n) => b.find((e) => e.textContent.trim() === n || e.getAttribute("aria-label") === n).click(), name); await sleep(350); },
      names: () => page.$$eval(`${at} ${root}-row ${root}-name > span`, (n) => n.map((e) => e.textContent).join()),
      head: () => text(`${at} ${root}-head strong`),
      inside: () => page.$eval(`${at} ${root}-inside`, (e) => e.textContent).catch(() => ""),
      find: async (t) => { await page.type(`${at} ${root}-search input`, t); await sleep(120); },
      // Menus put the focus on their first choice a moment after they open.
      choose: async (sel, label) => {
        await page.focus(`${at} ${sel}`); await page.keyboard.press("Enter"); await page.waitForSelector(`${root}-menu`); await sleep(80);
        await page.$$eval(`${root}-menu [role=menuitemradio]`, (b, l) => b.find((e) => e.textContent === l).click(), label); await sleep(200);
      },
    };
  };

  {
    await open("/components/audit-log"); await sleep(300);
    const s = on(".fdal");
    const first = await s.inside(); const h0 = await s.head();
    await s.button("Check next"); const second = await s.inside(); const focused = await page.evaluate(() => document.activeElement.className);
    await s.button("Check next"); await s.button("Check next");
    ok(`audit log: ${h0}, and Check next goes through them and round again`, h0 === "3 of 12 changes to check" && first.includes("never signed in from Warsaw") && second !== first && second !== "" && focused === "fdal-name" && (await s.inside()) === first);
    const tall = await page.$eval(`${s.at} .fdal-ask`, (e) => e.offsetHeight);
    await s.button("Looks right"); const h1 = await s.head(); const kept = await s.inside(); const still = await page.$eval(`${s.at} .fdal-ask`, (e) => e.offsetHeight);
    await s.button("Undo", ".fdal-ask"); const h2 = await s.head();
    await s.button("Undo change"); const back = await text(`${s.at} .fdal-row`);
    ok(`audit log: a check is written down (${h1}), can be taken back, and undoing a change is logged too (${back})`, h1 === "2 of 12 changes to check" && kept.includes("Looks right") && kept.includes("You, Today") && still === tall && h2 === h0 && back.startsWith("Put back Tomás Lindqvist"));
    await open("/components/audit-log"); await sleep(300);
    await s.choose("th[data-col=area] button", "Security"); const area = await page.$$eval(`${s.at} td[data-col=area]`, (c) => [...new Set(c.map((e) => e.textContent))].join()); const label = await text(`${s.at} th[data-col=area] button`);
    await s.choose("th[data-col=by] button", "Amara Okafor"); const both = await s.names();
    await s.find("zzz"); const none = await text(`${s.at} .fdal-none p`); await s.button("Show all changes"); const all = (await s.names()).split(",").length;
    await s.button("Show earlier changes"); const more = (await s.names()).split(",").length;
    await s.button("Download log");
    ok(`audit log: headings filter it (${label}; ${both}), search says when nothing matches, and older ones load (${all} to ${more})`, area === "Security" && label === "Security" && both === "Replaced the key Nightly import" && none === "Nothing matches “zzz”." && more > all && (await said("would download")));
  }

  {
    await open("/components/deployment-console"); await sleep(300);
    const s = on(".fddc");
    const h0 = await s.head();
    const live = () => page.$$eval(`${s.at} .fddc-split > span`, (e) => e.map((x) => x.textContent.trim()).join());
    const before = await live(); const box = await page.$eval(`${s.at} .fddc-split`, (e) => { e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return { x: r.x, y: r.y + r.height / 2, w: r.width }; });
    await page.mouse.move(box.x + box.w * 0.75, box.y); await page.mouse.down(); await page.mouse.move(box.x + box.w * 0.6, box.y, { steps: 5 }); await page.mouse.move(box.x + box.w * 0.5, box.y, { steps: 5 }); await page.mouse.up(); await sleep(150);
    const asks = await text(`${s.at} .fddc-apply p`); await s.button("Cancel"); const put = await live();
    await page.focus(`${s.at} .fddc-split input`); await page.keyboard.press("ArrowRight"); await sleep(80); await s.button("Apply"); const split = await live();
    ok(`deployments: dragging the traffic asks first (${asks}), Cancel puts it back and Apply moves it (${split})`, before === "v2.3 75%,v2.4 25%" && asks === "Send 50% to v2.4 and 50% to v2.3?" && put === before && split === "v2.3 80%,v2.4 20%" && (await said("The traffic of Call notes is split.")));
    await s.button("Send all traffic to v2.3"); const one = await live(); const h1 = await s.head(); await undo(); const again = await live();
    ok(`deployments: one version can take it all (${h0} to ${h1}), and it can be undone`, h0 === "3 of 5 models running well" && h1 === "4 of 5 models running well" && one === "v2.3 100%" && again === split);
    await s.press('[data-deployment] td[data-col=version] [data-problem]'); const why = await s.inside(); await s.button("Try again");
    const starts = await waitText(`${s.at} .fddc-row[data-open] td[data-col=version]`, "Starting"); const runs = await waitText(`${s.at} .fddc-row[data-open] td[data-col=version]`, "v", 8000);
    await s.button("New deployment"); const made = (await s.names()).startsWith("Untitled model");
    ok(`deployments: says why one couldn't start, Try again starts it, and New deployment adds one`, why.includes("Try again") && starts && runs && made && (await page.$$eval(`${s.at} [data-problem]`, (e) => e.filter((x) => x.textContent.includes("Couldn")).length)) === 0);
    await s.press("th[data-col=errors] button"); const most = (await s.names()).split(",")[0]; await s.find("frank zzz"); const none = await text(`${s.at} .fddc-none p`);
    ok(`deployments: sorts by errors (${most} first), and searches`, most === "Call notes" && none === "Nothing matches “frank zzz”.");
  }

  {
    await open("/components/model-catalog"); await sleep(300);
    const s = on(".fdmc"); const main = () => text(`${s.at} .fdmc-head [data-kind=primary]`);
    const h0 = await s.head(); const m0 = await main();
    await s.button("Pick Fern 2 Mini"); const h1 = await s.head(); const m1 = await main(); const full = await page.$eval(`${s.at} button[aria-label="Pick Plume"]`, (b) => b.disabled);
    await s.button("Compare 3 models"); const next = await said("Harbour Large and Harbour Small and Fern 2 Mini would open");
    ok(`catalog: picks up to three (${h0} to ${h1}), and hands them on (${m1})`, h0 === "2 of 7 models picked" && m0 === "Compare 2 models" && h1 === "3 of 7 models picked" && m1 === "Compare 3 models" && full && next);
    for (const name of ["Harbour Large", "Harbour Small"]) await page.click(`${s.at} [aria-label*="${name}"]`);
    const m2 = await main(); await page.click(`${s.at} [aria-label*="Fern 2 Mini"]`); const off = await page.$eval(`${s.at} .fdmc-head [data-kind=primary]`, (b) => b.disabled);
    ok(`catalog: one can be tried alone (${m2}), and none leaves nothing to press`, m2 === "Try model" && off && (await s.head()) === "7 models");
    await s.press("th[data-col=input] button"); const cheap = (await s.names()).split(",")[0]; await s.find("code"); const found = await s.names();
    ok(`catalog: sorts by price (${cheap}) and finds what one is good at (${found})`, cheap === "Fern 2 Mini" && found === "Oblong Code");
  }

  {
    await open("/components/model-playground"); await sleep(300);
    const s = on(".fdmp"); const cols = () => page.$$eval(`${s.at} .fdmp-answer > header b`, (b) => b.map((e) => e.textContent).join());
    const add = async (name) => { await page.focus(`${s.at} .fdmp-head [aria-haspopup]`); await page.keyboard.press("Enter"); await page.waitForSelector(".fdmp-menu"); await sleep(80); await page.$$eval(".fdmp-menu [role=menuitem]", (b, n) => b.find((e) => e.textContent.trim().endsWith(n)).click(), name); await sleep(200); };
    const h0 = await s.head(); await add("Fern 2 Mini"); const three = await cols(); const full = await page.$eval(`${s.at} .fdmp-head [aria-haspopup]`, (b) => b.disabled);
    const wait = await page.$$eval(`${s.at} .fdmp-answer > p`, (p) => p.at(-1).textContent);
    await s.press(".fdmp-head [data-kind=primary]"); const stop = await text(`${s.at} .fdmp-head [data-kind=primary]`);
    const done = await page.waitForFunction((q) => document.querySelectorAll(`${q} .fdmp-answer > footer > span:first-child > span`).length === 6, { timeout: 10000 }, s.at).then(() => true, () => false);
    ok(`playground: adds a third model (${three}), and asks them together`, h0 === "2 models, one question" && three === "Harbour Large,Harbour Small,Fern 2 Mini" && full && wait === "Not asked yet" && stop === "Stop" && done && (await text(`${s.at} .fdmp-head [data-kind=primary]`)) === "Ask 3 models");
    const inUse = () => page.$$eval(`${s.at} .fdmp-used`, (e) => e.map((x) => x.closest("article").getAttribute("aria-label")).join());
    await s.button("Use this model"); const used = await inUse(); await undo(); const was = await inUse();
    await s.button("Take Harbour Large out"); const two = await cols();
    ok(`playground: one is put in use (${was} to ${used}) and back, and one can be taken out (${two})`, used === "Harbour Large" && was === "Harbour Small" && two === "Harbour Small,Fern 2 Mini");
    const question = () => page.$eval(`${s.at} textarea`, (t) => t.value); const q0 = await question();
    await page.focus(`${s.at} .fdmp-question header button`); await page.keyboard.press("Enter"); await page.waitForSelector(".fdmp-menu"); await sleep(80); await page.$$eval(".fdmp-menu [role=menuitemradio]", (b) => b.find((e) => e.getAttribute("aria-checked") === "false").click()); await sleep(200);
    const q1 = await question();
    await page.focus(`${s.at} textarea`); await page.keyboard.type("?"); await page.keyboard.down("Control"); await page.keyboard.press("Enter"); await page.keyboard.up("Control");
    ok("playground: an example fills the question, and a question of one's own is sent too", q1 !== q0 && q1 !== "" && (await said("Your own question would go to the models here.")));
    await s.button("Take Harbour Small out"); await s.button("Take Fern 2 Mini out"); const none = await text(`${s.at} .fdmp-play`); await add("Plume");
    ok("playground: says so when nothing is picked, and starts again from there", none === "Add a model to ask it something." && (await cols()) === "Plume" && (await s.head()) === "1 model, one question");
  }

  {
    await open("/components/sign-in-rules"); await sleep(300);
    const s = on(".fdsr"); const row = (id) => `.fdsr-row[data-rule="${id}"]`; const at = (id, what) => text(`${s.at} ${row(id)} ${what}`);
    const h0 = await s.head(); const says = await at("sign-out", ".fdsr-note");
    await s.press(`${row("new-place")} .fdsr-switch`); const h1 = await s.head(); const warns = await at("new-place", ".fdsr-note");
    await s.button("Cancel"); const h2 = await s.head(); const off = await page.$eval(`${s.at} ${row("new-place")} .fdsr-switch`, (e) => e.getAttribute("aria-checked")); const idle = await page.$eval(`${s.at} .fdsr-head [data-kind=primary]`, (b) => b.disabled);
    ok(`rules: a change says what it does (${says}) and waits (${h1}), and Cancel puts it back (${h2})`, h0 === "1 change to save" && says === "1 person is signed out today." && h1 === "2 changes to save" && warns === "Kenji is asked for a code in Warsaw." && h2 === "3 of 5 rules on" && off === "false" && idle);
    await s.choose(`${row("sign-out")} td[data-col=set] button`, "After a month"); await s.button("Save changes"); const h3 = await s.head();
    ok(`rules: Save changes applies it (${h3})`, h3 === "4 of 5 rules on" && (await at("sign-out", "[data-col=who]")) === "All 5 people" && (await said("Saved.")));
    const who = await s.inside(); await s.button("Send reminder, Tomás Lindqvist"); const sent = await s.inside();
    await s.press(`${row("keys")} .fdsr-name`); await s.button("Replace key, Sales dashboard"); const keys = await at("keys", "[data-col=who]");
    ok(`rules: a row opens to who doesn't follow it, with a reminder or a new key (${keys})`, who.includes("Password only") && sent.includes("Reminded") && keys === "All 2 keys");
  }

  {
    await open("/components/access-table"); await sleep(300);
    const s = on(".fdat");
    const h0 = await s.head(); const cell = (id, col) => page.$eval(`${s.at} .fdat-row[data-open] td[data-col=${col}]`, (e) => e.textContent);
    const who = await s.inside();
    await s.choose(".fdat-row[data-open] td[data-col=role] button", "Viewer"); const role = await cell("", "role");
    await s.choose(".fdat-list .fdat-field", "Can edit"); const grant = await text(`${s.at} .fdat-list .fdat-field`);
    const d0 = await count(`${s.at} .fdat-list [aria-label^="Sign out"]`); await s.press('.fdat-list [aria-label^="Sign out"]'); const d1 = await count(`${s.at} .fdat-list [aria-label^="Sign out"]`);
    await s.button("Send reminder");
    ok(`access: ${h0}; a role (${role}) and what someone can open (${grant}) change in place, and a device is signed out`, h0 === "5 of 7 sign in safely" && who.includes("hasn’t set up two-step sign-in") && role === "Viewer" && grant === "Can edit" && d1 === d0 - 1);
    const n0 = (await s.names()).split(",").length; await s.button("Remove access"); const n1 = (await s.names()).split(",").length; await undo(); const n2 = (await s.names()).split(",").length;
    ok("access: access is removed and given back", n1 === n0 - 1 && n2 === n0);
    await s.button("Invite someone"); await page.keyboard.type("noor@example.com"); await page.keyboard.press("Enter"); await sleep(200);
    const invited = (await s.names()).includes("Noor"); const back = await page.evaluate(() => document.activeElement.textContent);
    await s.button("Invite someone"); await page.keyboard.press("Escape"); await sleep(100);
    ok("access: invites someone, and Escape closes the form", invited && back === "Invite someone" && (await count(`${s.at} .fdat-invite`)) === 0);
    await s.press("th[data-col=sign] button"); const worst = (await s.names()).split(",").slice(0, 2).join(); await s.find("zzz"); const none = await text(`${s.at} .fdat-none p`);
    ok(`access: sorting by sign-in puts what needs fixing first (${worst})`, worst.includes("Sales dashboard") && none === "Nothing matches “zzz”.");
  }
}

/* ----------------------- Usage, chat, documents and agents ---------------------- */
{
  const said = (t) => page.waitForFunction((x) => document.body.textContent.includes(x), { timeout: 3000 }, t).then(() => true, () => false);
  const on = (root) => {
    const at = `${card} ${root}`;
    return {
      at,
      press: async (sel) => { await page.click(`${at} ${sel}`); await sleep(150); },
      button: async (name, where = "") => { await page.$$eval(`${at} ${where} button`, (b, n) => b.find((e) => e.textContent.trim() === n || e.getAttribute("aria-label") === n).click(), name); await sleep(200); },
      off: (name) => page.$$eval(`${at} button`, (b, n) => b.find((e) => e.textContent.trim() === n).disabled, name),
      head: () => text(`${at} ${root}-head > p`),
      all: (sel) => page.$$eval(`${at} ${sel}`, (e) => e.map((x) => x.textContent.trim())),
      write: async (sel, words) => { await page.click(`${at} ${sel}`, { count: 3 }); await page.keyboard.type(words); await sleep(100); },
      choose: async (sel, label) => {
        await page.focus(`${at} ${sel}`); await page.keyboard.press("Enter"); await page.waitForSelector(`${root}-menu`); await sleep(80);
        await page.$$eval(`${root}-menu [role=menuitemradio]`, (b, l) => b.find((e) => e.textContent === l).click(), label); await sleep(200);
      },
    };
  };
  const dollars = (t) => Number(t.replace(/[^\d.]/g, ""));

  {
    await open("/components/usage-cost"); await sleep(300);
    const s = on(".fduc"); const costs = async () => (await s.all(".fduc-row [data-col=cost] .fduc-cost > :first-child")).map(dollars);
    const total = async () => (await costs()).reduce((a, b) => a + b, 0);
    const h0 = await s.head(); const all = await total();
    const b = await page.$eval(`${s.at} .fduc-chart`, (e) => { e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return { x: r.x, y: r.y + r.height / 2, w: r.width / 31 }; });
    await page.mouse.move(b.x + b.w * 6.5, b.y); await page.mouse.down(); await page.mouse.move(b.x + b.w * 9.5, b.y, { steps: 4 }); await page.mouse.up(); await sleep(150);
    const some = await total(); const days = await text(`${s.at} .fduc-days h4`);
    await s.button("Download costs"); const file = await said("costs of 7 to 10 December");
    await s.button("Show all of December");
    ok(`usage: dragging over days narrows the list to them (${days}), and all of it comes back (${h0})`, days.startsWith("7 to 10 Dec, $") && Math.abs(dollars(days.split(", ")[1]) - some) <= 3 && some < all && file && Math.abs((await total()) - all) < 0.1 && Math.abs(dollars(h0.split(" of ")[0]) - all) <= 3);
    await page.focus(`${s.at} .fduc-chart`); await page.keyboard.press("ArrowLeft"); await sleep(80); const key = await text(`${s.at} .fduc-days h4`); await page.keyboard.press("Escape"); await sleep(80);
    await s.choose("th[data-col=name] button", "Team"); const teams = (await s.all(".fduc-name")).join();
    ok(`usage: days from the keyboard (${key}), and the same money by team (${teams})`, /^2[78] Dec, \$/.test(key) && (await text(`${s.at} .fduc-days h4`)) === "December" && teams.includes("Support") && Math.abs((await total()) - all) <= 3);
    await s.button("Change limit"); await s.write(".fduc-amount input", "900"); const warns = await text(`${s.at} .fduc-limit > p`);
    await s.button("Cancel"); const same = (await s.head()) === h0; await s.button("Change limit"); await s.write(".fduc-amount input", "900"); await s.button("Save limit"); const h1 = await s.head();
    ok(`usage: a new limit says what it does first (${warns}), Cancel leaves it, and saving shows it (${h1})`, warns.startsWith("It was already reached on") && same && h1.includes("of $900 spent") && h1.includes("Over the limit since"));
  }

  {
    await open("/components/chat-interface"); await sleep(300);
    const s = on(".fdch"); const asked = () => s.all(".fdch-question p"); const done = () => page.waitForFunction((q) => !document.querySelector(`${q} [aria-busy=true]`), { timeout: 15000 }, s.at).then(() => true, () => false);
    const q0 = (await asked()).length;
    await s.press(".fdch-cite"); const source = await text(`${s.at} .fdch-source`); const marked = await count(`${s.at} .fdch-source mark`); await s.press(".fdch-cite");
    ok(`chat: underlined words open the sentence they come from (${source.slice(0, 40)})`, marked === 1 && (await count(`${s.at} .fdch-source`)) === 0);
    await page.focus(`${s.at} .fdch-ask textarea`); await page.keyboard.type("How many came on Monday?"); await page.keyboard.press("Enter"); await sleep(150);
    const stop = await text(`${s.at} .fdch-tools [data-kind=primary]`); await sleep(900); await s.press(".fdch-tools [data-kind=primary]"); const stopped = (await text(`${s.at} .fdch-thread`)).includes("You stopped it here.");
    await s.button("Ask again"); const whole = await done();
    const end = await page.$eval(`${s.at} .fdch-thread`, (e) => e.scrollHeight - e.scrollTop - e.clientHeight);
    ok(`chat: Enter sends, Stop stops, Ask again finishes it, and the newest words stay in view`, stop === "Stop" && stopped && whole && (await asked()).length === q0 + 1 && !(await text(`${s.at} .fdch-thread`)).includes("You stopped it here.") && end < 24 && (await text(`${s.at} .fdch-tools [data-kind=primary]`)) === "Send");
    await s.button("Change this question"); await s.write(".fdch-question textarea", "Which day was the busiest?"); await s.button("Ask this instead"); await done();
    const one = await asked(); await s.button("New chat"); const next = await s.all(".fdch-next button"); await s.press(".fdch-next button"); await done();
    ok(`chat: a question can be changed, and a new chat starts from a suggestion (${next[0]})`, one.length === 1 && one[0].endsWith("Which day was the busiest?") && next.length > 1 && (await asked()).join().includes(next[0]));
  }

  {
    await open("/components/document-review-grid"); await sleep(300);
    const s = on(".fddg"); const openCell = () => text(`${s.at} .fddg-cell[aria-expanded=true]`);
    const h0 = await s.head(); const why = await text(`${s.at} .fddg-why`);
    await s.write(".fddg-ask input", "60 days"); await s.button("Save answer"); const h1 = await s.head(); const kept = await text(`${s.at} .fddg-why`); const now = await openCell();
    await s.button("Undo", ".fddg-ask"); const h2 = await s.head(); const back = await openCell();
    ok(`documents: a better answer is saved (${h1}), what it said first stays (${kept}), and Undo brings it back`, h0.startsWith("5 of 30") && why.includes("Schedule B says 60") && h1.startsWith("4 of 30") && now.startsWith("60 days") && kept.includes("It said: 90 days") && h2 === h0 && back.startsWith("90 days"));
    await s.button("Looks right"); await s.button("Check next"); const second = await openCell(); const focus = await page.evaluate(() => document.activeElement.className);
    await page.keyboard.press("ArrowRight"); await sleep(100); const moved = await openCell(); await page.keyboard.press("Escape"); await sleep(100);
    ok(`documents: Check next opens the next one (${second}), the arrows look around, and Escape closes it`, second.startsWith("Doesn’t say") && focus === "fddg-cell" && moved !== second && (await count(`${s.at} .fddg-inside`)) === 0);
    const cols = await count(`${s.at} thead th`); await s.button("Add question"); await page.keyboard.type("Who pays for delivery?"); await page.keyboard.press("Enter"); await sleep(200);
    const reading = (await s.all(".fddg-row td:last-child")).filter((t) => t.startsWith("Reading")).length; await sleep(3500); const answers = await s.all(".fddg-row td:last-child");
    ok(`documents: a new question is read from every one of them (${answers.join(", ")})`, (await count(`${s.at} thead th`)) === cols + 1 && reading > 3 && answers[0].startsWith("They do") && answers.every((a) => !a.startsWith("Reading")));
  }

  {
    await open("/components/agent-builder"); await sleep(300);
    const s = on(".fdab"); const words = () => s.all("li .fdab-words");
    const h0 = await s.head(); const w0 = await words();
    const at = await page.$$eval(`${s.at} ol > li`, (l) => { l[0].scrollIntoView({ block: "center" }); return l.map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, h: r.height }; }); });
    await page.mouse.move(at[0].x + 9, at[0].y + at[0].h / 2); await page.mouse.down(); await page.mouse.move(at[1].x + 9, at[1].y + at[1].h - 4, { steps: 6 }); await page.mouse.up(); await sleep(150);
    const w1 = await words(); const h1 = await s.head();
    await page.focus(`${s.at} ol > li:nth-child(2) .fdab-grip`); await page.keyboard.press("ArrowUp"); await sleep(100); const w2 = await words(); const held = await page.evaluate(() => document.activeElement.closest("li").dataset.step);
    ok(`agent builder: a step is dragged to another place (${h1}), and moved back from the keyboard`, h0.includes("2 changes not live yet") && w1[0] === w0[1] && w1[1] === w0[0] && h1.includes("3 changes") && w2.join() === w0.join() && held === "find");
    await s.button("Add step"); const lacks = await s.head(); const off = await s.off("Publish"); await page.keyboard.type("Tell the team"); await sleep(80); await s.choose(".fdab-field", "Team chat"); const fine = !(await s.off("Publish"));
    await s.button("Remove step"); const w3 = await words();
    ok(`agent builder: a new step says what it still needs (${lacks}) before it can go live`, lacks.includes("1 step isn’t finished") && off && fine && w3.length === 4);
    await s.button("Try it"); const stop = (await s.all(".fdab-head button")).includes("Stop"); await sleep(4200); const did = await s.all(".fdab-did");
    ok(`agent builder: Try it says what each step would do (${did[0]})`, stop && did.length === 4 && did[0].startsWith("Found order 84120") && (await said("changes nothing for real")));
    await s.button("Publish"); const live = await s.head(); const idle = await s.off("Publish"); await s.press("[data-step=refund] .fdab-step"); await s.press(".fdab-switch"); const h2 = await s.head(); await s.button("Undo changes"); const h3 = await s.head();
    ok("agent builder: publishing makes it live, and later changes can be undone", live.includes("Live as you see it") && idle && h2.includes("1 change not live yet") && h3 === live);
  }

  {
    await open("/components/agent-run"); await sleep(300);
    const s = on(".fdar"); const title = () => text(`${s.at} .fdar-head strong`); const until = (t) => waitText(`${s.at} .fdar-head strong`, t, 12000);
    const h0 = await title(); await s.write("dl input", "$38.00"); const h1 = await title(); const was = await text(`${s.at} dl`);
    await s.button("Approve refund"); const works = await title(); await s.button("Pause"); const h2 = await title(); await sleep(700); const still = (await title()) === h2; await s.button("Resume");
    const end = await until("All done"); await s.press("[data-step=refund] .fdar-name"); const kept = await text(`${s.at} .fdar-why`);
    ok(`agent run: the question follows a changed amount (${h1}), it can be paused (${h2}), and the answer stays (${kept})`, h0 === "Refund $42.00 to Hannah Weiss?" && h1 === "Refund $38.00 to Hannah Weiss?" && was.includes("It asked for $42.00") && works === "Refund the order" && h2 === "Paused at step 3 of 4" && still && end && kept.includes("You approved $38.00. It asked for $42.00."));
    await open("/components/agent-run"); await sleep(300);
    await s.button("Do it myself"); const mine = await title(); await s.button("Done, carry on"); const after = await until("All done"); const by = await text(`${s.at} [data-step=refund] [data-col=took]`);
    await s.button("Run again"); const again = await until("Refund $42.00"); await s.button("Decline"); await until("All done"); const no = await text(`${s.at} [data-step=refund] [data-col=took]`);
    ok(`agent run: someone can do the step instead (${mine}), or decline it`, mine === "Over to you: refund the order" && after && by === "Done by you" && again && no === "Skipped");
    await pick("state", "Got stuck"); const stuck = await title(); const tries = await count(`${s.at} .fdar-block [data-failed]`); await s.button("Try again"); const on2 = await until("Refund $42.00"); await s.button("Decline"); await s.button("Stop"); const h3 = await title();
    ok(`agent run: says where it got stuck (${stuck}), tries again, and stops (${h3})`, stuck === "Couldn’t check the refund policy" && tries === 3 && on2 && h3 === "Stopped at step 4 of 4");
  }
}

/* ---------------------------------- One look ----------------------------------- */
{
  // docs/library-style.md: the same frame, text, buttons and headings on every component.
  const looks = {};
  for (const slug of ALL) {
    await open(`/components/${slug}`);
    await page.waitForSelector(`${card} :is(.fdva, .fdlt, .fdam, .fdtt, .fdds, .fddt, .fdal, .fddc, .fdmc, .fdmp, .fdat, .fdsr, .fduc, .fdch, .fddg, .fdab, .fdar)`);
    looks[slug] = await page.$eval(`${card} :is(.fdva, .fdlt, .fdam, .fdtt, .fdds, .fddt, .fdal, .fddc, .fdmc, .fdmp, .fdat, .fdsr, .fduc, .fdch, .fddg, .fdab, .fdar)`, (root) => {
      const s = getComputedStyle(root);
      const dark = [...root.querySelectorAll("button")].filter((b) => {
        const c = getComputedStyle(b);
        // A mixed colour comes back as color(srgb 0.9 0.9 0.9), from 0 to 1.
        const most = c.backgroundColor.startsWith("color(") ? 1 : 255;
        const rgb = c.backgroundColor.match(/[\d.]+/g).map(Number);
        return c.position !== "absolute" && (rgb[3] ?? 1) > 0.5 && (rgb[0] + rgb[1] + rgb[2]) / most < 1;
      });
      // A field that opens a menu holds a value, so it is written like one.
      const outlined = [...root.querySelectorAll("button:not([aria-haspopup])")].map((b) => getComputedStyle(b)).filter((c) => /inset$/.test(c.boxShadow) && c.height === "30px");
      // A switch is not a button here. Filled buttons are all the same blue with white text; links are that blue with no box.
      const filled = [...root.querySelectorAll("button:not([role=switch])")].map((b) => getComputedStyle(b)).filter((c) => c.backgroundColor === "rgb(42, 75, 215)");
      const links = [...root.querySelectorAll("button")].map((b) => getComputedStyle(b)).filter((c) => c.color === "rgb(42, 75, 215)" && c.boxShadow === "none");
      return { filled: filled.length, filledText: [...new Set(filled.map((c) => `${c.color} ${c.fontWeight} ${c.height} ${c.borderRadius}`))].join(), links: links.length, outlined: outlined.length, frame: [s.backgroundColor, s.color, s.fontSize, s.borderRadius, s.border].join(" "), dark: dark.length, weight: [...new Set(outlined.map((c) => c.fontWeight))].join(), heading: [...root.querySelectorAll("strong")].slice(0, 1).map((e) => getComputedStyle(e).fontWeight).join() };
    });
  }
  // The tables' frame, on all of them: a white bar with the heading and the one primary button at its right, one grey for headings, and one blue tint for what is open or picked.
  const bars = {};
  for (const [slug, head, grey, open_] of [
    ["video-annotation", ".fdva-head", [".fdva-ruler"], [".fdva-lanes > li[data-selected]", "::before"]],
    ["label-timeline", ".fdlt-head", [".fdlt-time", "::before"], [".fdlt-top"]],
    ["call-timeline", ".fdlt-head", [".fdlt-time", "::before"], [".fdlt-top"]],
    ["agreement-meter", ".fdam-head", [".fdam-said > p"], [".fdam-item"]],
    ["transformation-trail", ".fdtt-head", [".fdtt-cols"], [".fdtt-step"]],
    ["dataset-table", ".fdds-head", [".fdds-table thead th"], [".fdds-inside > td"]],
    ["data-table", ".fddt-tools", [".fddt-list thead th"], [".fddt-inside > td"]],
  ]) {
    await open(`/components/${slug}`);
    await page.waitForSelector(`${card} ${head} button`);
    if (slug === "data-table") { await page.click(`${card} [data-set=set_orders] button`); await sleep(400); }
    bars[slug] = await page.$eval(card, (c, h, g, o, p) => {
      const root = c.querySelector(p); const f = root.getBoundingClientRect(); const at = (e) => e.getBoundingClientRect(); const css = (e, pseudo) => getComputedStyle(e, pseudo);
      const rgb = (v) => { const n = v.match(/[\d.]+/g).map(Number); return n.slice(0, 3).map((x) => Math.round(v.startsWith("color(") ? x * 255 : x)).join(); };
      const title = root.querySelector(`${h} strong`); const main = [...root.querySelectorAll("button")].filter((x) => css(x).backgroundColor === "rgb(42, 75, 215)"); const block = root.querySelector(o[0]);
      return { title: `${Math.round(at(title).left - f.left)} ${css(title).fontSize} ${css(title).fontWeight}`, main: `${main.length} ${Math.round(f.right - at(main[0]).right)} ${root.querySelector(h).contains(main[0])}`, grey: rgb(css(root.querySelector(g[0]), g[1]).backgroundColor), open: rgb(css(block, o[1]).backgroundColor), edge: Math.min(Math.abs(at(block).left - f.left), Math.abs(f.right - at(block).right)) <= 1.5 };
    }, head, grey, open_, PLAYGROUNDS[slug].root);
  }
  const KEYS = ["title", "main", "grey", "open"];
  const same = KEYS.every((k) => new Set(Object.values(bars).map((b) => b[k])).size === 1);
  ok(`library: every component has the same heading bar, button place, grey for headings and blue for what is open (${JSON.stringify(same ? bars["data-table"] : bars)})`, same && Object.values(bars).every((b) => b.edge && b.grey !== b.open));
  const all = Object.entries(looks);
  const odd = all.filter(([, l]) => l.frame !== looks["video-annotation"].frame || l.dark || !["", "500"].includes(l.weight) || !["", "550"].includes(l.heading) || !l.filled || l.filledText !== "rgb(255, 255, 255) 500 30px 7px").map(([slug, l]) => `${slug} ${JSON.stringify(l)}`);
  ok(`library: a filled button on every component, with links or outlined ones beside it (${all.map(([slug, l]) => `${slug} ${l.filled}/${l.outlined}/${l.links}`).join(", ")})`, all.every(([slug, l]) => l.filled === 1 && (l.outlined + l.links > 0 || slug.endsWith("timeline"))));
  ok(`library: ${all.length} components share one frame, text and buttons${odd.length ? ` (not ${odd.join("; ")})` : ""}`, all.length === ALL.length && !odd.length);
}

/* ------------------------------- Label timelines ------------------------------- */
for (const [slug, T] of Object.entries({
  "label-timeline": { first: "Turn", other: "Walk in", next: "Leave or Walk through", open: 2, count: 6 },
  "call-timeline": { first: "Hold", other: "Issue", next: "Wrap-up or Resolution", open: 3, count: 8 },
})) {
  await open(`/components/${slug}`);
  await sleep(400);
  const root = `${card} .fdlt`;
  const clock = () => text(`${root} .fdlt-clock`);
  const now = () => page.$eval(`${root} .fdlt-seg[data-on] button`, (b) => b.getAttribute("aria-label"));
  // "4 of 6 labels settled" leaves two.
  const left = () => page.$eval(`${root} .fdlt-head strong`, (e) => { const [done, all] = e.textContent.match(/\d+/g) ?? [0, 0]; return all - done; });
  const seg = (i) => page.$$eval(`${root} .fdlt-seg`, (s, n) => { const r = s[n].getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, i);
  const on = () => page.$$eval(`${root} .fdlt-seg`, (s) => s.findIndex((e) => e.hasAttribute("data-on")));
  const press = async (sel) => { await page.click(`${root} ${sel}`); await sleep(150); };

  const c0 = await clock(); await sleep(400);
  const answers = await page.$$eval(`${root} .fdlt-answers button`, (b) => b.map((e) => e.getAttribute("aria-label")).join("; "));
  ok(`${slug}: waits for Play, opens on a split block and asks (${answers})`, (await clock()) === c0 && (await left()) === T.open && answers.startsWith(`Choose ${T.first}, said by`) && answers.includes(`Choose ${T.other}, said by`) && (await count(`${root} .fdlt-seg`)) === T.count);

  // White until settled, then the colour of the answer.
  const paint = () => page.$eval(`${root} .fdlt-seg[data-on] button`, (b) => getComputedStyle(b).backgroundColor);
  const blank = await page.$$eval(`${root} .fdlt-seg button`, (b) => b.filter((e) => getComputedStyle(e).backgroundColor === "rgb(255, 255, 255)").length);
  const white = await paint();

  // Settle, next, undo.
  await press(".fdlt-answers button:nth-child(2)");
  const settled = await now(); const after = await left();
  await sleep(250);
  const filled = await paint();
  ok(`${slug}: the ${blank} blocks to settle are white, and settling fills in the colour (${white} -> ${filled})`, blank === T.open && white === "rgb(255, 255, 255)" && filled !== white);
  await press(".fdlt-next");
  const next = await now();
  await press("[aria-label=Undo]");
  ok(`${slug}: picking an answer settles it (${settled}), next goes on (${next}), Undo reopens it`, settled.startsWith(`${T.other},`) && !settled.includes("settle") && after === T.open - 1 && next.startsWith(T.next) && (await left()) === T.open && (await count(`${root} [aria-label=Undo]`)) === 0);

  {
    // A new label, with its own colour, goes on the block and into the list; it can be changed, and Undo takes it off.
    await press(".fdlt-name");
    const had = await count(`${root} .fdlt-menu [role=menuitemradio]`);
    await press(".fdlt-add");
    await page.keyboard.type(T.other.toUpperCase()); await sleep(60);
    const refused = await page.$eval(`${root} .fdlt-save`, (b) => b.disabled);
    for (let i = 0; i < 20; i++) await page.keyboard.press("Backspace");
    await page.keyboard.type("Near miss, 2.");
    await press(".fdlt-colors button:nth-child(7)");
    await page.focus(`${root} .fdlt-field input`); await page.keyboard.press("Enter"); await sleep(300);
    const tagged = await page.$eval(`${root} .fdlt-seg[data-on] button`, (b) => `${b.getAttribute("aria-label").split(", 0:")[0]} ${getComputedStyle(b).backgroundColor}`);
    await press(".fdlt-name");
    const more = await count(`${root} .fdlt-menu [role=menuitemradio]`);
    await page.$eval(`${root} .fdlt-option:last-child .fdlt-edit`, (b) => b.click()); await sleep(60);
    const kept = await page.$$eval(`${root} .fdlt-actions button`, (b) => b.map((e) => e.textContent).join());
    await page.$eval(`${root} .fdlt-field input`, (e) => e.select()); await page.keyboard.type("Near miss");
    await press(".fdlt-colors button:nth-child(2)"); await press(".fdlt-save"); await page.keyboard.press("Escape"); await sleep(300);
    const renamed = await page.$eval(`${root} .fdlt-seg[data-on] button`, (b) => `${b.getAttribute("aria-label").split(", 0:")[0]} ${getComputedStyle(b).backgroundColor}`);
    ok(`${slug}: a new label takes its own colour (${tagged}), and can be renamed and recoloured (${renamed})`, refused && more === had + 1 && kept === "Cancel,Save" && tagged === "Near miss, 2. rgb(180, 230, 220)" && renamed === "Near miss rgb(216, 203, 251)");
    await press("[aria-label=Undo]");
    await press(".fdlt-name");
    await page.$eval(`${root} .fdlt-option:last-child .fdlt-edit`, (b) => b.click()); await sleep(60);
    await press(".fdlt-actions button:first-child"); await page.keyboard.press("Escape"); await sleep(60);
    ok(`${slug}: Undo takes it off the block, and an unused label can be deleted`, (await left()) === T.open && (await now()).includes("to settle") && (await count(`${root} [aria-label=Undo]`)) === 0);
  }

  // What reviewers marked stays once a block is settled, and its own Undo works later too.
  const labelsOf = (said) => said.split("; ").map((x) => x.split(", said by")[0].replace("Choose ", "")).join("; ");
  const marked = () => page.$$eval(`${root} .fdlt-record li > b`, (b) => b.map((e) => e.textContent).join("; "));
  const height = () => page.$eval(root, (e) => `${e.offsetHeight} ${Math.round(e.querySelector(".fdlt-name").getBoundingClientRect().y - e.getBoundingClientRect().y)}`);
  const h0 = await height();
  await press(".fdlt-next"); await press(".fdlt-next");
  while (!(await now()).startsWith(`${T.first} or`)) await press(".fdlt-next");
  await press(".fdlt-name");
  await page.$$eval(`${root} .fdlt-menu [role=menuitemradio]`, (b) => b[b.length - 1].click()); await sleep(100);
  const third = await now(); const kept = await marked(); const h1 = await height();
  const choices = await count(`${root} .fdlt-answers button, ${root} .fdlt-record button`);
  const at = await on();
  await press(".fdlt-next"); await press(".fdlt-answers button");
  const focused = await page.evaluate(() => document.activeElement.className);
  await page.$$eval(`${root} .fdlt-seg button`, (b, i) => b[i].focus(), at);
  await page.keyboard.press("Enter"); await sleep(100);
  const back = await marked();
  await press(".fdlt-undo");
  ok(`${slug}: settled as ${third}, what reviewers marked stays as a record (${kept}) with nothing to press; its Undo reopens it after a later edit`, kept === labelsOf(answers) && h1 === h0 && choices === 0 && focused === "fdlt-name" && back === kept && (await now()).includes("to settle") && (await count(`${root} .fdlt-answers button`)) === 2 && (await left()) === T.open - 1 && (await count(`${root} .fdlt-undo`)) === 0);
  while (await count(`${root} [aria-label=Undo]`)) await press("[aria-label=Undo]");

  // Any label can be changed from its name.
  await page.$eval(root, (e) => window.scrollBy(0, e.getBoundingClientRect().top - 60));
  const first = await seg(0);
  await page.mouse.click(first.x + first.w / 2, first.y + first.h / 2); await sleep(150);
  const was = await now();
  await press(".fdlt-name");
  await page.$$eval(`${root} .fdlt-menu [role=menuitemradio]`, (b) => b[b.length - 1].click()); await sleep(100);
  const changed = await now();
  await page.keyboard.down("Control"); await page.keyboard.press("z"); await page.keyboard.up("Control"); await sleep(100);
  ok(`${slug}: a click goes to a block, its name changes the label (${was} -> ${changed}), Ctrl+Z puts it back`, (await on()) === 0 && changed !== was && (await now()) === was);

  // Drag the end of the first block: its neighbour follows, and no gap opens.
  await page.mouse.move(first.x + first.w, first.y + first.h / 2); await page.mouse.down(); await page.mouse.move(first.x + first.w - 12, first.y + first.h / 2, { steps: 4 }); await page.mouse.move(first.x + first.w - 25, first.y + first.h / 2, { steps: 4 }); await page.mouse.up(); await sleep(120);
  const a = await seg(0); const b = await seg(1);
  await page.focus(`${root} .fdlt-edge[data-side=end]`); await page.keyboard.press("ArrowRight"); await sleep(80);
  const nudged = await seg(0);
  ok(`${slug}: dragging an end moves the cut for both blocks (${Math.round(first.w)} -> ${Math.round(a.w)}), and arrow keys nudge it`, Math.abs(a.w - first.w + 25) < 4 && Math.abs(b.x - a.x - a.w) < 0.5 && nudged.w > a.w && (await on()) === 0);
  await page.focus(`${root} .fdlt-seg[data-on] button`); await page.keyboard.press("ArrowRight"); await sleep(100);
  ok(`${slug}: arrow keys move between blocks`, (await on()) === 1 && (await page.evaluate(() => document.activeElement.getAttribute("aria-pressed"))) === "true");

  // Zoom to milliseconds and back.
  const wide = () => page.$eval(`${root} .fdlt-canvas`, (e) => Math.round(e.getBoundingClientRect().width / e.parentElement.clientWidth));
  const ruler = () => page.$$eval(`${root} .fdlt-ruler span`, (e) => e[0].textContent);
  await press('[aria-label="Zoom in"]'); await press('[aria-label="Zoom in"]');
  const z1 = await wide();
  for (let i = 0; i < 24 && !(await page.$eval(`${root} [aria-label="Zoom in"]`, (e) => e.disabled)); i++) await press('[aria-label="Zoom in"]');
  const fine = await ruler();
  for (let i = 0; i < 24 && !(await page.$eval(`${root} [aria-label="Zoom out"]`, (e) => e.disabled)); i++) await press('[aria-label="Zoom out"]');
  ok(`${slug}: zooms in (${z1}x), down to milliseconds (${fine}), and back out`, z1 === 4 && /\.\d{3}$/.test(fine) && (await wide()) === 1);

  // Play and pause.
  const p0 = await clock();
  await press(".fdlt-play"); await sleep(900); await press(".fdlt-play");
  const p1 = await clock(); await sleep(300);
  ok(`${slug}: Play runs it and Pause stops it (${p0} -> ${p1})`, p0 !== p1 && (await clock()) === p1);
  const clipped = await page.$$eval(`${root} .fdlt-seg > button > span`, (n) => n.filter((e) => e.offsetWidth > e.parentElement.clientWidth + 1).map((e) => e.textContent).join());
  ok(`${slug}: no name is cut off, and no key hints`, clipped === "" && (await count(`${root} kbd`)) === 0);
  await page.screenshot({ path: `${SHOTS}/${slug}.png` });

  await open(`/components/${slug}`, { readOnly: true });
  ok(`${slug}: view only shows who said what, with nothing to change`, (await count(`${root} .fdlt-edge, ${root} .fdlt-answers button, ${root} button.fdlt-name`)) === 0 && (await count(`${root} .fdlt-record li`)) === 2);
}
{
  // The two recordings: the picture follows the playhead; the words do too.
  await open("/components/label-timeline"); await sleep(500);
  const at = await page.$eval(`${card} .fdlt video`, (v) => v.currentTime);
  await page.click(`${card} .fdlt-next`); await sleep(500);
  const to = await page.$eval(`${card} .fdlt video`, (v) => v.currentTime);
  ok(`the picture goes where the playhead goes (${at.toFixed(1)} -> ${to.toFixed(1)})`, Math.abs(at - 4.6) < 0.1 && Math.abs(to - 9.3) < 0.1);
  const pic = () => page.$eval(`${card} .fdlt-picture`, (e) => Math.round(e.getBoundingClientRect().width));
  const p0 = await pic(); await page.click(`${card} .fdlt-expand`); await sleep(150); const p1 = await pic(); await page.click(`${card} .fdlt-expand`); await sleep(150);
  ok(`the picture opens to full width and back (${p0} -> ${p1})`, p1 > p0 * 1.6 && (await pic()) === p0);
  await open("/components/call-timeline"); await sleep(300);
  const said = await text(`${card} .fdlt-words [data-now]`);
  await page.$$eval(`${card} .fdlt-words button`, (b) => b.find((e) => e.textContent.includes("charged twice")).click()); await sleep(600);
  const line = await page.$eval(`${card} .fdlt-words [data-now]`, (e) => { const r = e.getBoundingClientRect(); const p = e.parentElement.getBoundingClientRect(); return { text: e.textContent, off: Math.abs(r.top + r.height / 2 - p.top - p.height / 2) }; });
  ok(`clicking a line goes to it (${said} -> ${line.text}) and brings it to the middle`, line.text.includes("charged twice") && line.off < 4 && (await text(`${card} .fdlt-clock`)).startsWith("0:11.8"));
}

/* -------------------- Agreement meter, Transformation trail -------------------- */
{
  await open("/components/agreement-meter");
  const m = `${card} .fdam`;
  const picked = () => text(`${m} .fdam-title > b`);
  const steps = () => text(`${m} .fdam-steps > span`);
  const cells = await page.$$eval(`${m} .fdam-bar > span`, (c) => ({ all: c.length, agreed: c.filter((e) => !e.hasAttribute("data-differ")).length }));
  const head = await text(`${m} .fdam-head`);
  ok(`agreement: the score is counted from the clips (${head})`, cells.all === 50 && cells.agreed === 38 && head.includes("76%") && head.startsWith("76% agreed, 38 of 50 clips") && head.includes("Target is 80%, 2 more clips to go") && (await text(`${m} .fdam-key`)) .replace(/\d+ seconds/g, "#") === "38 clips agreed#12 clips not agreed#");
  const secs = [await text(`${m} .fdam-key`), await text(`${m} .fdam-title small`), await text(`${m} .fdam-target`)];
  ok(`agreement: shows seconds and names the target line (${secs.join(" | ")})`, secs[1] === "5.4 seconds" && secs[2] === "Target 80%");
  const off = await page.$eval(`${m} .fdam-target`, (e) => { const r = e.getBoundingClientRect(); const c = e.parentElement.children; return Math.abs(r.x + r.width / 2 - (c[39].getBoundingClientRect().right + c[40].getBoundingClientRect().left) / 2); });
  ok(`agreement: the target line sits after the 40th of 50 blocks (${off.toFixed(1)}px off)`, off < 1);
  const f0 = await picked(); const s0 = await steps();
  await page.click(`${m} .fdam-steps button[title=Next]`); await sleep(80);
  ok(`agreement: opens on a difference and steps to the next (${f0}, ${s0} -> ${await picked()}, ${await steps()})`, s0.startsWith("1 of 12") && (await steps()).startsWith("2 of 12") && (await picked()) !== f0 && (await count(`${m} .fdam-said li`)) === 3 && new Set(await page.$$eval(`${m} .fdam-said li > span:last-child`, (e) => e.map((x) => x.textContent))).size > 1);
  const acts = () => page.$$eval(`${m} :is(.fdam-head, .fdam-title) > button`, (b) => b.map((e) => e.textContent).join());
  const both = await acts(); const now = await picked(); const tall = await page.$eval(m, (e) => e.offsetHeight);
  await page.click(`${m} .fdam-head [data-kind=primary]`); await sleep(80);
  const settle = await page.evaluate((n) => document.body.textContent.includes(`This is where people would settle ${n}.`), await page.$eval(`${m} .fdam-title > b`, (e) => e.firstChild.textContent));
  const box = await page.$eval(`${m} .fdam-bar`, (e) => { e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return { x: r.x, y: r.y + r.height / 2, w: r.width }; });
  await page.mouse.move(box.x + box.w * 0.9, box.y); await page.mouse.down(); await page.mouse.move(box.x + 3, box.y, { steps: 6 }); await page.mouse.up(); await sleep(80);
  const dragged = await page.$$eval(`${m} .fdam-bar > span`, (c) => c.findIndex((e) => e.hasAttribute("data-on")));
  await page.focus(`${m} .fdam-bar`); await page.keyboard.press("ArrowRight"); await sleep(80);
  ok("agreement: dragging looks through the clips, and arrow keys move one", dragged === 0 && (await page.$$eval(`${m} .fdam-bar > span`, (c) => c.findIndex((e) => e.hasAttribute("data-on")))) === 1 && (await steps()) === "Agreed");
  ok(`agreement: a clip people differ on can be settled or opened (${both}; ${now}), an agreed one only opened, and nothing moves`, both === "Settle this clip,Open clip" && settle && (await acts()) === "Open clip" && (await page.$eval(m, (e) => e.offsetHeight)) === tall);
  const broken = await page.$$eval(`${m} img`, (i) => i.filter((e) => e.src.includes("/samples/") && !e.naturalWidth).length);
  await open("/components/agreement-meter", { state: "all" });
  ok("agreement: its pictures load, and nothing is left when everyone agrees", broken === 0 && (await text(`${m} .fdam-head`)).includes("Target is 80%, reached") && (await count(`${m} .fdam-steps`)) === 0);

  await open("/components/transformation-trail"); await sleep(300);
  const tt = `${card} .fdtt`;
  const title = () => text(`${tt} [role=tab][aria-selected=true] > span`);
  const about = () => text(`${tt} .fdtt-step`);
  const t0 = await title();
  await page.focus(`${tt} .fdtt-picture input`); await page.keyboard.press("ArrowLeft"); await sleep(50);
  ok(`trail: opens on ${t0}, and the compare handle moves with the arrow keys`, t0 === "Faces blurred" && (await page.$eval(`${tt} .fdtt-picture`, (e) => e.style.getPropertyValue("--at"))) === "49%");
  const rows = await page.$$eval(`${tt} [role=tab]`, (r) => r.map((e) => [...e.children].map((c) => Number(c.textContent.replace("−", "-").replace(/,/g, "")) || 0)));
  const adds = rows.every(([, out, left], i) => i === 0 || rows[i - 1][2] + out === left);
  ok(`trail: every line adds up, and so does the heading (${await text(`${tt} .fdtt-head p`)})`, rows.length === 7 && adds && (await text(`${tt} .fdtt-head p`)) === "10,412 of 12,480 clips kept2,068 taken out along the way");
  const heights = await page.$eval(tt, async (e) => { const out = []; for (const b of e.querySelectorAll("[role=tab]")) { b.click(); await new Promise((r) => setTimeout(r, 60)); out.push(e.offsetHeight); } return [...new Set(out)]; });
  ok(`trail: nothing moves from step to step (${heights.join(", ")}px)`, heights.length === 1);
  await page.click(`${tt} [role=tab]:nth-child(3)`); await sleep(80);
  const t2 = await title(); const why = await about();
  await page.keyboard.press("ArrowUp"); await sleep(80);
  ok(`trail: pressing a step says why clips went (${t2}), and arrow keys move (${await title()})`, t2 === "Consent checked" && why.includes("864") && (await title()) === "Copied in" && (await about()).includes("188"));
  await page.click(`${tt} .fdtt-by button`); await sleep(50);
  const opens = await page.evaluate(() => document.body.textContent.includes("This is where the 12,214 clips left after Copied in would open."));
  await page.click(`${tt} .fdtt-actions button`); await sleep(50);
  ok("trail: links to the clips of a step, and downloads the record", opens && (await page.evaluate(() => document.body.textContent.includes("This is where the record would download."))));
  await page.click(`${tt} .fdtt-check`);
  ok("trail: the check passes when nothing was changed, and is no longer the main button", (await waitText(`${tt} .fdtt-check`, "Nothing was changed")) && !(await page.$(`${tt} .fdtt-check[data-kind]`)));
  await open("/components/transformation-trail", { variant: "compact" });
  ok("trail: compact is only to read", (await count(`${tt} .fdtt-row`)) === 7 && (await count(`${tt} button.fdtt-row`)) === 0);
  await open("/components/transformation-trail", { state: "tampered" });
  await page.click(`${tt} .fdtt-check`);
  ok("trail: a changed step is found and opened", (await waitText(`${tt} .fdtt-check`, "Labelled was changed")) && (await title()) === "Labelled" && (await about()).includes("changed after Quality checked was recorded"));
}

/* ------------------------------- Site structure ------------------------------ */
{
  const cards = (sel) => page.$$eval(`${sel} [data-card]`, (els) => els.map((e) => e.dataset.card).join());
  await open("/");
  const home = await page.evaluate(() => ({ lead: !!document.querySelector('[data-home="lead"] .fdva'), sidebar: !!document.querySelector("aside nav") }));
  const others = await cards('[data-home="components"]');
  ok(`/ leads with a working Video annotation, then the other ${others.split(",").length}; no sidebar`, home.lead && others === ALL.slice(1).join() && !home.sidebar);

  await open("/components");
  ok(`/components lists all ${ALL.length}`, (await cards('[data-library="components"]')) === ALL.join());
  const still = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
  ok(`nothing in the gallery moves by itself (${still} running)`, still === 0);
  const reachable = await page.evaluate(() => [...document.querySelectorAll("[data-card] button, [data-card] input, [data-card] a")].filter((e) => !e.closest("[inert]") && !e.closest("h3, h2") && !e.matches("[data-card] > a")).length);
  ok(`previews inside cards take no focus (${reachable} reachable)`, reachable === 0);

  const nav = await titles('aside [data-nav-list="components"] a');
  const navText = await text("aside nav");
  ok(`sidebar lists the components in order (${nav.join()})`, nav.join() === ALL.map((s) => PLAYGROUNDS[s].title).join() && !/Overview|Screens|Data for AI/.test(navText));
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
    ["/data/label-timeline", "/components/label-timeline"], ["/components/security-access", "/components/access-table"], ["/previews/security-access", "/previews/access-table"], ["/data/security-access", "/components/access-table"], ["/data/annotation-player", "/components/video-annotation"],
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
  ok(`previews has a tab per component (${tabs})`, tabs === ALL.join());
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
  for (const path of ["/", "/components", "/previews", ...ALL.map((p) => `/components/${p}`)]) {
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
