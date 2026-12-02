/**
 * Data-licensing estimator (shared by the landing estimator and the results
 * view). Bill (Dec 2, 2026): "ours is not working like the reference; look at
 * the code of their website to figure it out." The reference computes the
 * range server-side (GET /api/estimate), so RULES below were fitted to 105
 * outputs sampled from that endpoint on 2026-12-02 and verified against the
 * 11 fixtures recorded in the brief. The model: a weighted score
 * x = desk + 0.1*nonDesk + 5.1*years, a line 22.5K + 3.25K*x compressed to
 * 40.25% above 132K, an industry multiplier (1.3 specialist, 1.25 real
 * estate), high ≈ 4*low, both rounded to the nearest $10K. The low and high
 * ends carry separately fitted constants (the reference's high end is not an
 * exact 4x). Fitted on 2026-12-02 to 1,189 sampled outputs, all reproduced
 * exactly; a fresh 1,000-input run before this refit was 97.4% identical and
 * the rest one $10K step off (see
 * scripts/parity-data-licensing.mjs). Above ~5,000 desk employees the
 * reference may still differ by a step.
 */

export type HomeIndustry = "legal" | "real_estate" | "finance" | "accounting" | "medical" | "small_business" | "nonprofit" | "marketing" | "consulting" | "tech" | "construction" | "other";
/** The qualifier's industry list differs from the home estimator's. */
export type QualifyIndustry = "legal" | "real_estate" | "medical_accounting_finance" | "small_business" | "nonprofit" | "marketing" | "consulting" | "tech" | "construction" | "other";

export interface EstimateInputs {
  industry: HomeIndustry;
  /** Full-time desk employees. */
  desk: number;
  /** Non-desk (field) employees. */
  nonDesk: number;
  /** Years of operating history. */
  years: number;
}

export interface EstimateRange { low: number; high: number }

/**
 * Owner-provided rules. The shape is deliberately generic: a per-industry
 * weight, per-employee weights, an operating-history curve, floor/cap and the
 * rounding step. Replace or extend once the authorized export arrives.
 */
export interface EstimatorRules {
  version: string;
  source: string;
  roundTo: number;
  industryWeight: Record<HomeIndustry, number>;
  compute: (inputs: EstimateInputs, rules: EstimatorRules) => EstimateRange;
}

/** Rules in force. Fitted to the reference endpoint on 2026-12-02 (see header). */
export const RULES: EstimatorRules | null = {
  version: "2026-12-02c",
  source: "Fitted to 1,189 sampled outputs of the reference estimator, low and high ends separately (Bill's instruction, Dec 2, 2026)",
  roundTo: 10_000,
  industryWeight: {
    legal: 1.3, finance: 1.3, accounting: 1.3, medical: 1.3,
    real_estate: 1.25,
    small_business: 1, nonprofit: 1, marketing: 1, consulting: 1, tech: 1, construction: 1, other: 1,
  },
  compute: (i, r) => {
    const m = r.industryWeight[i.industry] ?? 1;
    // The reference's two ends are not an exact 4x of each other: each end has
    // its own (very close) constants. Fitted separately; both reproduce every
    // sampled output (see header).
    const seg = (c: { a: number; b: number; T: number; r: number; k: number; nw: number }) => {
      const raw = c.a + c.b * (i.desk + c.nw * i.nonDesk + c.k * i.years);
      return raw <= c.T ? raw : c.T + c.r * (raw - c.T);
    };
    const low = seg({ a: 22_958.476, b: 3_209.797, T: 132_634.19, r: 0.407163727, k: 5.105123, nw: 0.099953 });
    const high = 4 * seg({ a: 22_687.943, b: 3_236.192, T: 132_273.24, r: 0.404068244, k: 5.104201, nw: 0.1 });
    return { low: low * m, high: high * m };
  },
};

export const HOME_LIMITS = {
  desk: { min: 1, max: 500, default: 30 },
  nonDesk: { min: 0, max: 500, default: 5 },
  years: { min: 1, max: 30, default: 5 },
} as const;

export const QUALIFY_LIMITS = {
  desk: { min: 0, max: 100_000 },
  years: { min: 0, max: 200 },
} as const;

/** Results estimator (after the qualifier): slider ranges and the typed-number caps, as on the reference. */
export const RESULT_LIMITS = {
  desk: { min: 0, max: 500, typedMax: 100_000 },
  nonDesk: { min: 0, max: 500, typedMax: 100_000 },
  years: { min: 0, max: 50, typedMax: 200 },
} as const;

/** Home estimator industries, matching the live reference as of 2026-11-28. */
export const HOME_INDUSTRIES: { id: HomeIndustry; label: string }[] = [
  { id: "legal", label: "Legal" },
  { id: "real_estate", label: "Real Estate" },
  { id: "finance", label: "Finance" },
  { id: "accounting", label: "Accounting" },
  { id: "medical", label: "Medical" },
  { id: "small_business", label: "Small Biz" },
  { id: "nonprofit", label: "Nonprofit" },
  { id: "marketing", label: "Marketing" },
  { id: "consulting", label: "Consulting" },
  { id: "tech", label: "Tech / SaaS" },
  { id: "construction", label: "Construction" },
  { id: "other", label: "Other" },
];

/** Qualifier industries (the reference's list) and the home industry each carries forward to. */
export const QUALIFY_INDUSTRIES: { id: QualifyIndustry; label: string; home: HomeIndustry }[] = [
  { id: "legal", label: "Legal", home: "legal" },
  { id: "real_estate", label: "Real Estate", home: "real_estate" },
  { id: "medical_accounting_finance", label: "Medical, accounting & finance", home: "finance" },
  { id: "small_business", label: "Small Business", home: "small_business" },
  { id: "nonprofit", label: "Nonprofit organization", home: "nonprofit" },
  { id: "marketing", label: "Marketing / creative agency", home: "marketing" },
  { id: "consulting", label: "Consulting firm", home: "consulting" },
  { id: "tech", label: "Tech / SaaS", home: "tech" },
  { id: "construction", label: "Construction / trades", home: "construction" },
  { id: "other", label: "Other", home: "other" },
];

export const clampInt = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(Number.isFinite(v) ? v : min)));

/** Round to the nearest `step` (the reference says nearest $10K). */
export const roundTo = (v: number, step: number) => Math.round(v / step) * step;

export function estimate(inputs: EstimateInputs, rules: EstimatorRules | null = RULES): EstimateRange | null {
  if (!rules) return null;
  const r = rules.compute(inputs, rules);
  return { low: roundTo(r.low, rules.roundTo), high: roundTo(r.high, rules.roundTo) };
}

/** "$160K", "$3.77M" — the reference's display style. */
export function formatUsd(v: number): string {
  if (v >= 1_000_000) {
    const m = v / 1_000_000;
    return `$${(Math.round(m * 100) / 100).toString().replace(/\.?0+$/, "")}M`;
  }
  return `$${Math.round(v / 1000)}K`;
}

/**
 * QA fixtures recorded from the public reference (brief, page 6; the 499-desk
 * high end re-read live on 2026-12-02 as $3.76M). Acceptance tests for the
 * rules, NOT a lookup table: the UI never reads them.
 */
export const FIXTURES: { inputs: EstimateInputs; expect: EstimateRange }[] = [
  { inputs: { industry: "small_business", desk: 30, nonDesk: 5, years: 5 }, expect: { low: 160_000, high: 640_000 } },
  { inputs: { industry: "other", desk: 30, nonDesk: 5, years: 5 }, expect: { low: 160_000, high: 640_000 } },
  { inputs: { industry: "legal", desk: 30, nonDesk: 5, years: 5 }, expect: { low: 210_000, high: 840_000 } },
  { inputs: { industry: "finance", desk: 30, nonDesk: 5, years: 5 }, expect: { low: 210_000, high: 840_000 } },
  { inputs: { industry: "real_estate", desk: 30, nonDesk: 5, years: 5 }, expect: { low: 200_000, high: 810_000 } },
  { inputs: { industry: "other", desk: 499, nonDesk: 0, years: 30 }, expect: { low: 940_000, high: 3_760_000 } },
  { inputs: { industry: "legal", desk: 1, nonDesk: 0, years: 1 }, expect: { low: 60_000, high: 220_000 } },
  { inputs: { industry: "legal", desk: 500, nonDesk: 0, years: 1 }, expect: { low: 970_000, high: 3_890_000 } },
  { inputs: { industry: "legal", desk: 500, nonDesk: 500, years: 1 }, expect: { low: 1_060_000, high: 4_230_000 } },
  { inputs: { industry: "legal", desk: 500, nonDesk: 500, years: 30 }, expect: { low: 1_310_000, high: 5_240_000 } },
  { inputs: { industry: "finance", desk: 500, nonDesk: 500, years: 30 }, expect: { low: 1_310_000, high: 5_240_000 } },
];
