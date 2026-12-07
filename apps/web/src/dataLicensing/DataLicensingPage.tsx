import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Logo } from "../components/Logo";
import {
  estimate, formatUsd, clampInt, RULES, HOME_LIMITS, QUALIFY_LIMITS, RESULT_LIMITS, HOME_INDUSTRIES, QUALIFY_INDUSTRIES,
  type EstimateInputs, type HomeIndustry, type QualifyIndustry,
} from "./calculator";
import { BRAND, HERO, ESTIMATOR, HOW, DATA, FAQ, CLOSE, FOOTER_NOTE, QUALIFY, ESTIMATE, EXAMPLE, CONTACT_EMAIL, NOTICE_VERSION } from "./data";
import { Icon } from "./icons";
import { NeverBox } from "./NeverBox";
import { NumberSlider, Radios, Text } from "./fields";
import { IntakeForm } from "./IntakeForm";
import { emptyIntake, isEmail, toPayload, validateSubmit, type Intake as IntakeModel } from "./intake";
import "./DataLicensingPage.css";

/**
 * /data-licensing: an exact copy of the reference journey (copy, structure,
 * controls) in the XAPPX brand: the site's dark-blue theme and fonts. One page, four in-page states (landing, qualify, estimate,
 * intake) addressed by the URL hash. Anonymous estimator answers and the
 * intake draft live in session storage (this tab only); nothing leaves the
 * browser until the intake is submitted.
 */
type View = "landing" | "qualify" | "estimate" | "intake";
const VIEW_HASH: Record<View, string> = { landing: "", qualify: "#qualify", estimate: "#estimate", intake: "#intake" };

interface Calc extends EstimateInputs {}
interface Qualify { industry: QualifyIndustry | ""; desk: string; years: string; rights: "" | "yes" | "partly" | "no"; email: string; done: boolean; leadId: string }
/** Results estimator: industry is the qualifier's list, as on the reference. */
interface Est { industry: QualifyIndustry; desk: number; nonDesk: number; years: number; seen: boolean }

/** Reyda's XAPPY video on Data Licensing (Bill, Dec 2: "put the video here", split with the headline on the left). */
const HERO_VIDEO = { src: "/videos/data-licensing-1.mp4", poster: "/videos/data-licensing-1.jpg" };
const CALC_KEY = "xappx_dl_calc", QUAL_KEY = "xappx_dl_qualify", EST_KEY = "xappx_dl_estimate", INTAKE_KEY = "xappx_dl_intake";
const DEFAULT_CALC: Calc = { industry: "small_business", desk: HOME_LIMITS.desk.default, nonDesk: HOME_LIMITS.nonDesk.default, years: HOME_LIMITS.years.default };
const DEFAULT_QUALIFY: Qualify = { industry: "", desk: "", years: "", rights: "", email: "", done: false, leadId: "" };
const REF_KEY = "xappx_dl_ref";
const REF_RE = /^[a-z0-9_-]{1,40}$/i;

/**
 * Referral partners (Bill, Dec 2): each partner shares the page as
 * /data-licensing?ref=<code>. The code is kept for 90 days in this browser and
 * travels with the lead and the intake, so every record shows who sent it.
 */
function referralCode(): string {
  try {
    const q = new URLSearchParams(window.location.search).get("ref")?.trim() ?? "";
    if (REF_RE.test(q)) {
      localStorage.setItem(REF_KEY, JSON.stringify({ code: q.toLowerCase(), until: Date.now() + 90 * 86400000 }));
      return q.toLowerCase();
    }
    const saved = JSON.parse(localStorage.getItem(REF_KEY) ?? "null") as { code?: string; until?: number } | null;
    if (saved?.code && (saved.until ?? 0) > Date.now() && REF_RE.test(saved.code)) return saved.code;
  } catch { /* ignore */ }
  return "";
}

function loadSession<T>(key: string, fallback: T): T {
  try { const s = sessionStorage.getItem(key); return s ? { ...fallback, ...JSON.parse(s) } : fallback; } catch { return fallback; }
}
function saveSession(key: string, v: unknown) { try { sessionStorage.setItem(key, JSON.stringify(v)); } catch { /* ignore */ } }
function viewFromHash(h: string): View | "calc" {
  const x = h.replace(/^#/, "");
  if (x === "qualify" || x === "estimate" || x === "intake") return x;
  if (x === "calc") return "calc";
  return "landing";
}
const homeOf = (q: QualifyIndustry): HomeIndustry => QUALIFY_INDUSTRIES.find((x) => x.id === q)?.home ?? "other";
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));

export function DataLicensingPage({ preview = false }: { preview?: boolean }) {
  const [calc, setCalc] = useState<Calc>(() => loadSession(CALC_KEY, DEFAULT_CALC));
  const [qualify, setQualify] = useState<Qualify>(() => loadSession(QUAL_KEY, DEFAULT_QUALIFY));
  const [est, setEst] = useState<Est | null>(() => loadSession(EST_KEY, null as Est | null));
  const [intake, setIntake] = useState<IntakeModel>(() => loadSession(INTAKE_KEY, emptyIntake()));
  const [intakeStep, setIntakeStep] = useState<1 | 2 | 3>(1);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [submissionId] = useState(uid);
  const [sending, setSending] = useState(false);
  const [qualifying, setQualifying] = useState(false);
  const [qualifyError, setQualifyError] = useState<string | null>(null);
  const [ref] = useState(referralCode);
  const [sendError, setSendError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ recordId: string } | null>(null);
  const [view, setView] = useState<View>(() => "landing");
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => saveSession(CALC_KEY, calc), [calc]);
  useEffect(() => saveSession(QUAL_KEY, qualify), [qualify]);
  useEffect(() => { if (est) saveSession(EST_KEY, est); }, [est]);
  // Draft: "You can save progress in your browser" (this tab, until it closes).
  useEffect(() => {
    const t = window.setTimeout(() => { saveSession(INTAKE_KEY, intake); setSavedAt(new Date()); }, 600);
    return () => window.clearTimeout(t);
  }, [intake]);
  const saveNow = () => { saveSession(INTAKE_KEY, intake); setSavedAt(new Date()); };

  // Prerequisites: estimate needs a completed qualifier; intake needs a seen estimate.
  const allowed = useCallback((v: View | "calc"): View => {
    if (v === "calc") return "landing";
    if (v === "estimate" && !qualify.done) return "qualify";
    if (v === "intake" && !(qualify.done && est?.seen)) return qualify.done ? "estimate" : "qualify";
    return v;
  }, [qualify.done, est?.seen]);

  useEffect(() => {
    const apply = () => {
      const wanted = viewFromHash(window.location.hash);
      const ok = allowed(wanted);
      if (ok !== wanted && wanted !== "calc") window.history.replaceState(null, "", window.location.pathname + VIEW_HASH[ok]);
      setView(ok);
      if (wanted === "calc") window.setTimeout(() => document.getElementById("calc")?.scrollIntoView({ block: "start" }), 30);
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, [allowed]);

  // Title and, for the preview, noindex. Fonts and colours are the site's own (XAPPX dark brand).
  useEffect(() => {
    document.title = `Your business data could be worth $100K–$5M — ${BRAND}`;
    if (!preview) return undefined;
    const m = document.createElement("meta"); m.name = "robots"; m.content = "noindex, nofollow"; document.head.appendChild(m);
    return () => { m.remove(); };
  }, [preview]);

  useEffect(() => {
    if (view === "landing") return;
    window.scrollTo({ top: 0 });
    headingRef.current?.focus();
  }, [view]);

  const go = (v: View) => { window.location.hash = VIEW_HASH[v] || "#"; if (v === "landing") window.history.replaceState(null, "", window.location.pathname); setView(allowed(v)); };

  // The qualifier is a lead: the email is stored server-side before the estimate shows (Bill, Dec 2).
  async function finishQualify() {
    setQualifying(true); setQualifyError(null);
    let leadId = qualify.leadId;
    try {
      const ctrl = new AbortController();
      const t = window.setTimeout(() => ctrl.abort(), 20000);
      const r = await fetch("/.netlify/functions/data-licensing-lead", {
        method: "POST", headers: { "content-type": "application/json" }, signal: ctrl.signal,
        body: JSON.stringify({ email: qualify.email.trim(), industry: qualify.industry, desk: qualify.desk.trim(), years: qualify.years.trim(), rights: qualify.rights, ref, clientId: submissionId }),
      });
      window.clearTimeout(t);
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; leadId?: string; retry?: boolean };
      if (!(r.ok && j.ok && j.leadId)) {
        setQualifyError(j.retry === false ? "Please check your answers and try again." : "We couldn't save your details just now. Nothing was lost; please try again in a moment.");
        setQualifying(false);
        return;
      }
      leadId = j.leadId;
    } catch {
      setQualifyError(`We couldn't reach ${BRAND} just now. Nothing was lost; please try again in a moment.`);
      setQualifying(false);
      return;
    }
    setQualifying(false);
    const next = { ...qualify, done: true, leadId };
    setQualify(next);
    saveSession(QUAL_KEY, next);
    // Industry, desk count and years carry forward; non-desk starts at 0 (as on the reference).
    setEst({
      industry: qualify.industry || "other",
      desk: clampInt(Number(qualify.desk), RESULT_LIMITS.desk.min, RESULT_LIMITS.desk.typedMax),
      nonDesk: 0,
      years: clampInt(Number(qualify.years), RESULT_LIMITS.years.min, RESULT_LIMITS.years.typedMax),
      seen: true,
    });
    // The qualifier email pre-fills the intake contact.
    setIntake((prev) => (prev.contactEmail.trim() ? prev : { ...prev, contactEmail: qualify.email.trim() }));
    window.location.hash = "#estimate";
  }

  async function submitIntake() {
    const errors = validateSubmit(intake);
    if (Object.keys(errors).length) return errors;
    setSending(true); setSendError(null);
    try {
      const payload = toPayload(intake, submissionId, {
        estimateIndustry: est?.industry ?? "", estimateDesk: est?.desk ?? 0, estimateNonDesk: est?.nonDesk ?? 0, estimateYears: est?.years ?? 0,
        rightsAnswer: qualify.rights, noticeVersion: NOTICE_VERSION, leadId: qualify.leadId, referralCode: ref,
      });
      const ctrl = new AbortController();
      const t = window.setTimeout(() => ctrl.abort(), 20000);
      const r = await fetch("/.netlify/functions/data-licensing", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload), signal: ctrl.signal });
      window.clearTimeout(t);
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; recordId?: string; error?: string; retry?: boolean };
      if (r.ok && j.ok && j.recordId) {
        setReceipt({ recordId: j.recordId });
        try { sessionStorage.removeItem(INTAKE_KEY); } catch { /* ignore */ }
      } else setSendError(j.retry === false ? "We couldn't accept this intake. Please check the highlighted fields." : "We couldn't save your intake just now. Nothing was lost; please try again in a moment.");
    } catch {
      setSendError(`We couldn't reach ${BRAND} just now. Nothing was lost; please try again in a moment.`);
    } finally {
      setSending(false);
    }
    return {};
  }

  const homeRange = useMemo(() => estimate(calc), [calc]);

  return (
    <div className="dl-light">
      {preview && (
        <div className="dl-preview" role="status">
          Private preview for {BRAND} review.
        </div>
      )}
      <header className="dl-top">
        <div className="dl-wrap dl-top__in">
          <a href="/" className="dl-top__brand" aria-label={`${BRAND} home`}><Logo height={36} /><span>Data Licensing</span></a>
          {/* Bill (Dec 2): this button goes to the estimator card, not the qualifier. */}
          <a className="dl-btn dl-btn--primary dl-btn--sm" href="#calc">{HERO.headerCta}</a>
        </div>
      </header>
      <main>
        {view === "landing" && <Landing calc={calc} setCalc={setCalc} range={homeRange} onStart={() => go("qualify")} />}
        {view === "qualify" && <QualifyView q={qualify} setQ={setQualify} onBack={() => go("landing")} onNext={finishQualify} headingRef={headingRef} busy={qualifying} serverError={qualifyError} />}
        {view === "estimate" && est && (
          <EstimateView est={est} setEst={(e) => setEst({ ...e, seen: true })} onBack={() => go("qualify")} onNext={() => go("intake")} headingRef={headingRef} />
        )}
        {view === "intake" && (
          <IntakeForm
            intake={intake} setIntake={setIntake} step={intakeStep} setStep={setIntakeStep}
            onSubmit={submitIntake} sending={sending} sendError={sendError} receipt={receipt}
            onBack={() => go("estimate")} headingRef={headingRef} savedAt={savedAt} onSave={saveNow}
          />
        )}
      </main>
      <footer className="dl-foot">
        <div className="dl-wrap">
          <p className="dl-foot__line">© {new Date().getFullYear()} {BRAND} · <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> · <a href="/privacy.html">Privacy</a> · <a href="/terms.html">Terms</a></p>
          <p className="dl-foot__note">{FOOTER_NOTE}</p>
        </div>
      </footer>
    </div>
  );
}

/* ---------------- Landing ---------------- */

function Landing({ calc, setCalc, range, onStart }: { calc: Calc; setCalc: (c: Calc) => void; range: ReturnType<typeof estimate>; onStart: () => void }) {
  const [open, setOpen] = useState(0);
  return (
    <>
      <section className="dl-hero">
        <div className="dl-wrap dl-hero__in">
          <div className="dl-hero__copy">
            <span className="dl-pill"><Icon name="bulb" size={16} />{HERO.pill}</span>
            <h1 className="dl-h1">{HERO.title}</h1>
            <p className="dl-hero__body">{HERO.body}</p>
            <ol className="dl-points">
              {HERO.points.map((p, i) => (
                <li key={p.b}><span className="dl-points__n">{i + 1}</span><p><b>{p.b}</b> {p.t}</p></li>
              ))}
            </ol>
            <a className="dl-jump" href="#calc">{HERO.jump}</a>
            <p className="dl-trust"><b>{HERO.who}</b> <a href="/">{HERO.whoLink} →</a></p>
            <p className="dl-trust">{HERO.trust}</p>
          </div>
          <div className="dl-hero__video">
            <video
              className="dl-video" src={HERO_VIDEO.src} poster={HERO_VIDEO.poster}
              controls playsInline preload="metadata"
              aria-label="XAPPY explains Data Licensing"
            />
          </div>
        </div>
      </section>

      <section className="dl-calc" id="calc">
        <div className="dl-wrap dl-calc__in">
          <div className="dl-calc__copy">
            <h2 className="dl-h2">{ESTIMATOR.title}</h2>
            <p className="dl-sub">{ESTIMATOR.body}</p>
            <ul className="dl-badges">{ESTIMATOR.badges.map((b) => <li key={b}><Icon name="check" size={14} /> {b}</li>)}</ul>
            <ExampleLine />
          </div>
          <div className="dl-card dl-estimator" aria-label="Free estimate">
            <span className="dl-kicker">{ESTIMATOR.kicker}</span>
            <h3 className="dl-h3">{ESTIMATOR.cardTitle}</h3>
            <div className="dl-field">
              <span className="dl-field__label">{ESTIMATOR.industry}</span>
              <Radios name="home-industry" value={calc.industry} onChange={(v) => setCalc({ ...calc, industry: v as HomeIndustry })} options={HOME_INDUSTRIES} />
            </div>
            <NumberSlider id="home-desk" label={ESTIMATOR.desk} value={calc.desk} min={HOME_LIMITS.desk.min} max={HOME_LIMITS.desk.max} onChange={(v) => setCalc({ ...calc, desk: v })} />
            <NumberSlider id="home-nondesk" label={ESTIMATOR.nonDesk} value={calc.nonDesk} min={HOME_LIMITS.nonDesk.min} max={HOME_LIMITS.nonDesk.max} onChange={(v) => setCalc({ ...calc, nonDesk: v })} />
            <NumberSlider id="home-years" label={ESTIMATOR.years} value={calc.years} min={HOME_LIMITS.years.min} max={HOME_LIMITS.years.max} onChange={(v) => setCalc({ ...calc, years: v })} />
            <RangeResult range={range} label={ESTIMATOR.rangeLabel} note={ESTIMATOR.rangeNote} />
            <button type="button" className="dl-btn dl-btn--primary dl-btn--block" onClick={onStart}>{ESTIMATOR.cta}</button>
            <p className="dl-fine">{ESTIMATOR.ctaNote}</p>
          </div>
        </div>
      </section>

      <section className="dl-section">
        <div className="dl-wrap">
          <h2 className="dl-h2 dl-center">{HOW.title}</h2>
          <p className="dl-sub dl-center">{HOW.sub}</p>
          <div className="dl-grid3">
            {HOW.steps.map((s) => (
              <div className="dl-card dl-step-card" key={s.title}><span className="dl-stepicon"><Icon name={s.icon} size={26} /></span><h3 className="dl-h3">{s.title}</h3><p>{s.body}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="dl-section dl-section--alt">
        <div className="dl-wrap">
          <h2 className="dl-h2 dl-center">{DATA.title}</h2>
          <p className="dl-sub dl-center">{DATA.sub}</p>
          <div className="dl-tiles">{DATA.tiles.map(([icon, label]) => <div className="dl-tile" key={label}><Icon name={icon} size={26} />{label}</div>)}</div>
        </div>
      </section>

      <section className="dl-section">
        <div className="dl-wrap dl-narrow">
          <h2 className="dl-h2 dl-center">Questions, answered</h2>
          <div className="dl-acc">
            {FAQ.map((f, i) => (
              <div className={"dl-acc__item" + (open === i ? " is-open" : "")} key={f.q}>
                <button type="button" className="dl-acc__q" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
                  <span>{f.q}</span><span className="dl-acc__chev" aria-hidden="true">+</span>
                </button>
                {open === i && <p className="dl-acc__a">{f.a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="dl-section dl-close">
        <div className="dl-wrap dl-center">
          <h2 className="dl-h2">{CLOSE.title}</h2>
          <p className="dl-sub">{CLOSE.sub}</p>
          <button type="button" className="dl-btn dl-btn--primary dl-btn--lg" onClick={onStart}>{CLOSE.cta}</button>
        </div>
      </section>
    </>
  );
}

/** Item 5 of the fresh-eyes pass: one concrete example, computed from the live rules. */
function ExampleLine() {
  const r = estimate({ industry: EXAMPLE.industry, desk: EXAMPLE.desk, nonDesk: EXAMPLE.nonDesk, years: EXAMPLE.years });
  if (!r) return null;
  return <p className="dl-example">Example: {EXAMPLE.label} typically lands near <b>{formatUsd(r.low)} – {formatUsd(r.high)}</b>.</p>;
}

function RangeResult({ range, label, note }: { range: ReturnType<typeof estimate>; label: string; note: string }) {
  const pending = !RULES || !range;
  return (
    <div className={"dl-result" + (pending ? " dl-result--pending" : "")} aria-live="polite">
      <span className="dl-result__label">{label}</span>
      <span className="dl-result__val">{pending ? "Pending approval" : `${formatUsd(range.low)} – ${formatUsd(range.high)}`}</span>
      <span className="dl-result__note">{pending ? "The estimate rules are being finalized; your answers are kept for this visit." : note}</span>
    </div>
  );
}

/* ---------------- Qualify ---------------- */

function QualifyView({ q, setQ, onBack, onNext, headingRef, busy, serverError }: { q: Qualify; setQ: (q: Qualify) => void; onBack: () => void; onNext: () => void; headingRef: React.RefObject<HTMLHeadingElement>; busy: boolean; serverError: string | null }) {
  const [tried, setTried] = useState(false);
  const errors: Record<string, string> = {};
  if (!q.industry) errors.industry = "Choose your primary industry.";
  const desk = Number(q.desk), years = Number(q.years);
  if (!/^\d+$/.test(q.desk.trim())) errors.desk = "Enter a whole number.";
  else if (desk > QUALIFY_LIMITS.desk.max) errors.desk = `Up to ${QUALIFY_LIMITS.desk.max.toLocaleString()}.`;
  if (!/^\d+$/.test(q.years.trim())) errors.years = "Enter a whole number.";
  else if (years > QUALIFY_LIMITS.years.max) errors.years = `Up to ${QUALIFY_LIMITS.years.max}.`;
  if (!q.rights) errors.rights = "Choose the option that fits best.";
  if (!isEmail(q.email)) errors.email = "Enter a valid email address.";
  const ok = Object.keys(errors).length === 0;
  const show = (k: string) => (tried ? errors[k] : undefined);

  return (
    <section className="dl-section">
      <div className="dl-wrap dl-narrow">
        <button type="button" className="dl-back" onClick={onBack}>← Back</button>
        <h1 ref={headingRef} tabIndex={-1} className="dl-h1 dl-h1--sm">{QUALIFY.title}</h1>
        <p className="dl-sub">{QUALIFY.sub}</p>
        <form className="dl-card dl-form" onSubmit={(e) => { e.preventDefault(); setTried(true); if (ok && !busy) onNext(); }} noValidate>
          <Q label={QUALIFY.q1} error={show("industry")}>
            <Radios name="q-industry" value={q.industry} onChange={(v) => setQ({ ...q, industry: v as QualifyIndustry })} options={QUALIFY_INDUSTRIES} />
          </Q>
          <Q label={QUALIFY.q2} hint={QUALIFY.q2Note}>
            <input className="dl-input dl-input--fixed" value={QUALIFY.q2Value} readOnly aria-label="Country (fixed)" />
          </Q>
          <Q label={QUALIFY.q3} hint={QUALIFY.q3Note} error={show("desk")} id="q-desk">
            <Text id="q-desk" value={q.desk} onChange={(v) => setQ({ ...q, desk: v })} inputMode="numeric" placeholder="e.g. 30" maxLength={7} />
          </Q>
          <Q label={QUALIFY.q4} error={show("years")} id="q-years">
            <Text id="q-years" value={q.years} onChange={(v) => setQ({ ...q, years: v })} inputMode="numeric" placeholder="e.g. 5" maxLength={3} />
          </Q>
          <Q label={QUALIFY.q5} error={show("rights")}>
            <Radios name="q-rights" value={q.rights} onChange={(v) => setQ({ ...q, rights: v as Qualify["rights"] })} options={QUALIFY.rights} />
          </Q>
          <Q label={QUALIFY.q6} hint={QUALIFY.q6Note} error={show("email")} id="q-email">
            <Text id="q-email" type="email" value={q.email} onChange={(v) => setQ({ ...q, email: v })} autoComplete="email" inputMode="email" placeholder="you@company.com" />
          </Q>
          {serverError && <p className="dl-field__err" role="alert">{serverError}</p>}
          <button type="submit" className="dl-btn dl-btn--primary dl-btn--block" disabled={busy}>{busy ? "Saving…" : QUALIFY.cta}</button>
        </form>
      </div>
    </section>
  );
}

function Q({ label, hint, error, id, children }: { label: string; hint?: string; error?: string; id?: string; children: React.ReactNode }) {
  return (
    <div className={"dl-q" + (error ? " dl-field--err" : "")}>
      <label htmlFor={id} className="dl-q__label">{label}</label>
      {hint && <p className="dl-q__hint">{hint}</p>}
      {children}
      {error && <span className="dl-field__err" role="alert">{error}</span>}
    </div>
  );
}

/* ---------------- Estimate ---------------- */

function EstimateView({ est, setEst, onBack, onNext, headingRef }: { est: Est; setEst: (e: Est) => void; onBack: () => void; onNext: () => void; headingRef: React.RefObject<HTMLHeadingElement> }) {
  const range = useMemo(() => estimate({ industry: homeOf(est.industry), desk: est.desk, nonDesk: est.nonDesk, years: est.years }), [est]);
  return (
    <section className="dl-section">
      <div className="dl-wrap dl-narrow">
        <button type="button" className="dl-back" onClick={onBack}>← Back</button>
        <div className="dl-banner" role="status"><Icon name="check" size={18} /> {ESTIMATE.banner}</div>
        <h1 ref={headingRef} tabIndex={-1} className="dl-h1 dl-h1--sm">{ESTIMATE.title}</h1>
        <p className="dl-sub">{ESTIMATE.sub}</p>
        <div className="dl-card dl-form">
          <div className="dl-field">
            <span className="dl-field__label">{ESTIMATE.industry}</span>
            <Radios name="est-industry" value={est.industry} onChange={(v) => setEst({ ...est, industry: v as QualifyIndustry })} options={QUALIFY_INDUSTRIES} />
          </div>
          <NumberSlider id="est-desk" label={ESTIMATE.desk} value={est.desk} min={RESULT_LIMITS.desk.min} max={RESULT_LIMITS.desk.max} typedMax={RESULT_LIMITS.desk.typedMax} onChange={(v) => setEst({ ...est, desk: v })} />
          <NumberSlider id="est-nondesk" label={ESTIMATE.nonDesk} value={est.nonDesk} min={RESULT_LIMITS.nonDesk.min} max={RESULT_LIMITS.nonDesk.max} typedMax={RESULT_LIMITS.nonDesk.typedMax} onChange={(v) => setEst({ ...est, nonDesk: v })} />
          <NumberSlider id="est-years" label={ESTIMATE.years} value={est.years} min={RESULT_LIMITS.years.min} max={RESULT_LIMITS.years.max} typedMax={RESULT_LIMITS.years.typedMax} onChange={(v) => setEst({ ...est, years: v })} />
          <RangeResult range={range} label={ESTIMATE.rangeLabel} note={ESTIMATE.rangeNote} />
          <div className="dl-drivers">
            <h3 className="dl-h3">{ESTIMATE.driversTitle}</h3>
            <ul>{ESTIMATE.drivers.map(([b, t]) => <li key={b}><b>{b}</b> {t}</li>)}</ul>
          </div>
          <NeverBox />
          <button type="button" className="dl-btn dl-btn--primary dl-btn--block" onClick={onNext}>{ESTIMATE.cta}</button>
          <p className="dl-fine">{ESTIMATE.ctaNote}</p>
          <p className="dl-fine">{ESTIMATE.talk} <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></p>
        </div>
      </div>
    </section>
  );
}
