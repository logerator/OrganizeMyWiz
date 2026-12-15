import { useEffect, useState } from 'react';
import { GARDEN_STAGES, checkGarden, formatDuration, gardenStatus, newId } from '../logic';
import { useStore } from '../store';
import type { Garden, Wizard } from '../types';
import { Dot, PageHead, wizardColor } from '../ui';

function GardenCard({ garden, wizards, now }: { garden: Garden; wizards: Wizard[]; now: number }) {
  const { put, remove } = useStore();
  const [name, setName] = useState(garden.name);
  useEffect(() => setName(garden.name), [garden.name]);
  const s = gardenStatus(garden, now);
  const wizard = wizards.find((w) => w.id === garden.wizardId);
  const saveName = () => {
    const trimmed = name.trim();
    if (!trimmed) setName(garden.name);
    else if (trimmed !== garden.name) put('gardens', { ...garden, name: trimmed });
  };
  const confirmRemove = () => {
    if (window.confirm(`Remove "${garden.name}"?`)) remove('gardens', garden.id);
  };

  return (
    <article className={`card ${s.ready ? 'ready' : ''}`} style={{ gap: 12 }}>
      <input
        className="name-input"
        aria-label="Garden name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={saveName}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      />
      <div className="row sub">
        <Dot color={wizardColor(wizard)} />
        <label className="row" style={{ gap: 6 }}>Wizard
          <select className="inline-select" value={garden.wizardId} onChange={(e) => put('gardens', { ...garden, wizardId: e.target.value })}>
            {wizards.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </label>
        <button className="link-btn" style={{ marginLeft: 'auto' }} onClick={confirmRemove}>Remove</button>
      </div>
      <div className="track" aria-label={`Stage: ${s.stageName}`}>
        {GARDEN_STAGES.map((label, i) => (
          <div key={label} className={i < garden.stage ? 'past' : i === garden.stage ? `now ${s.ready ? 'ready' : ''}` : ''}>
            <span /><span>{label}</span>
          </div>
        ))}
      </div>
      <div>
        <div className="big" style={{ color: s.final ? '#6EE0D4' : s.ready ? 'var(--warn)' : 'var(--text)' }}>
          {s.final ? 'Elder' : s.ready ? 'Ready to check' : s.stageName}
        </div>
        <div className="text-2" style={{ color: 'var(--muted)' }}>
          {s.final ? 'Fully grown. Harvest whenever you like.'
            : s.ready ? `Ready to become ${s.nextName}. It stays ${s.stageName} until you check on it.`
            : `${s.nextName} in ${formatDuration(s.msLeft)}`}
        </div>
      </div>
      <div className={`bar ${s.ready ? 'warn' : ''}`}><div style={{ width: `${Math.round(s.progress * 100)}%` }} /></div>
      <button
        className={`btn block ${s.ready ? 'warn' : ''}`}
        disabled={!s.final && !s.ready}
        onClick={() => put('gardens', checkGarden(garden, Date.now()))}
      >
        {s.final ? 'Replant (back to Seedling)' : s.ready ? `I checked it: move to ${s.nextName}` : 'Not ready yet'}
      </button>
      <div className="sub">{s.final ? 'Seedling to Elder takes 107h 23m.' : `Elder in about ${formatDuration(s.msToElder)} if checked on time`}</div>
    </article>
  );
}

export function GardeningPage({ wizards, inFilter, now }: { wizards: Wizard[]; inFilter: (id: string) => boolean; now: number }) {
  const { data, put } = useStore();
  const order = new Map(wizards.map((w, i) => [w.id, i]));
  const shown = data.gardens.filter((g) => inFilter(g.wizardId)).sort((a, b) => (order.get(a.wizardId) ?? 99) - (order.get(b.wizardId) ?? 99) || a.name.localeCompare(b.name));
  const add = () => {
    const wizardId = wizards.find((w) => inFilter(w.id))?.id ?? wizards[0]?.id;
    if (!wizardId) return;
    const wizard = wizards.find((w) => w.id === wizardId)!;
    put('gardens', { id: newId(), wizardId, name: `${wizard.name} garden`, stage: 0, stageStartedAt: Date.now() });
  };
  return (
    <>
      <PageHead title="Gardening" intro="A garden only moves to its next stage once you check on it. Seedling to Young 5h 23m · Young to Mature 12h · Mature to Elder 90h. Click a garden's name to rename it.">
        <button className="btn primary" onClick={add} disabled={!wizards.length}>Add garden</button>
      </PageHead>
      {shown.length === 0 ? (
        <p className="empty">No gardens yet. Add one when you plant, then give it a name like "Balance botanical gardens outside".</p>
      ) : (
        <div className="grid wide">{shown.map((g) => <GardenCard key={g.id} garden={g} wizards={wizards} now={now} />)}</div>
      )}
    </>
  );
}
