import { dailyStatus, formatDuration } from '../logic';
import { useStore } from '../store';
import type { Wizard } from '../types';
import { Dot, PageHead, wizardColor } from '../ui';

export function useDailyToggle() {
  const { put } = useStore();
  return (w: Wizard, now: number) => {
    const { ready } = dailyStatus(w.dailyDoneAt, now);
    put('wizards', { ...w, dailyDoneAt: ready ? Date.now() : null });
  };
}

export function DailiesPage({ wizards, now }: { wizards: Wizard[]; now: number }) {
  const toggle = useDailyToggle();
  return (
    <>
      <PageHead title="Daily assignments" intro="One quick quest per wizard, every 24 hours. The timer starts when you mark it done." />
      {wizards.length === 0 ? <p className="empty">Add a wizard in Settings first.</p> : (
        <div className="grid">
          {wizards.map((w) => {
            const s = dailyStatus(w.dailyDoneAt, now);
            return (
              <article key={w.id} className="card">
                <div className="row"><Dot color={wizardColor(w)} /><span className="display" style={{ fontSize: 18, fontWeight: 600 }}>{w.name}</span></div>
                <div className="sub">Account: {w.account || '—'}</div>
                <div className="big" style={{ color: s.ready ? '#6EE0D4' : 'var(--text)' }}>{s.ready ? 'Ready' : 'Done'}</div>
                <div className="sub">{s.ready ? 'Not done in the last 24 hours' : `Ready again in ${formatDuration(s.msLeft)}`}</div>
                <button className={`btn block ${s.ready ? 'primary' : ''}`} onClick={() => toggle(w, now)}>{s.ready ? 'Mark done' : 'Undo'}</button>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
