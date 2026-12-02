#!/usr/bin/env node
// Parity check: run the same inputs through XAPPX's estimator and the public
// reference estimator and print a side-by-side table. Read-only GETs against
// the reference; no leads are created. Run: node scripts/parity-data-licensing.mjs
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const out = mkdtempSync(join(tmpdir(), "xappx-dl-parity-"));
const esbuild = join(process.cwd(), "node_modules", ".bin", process.platform === "win32" ? "esbuild.cmd" : "esbuild");
execFileSync(esbuild, ["src/dataLicensing/calculator.ts", "--bundle", "--format=esm", "--platform=neutral", `--outfile=${join(out, "calculator.mjs")}`], { stdio: "pipe", shell: process.platform === "win32" });
const calc = await import(pathToFileURL(join(out, "calculator.mjs")).href);
process.on("exit", () => rmSync(out, { recursive: true, force: true }));

// Reference industry codes ↔ XAPPX home industries.
const REF = { legal: "legal", realestate: "real_estate", specialist: "finance", accounting: "accounting", medical: "medical", smallbiz: "small_business", nonprofit: "nonprofit", marketing: "marketing", consulting: "consulting", tech: "tech", construction: "construction", other: "other" };
const refOf = Object.fromEntries(Object.entries(REF).map(([k, v]) => [v, k]));

const cases = [];
// 1. Home estimator defaults, every industry.
for (const ind of Object.values(REF)) cases.push({ ind, desk: 30, nonDesk: 5, years: 5, why: "home default" });
// 2. Slider boundaries.
for (const [desk, nonDesk, years] of [[1, 0, 1], [500, 0, 1], [1, 500, 1], [1, 0, 30], [500, 500, 30], [250, 250, 15]]) cases.push({ ind: "other", desk, nonDesk, years, why: "boundary" });
for (const [desk, nonDesk, years] of [[1, 0, 1], [500, 500, 30]]) cases.push({ ind: "legal", desk, nonDesk, years, why: "boundary" });
// 3. Results estimator: typed values beyond the sliders, and zero years.
for (const [desk, nonDesk, years] of [[0, 0, 0], [1000, 0, 10], [2000, 500, 50], [120, 60, 0]]) cases.push({ ind: "real_estate", desk, nonDesk, years, why: "results page" });
// 4. Random spread, seeded so the run is repeatable.
let seed = Number(process.argv.find((a) => a.startsWith("--seed="))?.slice(7) ?? 20261202);
const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
const inds = Object.values(REF);
const nRandom = Number(process.argv.find((a) => a.startsWith("--random="))?.slice(9) ?? 40);
for (let i = 0; i < nRandom; i++) cases.push({ ind: inds[rnd(inds.length)], desk: rnd(501), nonDesk: rnd(501), years: rnd(31), why: "random" });

const fmt = (n) => (n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2)}M` : `$${Math.round(n / 1000)}K`);
let same = 0, oneStep = 0, worse = 0;
const lines = [];
const dump = [];
for (const c of cases) {
  const ours = calc.estimate({ industry: c.ind, desk: c.desk, nonDesk: c.nonDesk, years: c.years });
  const params = new URLSearchParams({ desk: String(c.desk), nondesk: String(c.nonDesk), years: String(c.years), industry: refOf[c.ind] });
  const r = await fetch(`https://angelgold.ai/api/estimate?${params}`, { headers: { "user-agent": "Mozilla/5.0" } });
  const ref = await r.json();
  await new Promise((res) => setTimeout(res, 350));
  dump.push([c.desk, c.nonDesk, c.years, c.ind, ref.low / 1000, ref.high / 1000]);
  const dl = Math.abs(ours.low - ref.low), dh = Math.abs(ours.high - ref.high);
  const status = dl === 0 && dh === 0 ? "match" : dl <= 10_000 && dh <= 10_000 ? "±10K" : "DIFF";
  if (status === "match") same++; else if (status === "±10K") oneStep++; else worse++;
  lines.push(`${status.padEnd(5)} ${c.ind.padEnd(14)} desk ${String(c.desk).padStart(4)}  non-desk ${String(c.nonDesk).padStart(3)}  years ${String(c.years).padStart(2)}  | XAPPX ${fmt(ours.low)} – ${fmt(ours.high)}`.padEnd(95) + `| reference ${fmt(ref.low)} – ${fmt(ref.high)}  (${c.why})`);
}
console.log(lines.join("\n"));
const dumpTo = process.argv.find((a) => a.startsWith("--dump="))?.slice(7);
if (dumpTo) writeFileSync(dumpTo, JSON.stringify(dump));
console.log(`\n${cases.length} inputs: ${same} identical, ${oneStep} within one $10K rounding step, ${worse} further apart.`);
