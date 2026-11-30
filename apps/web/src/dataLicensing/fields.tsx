import { useEffect, useState, type ReactNode } from "react";

/** Small form primitives shared by the qualifier, estimator and intake. */

export function Field({ label, error, hint, children, id, optional }: { label: ReactNode; error?: string; hint?: string; children: ReactNode; id?: string; optional?: boolean }) {
  return (
    <div className={"dl-field" + (error ? " dl-field--err" : "")}>
      <label htmlFor={id} className="dl-field__label">{label}{optional && <span className="dl-field__opt">optional</span>}</label>
      {children}
      {hint && !error && <span className="dl-field__hint">{hint}</span>}
      {error && <span className="dl-field__err" role="alert">{error}</span>}
    </div>
  );
}

export function Text({ id, value, onChange, type = "text", placeholder, autoComplete, inputMode, maxLength = 200 }: {
  id: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; autoComplete?: string; inputMode?: "numeric" | "text" | "email" | "tel" | "url" | "decimal"; maxLength?: number;
}) {
  return <input id={id} className="dl-input" type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete={autoComplete} inputMode={inputMode} maxLength={maxLength} />;
}

export function Area({ id, value, onChange, rows = 3, placeholder, maxLength = 4000 }: { id: string; value: string; onChange: (v: string) => void; rows?: number; placeholder?: string; maxLength?: number }) {
  return <textarea id={id} className="dl-input" value={value} onChange={(e) => onChange(e.target.value)} rows={rows} placeholder={placeholder} maxLength={maxLength} />;
}

/** `placeholder` adds an empty first option; pass null when the option list already starts with its default ("Not sure yet"). */
export function Select({ id, value, onChange, options, placeholder = null }: { id: string; value: string; onChange: (v: string) => void; options: string[]; placeholder?: string | null }) {
  return (
    <select id={id} className="dl-input" value={value} onChange={(e) => onChange(e.target.value)}>
      {placeholder !== null && <option value="">{placeholder}</option>}
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

export function Radios({ name, value, onChange, options }: { name: string; value: string; onChange: (v: string) => void; options: { id: string; label: string }[] }) {
  return (
    <div className="dl-radios" role="radiogroup">
      {options.map((o) => (
        <label key={o.id} className={"dl-radio" + (value === o.id ? " is-on" : "")}>
          <input type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} />
          <span>{o.label}</span>
        </label>
      ))}
    </div>
  );
}

/**
 * A number field and a range slider bound to one integer value. The slider
 * covers `min..max`; the typed number may go up to `typedMax` (the reference
 * lets the slider stop at 500 while the box accepts 100,000). Typing, dragging
 * and keyboard all update the same state. Out-of-range values clamp on blur.
 */
export function NumberSlider({ id, label, value, min, max, typedMax, onChange }: { id: string; label: string; value: number; min: number; max: number; typedMax?: number; onChange: (v: number) => void }) {
  const cap = typedMax ?? max;
  const [draft, setDraft] = useDraft(String(value));
  const commit = (raw: string) => {
    const n = Number(raw);
    const next = Number.isFinite(n) && raw !== "" ? Math.min(cap, Math.max(min, Math.round(n))) : value;
    setDraft(String(next));
    onChange(next);
  };
  return (
    <div className="dl-slider">
      <div className="dl-slider__head">
        <label htmlFor={id}>{label}</label>
        <input
          id={id} className="dl-slider__num" type="number" inputMode="numeric" min={min} max={cap} step={1}
          value={draft}
          onChange={(e) => { setDraft(e.target.value); const n = Number(e.target.value); if (e.target.value !== "" && Number.isFinite(n) && n >= min && n <= cap && Number.isInteger(n)) onChange(n); }}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") commit((e.target as HTMLInputElement).value); }}
        />
      </div>
      <input
        className="dl-slider__range" type="range" min={min} max={max} step={1} value={Math.min(value, max)}
        aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value}
        onChange={(e) => { const n = Number(e.target.value); setDraft(String(n)); onChange(n); }}
      />
    </div>
  );
}

/** Local text draft that follows the committed value when it changes elsewhere. */
function useDraft(initial: string): [string, (v: string) => void] {
  const [draft, setDraft] = useState(initial);
  useEffect(() => { setDraft(initial); }, [initial]);
  return [draft, setDraft];
}
