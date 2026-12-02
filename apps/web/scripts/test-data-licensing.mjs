#!/usr/bin/env node
// Tests for /data-licensing: calculator gate + fixtures, qualifier/result
// bounds, intake validation and payload, the hidden-form field list, and the
// server endpoint's contract.
// Run: npm run test:data-licensing
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import assert from "node:assert/strict";

const out = mkdtempSync(join(tmpdir(), "xappx-dl-"));
const esbuild = join(process.cwd(), "node_modules", ".bin", process.platform === "win32" ? "esbuild.cmd" : "esbuild");
for (const f of ["calculator", "intake", "data"]) {
  execFileSync(esbuild, [`src/dataLicensing/${f}.ts`, "--bundle", "--format=esm", "--platform=neutral", `--outfile=${join(out, f + ".mjs")}`], { stdio: "pipe", shell: process.platform === "win32" });
}
const calc = await import(pathToFileURL(join(out, "calculator.mjs")).href);
const intake = await import(pathToFileURL(join(out, "intake.mjs")).href);
const data = await import(pathToFileURL(join(out, "data.mjs")).href);
const fn = await import(pathToFileURL(join(process.cwd(), "netlify", "functions", "data-licensing.mjs")).href);
const lead = await import(pathToFileURL(join(process.cwd(), "netlify", "functions", "data-licensing-lead.mjs")).href);
process.on("exit", () => rmSync(out, { recursive: true, force: true }));

test("calculator: rules are in force and produce a range", () => {
  assert.ok(calc.RULES, "RULES must be set");
  assert.equal(calc.RULES.version, "2026-12-02");
  const r = calc.estimate({ industry: "legal", desk: 30, nonDesk: 5, years: 5 });
  assert.deepEqual(r, { low: 210_000, high: 840_000 });
  assert.equal(calc.estimate({ industry: "legal", desk: 30, nonDesk: 5, years: 5 }, null), null);
});

// Outputs sampled from the reference estimator on 2026-12-02: [desk, nonDesk, years, industry, low $K, high $K].
const SAMPLES = [
  [1, 0, 1, "other", 40, 170],
  [2, 0, 1, "other", 50, 180],
  [5, 0, 1, "other", 60, 220],
  [10, 0, 1, "other", 70, 290],
  [15, 0, 1, "other", 90, 350],
  [20, 0, 1, "other", 100, 420],
  [25, 0, 1, "other", 120, 480],
  [28, 0, 1, "other", 130, 520],
  [29, 0, 1, "other", 130, 530],
  [30, 0, 1, "other", 130, 540],
  [31, 0, 1, "other", 140, 540],
  [35, 0, 1, "other", 140, 560],
  [40, 0, 1, "other", 150, 590],
  [45, 0, 1, "other", 150, 610],
  [50, 0, 1, "other", 160, 640],
  [60, 0, 1, "other", 170, 690],
  [75, 0, 1, "other", 190, 770],
  [100, 0, 1, "other", 230, 900],
  [150, 0, 1, "other", 290, 1160],
  [200, 0, 1, "other", 360, 1420],
  [300, 0, 1, "other", 490, 1950],
  [500, 0, 1, "other", 750, 2990],
  [750, 0, 1, "other", 1070, 4300],
  [1000, 0, 1, "other", 1400, 5610],
  [100, 0, 2, "other", 230, 930],
  [100, 0, 3, "other", 240, 960],
  [100, 0, 5, "other", 250, 1010],
  [100, 0, 10, "other", 290, 1140],
  [100, 0, 15, "other", 320, 1280],
  [100, 0, 20, "other", 350, 1410],
  [100, 0, 30, "other", 420, 1680],
  [100, 0, 50, "other", 550, 2210],
  [100, 0, 0, "other", 220, 880],
  [100, 10, 1, "other", 230, 910],
  [100, 50, 1, "other", 230, 930],
  [100, 100, 1, "other", 240, 950],
  [100, 500, 1, "other", 290, 1160],
  [30, 5, 1, "other", 130, 540],
  [30, 20, 1, "other", 140, 550],
  [30, 100, 1, "other", 150, 590],
  [30, 300, 1, "other", 170, 690],
  [10, 0, 5, "other", 130, 540],
  [10, 0, 30, "other", 300, 1210],
  [30, 0, 5, "other", 160, 640],
  [0, 0, 1, "other", 40, 160],
  [0, 0, 0, "other", 20, 90],
  [1, 0, 0, "other", 30, 100],
  [0, 500, 1, "other", 160, 640],
  [500, 0, 200, "other", 2080, 8310],
  [499, 0, 30, "other", 940, 3760],
  [30, 5, 5, "other", 160, 640],
  [30, 5, 5, "legal", 210, 840],
  [1, 0, 1, "legal", 60, 220],
  [500, 0, 1, "legal", 970, 3890],
  [500, 500, 1, "legal", 1060, 4230],
  [500, 500, 30, "legal", 1310, 5240],
  [100, 0, 1, "legal", 290, 1170],
  [30, 0, 5, "legal", 210, 840],
  [30, 5, 5, "real_estate", 200, 810],
  [100, 0, 1, "real_estate", 280, 1130],
  [30, 0, 5, "real_estate", 200, 800],
  [2, 9, 2, "construction", 70, 260],
  [28, 5, 4, "medical", 200, 790],
  [26, 24, 4, "finance", 200, 790],
  [23, 8, 5, "other", 150, 610],
  [38, 15, 4, "legal", 220, 860],
  [19, 16, 4, "accounting", 180, 740],
  [31, 23, 3, "construction", 150, 610],
  [6, 4, 4, "other", 110, 440],
  [166, 272, 27, "small_business", 520, 2080],
  [109, 173, 2, "medical", 350, 1390],
  [480, 23, 1, "marketing", 720, 2900],
  [157, 168, 11, "real_estate", 490, 1940],
  [224, 389, 25, "real_estate", 750, 2990],
  [398, 13, 27, "finance", 1030, 4110],
  [192, 1, 0, "medical", 440, 1760],
  [64, 286, 9, "tech", 270, 1080],
  [239, 341, 27, "tech", 630, 2500],
  [305, 240, 7, "legal", 730, 2940],
  [367, 185, 30, "other", 790, 3170],
  [264, 411, 9, "real_estate", 680, 2740],
  [164, 278, 15, "construction", 440, 1760],
  [135, 160, 11, "nonprofit", 360, 1440],
  [249, 196, 1, "medical", 580, 2320],
  [239, 177, 25, "consulting", 590, 2360],
  [343, 215, 8, "finance", 800, 3210],
  [201, 62, 8, "finance", 540, 2140],
  [72, 203, 19, "tech", 340, 1340],
  [296, 243, 23, "marketing", 660, 2640],
  [361, 404, 4, "finance", 830, 3330],
  [466, 223, 23, "finance", 1140, 4580],
  [72, 396, 10, "nonprofit", 300, 1200],
  [213, 4, 10, "legal", 560, 2260],
  [477, 55, 7, "construction", 770, 3060],
  [401, 318, 23, "finance", 1050, 4200],
  [107, 155, 5, "other", 280, 1130],
  [200, 391, 12, "medical", 620, 2500],
  [268, 110, 24, "construction", 610, 2450],
  [242, 348, 23, "legal", 780, 3140],
  [136, 122, 2, "legal", 380, 1530],
  [15, 231, 8, "medical", 250, 990],
  [5, 316, 3, "tech", 160, 620],
  [499, 287, 3, "real_estate", 1000, 3990],
  [127, 491, 11, "construction", 390, 1570],
  [124, 356, 9, "consulting", 360, 1430],
];

test("calculator: reproduces the sampled reference outputs (exact for >= 95%, never more than one $10K step off)", () => {
  let exact = 0;
  for (const [desk, nonDesk, years, industry, lo, hi] of SAMPLES) {
    const r = calc.estimate({ industry, desk, nonDesk, years });
    assert.ok(r, "range expected");
    const dl = Math.abs(r.low - lo * 1000), dh = Math.abs(r.high - hi * 1000);
    assert.ok(dl <= 10_000 && dh <= 10_000, `off by more than one step: ${JSON.stringify([desk, nonDesk, years, industry, lo, hi])} -> ${r.low}/${r.high}`);
    if (dl === 0 && dh === 0) exact += 1;
  }
  assert.ok(exact / SAMPLES.length >= 0.95, `exact matches ${exact}/${SAMPLES.length}`);
});

test("calculator: rounding and USD formatting match the reference style", () => {
  assert.equal(calc.roundTo(164_999, 10_000), 160_000);
  assert.equal(calc.roundTo(165_000, 10_000), 170_000);
  assert.equal(calc.formatUsd(160_000), "$160K");
  assert.equal(calc.formatUsd(3_770_000), "$3.77M");
  assert.equal(calc.formatUsd(1_060_000), "$1.06M");
  assert.equal(calc.formatUsd(5_240_000), "$5.24M");
  assert.equal(calc.clampInt(999, 1, 500), 500);
  assert.equal(calc.clampInt(-3, 0, 500), 0);
  assert.equal(calc.clampInt(Number.NaN, 1, 30), 1);
});

test("calculator: recorded fixtures are the parity gate for the rules", (t) => {
  assert.equal(calc.FIXTURES.length, 11);
  if (!calc.RULES) { t.diagnostic("RULES missing: parity check skipped"); return; }
  for (const f of calc.FIXTURES) {
    assert.deepEqual(calc.estimate(f.inputs, calc.RULES), f.expect, JSON.stringify(f.inputs));
  }
});

test("bounds match the reference (home sliders, qualifier, results estimator)", () => {
  assert.deepEqual(calc.HOME_LIMITS.desk, { min: 1, max: 500, default: 30 });
  assert.deepEqual(calc.HOME_LIMITS.nonDesk, { min: 0, max: 500, default: 5 });
  assert.deepEqual(calc.HOME_LIMITS.years, { min: 1, max: 30, default: 5 });
  assert.equal(calc.QUALIFY_LIMITS.desk.max, 100_000);
  assert.equal(calc.QUALIFY_LIMITS.years.max, 200);
  assert.deepEqual(calc.RESULT_LIMITS.desk, { min: 0, max: 500, typedMax: 100_000 });
  assert.deepEqual(calc.RESULT_LIMITS.years, { min: 0, max: 50, typedMax: 200 });
  assert.equal(calc.HOME_INDUSTRIES.length, 12);
  assert.equal(calc.QUALIFY_INDUSTRIES.length, 10);
  assert.equal(calc.QUALIFY_INDUSTRIES.find((i) => i.id === "medical_accounting_finance").home, "finance");
});

test("copy: exact reference wording with the XAPPX brand, 10 FAQs, 28 systems", () => {
  assert.equal(data.HERO.title, "AI companies will pay you — in cash — for a copy of your business data.");
  assert.equal(data.ESTIMATOR.title, "Your business data could be worth $100K–$5M.");
  assert.equal(data.FAQ.length, 10);
  assert.equal(data.SYSTEMS.length, 28);
  assert.equal(data.SYSTEMS.filter((s) => s.common).length, 8);
  const all = JSON.stringify(data);
  assert.ok(!/angel\s?gold|angelai/i.test(all), "reference brand must not appear");
  assert.ok(all.includes("XAPPX Data Licensing is a partnership program"));
});

function filled() {
  const i = intake.emptyIntake();
  Object.assign(i, { companyName: "Test Company", contactName: "QA Person", contactEmail: "qa@example.test", stateIncorpHq: "NV", primaryIndustry: "Legal" });
  i.systems = [intake.newSystem("Gmail", "Email & chat", false, "gmail")];
  return i;
}

test("intake: nothing is mandatory to continue; formats are checked", () => {
  assert.deepEqual(intake.validateStep1(intake.emptyIntake()), {});
  const i = filled();
  assert.deepEqual(intake.validateStep1(i), {});
  i.deskStaff = "12.5"; assert.ok(intake.validateStep1(i).deskStaff);
  i.deskStaff = "100001"; assert.ok(intake.validateStep1(i).deskStaff);
  i.deskStaff = "100000"; assert.equal(intake.validateStep1(i).deskStaff, undefined);
  i.contactEmail = "nope"; assert.ok(intake.validateStep1(i).contactEmail);
  i.contactEmail = "qa@example.test"; i.yearFounded = "99"; assert.ok(intake.validateStep1(i).yearFounded);
  i.yearFounded = "1999"; i.s1EngPct = "120"; assert.ok(intake.validateStep1(i).s1EngPct);
});

test("intake: system details accept blanks, reject bad numbers and years", () => {
  const i = filled();
  assert.deepEqual(intake.validateStep2(i), {});
  i.systems[0].amount = "12k"; assert.ok(intake.validateStep2(i)["gmail.amount"]);
  i.systems[0].amount = "12000"; i.systems[0].historyFrom = "99"; assert.ok(intake.validateStep2(i)["gmail.historyFrom"]);
  i.systems[0].historyFrom = "2012"; i.systems[0].unit = "messages";
  assert.deepEqual(intake.totalsByUnit(i), [{ unit: "messages", total: 12000, systems: 1 }]);
});

test("intake: submit needs a company name and contact email; payload is flat and complete", () => {
  const empty = intake.emptyIntake();
  const e = intake.validateSubmit(empty);
  assert.ok(e.companyName && e.contactEmail);
  const i = filled();
  assert.deepEqual(intake.validateSubmit(i), {});
  const p = intake.toPayload(i, "11111111-2222-3333-4444-555555555555", { estimateIndustry: "legal", estimateDesk: 30, estimateNonDesk: 0, estimateYears: 5, rightsAnswer: "yes", noticeVersion: "2026-11-30", leadId: "DLL-ABCDEFGH23", referralCode: "sam" });
  assert.equal(p.submissionId, "11111111-2222-3333-4444-555555555555");
  assert.equal(typeof p.systems, "string");
  assert.equal(JSON.parse(p.systems)[0].id, "gmail");
  assert.equal(p.needsHelp, "no");
  assert.equal(p.usDomiciled, "Not sure yet");
  assert.equal(p.leadId, "DLL-ABCDEFGH23");
  assert.equal(p.referralCode, "sam");
  // Every payload key is declared once, and the server + hidden form carry the same list.
  assert.deepEqual(Object.keys(p).sort(), [...intake.PAYLOAD_FIELDS].sort());
  assert.deepEqual([...fn.FIELDS], [...intake.PAYLOAD_FIELDS]);
  const html = readFileSync(join(process.cwd(), "index.html"), "utf8");
  const form = html.slice(html.indexOf('name="xappx-data-licensing"'), html.indexOf("</form>", html.indexOf('name="xappx-data-licensing"')));
  const leadForm = html.slice(html.indexOf('name="xappx-data-licensing-lead"'), html.indexOf("</form>", html.indexOf('name="xappx-data-licensing-lead"')));
  for (const k of lead.FIELDS) assert.ok(leadForm.includes(`name="${k}"`), `hidden lead form is missing ${k}`);
  for (const k of intake.PAYLOAD_FIELDS) assert.ok(form.includes(`name="${k}"`), `hidden form is missing ${k}`);
  assert.ok(form.includes('name="record-id"'));
});

test("endpoint: record ids are random and well-formed; validation and CORS contract", async () => {
  const ids = new Set(Array.from({ length: 50 }, () => fn.newRecordId()));
  assert.equal(ids.size, 50);
  for (const id of ids) assert.match(id, /^DL-[A-HJ-NP-Z2-9]{10}$/);

  const call = (b, method = "POST") => fn.default(new Request("http://x/f", { method, headers: { "content-type": "application/json" }, body: method === "POST" ? JSON.stringify(b) : undefined }));
  const pre = await call(null, "OPTIONS");
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get("access-control-allow-origin"), "*");

  const bad = await call({ companyName: "X" });
  assert.equal(bad.status, 400);
  const bj = await bad.json();
  assert.equal(bj.retry, false);
  assert.ok(bj.fields.includes("companyName") && bj.fields.includes("contactEmail") && bj.fields.includes("submissionId"));

  // Valid record but no site URL configured -> store fails -> recoverable error, no receipt.
  delete process.env.URL;
  const good = filled();
  const payload = intake.toPayload(good, "11111111-2222-3333-4444-555555555555", { estimateIndustry: "legal", estimateDesk: 30, estimateNonDesk: 0, estimateYears: 5, rightsAnswer: "yes", noticeVersion: "2026-11-30", leadId: "", referralCode: "" });
  const r = await call(payload);
  assert.equal(r.status, 502);
  const rj = await r.json();
  assert.equal(rj.ok, false);
  assert.equal(rj.retry, true);
  assert.equal(rj.recordId, undefined);
});

test("lead endpoint: email required and normalised, referral code optional, ids well-formed, store failure is recoverable", async () => {
  for (const id of Array.from({ length: 20 }, () => lead.newLeadId())) assert.match(id, /^DLL-[A-HJ-NP-Z2-9]{10}$/);
  const good = { email: "QA@Example.test", industry: "legal", desk: "30", years: "5", rights: "yes", ref: "Sam", clientId: "11111111-2222-3333-4444-555555555555" };
  const v = lead.validate(good);
  assert.equal(v.ok, true);
  assert.equal(v.record.email, "qa@example.test");
  assert.equal(v.record.ref, "sam");
  assert.equal(lead.validate({ ...good, ref: "" }).ok, true);
  assert.equal(lead.validate({ ...good, email: "nope" }).ok, false);
  assert.equal(lead.validate({ ...good, ref: "bad code!" }).ok, false);
  assert.equal(lead.validate({ ...good, rights: "maybe" }).ok, false);
  assert.equal(lead.validate({ ...good, desk: "12.5" }).ok, false);

  const call = (b, method = "POST") => lead.default(new Request("http://x/f", { method, headers: { "content-type": "application/json" }, body: method === "POST" ? JSON.stringify(b) : undefined }));
  assert.equal((await call(null, "OPTIONS")).status, 204);
  const bad = await call({ email: "x" });
  assert.equal(bad.status, 400);
  assert.ok((await bad.json()).fields.includes("email"));
  delete process.env.URL;
  const r = await call(good);
  assert.equal(r.status, 502);
  const rj = await r.json();
  assert.equal(rj.ok, false); assert.equal(rj.retry, true); assert.equal(rj.leadId, undefined);
});
