// End-to-end check of the playground in a real Chrome.
// Usage: npm run build && npm start (in another terminal), then
//   CHROME_PATH=/path/to/chrome npm run test:e2e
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

await page.setViewport({ width: 1440, height: 1000 });
await page.goto(`${BASE}/molecules/data-tables`, { waitUntil: "networkidle0" });
await page.screenshot({ path: SHOTS + "/table-1440.png" });

const rowCount = () => page.$$eval(".fdt tbody tr.fdt-row", (r) => r.length);
ok("table renders 8 rows (page size 8)", (await rowCount()) === 8);
const persona = await page.evaluate(() => ({
  count: document.querySelector("[data-preview-card] .fdt-title .fdt-count")?.textContent,
  tags: document.querySelectorAll("[data-preview-card] .fdt-tag").length,
  soft: document.querySelectorAll("[data-preview-card] .fdt-badge[data-soft] .fdt-badge-dot").length,
  sparks: document.querySelectorAll("[data-preview-card] .fdt-trend polyline").length,
}));
ok(`table personality: count pill "${persona.count}", ${persona.tags} plan tags, ${persona.soft} soft status pills, ${persona.sparks} sparklines`, persona.count === "24" && persona.tags === 8 && persona.soft === 8 && persona.sparks >= 4);

// sorting
const mrrBtn = await page.$$(".fdt-th .fdt-sort");
const mrr = [];
for (const b of mrrBtn) if ((await b.evaluate((e) => e.textContent)).includes("MRR")) mrr.push(b);
await mrr[0].click(); await sleep(100);
await mrr[0].click(); await sleep(100);
const sortAttr = await page.$$eval(".fdt-th", (ths) => ths.map((t) => t.getAttribute("aria-sort")).filter((a) => a && a !== "none"));
const firstName = await page.$eval(".fdt tbody tr.fdt-row td:nth-child(3)", (e) => e.textContent);
ok(`sort MRR desc -> aria-sort=${sortAttr} first=${firstName}`, sortAttr[0] === "descending" && firstName.includes("Vector Biolabs"));

// select all
await page.click(".fdt-th input.fdt-checkbox"); await sleep(100);
const bulk = await page.$eval(".fdt-bulk-count", (e) => e.textContent).catch(() => null);
ok(`select all -> bulk bar "${bulk}"`, bulk === "8 selected");
await page.click(".fdt-bulk .fdt-btn--ghost"); await sleep(100);
ok("clear selection hides bulk bar", !(await page.$(".fdt-bulk")));

// search
await page.type(".fdt-search input", "quanta"); await sleep(150);
ok("search filters to 1 row", (await rowCount()) === 1);
await page.click(".fdt-search button"); await sleep(100);

// expand
await page.click(".fdt tbody tr.fdt-row .fdt-expand"); await sleep(150);
ok("expand row shows details", !!(await page.$(".fdt-expanded")));
const expAlign = await page.evaluate(() => {
  const first = document.querySelector(".fdt thead .fdt-th:not(.fdt-th--icon)");
  const pad = (el) => el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft);
  const det = document.querySelector(".fdt-expanded").getBoundingClientRect().left;
  const actTh = document.querySelector(".fdt .fdt-th--actions").getBoundingClientRect();
  const actExp = document.querySelector(".fdt .fdt-expanded-row .fdt-td--actions")?.getBoundingClientRect();
  return { header: Math.round(pad(first)), details: Math.round(det), panel: !!actExp && Math.abs(actExp.left - actTh.left) < 0.5 && Math.abs(actExp.width - actTh.width) < 0.5 };
});
ok(`expanded details start on the first column's edge (${expAlign.header} vs ${expAlign.details}) and the actions panel stays unbroken`, expAlign.header === expAlign.details && expAlign.panel);

// row menu
const menuBtns = await page.$$('button[aria-label="Row actions"]');
await menuBtns[1].click(); await sleep(250);
const items = await page.$$eval('[role="menuitem"]', (m) => m.map((x) => x.textContent));
ok(`row menu opens: ${items.join(", ")}`, items.length === 4);
await page.keyboard.press("Escape"); await sleep(150);

// filter menu
const filterBtn = (await page.$$(".fdt-tools .fdt-btn"))[0];
await filterBtn.click(); await sleep(250);
const radios = await page.$$('[role="menuitemradio"]');
await radios[3].click(); await sleep(200); // "Past due"
const statuses = await page.$$eval(".fdt tbody tr.fdt-row .fdt-badge:not(:has(svg))", (b) => [...new Set(b.map((x) => x.textContent))]);
ok(`filter Status=Past due -> ${statuses}`, statuses.length === 1 && statuses[0] === "Past due");

// keyboard roving
await page.goto(`${BASE}/molecules/data-tables`, { waitUntil: "networkidle0" });
await page.focus(".fdt tbody tr.fdt-row[tabindex='0']");
await page.keyboard.press("ArrowDown"); await page.keyboard.press("ArrowDown");
const idx = await page.evaluate(() => document.activeElement?.getAttribute("data-row-index"));
await page.keyboard.press(" "); await sleep(100);
const sel = await page.evaluate(() => document.activeElement?.hasAttribute("data-selected"));
ok(`keyboard: ArrowDown x2 -> row ${idx}, Space selects=${sel}`, idx === "2" && sel);

// pagination
const range1 = await page.$eval(".fdt-range", (e) => e.textContent);
await page.click('button[aria-label="Next page"]'); await sleep(100);
const range2 = await page.$eval(".fdt-range", (e) => e.textContent);
ok(`pagination ${range1} -> ${range2}`, range2.startsWith("9–16"));
await page.click('button[aria-label="Page 3"]'); await sleep(100);
const range3 = await page.$eval(".fdt-range", (e) => e.textContent);
const current = await page.$eval('.fdt-page-btn[aria-current="page"]', (e) => e.textContent);
ok(`numbered page 3 -> ${range3}, current=${current}`, range3.startsWith("17–24") && current === "3");
await page.click('button[aria-label="Page 1"]'); await sleep(100);

// inline row button + row numbers
const viewBtns = await page.$$(".fdt-row-btn");
ok(`inline View button on every row (${viewBtns.length})`, viewBtns.length === 8);
await viewBtns[1].click(); await sleep(100);
const logText = await page.$eval('[aria-live="polite"]', (e) => e.textContent);
ok(`View button fires onSelect -> "${logText}"`, logText.includes("View: Halcyon Health"));
await page.$$eval('aside button[role="switch"]', (bs) => bs.find((x) => x.getAttribute("aria-label") === "Row numbers").click());
await page.click('button[aria-label="Next page"]'); await sleep(150);
const nums = await page.$$eval(".fdt-td--num", (tds) => tds.map((t) => t.textContent));
ok(`row numbers continue across pages: ${nums[0]}…${nums.at(-1)}`, nums[0] === "9" && nums.at(-1) === "16");
await page.$$eval('aside button[role="switch"]', (bs) => bs.find((x) => x.getAttribute("aria-label") === "Row numbers").click());
await page.click('button[aria-label="Page 1"]'); await sleep(100);

// alignment: header and body cells of each column share the same left/right content edge
const misaligned = await page.evaluate(() => {
  const ths = [...document.querySelectorAll(".fdt thead th")];
  const tds = [...document.querySelector(".fdt tbody tr.fdt-row").children];
  const out = [];
  ths.forEach((th, i) => {
    const a = getComputedStyle(th), b = getComputedStyle(tds[i]);
    const thBox = th.getBoundingClientRect(), tdBox = tds[i].getBoundingClientRect();
    const l1 = thBox.left + parseFloat(a.paddingLeft), l2 = tdBox.left + parseFloat(b.paddingLeft);
    const r1 = thBox.right - parseFloat(a.paddingRight), r2 = tdBox.right - parseFloat(b.paddingRight);
    if (Math.abs(l1 - l2) > 0.5 || Math.abs(r1 - r2) > 0.5) out.push(th.textContent.trim() || `col ${i}`);
  });
  const hc = document.querySelector(".fdt thead .fdt-checkbox").getBoundingClientRect();
  const bc = document.querySelector(".fdt tbody .fdt-checkbox").getBoundingClientRect();
  if (Math.abs(hc.left - bc.left) > 0.5) out.push("checkbox");
  return out;
});
ok(`header and body columns line up${misaligned.length ? ": " + misaligned.join(", ") : ""}`, misaligned.length === 0);

// sticky actions column: pinned to the right edge with an edge shadow until scrolled to the end
const stick = await page.evaluate(async () => {
  const sc = document.querySelector(".fdt-scroll");
  const cell = () => document.querySelector(".fdt tbody tr.fdt-row .fdt-td--actions").getBoundingClientRect().right;
  const edge = sc.getBoundingClientRect().right;
  const before = [Math.round(edge - cell()), sc.hasAttribute("data-overflow-end")];
  sc.scrollLeft = 180; await new Promise((r) => setTimeout(r, 100));
  const mid = Math.round(edge - cell());
  sc.scrollLeft = 99999; await new Promise((r) => setTimeout(r, 100));
  const end = sc.hasAttribute("data-overflow-end");
  sc.scrollLeft = 0;
  return { before, mid, end, scrolls: sc.scrollWidth > sc.clientWidth };
});
ok(`actions column stays pinned while scrolling (${JSON.stringify(stick)})`, stick.scrolls && stick.before[0] <= 1 && stick.mid <= 1 && stick.before[1] && !stick.end);
const shade = await page.evaluate(() => {
  const sh = document.querySelector(".fdt .fdt-pin-shadow").getBoundingClientRect();
  const th = document.querySelector(".fdt .fdt-th--actions").getBoundingClientRect();
  const sc = document.querySelector(".fdt .fdt-scroll").getBoundingClientRect();
  const cellShadows = [...document.querySelectorAll(".fdt .fdt-td--actions")].filter((c) => /px \d+px \d+px -/.test(getComputedStyle(c).boxShadow) || getComputedStyle(c).boxShadow.includes("-12px")).length;
  return { edge: Math.abs(sh.right - th.left) < 1, full: Math.abs(sh.height - sc.height) < 1, cellShadows };
});
ok(`sticky actions panel has one full-height shadow, none per row (${JSON.stringify(shade)})`, shade.edge && shade.full && shade.cellShadows === 0);

// trend column: sparklines start on the header label's edge and sit on the row's centre line
const trend = await page.evaluate(() => {
  const th = [...document.querySelectorAll(".fdt thead th")].find((t) => t.textContent.includes("trend"));
  if (!th) return null;
  const r = document.createRange(); r.selectNodeContents(th.querySelector(".fdt-sort").firstChild);
  const head = r.getBoundingClientRect().left;
  const cells = [...document.querySelectorAll(".fdt tbody .fdt-trend")].map((t) => { const sv = t.querySelector("svg").getBoundingClientRect(); const td = t.closest("td").getBoundingClientRect(); return [Math.abs(sv.left - head), Math.abs(sv.top + sv.height / 2 - (td.top + td.height / 2))]; });
  return { n: cells.length, worstX: Math.max(...cells.map((c) => c[0])), worstY: Math.max(...cells.map((c) => c[1])) };
});
ok(`trend sparklines line up with their header (${JSON.stringify(trend)})`, trend && trend.n > 0 && trend.worstX < 0.5 && trend.worstY < 1);

// resizable columns: drag a header edge, the body column follows; double-click resets
const planTh = async () => page.evaluateHandle(() => [...document.querySelectorAll(".fdt thead th")].find((t) => t.textContent.includes("Plan")));
const colW = () => page.evaluate(() => { const th = [...document.querySelectorAll(".fdt thead th")].find((t) => t.textContent.includes("Plan")); const i = [...th.parentNode.children].indexOf(th); const td = document.querySelector(".fdt tbody tr.fdt-row").children[i]; return [Math.round(th.getBoundingClientRect().width), Math.round(td.getBoundingClientRect().width)]; });
const w0 = await colW();
const hnd = await (await planTh()).$(".fdt-resize");
const hb = await hnd.boundingBox();
await page.mouse.move(hb.x + 3, hb.y + hb.height / 2); await page.mouse.down();
await page.mouse.move(hb.x + 63, hb.y + hb.height / 2, { steps: 4 }); await page.mouse.up(); await sleep(150);
const w1 = await colW();
await hnd.focus(); await page.keyboard.press("ArrowLeft"); await sleep(100);
const w2 = await colW();
const hb2 = await hnd.boundingBox();
await page.mouse.click(hb2.x + 3, hb2.y + hb2.height / 2); await page.mouse.click(hb2.x + 3, hb2.y + hb2.height / 2); await sleep(150);
const w3 = await colW();
ok(`columns resize by drag and keyboard, body follows header (${w0} -> ${w1} -> ${w2} -> reset ${w3})`, w1[0] - w0[0] >= 55 && w1[0] === w1[1] && w2[0] === w1[0] - 16 && w3[0] === w0[0]);

// Resize limits: squeezing any column stops before its content breaks; widening is capped.
{
  const n = await page.$$eval(".fdt thead th .fdt-resize", (e) => e.length);
  const problems = [];
  for (let i = 0; i < n; i++) {
    const h = (await page.$$(".fdt thead th .fdt-resize"))[i];
    const bb = await h.boundingBox();
    await page.mouse.move(bb.x + 3, bb.y + 5); await page.mouse.down();
    await page.mouse.move(bb.x - 900, bb.y + 5, { steps: 6 }); await page.mouse.up(); await sleep(120);
    problems.push(...await page.evaluate((i) => {
      const th = document.querySelectorAll(".fdt thead th .fdt-resize")[i].parentElement;
      const idx = [...th.parentNode.children].indexOf(th);
      const name = th.textContent.trim();
      const bad = [];
      const lab = th.querySelector(".fdt-sort");
      if (lab && lab.getBoundingClientRect().right > th.getBoundingClientRect().right + 1) bad.push(`${name}: header label overflows`);
      for (const tr of document.querySelectorAll(".fdt tbody tr.fdt-row")) {
        const td = tr.children[idx]; const tdr = td.getBoundingClientRect();
        const lim = tdr.right - parseFloat(getComputedStyle(td).paddingRight) + 1;
        td.querySelectorAll(".fdt-badge, .fdt-tag, .fdt-trend, .fdt-btn, svg, [aria-hidden='true']").forEach((el) => { if (el.getBoundingClientRect().right > lim) bad.push(`${name}: ${el.className?.baseVal ?? el.className} overflows`); });
        const t = td.textContent.trim();
        if (/^[\s\d$%.,+\-−–—▲▼]+$/.test(t) && td.scrollWidth > td.clientWidth + 1) bad.push(`${name}: number truncated`);
        if (tdr.height > 70) bad.push(`${name}: row grew`);
      }
      return [...new Set(bad)];
    }, i));
  }
  ok(`squeezed columns keep pills, tags, sparklines, buttons and numbers whole (${problems.length ? problems.join("; ") : "no breaks"})`, problems.length === 0);
  const hnd2 = await (await planTh()).$(".fdt-resize");
  const nat = await colW();
  const b2 = await hnd2.boundingBox();
  await page.mouse.move(b2.x + 3, b2.y + 5); await page.mouse.down();
  await page.mouse.move(b2.x + 3000, b2.y + 5, { steps: 6 }); await page.mouse.up(); await sleep(120);
  const wide = await colW();
  ok(`widening a column is capped (${nat[0]} -> ${wide[0]})`, wide[0] < 420 && wide[0] === wide[1]);
  // reset every column (double-press on each handle)
  for (const h of await page.$$(".fdt thead th .fdt-resize")) { const bb = await h.boundingBox(); await page.mouse.click(bb.x + 3, bb.y + 5); await page.mouse.click(bb.x + 3, bb.y + 5); await sleep(60); }
}

// Axis dropdowns (variant / size / state) in the playground toolbar.
// pick() selects an option if it is not already selected; resetAxis() clears a multi-select axis.
async function openAxis(axis) {
  await page.click(`button[data-axis="${axis}"]`);
  await page.waitForSelector('[role="menuitemcheckbox"]');
  await sleep(80);
}
async function closeAxis() {
  if (await page.$('[role="menu"]')) { await page.keyboard.press("Escape"); await sleep(120); }
}
async function setOption(axis, label, want) {
  await openAxis(axis);
  for (const item of await page.$$('[role="menuitemcheckbox"]')) {
    const [text, checked] = await item.evaluate((e) => [e.querySelector("span.flex-1 > span")?.textContent, e.getAttribute("aria-checked") === "true"]);
    if (text === label) { if (checked !== want) await item.click(); break; }
  }
  await sleep(120);
  await closeAxis();
}
const pick = (axis, label) => setOption(axis, label, true);
async function resetAxis(axis) {
  await openAxis(axis);
  for (const item of await page.$$('[role="menuitem"]')) if ((await item.evaluate((e) => e.textContent)).startsWith("Reset to")) { await item.click(); break; }
  await sleep(120);
  await closeAxis();
}
const axisText = (axis) => page.$eval(`button[data-axis="${axis}"]`, (e) => e.getAttribute("aria-label"));

// size changes row height
const h = () => page.$eval(".fdt tbody tr.fdt-row td", (e) => e.getBoundingClientRect().height);
const h0 = await h();
await pick("size", "Dense");
const h1 = await h();
await pick("size", "Comfortable");
const h2 = await h();
ok(`size: default ${h0} dense ${h1} comfortable ${h2}`, h1 < h0 && h2 > h0);
await pick("variant", "Bordered");
ok("variant bordered adds column dividers", await page.$eval(".fdt", (e) => e.classList.contains("fdt--cols")));
let code = await page.$eval(".fd-code", (e) => e.textContent);
ok("code reflects size+variant", code.includes('size="comfortable"') && code.includes('variant="bordered"'));

// stacked variants
await pick("variant", "Striped");
const stack = await page.$eval(".fdt", (e) => [e.classList.contains("fdt--cols"), e.classList.contains("fdt--striped")]);
ok(`variants stack: Bordered + Striped -> cols=${stack[0]} striped=${stack[1]}`, stack[0] && stack[1]);
await pick("variant", "Borderless");
const after = await axisText("variant");
ok(`conflict: picking Borderless removes Bordered -> "${after}"`, after === "Variant: Borderless + Striped");
ok("borderless+striped has no outer border", await page.$eval(".fdt", (e) => !e.classList.contains("fdt--outer") && e.classList.contains("fdt--striped")));
code = await page.$eval(".fd-code", (e) => e.textContent);
ok("code exports stacked variants as array", code.includes('variant={["borderless", "striped"]}'));
await resetAxis("variant");
ok("reset variant -> Default", (await axisText("variant")) === "Variant: Default");

// combined interaction states
await pick("state", "Row hover");
await pick("state", "Selected rows");
await pick("state", "Disabled rows");
const combo = await page.$$eval(".fdt tbody tr.fdt-row", (rows) => [rows.some((r) => r.hasAttribute("data-hover")), rows.filter((r) => r.hasAttribute("data-selected")).length, rows.some((r) => r.hasAttribute("data-disabled"))]);
ok(`states combine: hover=${combo[0]} selected=${combo[1]} disabled=${combo[2]}`, combo[0] && combo[1] === 2 && combo[2]);
// system states are exclusive
await pick("state", "Error");
ok(`system state replaces interaction states -> "${await axisText("state")}"`, (await axisText("state")) === "State: Error");
ok("error state shows alert", !!(await page.$('.fdt [role="alert"]')));
await pick("state", "Loading");
ok("loading replaces error (one system state at a time)", (await axisText("state")) === "State: Loading" && !!(await page.$(".fdt-skeleton")));
await pick("state", "Empty");
ok("empty state message", (await page.$eval(".fdt-message-title", (e) => e.textContent)) === "No records yet");
await resetAxis("state");

// slider control: set row height via number input
const rowInput = await page.$$('aside input[type="number"]');
await rowInput[0].focus(); await page.keyboard.down("Control"); await page.keyboard.press("a"); await page.keyboard.up("Control"); await rowInput[0].type("60"); await page.keyboard.press("Enter"); await sleep(150);
ok(`row height control -> ${await h()}`, Math.round(await h()) === 60);
// toggle pagination off
await page.$$eval('aside button[role="switch"]', (bs) => { const b = bs.find((x) => x.getAttribute("aria-label") === "Pagination"); b.click(); });
await sleep(150);
ok("pagination toggle hides footer", !(await page.$(".fdt-footer")));

// code tabs + copy
const tabBtns = await page.$$('[aria-label="Code format"] [role="tab"]');
const labels = [];
for (const t of tabBtns) labels.push(await t.evaluate((e) => e.textContent));
ok(`code tabs: ${labels.join(", ")}`, labels.length === 6);
await tabBtns[2].click(); await sleep(400);
const htmlCode = await page.$eval(".fd-code", (e) => e.textContent);
ok("HTML tab shows html doc", htmlCode.startsWith("<!doctype html>"));
const copyBtn = await page.$$('button');
for (const b of copyBtn) if ((await b.evaluate((e) => e.textContent)) === "Copy code") { await b.click(); break; }
await sleep(200);
const clip = await page.evaluate(() => navigator.clipboard.readText());
ok("copy puts code on clipboard", clip.startsWith("<!doctype html>"));
const url = page.url();
ok("config persisted in URL", url.includes("config="));
await page.screenshot({ path: SHOTS + "/table-configured.png", fullPage: false });

// Modal page
await page.goto(`${BASE}/molecules/modals`, { waitUntil: "networkidle0" });
await sleep(300);
await page.screenshot({ path: SHOTS + "/modal-1440.png" });
ok("modal stage renders dialog", !!(await page.$('[role="dialog"] .fdm-title')));
await page.click(".fdm-close"); await sleep(200);
ok("close button closes", !(await page.$(".fdm")));
const reopen = (await page.$$("button")); for (const b of reopen) if ((await b.evaluate((e) => e.textContent)).includes("Reopen")) { await b.click(); break; }
await sleep(200);
ok("reopen", !!(await page.$(".fdm")));
// backdrop click
await page.mouse.click(1000 - 600, 0); // noop
await page.$eval(".fdm-layer .fdm-backdrop", (e) => e.click()); await sleep(200);
ok("backdrop click closes", !(await page.$(".fdm")));
for (const b of await page.$$("button")) if ((await b.evaluate((e) => e.textContent)).includes("Reopen")) { await b.click(); break; }
await sleep(150);

// variants & sizes
for (const v of ["Default", "Confirmation", "Alert", "Form", "Destructive", "Information", "Success"]) {
  await pick("variant", v);
  const t = await page.$eval(".fdm-title", (e) => e.textContent).catch(() => null);
  ok(`variant ${v} -> "${t}"`, !!t);
  if (v === "Form") {
    const f = await page.evaluate(() => ({ eyebrow: document.querySelector(".fdm-eyebrow")?.textContent, kbd: document.querySelector(".fdm-footer-extra kbd")?.textContent }));
    ok(`form modal has an eyebrow ("${f.eyebrow}") and a keyboard hint (${f.kbd})`, f.eyebrow === "Northwind workspace" && f.kbd === "↵");
  }
  if (v === "Success") {
    const m = await page.evaluate(() => ({ art: !!document.querySelector(".fdm-media svg"), icon: !!document.querySelector(".fdm-icon") }));
    ok("success modal shows header art in place of the icon", m.art && !m.icon);
  }
}
await pick("variant", "Destructive");
const delDisabled = await page.$eval('.fdm-btn[data-variant="destructive"]', (b) => b.disabled);
await page.type("#confirm-delete", "DELETE"); await sleep(100);
const delEnabled = await page.$eval('.fdm-btn[data-variant="destructive"]', (b) => !b.disabled);
ok("destructive requires typed confirmation", delDisabled && delEnabled);
await page.screenshot({ path: SHOTS + "/modal-destructive.png" });
const widths = {};
for (const label of ["Small", "Medium", "Large", "Extra large"]) {
  await pick("size", label);
  widths[label] = Math.round(await page.$eval(".fdm", (e) => e.getBoundingClientRect().width));
}
ok(`sizes widths ${JSON.stringify(widths)}`, widths.Small === 400 && widths.Medium === 520 && widths.Large === 680);
await pick("size", "Full screen");
await page.screenshot({ path: SHOTS + "/modal-full.png" });
await pick("size", "Medium");
await pick("state", "Loading");
ok("loading state spinner + busy", !!(await page.$('.fdm-btn[aria-busy="true"] .fdm-spin')));
await pick("state", "Error");
ok("error replaces loading", !!(await page.$('.fdm-banner[data-tone="danger"]')) && !(await page.$(".fdm-spin")));
await pick("state", "Disabled");
ok("disabled combines with error", !!(await page.$('.fdm-banner[data-tone="danger"]')) && (await page.$eval('.fdm-footer .fdm-btn:last-child', (b) => b.disabled)));
await pick("state", "Success");
ok("success banner", !!(await page.$('.fdm-banner[data-tone="success"]')));
await resetAxis("state");

// live modal: focus trap & escape
for (const b of await page.$$("button")) if ((await b.evaluate((e) => e.textContent)).includes("Open live modal")) { await b.click(); break; }
await sleep(400);
const dialogs = await page.$$('[role="dialog"]');
const focusInside = await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"][aria-modal="true"]'));
ok(`live modal open (dialogs=${dialogs.length}) focus inside=${focusInside}`, focusInside);
for (let i = 0; i < 8; i++) await page.keyboard.press("Tab");
const stillInside = await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"][aria-modal="true"]'));
ok("focus trapped after 8 tabs", stillInside);
await page.screenshot({ path: SHOTS + "/modal-live.png" });
await page.keyboard.press("Escape"); await sleep(300);
ok("Escape closes live modal", !(await page.$('[role="dialog"][aria-modal="true"]')));

// tablet
await page.setViewport({ width: 900, height: 1100 });
await page.goto(`${BASE}/molecules/data-tables`, { waitUntil: "networkidle0" });
await page.screenshot({ path: SHOTS + "/table-900.png" });
for (const b of await page.$$("button")) if ((await b.evaluate((e) => e.textContent)).trim() === "Customise") { await b.click(); break; }
await sleep(200);
await page.screenshot({ path: SHOTS + "/table-900-panel.png" });
const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
ok("no horizontal page overflow at 900px", !overflow);
await page.setViewport({ width: 768, height: 1024 });
await page.goto(`${BASE}/molecules/modals`, { waitUntil: "networkidle0" });
await page.screenshot({ path: SHOTS + "/modal-768.png" });
ok("no horizontal page overflow at 768px", !(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)));

for (const p of ["/previews", "/previews/modals", "/atoms/inputs", "/atoms/buttons", "/pages/dashboard"]) {
  await page.setViewport({ width: 1440, height: 1000 });
  await page.goto(`${BASE}${p}`, { waitUntil: "networkidle0" });
  await page.screenshot({ path: `${SHOTS}/page${p.replace(/\//g, "_")}.png` });
}
// "/" is the Overview: the three levels side by side. The sidebar groups everything by level.
await page.goto(`${BASE}/`, { waitUntil: "networkidle0" });
const map = await page.$$eval("[data-system-map] h2", (hs) => hs.map((h) => h.textContent).join());
ok(`/ shows the system map (${map})`, new URL(page.url()).pathname === "/" && map === "Atoms,Molecules,Pages");
const navText = await page.$eval("aside nav", (n) => n.textContent);
const levels = await page.$$eval("aside [data-nav-level]", (els) => els.map((e) => e.dataset.navLevel).join());
ok(`sidebar groups by level (${levels}) with no Foundations entries`, levels === "atoms,molecules,pages" && !/Foundations|Colours|Typography/.test(navText) && navText.includes("Previews") && navText.includes("Data Tables") && navText.includes("Dashboard"));

await page.goto(`${BASE}/previews`, { waitUntil: "networkidle0" });
const wip = await page.evaluate(() => ({
  nav: [...document.querySelectorAll("aside nav a")].find((a) => a.textContent.includes("Modals"))?.textContent,
  header: document.querySelector('[data-preview-tab="modals"]')?.textContent,
}));
ok(`Modal carries a WIP tag (nav "${wip.nav}", previews tab "${wip.header}")`, wip.nav?.includes("WIP") && wip.header?.includes("WIP"));
const infoOutside = await page.evaluate(() =>
  [...document.querySelectorAll("[data-preview-card]")].every((c) => !c.querySelector('[aria-live="polite"]')) &&
  document.querySelectorAll('[data-preview-info]:not(.hidden) [aria-live="polite"]').length === 1,
);
ok("preview cards hold only the component; hints sit below the card", infoOutside);

// Collapsible sidebar: collapses to a rail, survives a reload, expands again.
await page.setViewport({ width: 1440, height: 1000 });
await page.goto(`${BASE}/molecules/data-tables`, { waitUntil: "networkidle0" });
const asideWidth = () => page.$eval("aside", (a) => Math.round(a.getBoundingClientRect().width));
const wOpen = await asideWidth();
await page.click('button[aria-label="Collapse sidebar"]'); await sleep(350);
const wCollapsed = await asideWidth();
await page.reload({ waitUntil: "networkidle0" }); await sleep(350);
const wReload = await asideWidth();
ok(`sidebar collapses ${wOpen}px -> ${wCollapsed}px and stays collapsed after reload (${wReload}px)`, wOpen === 248 && wCollapsed === 56 && wReload === 56);
await page.click('aside a[aria-label="Previews"]'); await page.waitForSelector("[data-demo]");
ok("rail link opens the Previews page", page.url().endsWith("/previews"));
await page.click('button[aria-label="Expand sidebar"]'); await sleep(350);
await page.keyboard.down("Control"); await page.keyboard.press("\\"); await page.keyboard.up("Control"); await sleep(350);
const wKey = await asideWidth();
await page.keyboard.down("Control"); await page.keyboard.press("\\"); await page.keyboard.up("Control"); await sleep(350);
ok(`Ctrl+\\ toggles the sidebar (${wKey}px -> ${await asideWidth()}px)`, wKey === 56 && (await asideWidth()) === 248);

// Previews page: autoplay, pause, resume, restart, jump.
await page.goto(`${BASE}/previews`, { waitUntil: "networkidle0" });
const demoState = (slug) => page.$eval(`[data-demo="${slug}"]`, (e) => ({ playing: e.hasAttribute("data-playing"), step: e.querySelector("[data-demo-step]").textContent, count: e.querySelector("[data-demo-step]").previousElementSibling.textContent }));
const tabs = await page.$$eval("[data-preview-tab]", (els) => els.map((e) => e.dataset.previewTab + (e.getAttribute("aria-current") ? "*" : "")));
const cards = await page.$$eval("[data-demo]", (els) => els.map((e) => e.dataset.demo));
ok(`previews has a tab per ready component (${tabs.join(", ")}) and shows one at a time (${cards.join(", ")})`, tabs.join() === "data-tables*,modals,metric-cards,text,buttons,links,checkboxes,search,pagination,charts" && cards.join() === "data-tables");
await sleep(3500);
const s1 = await demoState("data-tables");
ok(`table preview autoplays (${s1.count} ${s1.step})`, s1.playing && s1.count !== "0/24");
ok("only the selected component's demo is on the page", (await page.$$("[data-demo]")).length === 1);
await page.click('[data-demo="data-tables"] button[aria-label="Pause"]');
const p1 = await demoState("data-tables"); await sleep(1500);
const p2 = await demoState("data-tables");
ok(`pause freezes the demo at ${p1.count}`, !p2.playing && p1.count === p2.count);
await page.click('[data-demo="data-tables"] button[aria-label="Play"]'); await sleep(2500);
const p3 = await demoState("data-tables");
ok(`play resumes from there (${p1.count} -> ${p3.count})`, p3.playing && parseInt(p3.count) >= parseInt(p1.count));
await page.click('[data-demo="data-tables"] button[aria-label="Restart from the beginning"]'); await sleep(900);
const p4 = await demoState("data-tables");
ok(`restart goes back to the start (${p4.count} ${p4.step})`, parseInt(p4.count) <= 1);
await page.click('[data-demo="data-tables"] button[aria-label^="Jump to step 11"]'); await sleep(2200);
const p5 = await demoState("data-tables");
const rangeJ = await page.$eval('[data-demo="data-tables"] .fdt-range', (e) => e.textContent);
ok(`jump to step 11 fast-forwards (${p5.count} ${p5.step}, ${rangeJ})`, parseInt(p5.count) >= 11 && rangeJ === "1–3 of 3");
await page.screenshot({ path: SHOTS + "/previews.png" });
await page.click('[data-demo="data-tables"] button[aria-label="Pause"]');

// Interaction clips: auto clips loop while in view, hover clips play on hover and reset on leave.
const clipState = (id) => page.$eval(`[data-clip="${id}"]`, (e) => ({ playing: e.hasAttribute("data-playing"), label: e.querySelector("[data-clip-label]").textContent }));
const clipIds = await page.$$eval("[data-clip]", (els) => els.map((e) => `${e.dataset.clip}(${e.dataset.trigger})`));
ok(`previews page shows interaction clips: ${clipIds.join(", ")}`, clipIds.length >= 4 && clipIds.some((c) => c.endsWith("(auto)")) && clipIds.some((c) => c.endsWith("(hover)")));
await page.mouse.move(2, 2);
await page.$eval('[data-clip="table-sort"]', (e) => e.scrollIntoView({ block: "center" }));
await sleep(5000);
const sortC = await clipState("table-sort");
const sorted = await page.$eval('[data-clip="table-sort"] .fdt-th:is([aria-sort="ascending"],[aria-sort="descending"])', (e) => e.getAttribute("aria-sort")).catch(() => null);
ok(`auto clip plays in view (${sortC.label}, aria-sort ${sorted})`, sortC.playing && !!sorted);
const idle = await clipState("table-expand");
ok(`hover clip waits for the pointer (${idle.label})`, !idle.playing && idle.label === "Hover to play");
await page.$eval('[data-clip="table-expand"]', (e) => e.scrollIntoView({ block: "center" })); await sleep(300);
const eb = await page.$eval('[data-clip="table-expand"] [data-preview-card]', (e) => { const r = e.getBoundingClientRect(); return { x: r.right - 30, y: r.bottom - 14 }; });
await page.mouse.move(eb.x, eb.y); await sleep(3200);
const hov = await clipState("table-expand");
const expanded = await page.$$eval('[data-clip="table-expand"] .fdt-expand[aria-expanded="true"]', (els) => els.length);
ok(`hover plays the clip (${hov.label}, ${expanded} row expanded)`, hov.playing && expanded === 1);
await page.mouse.move(2, 2); await sleep(500);
const left = await clipState("table-expand");
const reset = await page.$$eval('[data-clip="table-expand"] .fdt-expand[aria-expanded="true"]', (els) => els.length);
ok(`leaving resets the clip (${left.label}, ${reset} expanded)`, !left.playing && reset === 0);
await page.$eval('[data-clip="table-row-actions"]', (e) => e.scrollIntoView({ block: "center" })); await sleep(300);
const rb = await page.$eval('[data-clip="table-row-actions"] [data-preview-card]', (e) => { const r = e.getBoundingClientRect(); return { x: r.left + 30, y: r.bottom - 14 }; });
await page.mouse.move(rb.x, rb.y); await sleep(9000);
const ra = await clipState("table-row-actions");
ok(`opening a row menu doesn't restart a hover clip (${ra.label})`, ra.playing && ra.label === "Edit details");
await page.mouse.move(2, 2);
await page.evaluate(() => window.scrollTo(0, 0));
await page.click('[data-preview-tab="modals"]'); await page.waitForSelector('[data-demo="modals"]'); await sleep(2500);
const modalTab = await page.evaluate(() => ({ url: location.pathname, demos: [...document.querySelectorAll("[data-demo]")].filter((e) => e.checkVisibility()).map((e) => e.dataset.demo).join(), current: document.querySelector('[aria-current="page"][data-preview-tab]')?.dataset.previewTab, sidebar: document.querySelector('aside a[aria-current="page"]')?.textContent }));
ok(`Modal tab opens its own page (${modalTab.url}, ${modalTab.demos}, sidebar "${modalTab.sidebar}")`, modalTab.url === "/previews/modals" && modalTab.demos === "modals" && modalTab.current === "modals" && modalTab.sidebar?.includes("Previews"));
ok("the modal demo autoplays on its tab", (await demoState("modals")).playing);
await page.click('[data-preview-tab="data-tables"]'); await sleep(3500);
const back = await page.evaluate(() => [...document.querySelectorAll("[data-demo]")].filter((e) => e.checkVisibility()).map((e) => e.dataset.demo + (e.hasAttribute("data-playing") ? ":playing" : "")).join());
ok(`switching back to the Table tab plays its demo again (${back})`, back === "data-tables:playing");
await page.click('[data-demo="data-tables"] button[aria-label="Pause"]');
await page.click('[data-preview-tab="modals"]'); await page.waitForSelector('[data-demo="modals"]'); await sleep(800);
await page.click('[data-demo="modals"] button[aria-label="Pause"]').catch(() => {});
await page.$eval('[data-clip="modal-confirm"]', (e) => e.scrollIntoView({ block: "center" })); await sleep(6500);
const mc = await page.$eval('[data-clip="modal-confirm"] [data-preview-card]', (e) => e.textContent);
ok("modal auto clip reaches its success state", mc.includes("Published"));

// Previews: the component tabs stay pinned while scrolling; "Get code" opens the code in a modal.
{
  await page.goto(`${BASE}/previews/data-tables`, { waitUntil: "networkidle0" });
  const bar = () => page.evaluate(() => { const b = [...document.querySelectorAll("[data-preview-bar]")].find((e) => e.checkVisibility()); const r = b.getBoundingClientRect(); return { top: Math.round(r.top), stuck: b.hasAttribute("data-stuck") }; });
  const before = await bar();
  await page.evaluate(() => window.scrollTo(0, 1600)); await sleep(400);
  const after = await bar();
  ok(`preview tabs stick to the top while scrolling (${JSON.stringify(before)} -> ${JSON.stringify(after)})`, before.top > 100 && !before.stuck && after.top === 0 && after.stuck);
  await page.evaluate(() => [...document.querySelectorAll("[data-get-code]")].find((e) => e.checkVisibility()).click());
  await page.waitForSelector("[data-code-dialog]"); await sleep(800);
  const dlg = await page.$eval("[data-code-dialog]", (d) => ({ title: d.querySelector("h2")?.textContent, tabs: [...d.querySelectorAll('[aria-label="Code format"] [role=tab]')].map((t) => t.textContent).join(","), hasCode: d.textContent.includes("DataTable"), copy: !!d.querySelector("button")?.closest("[data-code-dialog]") && d.textContent.includes("Copy code") }));
  ok(`Get code opens a modal with every format and Copy code (${dlg.title}: ${dlg.tabs})`, dlg.title === "Data Table code" && dlg.tabs === "React,Next.js,HTML,CSS,Tailwind,TypeScript" && dlg.hasCode && dlg.copy);
  await page.keyboard.press("Escape"); await sleep(300);
  ok("Escape closes the code modal", !(await page.$("[data-code-dialog]")));
}

// Each preview and interaction clip has its own Code button with code for that exact setup.
{
  await page.goto(`${BASE}/previews/modals`, { waitUntil: "networkidle0" });
  const counts = await page.evaluate(() => ({ clips: [...document.querySelectorAll("[data-clip]")].filter((e) => e.checkVisibility()).length, buttons: [...document.querySelectorAll("[data-clip] [data-code-button], [data-demo] [data-code-button]")].filter((e) => e.checkVisibility()).length }));
  ok(`every clip and the main preview have a Code button (${counts.buttons} buttons, ${counts.clips} clips)`, counts.clips > 0 && counts.buttons === counts.clips + 1);
  await page.$eval('[data-clip="modal-type-to-delete"]', (e) => e.scrollIntoView({ block: "center" })); await sleep(300);
  await page.click('[data-clip="modal-type-to-delete"] [data-code-button]');
  await page.waitForSelector("[data-code-dialog]"); await sleep(800);
  const cd = await page.$eval("[data-code-dialog]", (d) => ({ title: d.querySelector("h2")?.textContent, code: d.querySelector("pre, code")?.textContent ?? d.textContent, link: d.querySelector('a[href^="/molecules/"]')?.getAttribute("href") }));
  ok(`a clip's Code button opens code for that interaction (${cd.title}, ${cd.link})`, cd.title?.startsWith("Type to confirm a delete") && cd.code.includes('variant="destructive"') && cd.link?.includes("?config="));
  await page.keyboard.press("Escape"); await sleep(300);
}

// Personality cells and toolbar: avatar stacks, progress, ratings, primary button, Import / Export, filter count.
{
  await page.goto(`${BASE}/molecules/data-tables`, { waitUntil: "networkidle0" }); await sleep(800);
  const rich = await page.evaluate(() => {
    const rows = [...document.querySelectorAll(".fdt tbody tr.fdt-row")];
    return {
      stacks: rows.filter((r) => r.querySelector(".fdt-avatars")).length,
      photos: document.querySelectorAll(".fdt .fdt-avatar img").length,
      photosLoaded: [...document.querySelectorAll(".fdt .fdt-avatar img")].filter((i) => i.complete && i.naturalWidth > 0).length,
      letters: [...document.querySelectorAll(".fdt .fdt-avatar:not([data-photo]):not(.fdt-avatar--more)")].length,
      more: document.querySelectorAll(".fdt .fdt-avatar--more").length,
      progress: document.querySelectorAll('.fdt [role="progressbar"]').length,
      ratings: document.querySelectorAll('.fdt .fdt-rating[aria-label$="out of 5"]').length,
      primary: document.querySelector(".fdt-heading .fdt-btn--primary")?.textContent,
      menu: document.querySelector("[data-toolbar-menu]")?.textContent,
    };
  });
  ok(`table shows avatar stacks, progress and ratings (${JSON.stringify(rich)})`, rich.stacks === rich.progress && rich.stacks >= 8 && rich.photos > 0 && rich.photosLoaded === rich.photos && rich.letters > 0 && rich.more > 0 && rich.ratings > 0 && rich.primary === "Add customer" && rich.menu?.includes("Import / Export"));
  await page.click("[data-toolbar-menu]"); await sleep(250);
  const menuItems = await page.$$eval('[role="menuitem"]', (m) => m.map((x) => x.textContent));
  ok(`Import / Export menu opens (${menuItems.join(", ")})`, menuItems.join() === "Import from CSV,Export as CSV,Export to Sheets");
  await page.keyboard.press("Escape"); await sleep(150);
  const filterBtnEl = await page.evaluateHandle(() => [...document.querySelectorAll(".fdt-tools .fdt-btn")].find((b) => b.textContent.startsWith("Filter")));
  await filterBtnEl.click(); await sleep(250);
  await page.evaluate(() => [...document.querySelectorAll('[role="menuitemradio"]')].find((e) => e.textContent === "Past due").click()); await sleep(200);
  await filterBtnEl.click(); await sleep(250);
  await page.evaluate(() => [...document.querySelectorAll('[role="menuitemradio"]')].find((e) => e.textContent === "Enterprise").click()); await sleep(200);
  const badge = await page.evaluate(() => document.querySelector(".fdt-tools .fdt-btn-count")?.textContent);
  await filterBtnEl.click(); await sleep(250);
  await page.evaluate(() => [...document.querySelectorAll('[role="menuitem"]')].find((e) => e.textContent.includes("Clear filters")).click()); await sleep(200);
  const cleared = await page.evaluate(() => ({ badge: !!document.querySelector(".fdt-tools .fdt-btn-count"), rows: document.querySelectorAll(".fdt tbody tr.fdt-row").length }));
  ok(`Filter button counts active filters and clears them (badge ${badge}; after clear ${JSON.stringify(cleared)})`, badge === "2" && !cleared.badge && cleared.rows === 8);
}

// Atomic structure: redirects, relations, prev/next, level indexes, command palette.
{
  await page.setViewport({ width: 1440, height: 1000 });
  const redirect = await fetch(`${BASE}/components/data-tables?config=abc`, { redirect: "manual" });
  const loc = redirect.headers.get("location") ?? "";
  ok(`old /components links redirect to their level, keeping ?config (${redirect.status} ${loc})`, [301, 308].includes(redirect.status) && loc.endsWith("/molecules/data-tables?config=abc"));
  await page.goto(`${BASE}/molecules/data-tables`, { waitUntil: "networkidle0" });
  const rel = await page.$$eval("[data-relations] [data-chip]", (els) => els.map((e) => e.dataset.chip).join());
  ok(`the table lists the atoms it's built from and where it's used (${rel})`, rel === "text,buttons,checkboxes,search,pagination,charts,dashboard");
  await page.click('[data-relations] [data-chip="checkboxes"]'); await page.waitForFunction(() => location.pathname === "/atoms/checkboxes");
  const crumbs = await page.$eval('nav[aria-label="Breadcrumb"]', (n) => n.textContent);
  ok(`chips navigate between levels (/atoms/checkboxes, breadcrumb "${crumbs}")`, crumbs === "Atoms/Checkbox" || crumbs.replace(/\s/g, "") === "Atoms/Checkboxes");
  // Next keeps the previous route mounted but hidden, so only count what's visible.
  const pn = await page.$$eval("[data-prev-next] a", (as) => as.filter((a) => a.checkVisibility()).map((a) => a.getAttribute("href")).join());
  ok(`prev / next stay within the level (${pn})`, pn === "/atoms/links,/atoms/search");
  for (const lvl of ["atoms", "molecules", "pages"]) {
    await page.goto(`${BASE}/${lvl}`, { waitUntil: "networkidle0" });
    const cards = await page.$$eval("[data-level-grid] h2 a", (as) => as.length);
    ok(`/${lvl} lists its items (${cards})`, cards >= 3);
  }
  // ⌘K / Ctrl+K palette: filter, arrow, Enter.
  await page.goto(`${BASE}/atoms/text`, { waitUntil: "networkidle0" });
  await page.keyboard.down("Control"); await page.keyboard.press("k"); await page.keyboard.up("Control");
  await page.waitForSelector("[data-command-palette]");
  await page.keyboard.type("metric"); await sleep(150);
  const first = await page.$eval('[data-command-palette] [role="option"][aria-selected="true"]', (e) => e.textContent);
  await page.keyboard.press("Enter"); await page.waitForFunction(() => location.pathname === "/molecules/metric-cards");
  ok(`Ctrl+K finds and opens a component ("${first}")`, first.startsWith("Metric cards") && !(await page.$("[data-command-palette]")));
  // Dark site: canvas and sidebar are dark and blue-tinted, not neutral grey.
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const [r, g, b] = bg.match(/\d+/g).map(Number);
  ok(`site is dark and tinted (${bg})`, r + g + b < 120 && b > r && b > g);
}

// Atoms work on their own.
{
  await page.goto(`${BASE}/atoms/checkboxes`, { waitUntil: "networkidle0" });
  const cb = '[data-preview-card] .fdcb-input';
  const c0 = await page.$eval(cb, (e) => e.checked);
  await page.click('[data-preview-card] .fdcb-label'); await sleep(100);
  ok(`checkbox toggles from its label (${c0} -> ${await page.$eval(cb, (e) => e.checked)})`, c0 === true && (await page.$eval(cb, (e) => e.checked)) === false);
  await page.goto(`${BASE}/atoms/search`, { waitUntil: "networkidle0" });
  await page.click("[data-preview-card] .fdsearch-input"); await page.keyboard.type("glo"); await sleep(100);
  const res = await page.$eval("[data-preview-info]", (e) => e.textContent);
  await page.keyboard.press("Escape");
  ok(`search filters and Escape clears ("${res}")`, res.includes("1 match") && (await page.$eval("[data-preview-card] .fdsearch-input", (e) => e.value)) === "");
  await page.goto(`${BASE}/atoms/pagination`, { waitUntil: "networkidle0" });
  await page.click('[data-preview-card] .fdpg-step:last-child'); await sleep(150);
  const cur = await page.$eval('[data-preview-card] [aria-current="page"]', (e) => e.textContent);
  ok(`pagination Next moves to page ${cur}`, cur === "6");
  await page.goto(`${BASE}/atoms/charts`, { waitUntil: "networkidle0" });
  await page.$eval("[data-preview-card] .fdchart-svg", (e) => e.focus()); await page.keyboard.press("ArrowRight"); await sleep(100);
  const tip = await page.$eval("[data-preview-card] .fdchart-tip", (e) => e.textContent).catch(() => "");
  ok(`chart tooltip follows the keyboard ("${tip}")`, tip.startsWith("Jan") && tip.includes("$18.4k"));
  await page.goto(`${BASE}/atoms/buttons`, { waitUntil: "networkidle0" });
  await page.click("[data-preview-card] .fdbtn"); await sleep(100);
  ok("button click registers", (await page.$eval("[data-preview-info]", (e) => e.textContent)).includes("Clicked 1 time"));
}

// The dashboard page is assembled from the library and reacts as one page.
{
  await page.goto(`${BASE}/pages/dashboard`, { waitUntil: "networkidle0" });
  const parts = await page.evaluate(() => ({ cards: document.querySelectorAll("[data-page-frame] .fdmc").length, charts: document.querySelectorAll("[data-page-frame] .fdchart").length, table: !!document.querySelector("[data-page-frame] .fdt"), rows: document.querySelectorAll("[data-page-frame] .fdt tbody tr.fdt-row").length }));
  ok(`dashboard renders metric cards, charts and a table (${JSON.stringify(parts)})`, parts.cards === 4 && parts.charts >= 6 && parts.table && parts.rows === 5);
  await page.click("[data-page-frame] .fdsearch-input"); await page.keyboard.type("globex"); await sleep(200);
  const filtered = await page.$$eval("[data-page-frame] .fdt tbody tr.fdt-row", (r) => r.length);
  ok(`header search filters the table (${filtered} row)`, filtered === 1);
  await page.click('[data-viewport="mobile"]'); await sleep(450);
  const w = await page.$eval("[data-page-frame]", (e) => Math.round(e.getBoundingClientRect().width));
  const cols = await page.$eval("[data-page-frame] .fdpage-metrics", (e) => getComputedStyle(e).gridTemplateColumns.split(" ").length);
  ok(`mobile viewport narrows the page and stacks the cards (${w}px, ${cols} column)`, w === 390 && cols === 1);
  const tabs = await page.$$eval('[aria-label="Code format"] [role=tab]', (t) => t.map((x) => x.textContent).join());
  ok(`page code is offered for tested frameworks only (${tabs})`, tabs === "Next.js,React");
}

console.log("\nConsole errors/warnings:", errors.length ? "\n" + [...new Set(errors)].join("\n") : "none");
await browser.close();
if (failures || errors.length) process.exit(1);
