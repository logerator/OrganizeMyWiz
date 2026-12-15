import { useState } from 'react';
import { newId } from '../logic';
import { useStore } from '../store';
import type { CardKind, InfoCard } from '../types';
import { CheckIcon, Modal, PageHead, useField } from '../ui';

const KIND_LABEL: Record<CardKind, string> = { checklist: 'Checklist', counter: 'Counter', note: 'Note' };

export function checklistProgress(c: InfoCard) {
  const done = c.steps.filter((s) => s.done).length;
  return { done, total: c.steps.length };
}

/** Edit a checklist's steps or a counter's items as lines of text. */
function ItemsForm({ card, onClose }: { card: InfoCard; onClose: () => void }) {
  const { put } = useStore();
  const isList = card.kind === 'checklist';
  const [text, setText] = useState(isList ? card.steps.map((s) => s.text).join('\n') : card.counts.map((c) => c.name).join('\n'));
  const lines = () => text.split('\n').map((t) => t.trim()).filter(Boolean);
  const save = () => {
    if (isList) {
      const old = new Map(card.steps.map((s) => [s.text, s]));
      put('cards', { ...card, steps: lines().map((t) => old.get(t) ?? { id: newId(), text: t, done: false }) });
    } else {
      const old = new Map(card.counts.map((c) => [c.name, c]));
      put('cards', { ...card, counts: lines().map((t) => old.get(t) ?? { id: newId(), name: t, qty: 0 }) });
    }
  };
  return (
    <Modal title={isList ? 'Edit steps' : 'Edit items'} onClose={onClose} onSubmit={save}>
      <label className="field">{isList ? 'Steps' : 'Things to count'}, one per line
        <textarea value={text} onChange={(e) => setText(e.target.value)} style={{ minHeight: 220 }} autoFocus />
      </label>
    </Modal>
  );
}

function Card({ card }: { card: InfoCard }) {
  const { put, remove } = useStore();
  const [editing, setEditing] = useState(false);
  const title = useField(card.title, (v) => put('cards', { ...card, title: v.trim() || KIND_LABEL[card.kind] }));
  const note = useField(card.text, (v) => put('cards', { ...card, text: v }));
  const p = checklistProgress(card);
  const del = () => window.confirm(`Delete "${card.title}"?`) && remove('cards', card.id);
  return (
    <section className="card info-card">
      <input className="card-name" aria-label="Card title" {...title} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      <div className="kind">{KIND_LABEL[card.kind]}{card.kind === 'checklist' && ` · ${p.done} of ${p.total}`}</div>

      {card.kind === 'checklist' && (
        <>
          <div className="bar"><div style={{ width: `${p.total ? (p.done / p.total) * 100 : 0}%` }} /></div>
          <div>
            {card.steps.map((s, i) => (
              <button key={s.id} className={`check-row ${s.done ? 'done' : ''}`} aria-pressed={s.done}
                onClick={() => put('cards', { ...card, steps: card.steps.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)) })}>
                <span className="box">{s.done && <CheckIcon />}</span>
                <span className="label">{i + 1}. {s.text}</span>
              </button>
            ))}
            {card.steps.length === 0 && <p className="empty">No steps yet.</p>}
          </div>
        </>
      )}

      {card.kind === 'counter' && (
        <div>
          {card.counts.map((c) => (
            <div key={c.id} className="row count-row">
              <span className="grow strong">{c.name}</span>
              <button className="btn icon" aria-label={`One fewer ${c.name}`} onClick={() => put('cards', { ...card, counts: card.counts.map((x) => (x.id === c.id ? { ...x, qty: Math.max(0, x.qty - 1) } : x)) })}>−</button>
              <span className="qty">×{c.qty}</span>
              <button className="btn icon" aria-label={`One more ${c.name}`} onClick={() => put('cards', { ...card, counts: card.counts.map((x) => (x.id === c.id ? { ...x, qty: x.qty + 1 } : x)) })}>+</button>
            </div>
          ))}
          {card.counts.length === 0 && <p className="empty">Nothing to count yet.</p>}
        </div>
      )}

      {card.kind === 'note' && <textarea className="note" aria-label="Note" placeholder="Write anything here" {...note} />}

      <div className="link-row">
        {card.kind === 'checklist' && <button className="link-btn" onClick={() => put('cards', { ...card, steps: card.steps.map((s) => ({ ...s, done: false })) })}>Start over</button>}
        {card.kind !== 'note' && <button className="link-btn" onClick={() => setEditing(true)}>{card.kind === 'checklist' ? 'Edit steps' : 'Edit items'}</button>}
        <button className="link-btn danger" onClick={del}>Delete card</button>
      </div>
      {editing && <ItemsForm card={card} onClose={() => setEditing(false)} />}
    </section>
  );
}

export function InfoPage() {
  const { data, put } = useStore();
  const [menu, setMenu] = useState(false);
  const cards = [...data.cards].sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
  const add = (kind: CardKind) => {
    const order = cards.length ? Math.max(...cards.map((c) => c.order)) + 1 : 0;
    put('cards', {
      id: newId(), kind, order, title: `New ${KIND_LABEL[kind].toLowerCase()}`, text: '',
      steps: kind === 'checklist' ? [{ id: newId(), text: 'First step', done: false }] : [],
      counts: kind === 'counter' ? [{ id: newId(), name: 'Something to count', qty: 0 }] : [],
    });
    setMenu(false);
  };
  return (
    <>
      <PageHead title="Info" intro="Checklists, notes and counters: everything that isn't a daily job.">
        <button className="btn primary" onClick={() => setMenu(!menu)} aria-expanded={menu}>{menu ? 'Cancel' : 'Add Card'}</button>
        {menu && (['checklist', 'note', 'counter'] as const).map((k) => <button key={k} className="btn" onClick={() => add(k)}>+ {KIND_LABEL[k]}</button>)}
      </PageHead>
      {cards.length === 0 && <p className="empty center">No cards yet.</p>}
      <div className="grid wide" style={{ alignItems: 'start' }}>
        {cards.map((c) => <Card key={c.id} card={c} />)}
      </div>
    </>
  );
}
