// XAPPX-owned intake endpoint for /data-licensing.
//
// Durable store: the full record is written to Netlify Blobs (site storage,
// reachable only through this site's functions / the Netlify account) under
// its record ID, then copied to Netlify Forms (form "xappx-data-licensing") as
// the human-readable view. Netlify's spam filter can hide a Forms copy under
// the Spam tab; the Blobs copy is unaffected. Internal notice: a short
// email to the team inbox carrying the record ID and a private link to the
// form, NOT the full submission. Nothing is forwarded anywhere else.
//
// Rules this enforces:
//   - server-side validation; the intake mirrors the reference (nothing is
//     mandatory there), so we require only what we need to reply: a company
//     name and a valid contact email;
//   - a non-enumerable record ID (random), never a counter;
//   - a client-generated submissionId travels with the record; a retry with
//     the same id returns the original record ID instead of storing twice
//     (seen ids are kept in Netlify Blobs; if Blobs is unavailable the retry
//     is still stored and the id lets the team spot it);
//   - a receipt (200 + recordId) only after the store accepted the record;
//   - no field values in logs.
import { randomBytes } from "node:crypto";
import { getStore } from "@netlify/blobs";
import { send } from "./notify.mjs";

const FORM_NAME = "xappx-data-licensing";
const FORMS_LINK = "https://app.netlify.com/projects/xappx-app/forms";
const TEAM_INBOX = process.env.NOTIFY_TO || process.env.SMTP_USER || "info.xappx@gmail.com";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type" };
const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...CORS } });
const clean = (s, max) => String(s == null ? "" : s).replace(/\r/g, "").trim().slice(0, max);

/** "DL-" + 10 characters from an unambiguous alphabet: ~50 bits, not guessable, not sequential. */
export function newRecordId() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(10);
  let out = "";
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return `DL-${out}`;
}

/** Must match PAYLOAD_FIELDS in src/dataLicensing/intake.ts and the hidden form in index.html. */
export const FIELDS = [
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
];
const LONG = new Set(["description", "notes", "s2Notes", "s3HowWork", "s3Notes", "systems"]);

/** Validate + normalise. Returns { ok, errors, record }. */
export function validate(body) {
  const r = {};
  for (const k of FIELDS) r[k] = clean(body?.[k], LONG.has(k) ? (k === "systems" ? 60000 : 4000) : 300);
  const errors = {};
  if (r.companyName.length < 2) errors.companyName = "required";
  if (!EMAIL_RE.test(r.contactEmail)) errors.contactEmail = "invalid";
  if (!/^[0-9a-f-]{8,64}$/i.test(r.submissionId)) errors.submissionId = "invalid";
  let systems = [];
  try { systems = JSON.parse(r.systems || "[]"); } catch { errors.systems = "invalid"; }
  if (!Array.isArray(systems) || systems.length > 60) errors.systems = "invalid";
  else r.systems = JSON.stringify(systems.map((s) => ({
    id: clean(s?.id, 60), label: clean(s?.label, 120), kind: clean(s?.kind, 60), custom: Boolean(s?.custom), dataType: clean(s?.dataType, 40),
    amount: clean(s?.amount, 20), unit: clean(s?.unit, 40), historyFrom: clean(s?.historyFrom, 4), historyTo: clean(s?.historyTo, 4),
    teams: clean(s?.teams, 200), restrictions: clean(s?.restrictions, 300), notes: clean(s?.notes, 1000),
  })));
  return { ok: Object.keys(errors).length === 0, errors, record: r, systemCount: Array.isArray(systems) ? systems.length : 0 };
}

/** Retry memory: submissionId -> recordId. Best effort; never blocks a submission. */
function seenStore() {
  try { return getStore({ name: "data-licensing-submissions", consistency: "strong" }); } catch { return null; }
}
async function alreadyStored(submissionId) {
  const store = seenStore();
  if (!store) return null;
  try { return (await store.get(submissionId, { type: "json" }))?.recordId ?? null; } catch { return null; }
}
async function remember(submissionId, recordId) {
  const store = seenStore();
  if (!store) return;
  try { await store.setJSON(submissionId, { recordId, at: new Date().toISOString() }); } catch { /* best effort */ }
}

async function storeRecord(record, recordId) {
  const store = getStore({ name: "data-licensing-records", consistency: "strong" });
  await store.setJSON(recordId, { recordId, receivedAt: new Date().toISOString(), ...record });
}

async function storeInNetlifyForms(record, recordId) {
  const site = (process.env.URL || "").replace(/\/+$/, "");
  if (!site) throw new Error("site_url_missing");
  const params = new URLSearchParams();
  params.set("form-name", FORM_NAME);
  params.set("bot-field", "");
  params.set("record-id", recordId);
  for (const k of FIELDS) params.set(k, record[k]);
  const res = await fetch(`${site}/`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: params.toString(),
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) throw new Error(`forms_${res.status}`);
}

export default async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  let body;
  try { body = await req.json(); } catch { return json({ ok: false, error: "bad_json", retry: false }, 400); }

  const v = validate(body);
  if (!v.ok) return json({ ok: false, error: "invalid", fields: Object.keys(v.errors), retry: false }, 400);

  const previous = await alreadyStored(v.record.submissionId);
  if (previous) {
    console.log(`data-licensing: duplicate submission=${v.record.submissionId} -> ${previous}`);
    return json({ ok: true, recordId: previous, duplicate: true });
  }

  const recordId = newRecordId();
  try {
    await storeRecord(v.record, recordId);
  } catch (e) {
    console.log(`data-licensing: store failed (${clean(e?.message, 40)}) submission=${v.record.submissionId}`);
    return json({ ok: false, error: "store_failed", retry: true }, 502);
  }
  try {
    await storeInNetlifyForms(v.record, recordId);
  } catch (e) {
    // The record is already durable in site storage; the Forms copy is a convenience.
    console.log(`data-licensing: forms copy failed (${clean(e?.message, 40)}) record=${recordId}`);
  }

  // Internal notice: record ID + private link, not the form contents.
  try {
    await send({
      from: `XAPPX <${process.env.EMAIL_FROM || process.env.SMTP_USER}>`,
      to: TEAM_INBOX,
      replyTo: TEAM_INBOX,
      subject: `[XAPPX data licensing] ${v.record.companyName} · ${recordId}`,
      text: [
        "New data-licensing intake received on xappx.ai.",
        "",
        `Record ID:      ${recordId}`,
        `Submission ID:  ${v.record.submissionId}  (same ID again = a retry, not a new intake)`,
        `Company:        ${v.record.companyName}${v.record.stateIncorpHq ? ` (${v.record.stateIncorpHq})` : ""}`,
        `Industry:       ${v.record.primaryIndustry || "not given"}`,
        `Contact:        ${v.record.contactName || "not given"} <${v.record.contactEmail}>`,
        `Systems listed: ${v.systemCount}${v.record.needsHelp === "yes" ? " (asked for help identifying)" : ""}`,
        `Estimate used:  ${v.record.estimateIndustry || "-"} · desk ${v.record.estimateDesk || "-"} · non-desk ${v.record.estimateNonDesk || "-"} · years ${v.record.estimateYears || "-"}`,
        `Qualifier lead: ${v.record.leadId || "-"}`,
        `Referral code:  ${v.record.referralCode || "-"}`,
        `Notice version: ${v.record.noticeVersion}`,
        "",
        `Full record (Netlify sign-in required): ${FORMS_LINK}  (check the Spam tab if it is not listed)`,
        `Also kept in site storage under the record ID.`,
        "XAPPX reviews first. No onward sharing without separate approval.",
      ].join("\n"),
    });
  } catch (e) {
    console.log(`data-licensing: notice failed (${clean(e?.message, 40)}) record=${recordId}`);
  }

  await remember(v.record.submissionId, recordId);
  console.log(`data-licensing: stored record=${recordId} submission=${v.record.submissionId}`);
  return json({ ok: true, recordId });
};
