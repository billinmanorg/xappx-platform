// Intake model + validation for /data-licensing, mirroring the reference's
// white-label intake field for field. A draft is kept in session storage for
// this tab only (the page promises "save progress in your browser"); it is
// cleared on submit and when the tab closes.
import { QUALIFY_LIMITS } from "./calculator";
import { NOT_SURE } from "./data";

export interface SystemDetail {
  id: string;            // catalog id or custom-<random>
  label: string;
  kind: string;
  custom: boolean;
  dataType: string;
  amount: string;        // estimated amount (number as text)
  unit: string;
  historyFrom: string;   // year
  historyTo: string;     // year
  teams: string;
  restrictions: string;
  notes: string;
}

export interface Intake {
  // form header
  completedBy: string; submissionDate: string; recordRef: string;
  // 1 company identification
  companyName: string; legalEntityName: string; otherEntities: string; stateIncorpHq: string; usDomiciled: string;
  // 2 contact
  contactName: string; contactTitle: string; contactEmail: string; contactPhone: string; decisionMaker: string; referralSource: string;
  // 3 industry
  primaryIndustry: string; subVertical: string; ownershipType: string; franchisorCount: string;
  // 4 description
  website: string; linkedin: string; description: string; customers: string; typicalEngagement: string;
  // 5 scale and history
  deskStaff: string; nonDeskStaff: string; totalHeadcount: string; peakHeadcountYear: string; staffByCountry: string; englishShare: string;
  yearFounded: string; earliestRecords: string; recordsDateRange: string; stillOperating: string;
  // 7 ownership and retention
  ownsRecords: string; ownsNotes: string; thirdPartyRestrictions: string; sensitiveData: string; autoDelete: string; priorDiscussions: string;
  // 8 notes
  notes: string;
  // team and data scope
  s1Desk: string; s1NonDesk: string; s1Years: string; s1Us: string; s1CaUkEu: string; s1OtherCountries: string; s1Workforce: string;
  s1EmailScope: string; s1ChatScope: string; s1FileScope: string;
  s1PrevSold: string; s1Revenue: string; s1Currency: string; s1Fye: string; s1EngPct: string;
  // systems
  systems: SystemDetail[]; needsHelp: boolean;
  // step 2 / 3
  s2Notes: string; s3HowWork: string; s3Notes: string;
}

export const emptyIntake = (): Intake => ({
  completedBy: "", submissionDate: new Date().toISOString().slice(0, 10), recordRef: "",
  companyName: "", legalEntityName: "", otherEntities: "", stateIncorpHq: "", usDomiciled: NOT_SURE,
  contactName: "", contactTitle: "", contactEmail: "", contactPhone: "", decisionMaker: "", referralSource: "",
  primaryIndustry: "", subVertical: "", ownershipType: NOT_SURE, franchisorCount: "",
  website: "", linkedin: "", description: "", customers: "", typicalEngagement: "",
  deskStaff: "", nonDeskStaff: "", totalHeadcount: "", peakHeadcountYear: "", staffByCountry: "", englishShare: "",
  yearFounded: "", earliestRecords: "", recordsDateRange: "", stillOperating: NOT_SURE,
  ownsRecords: NOT_SURE, ownsNotes: "", thirdPartyRestrictions: NOT_SURE, sensitiveData: NOT_SURE, autoDelete: NOT_SURE, priorDiscussions: NOT_SURE,
  notes: "",
  s1Desk: "", s1NonDesk: "", s1Years: "", s1Us: "", s1CaUkEu: "", s1OtherCountries: "", s1Workforce: NOT_SURE,
  s1EmailScope: NOT_SURE, s1ChatScope: NOT_SURE, s1FileScope: NOT_SURE,
  s1PrevSold: NOT_SURE, s1Revenue: "", s1Currency: "", s1Fye: "", s1EngPct: "",
  systems: [], needsHelp: false,
  s2Notes: "", s3HowWork: "", s3Notes: "",
});

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const isEmail = (e: string) => EMAIL_RE.test(e.trim());
export const intOrNull = (s: string): number | null => (/^\d+$/.test(s.trim()) ? Number(s.trim()) : null);

export function newSystem(label: string, kind: string, custom = false, id?: string): SystemDetail {
  return { id: id ?? `custom-${Math.random().toString(36).slice(2, 9)}`, label, kind, custom, dataType: custom ? "" : kind, amount: "", unit: "", historyFrom: "", historyTo: "", teams: "", restrictions: "", notes: "" };
}

/** Soft checks for the long step-1 form: only formats, since the reference requires nothing to continue. */
export function validateStep1(i: Intake): Record<string, string> {
  const e: Record<string, string> = {};
  if (i.contactEmail.trim() && !isEmail(i.contactEmail)) e.contactEmail = "Enter a valid email address.";
  for (const k of ["deskStaff", "nonDeskStaff", "s1Desk", "s1NonDesk", "s1Us", "s1CaUkEu", "s1OtherCountries", "yearFounded", "s1EngPct"] as const) {
    if (i[k].trim() && intOrNull(i[k]) === null) e[k] = "Whole numbers only.";
  }
  if (i.deskStaff.trim() && (intOrNull(i.deskStaff) ?? 0) > QUALIFY_LIMITS.desk.max) e.deskStaff = `Up to ${QUALIFY_LIMITS.desk.max.toLocaleString()}.`;
  if (i.yearFounded.trim() && !/^(18|19|20)\d{2}$/.test(i.yearFounded.trim())) e.yearFounded = "Enter a four-digit year.";
  if (i.s1EngPct.trim() && (intOrNull(i.s1EngPct) ?? 0) > 100) e.s1EngPct = "0 to 100.";
  return e;
}

export function validateStep2(i: Intake): Record<string, string> {
  const e: Record<string, string> = {};
  for (const s of i.systems) {
    if (s.amount.trim() && intOrNull(s.amount) === null) e[`${s.id}.amount`] = "Whole numbers only.";
    for (const k of ["historyFrom", "historyTo"] as const) {
      const v = s[k].trim();
      if (v && !/^(19|20)\d{2}$/.test(v)) e[`${s.id}.${k}`] = "Four-digit year.";
    }
  }
  return e;
}

/** What we need to accept the inquiry: a company name and a way to reply. */
export function validateSubmit(i: Intake): Record<string, string> {
  const e = validateStep1(i);
  if (i.companyName.trim().length < 2) e.companyName = "Company name is needed to submit.";
  if (!isEmail(i.contactEmail)) e.contactEmail = "A contact email is needed so we can follow up.";
  return e;
}

/** Count of systems with an estimated amount, grouped by unit (the review's "Totals"). */
export function totalsByUnit(i: Intake): { unit: string; total: number; systems: number }[] {
  const map = new Map<string, { total: number; systems: number }>();
  for (const s of i.systems) {
    const n = intOrNull(s.amount);
    if (n === null || !s.unit) continue;
    const cur = map.get(s.unit) ?? { total: 0, systems: 0 };
    cur.total += n; cur.systems += 1;
    map.set(s.unit, cur);
  }
  return [...map.entries()].map(([unit, v]) => ({ unit, ...v }));
}

/** Flat payload for the XAPPX endpoint; systems as JSON. */
export function toPayload(i: Intake, submissionId: string, extras: { estimateIndustry: string; estimateDesk: number; estimateNonDesk: number; estimateYears: number; rightsAnswer: string; noticeVersion: string; leadId: string; referralCode: string }) {
  const { systems, needsHelp, ...rest } = i;
  const flat: Record<string, string> = { submissionId, noticeVersion: extras.noticeVersion };
  for (const [k, v] of Object.entries(rest)) flat[k] = String(v ?? "");
  flat.needsHelp = needsHelp ? "yes" : "no";
  flat.systems = JSON.stringify(systems);
  flat.estimateIndustry = extras.estimateIndustry;
  flat.estimateDesk = String(extras.estimateDesk);
  flat.estimateNonDesk = String(extras.estimateNonDesk);
  flat.estimateYears = String(extras.estimateYears);
  flat.rightsAnswer = extras.rightsAnswer;
  flat.leadId = extras.leadId;
  flat.referralCode = extras.referralCode;
  return flat;
}

export const PAYLOAD_FIELDS = [
  "submissionId", "noticeVersion",
  "completedBy", "submissionDate", "recordRef",
  "companyName", "legalEntityName", "otherEntities", "stateIncorpHq", "usDomiciled",
  "contactName", "contactTitle", "contactEmail", "contactPhone", "decisionMaker", "referralSource",
  "primaryIndustry", "subVertical", "ownershipType", "franchisorCount",
  "website", "linkedin", "description", "customers", "typicalEngagement",
  "deskStaff", "nonDeskStaff", "totalHeadcount", "peakHeadcountYear", "staffByCountry", "englishShare",
  "yearFounded", "earliestRecords", "recordsDateRange", "stillOperating",
  "ownsRecords", "ownsNotes", "thirdPartyRestrictions", "sensitiveData", "autoDelete", "priorDiscussions",
  "notes",
  "s1Desk", "s1NonDesk", "s1Years", "s1Us", "s1CaUkEu", "s1OtherCountries", "s1Workforce",
  "s1EmailScope", "s1ChatScope", "s1FileScope",
  "s1PrevSold", "s1Revenue", "s1Currency", "s1Fye", "s1EngPct",
  "needsHelp", "systems", "s2Notes", "s3HowWork", "s3Notes",
  "estimateIndustry", "estimateDesk", "estimateNonDesk", "estimateYears", "rightsAnswer", "leadId", "referralCode",
] as const;
