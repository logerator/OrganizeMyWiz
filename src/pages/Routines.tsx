import { useState } from 'react';
import { newId } from '../logic';
import { useStore } from '../store';
import type { Routine } from '../types';
import { CheckIcon, Modal, PageHead } from '../ui';

function RoutineForm({ routine, onClose }: { routine: Routine; onClose: () => void }) {
  const { put, remove, data } = useStore();
  const isNew = !data.routines.some((r) => r.id === routine.id);
  const [name, setName] = useState(routine.name);
  const [stepsText, setStepsText] = useState(routine.steps.map((s) => s.text).join('\n'));
  const save = () => {
    const old = new Map(routine.steps.map((s) => [s.text, s]));
    const steps = stepsText.split('\n').map((t) => t.trim()).filter(Boolean)
      .map((text) => old.get(text) ?? { id: newId(), text, done: false });
    put('routines', { ...routine, name: name.trim() || 'Routine', steps });
  };
  return (
    <Modal title={isNew ? 'New routine' : 'Edit routine'} onClose={onClose} onSubmit={save} onDelete={isNew ? undefined : () => remove('routines', routine.id)}>
      <label className="field">Name<input value={name} onChange={(e) => setName(e.target.value)} autoFocus required /></label>
      <label className="field">Steps, one per line<textarea value={stepsText} onChange={(e) => setStepsText(e.target.value)} style={{ minHeight: 220 }} /></label>
    </Modal>
  );
}

export function routineProgress(r: Routine) {
  const done = r.steps.filter((s) => s.done).length;
  const next = r.steps.find((s) => !s.done);
  return { done, total: r.steps.length, next: next?.text ?? 'All done' };
}

export function RoutinesPage() {
  const { data, put } = useStore();
  const [editing, setEditing] = useState<Routine | null>(null);
  return (
    <>
      <PageHead title="Routines" intro="Step-by-step checklists you run again and again.">
        <button className="btn primary" onClick={() => setEditing({ id: newId(), name: '', steps: [] })}>New routine</button>
      </PageHead>
      {data.routines.length === 0 && <p className="empty">No routines yet.</p>}
      <div className="grid wide" style={{ alignItems: 'start' }}>
        {data.routines.map((r) => {
          const p = routineProgress(r);
          return (
            <section key={r.id} className="card" style={{ gap: 12 }}>
              <div className="card-head" style={{ alignItems: 'center' }}>
                <h2 style={{ fontSize: 19 }}>{r.name}</h2>
                <span className="meta">{p.done} of {p.total}</span>
              </div>
              <div className="bar"><div style={{ width: `${p.total ? (p.done / p.total) * 100 : 0}%` }} /></div>
              <div>
                {r.steps.map((s, i) => (
                  <button key={s.id} className={`check-row ${s.done ? 'done' : ''}`} aria-pressed={s.done}
                    onClick={() => put('routines', { ...r, steps: r.steps.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)) })}>
                    <span className="box">{s.done && <CheckIcon />}</span>
                    <span className="label">{i + 1}. {s.text}</span>
                  </button>
                ))}
              </div>
              <div className="row">
                <button className="btn small" onClick={() => put('routines', { ...r, steps: r.steps.map((x) => ({ ...x, done: false })) })}>Start over</button>
                <button className="btn small" onClick={() => setEditing(r)}>Edit steps</button>
              </div>
            </section>
          );
        })}
      </div>
      {editing && <RoutineForm routine={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
