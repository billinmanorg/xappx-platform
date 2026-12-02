// Qualifier lead capture for /data-licensing (Bill, Dec 2: "have them put
// their email too, as a required part of the submission").
//
// Called when the five-question qualifier is submitted. Stores the email with
// the anonymous answers in Netlify Blobs (store "data-licensing-leads") under
// a random lead ID, copies it to Netlify Forms ("xappx-data-licensing-lead")
// and sends the team a short notice. The lead ID travels into the full
// intake so the two records can be joined. Same rules as the intake endpoint:
// server-side validation, random non-enumerable ID, receipt only after the
// store accepted the record, no field values in logs.
import { randomBytes } from "node:crypto";
import { getStore } from "@netlify/blobs";
import { send } from "./notify.mjs";

const FORM_NAME = "xappx-data-licensing-lead";
const FORMS_LINK = "https://app.netlify.com/projects/xappx-app/forms";
const TEAM_INBOX = process.env.NOTIFY_TO || process.env.SMTP_USER || "info.xappx@gmail.com";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type" };
const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...CORS } });
const clean = (s, max) => String(s == null ? "" : s).replace(/\r/g, "").trim().slice(0, max);

export function newLeadId() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (const b of randomBytes(10)) out += alphabet[b % alphabet.length];
  return `DLL-${out}`;
}

export const FIELDS = ["email", "industry", "desk", "years", "rights", "ref", "clientId"];

export function validate(body) {
  const r = {};
  for (const k of FIELDS) r[k] = clean(body?.[k], 200);
  r.email = r.email.toLowerCase();
  const errors = {};
  if (!EMAIL_RE.test(r.email)) errors.email = "invalid";
  if (!/^[a-z_]{2,40}$/.test(r.industry)) errors.industry = "invalid";
  if (!/^\d{1,6}$/.test(r.desk)) errors.desk = "invalid";
  if (!/^\d{1,3}$/.test(r.years)) errors.years = "invalid";
  if (!["yes", "partly", "no"].includes(r.rights)) errors.rights = "invalid";
  r.ref = r.ref.toLowerCase();
  if (r.ref && !/^[a-z0-9_-]{1,40}$/.test(r.ref)) errors.ref = "invalid";
  if (!/^[0-9a-f-]{8,64}$/i.test(r.clientId)) errors.clientId = "invalid";
  return { ok: Object.keys(errors).length === 0, errors, record: r };
}

function seenStore() {
  try { return getStore({ name: "data-licensing-submissions", consistency: "strong" }); } catch { return null; }
}
async function alreadyStored(clientId) {
  const store = seenStore();
  if (!store) return null;
  try { return (await store.get(`lead:${clientId}`, { type: "json" }))?.leadId ?? null; } catch { return null; }
}
async function remember(clientId, leadId) {
  const store = seenStore();
  if (!store) return;
  try { await store.setJSON(`lead:${clientId}`, { leadId, at: new Date().toISOString() }); } catch { /* best effort */ }
}
async function storeLead(record, leadId) {
  const store = getStore({ name: "data-licensing-leads", consistency: "strong" });
  await store.setJSON(leadId, { leadId, receivedAt: new Date().toISOString(), ...record });
}
async function storeInNetlifyForms(record, leadId) {
  const site = (process.env.URL || "").replace(/\/+$/, "");
  if (!site) throw new Error("site_url_missing");
  const params = new URLSearchParams();
  params.set("form-name", FORM_NAME);
  params.set("bot-field", "");
  params.set("lead-id", leadId);
  for (const k of FIELDS) params.set(k, record[k]);
  const res = await fetch(`${site}/`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: params.toString(), signal: AbortSignal.timeout(9000) });
  if (!res.ok) throw new Error(`forms_${res.status}`);
}

export default async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  let body;
  try { body = await req.json(); } catch { return json({ ok: false, error: "bad_json", retry: false }, 400); }
  const v = validate(body);
  if (!v.ok) return json({ ok: false, error: "invalid", fields: Object.keys(v.errors), retry: false }, 400);

  const previous = await alreadyStored(v.record.clientId);
  if (previous) return json({ ok: true, leadId: previous, duplicate: true });

  const leadId = newLeadId();
  try {
    await storeLead(v.record, leadId);
  } catch (e) {
    console.log(`data-licensing-lead: store failed (${clean(e?.message, 40)})`);
    return json({ ok: false, error: "store_failed", retry: true }, 502);
  }
  try { await storeInNetlifyForms(v.record, leadId); } catch (e) { console.log(`data-licensing-lead: forms copy failed (${clean(e?.message, 40)}) lead=${leadId}`); }
  try {
    await send({
      from: `XAPPX <${process.env.EMAIL_FROM || process.env.SMTP_USER}>`,
      to: TEAM_INBOX,
      replyTo: TEAM_INBOX,
      subject: `[XAPPX data licensing] New lead ${leadId}`,
      text: [
        "Someone completed the Data Licensing qualifier on xappx.ai and left their email.",
        "",
        `Lead ID:   ${leadId}`,
        `Email:     ${v.record.email}`,
        `Industry:  ${v.record.industry}`,
        `Desk staff: ${v.record.desk} · Years: ${v.record.years} · Owns records: ${v.record.rights}`,
        `Referral code: ${v.record.ref || "-"}`,
        "",
        `Full list (Netlify sign-in required): ${FORMS_LINK}  (form "${FORM_NAME}"; check the Spam tab if it is not listed)`,
        "If they go on to submit the full intake, its record carries this lead ID.",
      ].join("\n"),
    });
  } catch (e) {
    console.log(`data-licensing-lead: notice failed (${clean(e?.message, 40)}) lead=${leadId}`);
  }
  await remember(v.record.clientId, leadId);
  console.log(`data-licensing-lead: stored lead=${leadId}`);
  return json({ ok: true, leadId });
};
