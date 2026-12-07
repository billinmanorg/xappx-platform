import { useMemo, useState, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from "react";
import { Area, Field, Select, Text } from "./fields";
import {
  BRAND, SYSTEMS, DATA_TYPES, COUNT_UNITS, US_DOMICILED, OWNERSHIP_TYPES, STILL_OPERATING, OWNS_RECORDS, YES_NO_NOTES, SENSITIVE, AUTO_DELETE,
  WORKFORCE, SCOPE, CURRENCIES,
} from "./data";
import { NeverBox } from "./NeverBox";
import { newSystem, totalsByUnit, validateStep1, validateStep2, validateSubmit, type Intake as Model, type SystemDetail } from "./intake";

const STEP_TITLES = ["Which systems does the company use?", "Add system details", "Review inventory"] as const;
const STEP_LABELS = ["Choose systems", "System details", "Review"] as const;
const SAFE_NOTE = "Describe the data only; don't paste customer records, passwords, or other sensitive information here.";

/** Intake: choose systems (company profile + scope) → per-system details → review & submit. */
export function IntakeForm({ intake, setIntake, step, setStep, onSubmit, sending, sendError, receipt, onBack, headingRef, savedAt, onSave }: {
  intake: Model; setIntake: Dispatch<SetStateAction<Model>>; step: 1 | 2 | 3; setStep: (s: 1 | 2 | 3) => void;
  onSubmit: () => Promise<Record<string, string>>; sending: boolean; sendError: string | null; receipt: { recordId: string } | null;
  onBack: () => void; headingRef: RefObject<HTMLHeadingElement>; savedAt: Date | null; onSave: () => void;
}) {
  const [tried, setTried] = useState<Record<number, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Functional updates: rapid events (autofill) must never overwrite each other.
  const set = <K extends keyof Model>(k: K, v: Model[K]) => setIntake((prev) => ({ ...prev, [k]: v }));
  const err = (k: string) => (tried[step] ? errors[k] : undefined);
  const focusTop = () => { window.scrollTo({ top: 0 }); headingRef.current?.focus(); };

  function next() {
    const e = step === 1 ? validateStep1(intake) : step === 2 ? validateStep2(intake) : {};
    setErrors(e); setTried({ ...tried, [step]: true });
    if (Object.keys(e).length) { window.setTimeout(() => document.querySelector<HTMLElement>(".dl-field--err")?.scrollIntoView({ block: "center" }), 20); return; }
    onSave();
    setStep((step + 1) as 1 | 2 | 3); focusTop();
  }
  function back() {
    if (step === 1) { onBack(); return; }
    setStep((step - 1) as 1 | 2 | 3); focusTop();
  }
  async function submit() {
    setTried({ ...tried, 3: true });
    setErrors(await onSubmit());
  }

  if (receipt) {
    return (
      <section className="dl-section">
        <div className="dl-wrap dl-narrow dl-center">
          <div className="dl-card dl-receipt" role="status">
            <span className="dl-receipt__badge">✓</span>
            <h1 ref={headingRef} tabIndex={-1} className="dl-h1 dl-h1--sm">Intake received.</h1>
            <p className="dl-sub">Thank you. A person at {BRAND} will review the intake and reply to <b>{intake.contactEmail}</b>, usually within a few business days. Review and offer typically take 1–3 weeks.</p>
            <p>Your reference: <code className="dl-ref">{receipt.recordId}</code></p>
            <p className="dl-fine">Nothing on this site is binding. No files or logins were collected.</p>
            <a className="dl-btn dl-btn--ghost" href="/">Back to {BRAND}</a>
          </div>
        </div>
      </section>
    );
  }

  const saved = savedAt ? `Saved ${savedAt.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}` : "";

  return (
    <section className="dl-section dl-intake">
      <div className="dl-wrap">
        <div className="dl-intake__bar">
          <button type="button" className="dl-linkbtn" onClick={onSave}>Save intake</button>
          <button type="button" className="dl-linkbtn" onClick={onBack}>Back to pricing</button>
        </div>
        <span className="dl-kicker">White-label intake</span>
        <h1 ref={headingRef} tabIndex={-1} className="dl-h1 dl-h1--sm">{STEP_TITLES[step - 1]}</h1>
        {saved && <p className="dl-saved" aria-live="polite">Draft saved · {saved}</p>}
        <ol className="dl-steps" aria-label="Intake progress">
          {STEP_LABELS.map((l, i) => <li key={l} className={i + 1 === step ? "is-on" : i + 1 < step ? "is-done" : ""}><span>{i + 1}</span>{l}</li>)}
        </ol>
        <p className="dl-stepline">Step {step} of 3 · {STEP_LABELS[step - 1]}</p>
        {step === 1 && <p className="dl-sub dl-sub--tight">Only your company name and a contact email are required to submit. Everything else helps us price faster; leave blanks or come back later.</p>}
        {step === 1 && <NeverBox />}

        {step === 1 && <Step1 intake={intake} set={set} err={err} setIntake={setIntake} />}
        {step === 2 && <Step2 intake={intake} setIntake={setIntake} err={err} />}
        {step === 3 && <Step3 intake={intake} set={set} err={err} goto={(s) => { setStep(s); focusTop(); }} />}

        <p className="dl-safe">{SAFE_NOTE}</p>
        {sendError && <p className="dl-field__err dl-senderr" role="alert">{sendError}</p>}
        <div className="dl-form__nav">
          <button type="button" className="dl-btn dl-btn--ghost" onClick={back} disabled={sending}>← Back</button>
          <div className="dl-form__nav-r">
            <button type="button" className="dl-btn dl-btn--ghost" onClick={onSave}>Save intake</button>
            {step === 1 && <button type="button" className="dl-btn dl-btn--primary" onClick={next}>Continue to system details →</button>}
            {step === 2 && <button type="button" className="dl-btn dl-btn--primary" onClick={next}>Continue to review →</button>}
            {step === 3 && <button type="button" className="dl-btn dl-btn--primary" onClick={submit} disabled={sending}>{sending ? "Submitting…" : "Submit intake →"}</button>}
          </div>
        </div>
      </div>
    </section>
  );
}

function Block({ n, title, lead, children }: { n?: string; title: string; lead: string; children: ReactNode }) {
  return (
    <section className="dl-card dl-block">
      <h2 className="dl-h3">{n && <span className="dl-block__n">{n} · </span>}{title}</h2>
      <p className="dl-block__lead">{lead}</p>
      <div className="dl-form">{children}</div>
    </section>
  );
}

function Sub({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  return (
    <div className="dl-subblock">
      <h3 className="dl-h4">{title}</h3>
      {lead && <p className="dl-block__lead">{lead}</p>}
      {children}
    </div>
  );
}

type Setter = <K extends keyof Model>(k: K, v: Model[K]) => void;
type Err = (k: string) => string | undefined;

function Step1({ intake: i, set, err, setIntake }: { intake: Model; set: Setter; err: Err; setIntake: Dispatch<SetStateAction<Model>> }) {
  const [search, setSearch] = useState("");
  const [custom, setCustom] = useState("");
  const [more, setMore] = useState(false);
  const selected = new Set(i.systems.map((s) => s.id));
  const q = search.trim().toLowerCase();
  const results = useMemo(() => (q ? SYSTEMS.filter((s) => s.label.toLowerCase().includes(q) || s.kind.toLowerCase().includes(q)) : []), [q]);
  const toggle = (sys: { id: string; label: string; kind: string }) => {
    setIntake((prev) => ({ ...prev, systems: prev.systems.some((s) => s.id === sys.id) ? prev.systems.filter((s) => s.id !== sys.id) : [...prev.systems, newSystem(sys.label, sys.kind, false, sys.id)] }));
  };
  const addCustom = () => {
    const label = custom.trim();
    if (label.length < 2) return;
    setIntake((prev) => ({ ...prev, systems: [...prev.systems, newSystem(label, "Other", true)] }));
    setCustom("");
  };
  const common = SYSTEMS.filter((s) => s.common), rest = SYSTEMS.filter((s) => !s.common);
  const T = (k: keyof Model & string, label: string, extra: Partial<Parameters<typeof Text>[0]> & { hint?: string; optional?: boolean } = {}) => {
    const { hint, optional, ...rest } = extra;
    return (
      <Field id={k} label={label} error={err(k)} hint={hint} optional={optional}>
        <Text id={k} value={String(i[k])} onChange={(v) => set(k, v as Model[typeof k])} {...rest} />
      </Field>
    );
  };
  const S = (k: keyof Model & string, label: string, options: string[], placeholder: string | null = null) => (
    <Field id={k} label={label}><Select id={k} value={String(i[k])} onChange={(v) => set(k, v as Model[typeof k])} options={options} placeholder={placeholder} /></Field>
  );

  return (
    <div className="dl-stack">
      <Block title="Form header" lead="A few quick identifiers so this intake is attributable and dateable.">
        <div className="dl-row3">
          {T("completedBy", "Completed by (name, title)", { autoComplete: "name" })}
          <Field id="submissionDate" label="Submission date"><input id="submissionDate" className="dl-input" type="date" value={i.submissionDate} onChange={(e) => set("submissionDate", e.target.value)} /></Field>
          {T("recordRef", "Record ID", { optional: true, maxLength: 60 })}
        </div>
      </Block>

      <Block n="1" title="Company identification" lead="Legal name, state of incorporation, HQ. Everything we need to open a file.">
        <div className="dl-row2">
          {T("companyName", "Company name", { autoComplete: "organization" })}
          {T("legalEntityName", "Legal entity name (if different)")}
        </div>
        <div className="dl-row3">
          {T("otherEntities", "Other entities under common ownership")}
          {T("stateIncorpHq", "State of incorporation / HQ", { autoComplete: "address-level1" })}
          {S("usDomiciled", "US-domiciled?", US_DOMICILED)}
        </div>
      </Block>

      <Block n="2" title="Contact information" lead="Who should we reach for follow-up? And who introduced you?">
        <div className="dl-row2">
          {T("contactName", "Contact name", { autoComplete: "name" })}
          {T("contactTitle", "Contact title", { autoComplete: "organization-title" })}
        </div>
        <div className="dl-row2">
          {T("contactEmail", "Contact email", { type: "email", autoComplete: "email", inputMode: "email" })}
          {T("contactPhone", "Contact phone", { type: "tel", autoComplete: "tel", inputMode: "tel", maxLength: 30 })}
        </div>
        <div className="dl-row2">
          {T("decisionMaker", "Decision maker (if different)")}
          {T("referralSource", "Referral source")}
        </div>
      </Block>

      <Block n="3" title="Industry" lead="Where does the company sit in the market?">
        <div className="dl-row2">
          {T("primaryIndustry", "Primary industry")}
          {T("subVertical", "Sub-vertical")}
        </div>
        <div className="dl-row2">
          {S("ownershipType", "Ownership type", OWNERSHIP_TYPES)}
          {T("franchisorCount", "Franchisor? Count of franchisees", { inputMode: "numeric", maxLength: 10 })}
        </div>
      </Block>

      <Block n="4" title="Company description" lead="Tell us plainly what the company does, who it serves, and how work gets done.">
        <div className="dl-row2">
          {T("website", "Website", { type: "url", inputMode: "url", placeholder: "https://" })}
          {T("linkedin", "LinkedIn", { type: "url", inputMode: "url" })}
        </div>
        <Field id="description" label="Description"><Area id="description" value={i.description} onChange={(v) => set("description", v)} rows={4} /></Field>
        <div className="dl-row2">
          {T("customers", "Who are the customers?")}
          {T("typicalEngagement", "Typical engagement")}
        </div>
      </Block>

      <Block n="5" title="Scale and history" lead="Headcount, history, geography of the team.">
        <div className="dl-row3">
          {T("deskStaff", "Full-time desk staff (current)", { inputMode: "numeric", maxLength: 7 })}
          {T("nonDeskStaff", "Non-desk staff (current)", { inputMode: "numeric", maxLength: 7 })}
          {T("totalHeadcount", "Total headcount", { inputMode: "numeric", maxLength: 7 })}
        </div>
        <div className="dl-row3">
          {T("peakHeadcountYear", "Peak headcount (and year)")}
          {T("staffByCountry", "Staff by country")}
          {T("englishShare", "% work done in English", { inputMode: "numeric", maxLength: 3 })}
        </div>
        <div className="dl-row4">
          {T("yearFounded", "Year founded", { inputMode: "numeric", maxLength: 4 })}
          {T("earliestRecords", "Earliest records available")}
          {T("recordsDateRange", "Records date range")}
          {S("stillOperating", "Still operating?", STILL_OPERATING)}
        </div>
      </Block>

      <Block n="6" title="Ownership and retention" lead="Who owns the data? Are there restrictions we need to know about?">
        <div className="dl-row2">
          {S("ownsRecords", "Does the company own its own records?", OWNS_RECORDS)}
          {T("ownsNotes", "Notes on ownership")}
        </div>
        <div className="dl-row2">
          {S("thirdPartyRestrictions", "Third-party restrictions?", YES_NO_NOTES)}
          {S("sensitiveData", "Sensitive data involved?", SENSITIVE)}
        </div>
        <div className="dl-row2">
          {S("autoDelete", "Auto-delete policies?", AUTO_DELETE)}
          {S("priorDiscussions", "Prior discussions with other data partners?", YES_NO_NOTES)}
        </div>
      </Block>

      <Block n="7" title="Notes" lead="Anything else that matters — context, caveats, questions for our data partner.">
        <Field id="notes" label="Notes"><Area id="notes" value={i.notes} onChange={(v) => set("notes", v)} rows={4} /></Field>
      </Block>

      <Block title="Team and data scope" lead="These answers help our data partner review your data. Rough estimates welcome; leave anything unknown blank and return later.">
        <Sub title="Company size and history" lead="Use 0 when there are none.">
          <div className="dl-row3">
            {T("s1Desk", "Current full-time desk employees", { inputMode: "numeric", maxLength: 7 })}
            {T("s1NonDesk", "Current non-desk employees", { inputMode: "numeric", maxLength: 7 })}
            {T("s1Years", "Years of company data available", { inputMode: "numeric", maxLength: 3 })}
          </div>
        </Sub>
        <Sub title="Where your desk employees work" lead="Count current full-time office or remote employees who work at a desk or computer. Use their work locations, not your HQ. Enter 0 where there are none.">
          <div className="dl-row2">
            {T("s1Us", "Desk employees in the United States", { inputMode: "numeric", maxLength: 7 })}
            {T("s1CaUkEu", "Desk employees in Canada, UK, Europe, Australia or New Zealand", { inputMode: "numeric", maxLength: 7 })}
          </div>
          <div className="dl-row2">
            {T("s1OtherCountries", "Desk employees in other countries", { inputMode: "numeric", maxLength: 7 })}
            {S("s1Workforce", "Workforce type", WORKFORCE)}
          </div>
        </Sub>
        <Sub title="Which company data can be included?" lead="Answer each category separately. Selecting a tool elsewhere does not confirm its full company scope.">
          <div className="dl-row3">
            {S("s1EmailScope", "Whole company email system included", SCOPE)}
            {S("s1ChatScope", "Whole company chat system included", SCOPE)}
            {S("s1FileScope", "Whole company file system included", SCOPE)}
          </div>
        </Sub>
        <Sub title="Company background" lead="Required for readiness. These answers give our data partner context for its review. Rough revenue estimates welcome.">
          {S("s1PrevSold", "Have you previously sold or licensed any of the data included in this intake?", YES_NO_NOTES)}
          <div className="dl-row2">
            {T("s1Revenue", "Annual company revenue", { inputMode: "decimal", maxLength: 30 })}
            {S("s1Currency", "Revenue currency", CURRENCIES, "Select currency")}
          </div>
          <div className="dl-row2">
            {T("s1Fye", "Financial year ending", { maxLength: 40 })}
            {T("s1EngPct", "Data in English (%)", { optional: true, inputMode: "numeric", maxLength: 3 })}
          </div>
        </Sub>
      </Block>

      <Block title="Additional data details" lead="First, select the systems the company uses. Next, we'll walk through the details for each one.">
        <Field id="sysSearch" label="Find a system">
          <Text id="sysSearch" value={search} onChange={setSearch} placeholder="Search by name or type…" />
          {q && (
            <div className="dl-sysresults">
              {results.length === 0 && <span className="dl-fine">No match. Add it below as another tool or archive.</span>}
              {results.map((s) => <button type="button" key={s.id} className={"dl-chip" + (selected.has(s.id) ? " is-on" : "")} onClick={() => toggle(s)}>{selected.has(s.id) ? "✓ " : "+ "}{s.label}</button>)}
            </div>
          )}
        </Field>
        <Sub title="Common systems">
          <div className="dl-systems">{common.map((s) => <SysTile key={s.id} s={s} on={selected.has(s.id)} onClick={() => toggle(s)} />)}</div>
        </Sub>
        <button type="button" className="dl-more" aria-expanded={more} onClick={() => setMore(!more)}>
          <span>Browse more systems</span><span className="dl-more__count">{rest.length} more</span><span className={"dl-more__chev" + (more ? " is-open" : "")} aria-hidden="true">▶</span>
        </button>
        {more && <div className="dl-systems">{rest.map((s) => <SysTile key={s.id} s={s} on={selected.has(s.id)} onClick={() => toggle(s)} />)}</div>}
        <Field id="sysCustom" label="Another tool or archive" hint="For tools not listed, like an old server or archive.">
          <div className="dl-inline">
            <Text id="sysCustom" value={custom} onChange={setCustom} placeholder="e.g. On-premise file server" />
            <button type="button" className="dl-btn dl-btn--ghost" onClick={addCustom}>Add system</button>
          </div>
        </Field>
        {i.systems.length > 0 && (
          <ul className="dl-selected" aria-label="Selected systems">
            {i.systems.map((s) => <li key={s.id}>{s.label}{s.custom && <em> · added</em>} <button type="button" aria-label={`Remove ${s.label}`} onClick={() => setIntake((prev) => ({ ...prev, systems: prev.systems.filter((x) => x.id !== s.id) }))}>×</button></li>)}
          </ul>
        )}
        <label className="dl-check">
          <input type="checkbox" checked={i.needsHelp} onChange={(e) => set("needsHelp", e.target.checked)} />
          <span>The company needs help identifying its systems.</span>
        </label>
      </Block>
    </div>
  );
}

function SysTile({ s, on, onClick }: { s: { id: string; mark: string; label: string; kind: string }; on: boolean; onClick: () => void }) {
  return (
    <button type="button" className={"dl-sys" + (on ? " is-on" : "")} aria-pressed={on} onClick={onClick}>
      <span className="dl-sys__mark" aria-hidden="true">{s.mark}</span>
      <span className="dl-sys__text"><b>{s.label}</b><span> · {s.kind}</span></span>
    </button>
  );
}

function Step2({ intake: i, setIntake, err }: { intake: Model; setIntake: Dispatch<SetStateAction<Model>>; err: Err }) {
  const update = (id: string, patch: Partial<SystemDetail>) => setIntake((prev) => ({ ...prev, systems: prev.systems.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
  return (
    <div className="dl-stack">
      <p className="dl-sub">Open each system and add what you know. Rough estimates are fine; leave anything unknown blank and return later.</p>
      {i.systems.length === 0 && (
        <div className="dl-card dl-block"><p className="dl-block__lead">{i.needsHelp ? "You asked for help identifying systems, so there is nothing to detail yet. Continue to review." : "No systems selected yet. Go back to choose the systems the company uses, or continue to review."}</p></div>
      )}
      {i.systems.map((s) => (
        <fieldset className="dl-card dl-block dl-sysdetail" key={s.id}>
          <legend><span className="dl-sys__mark" aria-hidden="true">{s.custom ? "+" : SYSTEMS.find((x) => x.id === s.id)?.mark ?? "•"}</span>{s.label} <em>· {s.kind}</em></legend>
          <div className="dl-form">
            <div className="dl-row3">
              <Field id={`${s.id}-type`} label="Data type"><Select id={`${s.id}-type`} value={s.dataType} onChange={(v) => update(s.id, { dataType: v })} options={DATA_TYPES} placeholder="Select type" /></Field>
              <Field id={`${s.id}-amount`} label="Estimated amount" error={err(`${s.id}.amount`)}><Text id={`${s.id}-amount`} value={s.amount} onChange={(v) => update(s.id, { amount: v })} inputMode="numeric" maxLength={12} placeholder="e.g. 250000" /></Field>
              <Field id={`${s.id}-unit`} label="Unit"><Select id={`${s.id}-unit`} value={s.unit} onChange={(v) => update(s.id, { unit: v })} options={COUNT_UNITS} placeholder="Select unit" /></Field>
            </div>
            <div className="dl-row3">
              <Field id={`${s.id}-from`} label="History from (year)" error={err(`${s.id}.historyFrom`)}><Text id={`${s.id}-from`} value={s.historyFrom} onChange={(v) => update(s.id, { historyFrom: v })} inputMode="numeric" maxLength={4} placeholder="e.g. 2012" /></Field>
              <Field id={`${s.id}-to`} label="History to (year)" error={err(`${s.id}.historyTo`)}><Text id={`${s.id}-to`} value={s.historyTo} onChange={(v) => update(s.id, { historyTo: v })} inputMode="numeric" maxLength={4} placeholder={String(new Date().getFullYear())} /></Field>
              <Field id={`${s.id}-teams`} label="Teams included"><Text id={`${s.id}-teams`} value={s.teams} onChange={(v) => update(s.id, { teams: v })} placeholder="e.g. sales, support, all staff" /></Field>
            </div>
            <Field id={`${s.id}-restr`} label="Restrictions" hint="Contracts, regulations or policies that limit sharing."><Text id={`${s.id}-restr`} value={s.restrictions} onChange={(v) => update(s.id, { restrictions: v })} maxLength={300} /></Field>
            <Field id={`${s.id}-notes`} label="Notes"><Area id={`${s.id}-notes`} value={s.notes} onChange={(v) => update(s.id, { notes: v })} rows={2} maxLength={1000} /></Field>
          </div>
        </fieldset>
      ))}
    </div>
  );
}

function Step3({ intake: i, set, err, goto }: { intake: Model; set: Setter; err: Err; goto: (s: 1 | 2) => void }) {
  const totals = totalsByUnit(i);
  const missing = validateSubmit(i);
  const row = (label: string, v: string) => <tr key={label}><th>{label}</th><td>{v.trim() ? v : <em className="dl-blank">—</em>}</td></tr>;
  return (
    <div className="dl-stack">
      <p className="dl-sub">Check the inventory below. You can go back and edit anything before you submit.</p>
      {Object.keys(missing).length > 0 && (
        <div className="dl-notice" role="alert">
          To submit we need at least the <b>company name</b> and a <b>contact email</b> in step 1. <button type="button" className="dl-linkbtn" onClick={() => goto(1)}>Edit step 1</button>
        </div>
      )}
      <div className="dl-review">
        <section className="dl-card dl-block">
          <div className="dl-review__head"><h2 className="dl-h3">Totals (separate data only)</h2><button type="button" className="dl-linkbtn" onClick={() => goto(2)}>Edit</button></div>
          {totals.length === 0
            ? <p className="dl-block__lead">No amounts entered yet. That's fine; our data partner can work from the system list.</p>
            : <table><tbody>{totals.map((t) => <tr key={t.unit}><th>{t.total.toLocaleString()} {t.unit}</th><td>across {t.systems} system{t.systems === 1 ? "" : "s"}</td></tr>)}</tbody></table>}
          <h3 className="dl-h4">Systems ({i.systems.length})</h3>
          {i.systems.length === 0 && <p className="dl-block__lead">{i.needsHelp ? "The company needs help identifying its systems." : "None selected."}</p>}
          <table><tbody>
            {i.systems.map((s) => (
              <tr key={s.id}><th>{s.label}</th><td>{[s.dataType, s.amount && `${Number(s.amount).toLocaleString()} ${s.unit}`.trim(), (s.historyFrom || s.historyTo) && `${s.historyFrom || "?"}–${s.historyTo || "?"}`, s.teams].filter(Boolean).join(" · ") || <em className="dl-blank">No details yet</em>}</td></tr>
            ))}
          </tbody></table>
        </section>
        <section className="dl-card dl-block">
          <div className="dl-review__head"><h2 className="dl-h3">Company</h2><button type="button" className="dl-linkbtn" onClick={() => goto(1)}>Edit</button></div>
          <table><tbody>
            {row("Company", [i.companyName, i.legalEntityName].filter(Boolean).join(" · "))}
            {row("State / HQ", i.stateIncorpHq)}{row("US-domiciled", i.usDomiciled)}
            {row("Contact", [i.contactName, i.contactTitle].filter(Boolean).join(", "))}{row("Contact email", i.contactEmail)}
            {row("Industry", [i.primaryIndustry, i.subVertical].filter(Boolean).join(" · "))}{row("Ownership", i.ownershipType)}
            {row("Desk / non-desk / total", [i.deskStaff, i.nonDeskStaff, i.totalHeadcount].map((x) => x || "—").join(" / "))}
            {row("Founded", i.yearFounded)}{row("Records range", i.recordsDateRange)}{row("Still operating", i.stillOperating)}
            {row("Owns records", i.ownsRecords)}{row("Restrictions", i.thirdPartyRestrictions)}{row("Sensitive data", i.sensitiveData)}
            {row("Email / chat / files included", [i.s1EmailScope, i.s1ChatScope, i.s1FileScope].join(" / "))}
            {row("Previously sold or licensed", i.s1PrevSold)}{row("Revenue", [i.s1Revenue, i.s1Currency].filter(Boolean).join(" "))}
          </tbody></table>
        </section>
      </div>
      <section className="dl-card dl-block">
        <h2 className="dl-h3">How work happens</h2>
        <p className="dl-block__lead">In a few sentences: how an engagement moves through the company, which systems it touches, and where the records end up.</p>
        <div className="dl-form">
          <Field id="s3HowWork" label="How work happens" error={err("s3HowWork")}><Area id="s3HowWork" value={i.s3HowWork} onChange={(v) => set("s3HowWork", v)} rows={4} /></Field>
          <Field id="s3Notes" label="Anything else for review" optional><Area id="s3Notes" value={i.s3Notes} onChange={(v) => set("s3Notes", v)} rows={3} /></Field>
        </div>
      </section>
    </div>
  );
}
