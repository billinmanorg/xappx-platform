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
process.on("exit", () => rmSync(out, { recursive: true, force: true }));

test("calculator: no dollar result without owner-authorized rules", () => {
  assert.equal(calc.RULES, null);
  assert.equal(calc.estimate({ industry: "legal", desk: 30, nonDesk: 5, years: 5 }), null);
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
  if (!calc.RULES) { t.diagnostic("RULES pending: fixtures recorded, parity check skipped"); return; }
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
  const p = intake.toPayload(i, "11111111-2222-3333-4444-555555555555", { estimateIndustry: "legal", estimateDesk: 30, estimateNonDesk: 0, estimateYears: 5, rightsAnswer: "yes", noticeVersion: "2026-11-30" });
  assert.equal(p.submissionId, "11111111-2222-3333-4444-555555555555");
  assert.equal(typeof p.systems, "string");
  assert.equal(JSON.parse(p.systems)[0].id, "gmail");
  assert.equal(p.needsHelp, "no");
  assert.equal(p.usDomiciled, "Not sure yet");
  // Every payload key is declared once, and the server + hidden form carry the same list.
  assert.deepEqual(Object.keys(p).sort(), [...intake.PAYLOAD_FIELDS].sort());
  assert.deepEqual([...fn.FIELDS], [...intake.PAYLOAD_FIELDS]);
  const html = readFileSync(join(process.cwd(), "index.html"), "utf8");
  const form = html.slice(html.indexOf('name="xappx-data-licensing"'), html.indexOf("</form>", html.indexOf('name="xappx-data-licensing"')));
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
  const payload = intake.toPayload(good, "11111111-2222-3333-4444-555555555555", { estimateIndustry: "legal", estimateDesk: 30, estimateNonDesk: 0, estimateYears: 5, rightsAnswer: "yes", noticeVersion: "2026-11-30" });
  const r = await call(payload);
  assert.equal(r.status, 502);
  const rj = await r.json();
  assert.equal(rj.ok, false);
  assert.equal(rj.retry, true);
  assert.equal(rj.recordId, undefined);
});
