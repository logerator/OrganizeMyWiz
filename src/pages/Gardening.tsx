import { useEffect, useState } from 'react';
import type { View } from '../App';
import {
  ELDER_STAGE, GARDEN_STAGES, GARDEN_STAGE_MINUTES, checkGarden, formatDuration, gardenStatus, hoursMinutesToMs, msToHoursMinutes, newId, setGardenStage,
} from '../logic';
import { useStore } from '../store';
import type { Garden, Wizard } from '../types';
import { Dot, PageHead, TimeFields, WizardSelect, wizardColor } from '../ui';

interface Draft { stage: number; hours: string; minutes: string; wizardId: string }

function fullStage(stage: number): Pick<Draft, 'hours' | 'minutes'> {
  if (stage >= ELDER_STAGE) return { hours: '0', minutes: '0' };
  const t = msToHoursMinutes(GARDEN_STAGE_MINUTES[stage] * 60000);
  return { hours: String(t.hours), minutes: String(t.minutes) };
}

function GardenCard({ garden, wizards, now }: { garden: Garden; wizards: Wizard[]; now: number }) {
  const { put, remove } = useStore();
  const [name, setName] = useState(garden.name);
  const [draft, setDraft] = useState<Draft | null>(null);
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
  const openEdit = () => {
    if (draft) return setDraft(null);
    const t = msToHoursMinutes(s.msLeft);
    setDraft({ stage: garden.stage, hours: String(t.hours), minutes: String(t.minutes), wizardId: garden.wizardId });
  };
  const save = () => {
    if (!draft) return;
    put('gardens', { ...setGardenStage(garden, draft.stage, hoursMinutesToMs(draft.hours, draft.minutes), Date.now()), wizardId: draft.wizardId });
    setDraft(null);
  };

  return (
    <article className={`card garden ${s.ready ? 'ready' : ''}`}>
      <input
        className="name-input"
        aria-label="Garden name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={saveName}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      />
      <div className="row sub strong">
        <Dot color={wizardColor(wizard)} />
        <span>{wizard?.name ?? 'No wizard'} · {wizard?.account}</span>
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
        <div className={`big ${s.final ? 'good' : s.ready ? 'gold' : ''}`}>{s.final ? 'Elder' : s.ready ? 'Ready to check!' : s.stageName}</div>
        <div className="text-2">
          {s.final ? 'Fully grown. Harvest whenever you like.'
            : s.ready ? `Ready to become ${s.nextName}. It stays ${s.stageName} until you check on it.`
            : `${s.nextName} in ${formatDuration(s.msLeft)}`}
        </div>
      </div>
      <div className={`bar ${s.ready ? 'warn' : ''}`}><div style={{ width: `${Math.round(s.progress * 100)}%` }} /></div>
      <button className={`btn block ${s.ready ? 'warn' : ''}`} disabled={!s.final && !s.ready} onClick={() => put('gardens', checkGarden(garden, Date.now()))}>
        {s.final ? 'Replant (back to Seedling)' : s.ready ? `I checked it: grow to ${s.nextName}` : 'Not ready yet'}
      </button>
      <div className="sub">{s.final ? 'Seedling to Elder takes 107h 23m.' : `Elder in about ${formatDuration(s.msToElder)} if checked on time`}</div>
      <button className="link-btn start" onClick={openEdit} aria-expanded={!!draft}>{draft ? 'Close' : 'Change stage or time'}</button>
      {draft && (
        <div className="panel">
          <div className="label">Stage</div>
          <div className="row wrap" role="group" aria-label="Stage">
            {GARDEN_STAGES.map((label, i) => (
              <button key={label} className="chip" aria-pressed={draft.stage === i} onClick={() => setDraft({ ...draft, stage: i, ...fullStage(i) })}>{label}</button>
            ))}
          </div>
          {draft.stage < ELDER_STAGE && (
            <>
              <div className="label">Time left until {GARDEN_STAGES[draft.stage + 1]}</div>
              <TimeFields hours={draft.hours} minutes={draft.minutes}
                onHours={(hours) => setDraft({ ...draft, hours })} onMinutes={(minutes) => setDraft({ ...draft, minutes })} />
            </>
          )}
          <label className="field">Wizard<WizardSelect wizards={wizards} value={draft.wizardId} onChange={(wizardId) => setDraft({ ...draft, wizardId })} /></label>
          <div className="row wrap">
            <button className="btn small primary" onClick={save}>Save</button>
            <button className="btn small" onClick={() => setDraft(null)}>Cancel</button>
          </div>
        </div>
      )}
    </article>
  );
}

export function GardeningPage({ view }: { view: View }) {
  const { wizards, shownWizards, inFilter, now } = view;
  const { data, put } = useStore();
  const order = new Map(wizards.map((w, i) => [w.id, i]));
  const shown = data.gardens.filter((g) => inFilter(g.wizardId)).sort((a, b) => (order.get(a.wizardId) ?? 99) - (order.get(b.wizardId) ?? 99) || a.name.localeCompare(b.name));
  const add = () => {
    const wizard = shownWizards[0] ?? wizards[0];
    if (!wizard) return;
    put('gardens', { id: newId(), wizardId: wizard.id, name: `${wizard.name} garden`, stage: 0, stageStartedAt: Date.now() });
  };
  return (
    <>
      <PageHead title="Gardening" intro="A garden only grows to its next stage once you check on it. Seedling to Young 5h 23m · Young to Mature 12h · Mature to Elder 90h. Click a garden's name to rename it.">
        <button className="btn primary" onClick={add} disabled={!wizards.length}>Add Garden</button>
      </PageHead>
      {shown.length === 0 ? (
        <p className="empty center">No gardens yet. Add one when you plant, then give it a name like "Balance botanical gardens outside".</p>
      ) : (
        <div className="grid wide">{shown.map((g) => <GardenCard key={g.id} garden={g} wizards={wizards} now={now} />)}</div>
      )}
    </>
  );
}
