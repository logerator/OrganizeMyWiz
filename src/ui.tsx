import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { SCHOOL_COLORS, type Wizard } from './types';

export const wizardColor = (w: Wizard | undefined) => (w ? SCHOOL_COLORS[w.school] : '#A89A80');

export function Dot({ color, size }: { color: string; size?: number }) {
  return <span className="dot" style={{ background: color, ...(size ? { width: size, height: size } : {}) }} aria-hidden="true" />;
}

export function Owner({ wizard }: { wizard: Wizard | undefined }) {
  return (
    <span className="owner">
      <Dot color={wizardColor(wizard)} />
      {wizard?.name ?? 'No wizard'}
    </span>
  );
}

export function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12 5 5 9-10" />
    </svg>
  );
}

export function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6B4E2A" strokeWidth="2.4" aria-hidden="true">
      <circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" />
    </svg>
  );
}

export const NAV_ICONS = {
  today: 'M4 5h13v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM17 9h3v10a2 2 0 0 1-2 2M7 9h7M7 13h7M7 17h4',
  wizards: 'M12 2l-6 15h12zM3 18h18v3H3zM10 10h.01M14 7h.01',
  pets: 'M12 13c-3 0-5 3-5 5 0 1.5 1.5 2 5 2s5-.5 5-2c0-2-2-5-5-5zM8.5 5.5a1.5 2 0 1 1 0 .1M15.5 5.5a1.5 2 0 1 1 0 .1M4.5 10a1.5 2 0 1 1 0 .1M19.5 10a1.5 2 0 1 1 0 .1',
  hatches: 'M12 3c-3.5 0-6 5.5-6 10a6 6 0 0 0 12 0c0-4.5-2.5-10-6-10zM9 12l1.5 1.5L12 12l1.5 1.5L15 12',
  dailies: 'M6 3h12v18H6zM9 12l2 2 4-4',
  gardening: 'M12 21v-9M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 10c0-3 2.5-5 6-5 0 3.5-2.5 5-6 5z',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M12 8h.01M11 12h1v5h1',
  settings: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
} as const;

export function NavIcon({ d }: { d: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export function Ornament() {
  return (
    <svg className="ornament" aria-hidden="true" viewBox="0 0 220 16">
      <path d="M4 8h86M130 8h86" stroke="#C9A66B" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M110 1l3 7-3 7-3-7z" fill="#B8862E" />
      <circle cx="96" cy="8" r="2" fill="#C9A66B" /><circle cx="124" cy="8" r="2" fill="#C9A66B" />
    </svg>
  );
}

/** A centred page title with a small ornament, an optional line of text, and buttons under it. */
export function PageHead({ title, intro, children }: { title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <div className="page-head">
      <h1>{title}</h1>
      <Ornament />
      {intro && <p>{intro}</p>}
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}

export function SectionPill({ children }: { children: ReactNode }) {
  return <h2 className="section-pill">{children}</h2>;
}

// Stars placed the same way on every load.
const rnd = (i: number, n: number) => { const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
const STARS = Array.from({ length: 80 }, (_, i) => ({
  left: `${(rnd(i, 1) * 98).toFixed(1)}%`, top: `${(rnd(i, 2) * 96).toFixed(1)}%`,
  size: `${(5 + rnd(i, 3) * 10).toFixed(1)}px`, delay: `-${(rnd(i, 4) * 3.4).toFixed(2)}s`,
}));

/** The night sky behind every page: stars, a crescent moon and soft clouds. Fixed, so it fills the screen at any length. */
export function Sky() {
  return (
    <div className="sky" aria-hidden="true">
      {STARS.map((s, i) => (
        <svg key={i} className="star" viewBox="0 0 24 24" style={{ left: s.left, top: s.top, width: s.size, height: s.size, animationDelay: s.delay }}>
          <path d="M12 1l2.6 8.1H23l-6.8 5 2.6 8.1L12 17.2l-6.8 5 2.6-8.1L1 9.1h8.4z" fill="#FFF4C8" />
        </svg>
      ))}
      <svg className="moon" viewBox="0 0 100 100">
        <defs><mask id="moon-cut"><rect width="100" height="100" fill="#fff" /><circle cx="66" cy="38" r="36" fill="#000" /></mask></defs>
        <circle cx="50" cy="50" r="40" fill="#FFF1C1" mask="url(#moon-cut)" />
        <circle cx="30" cy="62" r="4" fill="#F1DC9A" mask="url(#moon-cut)" />
        <circle cx="22" cy="46" r="2.5" fill="#F1DC9A" mask="url(#moon-cut)" />
      </svg>
      <svg className="clouds" viewBox="0 0 1200 200" preserveAspectRatio="none">
        <ellipse cx="120" cy="190" rx="260" ry="70" fill="rgba(206,160,230,.30)" />
        <ellipse cx="420" cy="205" rx="240" ry="60" fill="rgba(255,182,214,.22)" />
        <ellipse cx="760" cy="195" rx="300" ry="75" fill="rgba(206,160,230,.26)" />
        <ellipse cx="1080" cy="200" rx="250" ry="70" fill="rgba(255,182,214,.24)" />
        <ellipse cx="600" cy="215" rx="420" ry="55" fill="rgba(170,190,255,.22)" />
      </svg>
    </div>
  );
}

/** The four gold corner flourishes on the parchment page. */
export function Corners() {
  const path = (
    <>
      <path d="M4 36V16C4 9 9 4 16 4h20" /><path d="M10 36V20c0-6 4-10 10-10h16" />
      <circle cx="4" cy="4" r="2.2" fill="#C9A66B" stroke="none" />
    </>
  );
  return (
    <>
      {['tl', 'tr', 'bl', 'br'].map((c) => (
        <svg key={c} className={`corner ${c}`} aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="#C9A66B" strokeWidth="1.6" strokeLinecap="round">{path}</svg>
      ))}
    </>
  );
}

/** Hours and minutes boxes, for "time left" forms. */
export function TimeFields({ hours, minutes, onHours, onMinutes }: {
  hours: string; minutes: string; onHours: (v: string) => void; onMinutes: (v: string) => void;
}) {
  return (
    <div className="time-fields">
      <label><input type="number" inputMode="numeric" min={0} value={hours} onChange={(e) => onHours(e.target.value)} aria-label="Hours" /> h</label>
      <label><input type="number" inputMode="numeric" min={0} max={59} value={minutes} onChange={(e) => onMinutes(e.target.value)} aria-label="Minutes" /> m</label>
    </div>
  );
}

/** A modal form. Closes on Escape or Cancel; `onSubmit` runs on Save. */
export function Modal({ title, onClose, onSubmit, onDelete, children, submitLabel = 'Save', deleteLabel = 'Delete' }: {
  title: string;
  onClose: () => void;
  onSubmit: () => void;
  onDelete?: () => void;
  children: ReactNode;
  submitLabel?: string;
  deleteLabel?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
    onClose();
  };
  return (
    <dialog ref={ref} className="modal" onClose={onClose} aria-labelledby="modal-title">
      <form onSubmit={submit}>
        <h2 id="modal-title">{title}</h2>
        {children}
        <div className="modal-actions">
          {onDelete && (
            <button type="button" className="btn danger left" onClick={() => { onDelete(); onClose(); }}>{deleteLabel}</button>
          )}
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary">{submitLabel}</button>
        </div>
      </form>
    </dialog>
  );
}

export function WizardSelect({ wizards, value, onChange, id }: {
  wizards: Wizard[]; value: string; onChange: (id: string) => void; id?: string;
}) {
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} required>
      {wizards.map((w) => <option key={w.id} value={w.id}>{w.name} ({w.account})</option>)}
    </select>
  );
}

/** A text box that saves when you leave it: spread the result onto an input or textarea. */
export function useField(value: string, save: (v: string) => void) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return {
    value: text,
    onChange: (e: { target: { value: string } }) => setText(e.target.value),
    onBlur: () => { if (text !== value) save(text); },
  };
}
