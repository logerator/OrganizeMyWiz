import { useEffect, useRef, type FormEvent, type ReactNode } from 'react';
import { SCHOOL_COLORS, type Wizard } from './types';

export const wizardColor = (w: Wizard | undefined) => (w ? SCHOOL_COLORS[w.school] : '#6B7186');

export function Dot({ color }: { color: string }) {
  return <span className="dot" style={{ background: color }} aria-hidden="true" />;
}

export function Owner({ wizard }: { wizard: Wizard | undefined }) {
  return (
    <span className="owner">
      <Dot color={wizardColor(wizard)} />
      {wizard?.name ?? 'No wizard'}
    </span>
  );
}

export function WandIcon({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#4FD1C5" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 20 15 9" /><path d="M17 3v4M15 5h4M20 10v2M19 11h2M10 3v2M9 4h2" />
    </svg>
  );
}

export function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0E1B1A" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12 5 5 9-10" />
    </svg>
  );
}

export function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#A3A8B8" strokeWidth="2" aria-hidden="true">
      <circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" />
    </svg>
  );
}

export function PageHead({ title, intro, children }: { title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <div className="page-head">
      <div className="grow">
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
      </div>
      {children}
    </div>
  );
}

/** A modal form. Closes on Escape or Cancel; `onSubmit` runs on Save. */
export function Modal({ title, onClose, onSubmit, onDelete, children, submitLabel = 'Save' }: {
  title: string;
  onClose: () => void;
  onSubmit: () => void;
  onDelete?: () => void;
  children: ReactNode;
  submitLabel?: string;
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
        <h2 id="modal-title" style={{ fontSize: 20 }}>{title}</h2>
        {children}
        <div className="modal-actions">
          {onDelete && (
            <button type="button" className="btn danger left" onClick={() => { onDelete(); onClose(); }}>Delete</button>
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
