import { dailyStatus, formatDuration } from '../logic';
import { useStore } from '../store';
import type { Wizard } from '../types';
import { PageHead, wizardColor } from '../ui';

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
      <PageHead title="Daily Assignments" intro="One quick quest per wizard, every 24 hours. The timer starts when you mark it done." />
      {wizards.length === 0 ? <p className="empty center">Add a wizard on the Wizards tab first.</p> : (
        <div className="grid">
          {wizards.map((w) => {
            const s = dailyStatus(w.dailyDoneAt, now);
            return (
              <article key={w.id} className="card daily">
                <div className="crest big-crest" style={{ background: wizardColor(w) }} aria-hidden="true" />
                <div className="daily-name">{w.name}</div>
                <div className="sub">Account: {w.account || '—'}</div>
                <div className={`big ${s.ready ? 'good' : ''}`}>{s.ready ? 'Ready!' : 'Done'}</div>
                <div className="sub">{s.ready ? 'Not done in the last 24 hours' : `Ready again in ${formatDuration(s.msLeft)}`}</div>
                <button className={`btn block ${s.ready ? 'primary' : ''}`} onClick={() => toggle(w, now)}>{s.ready ? 'Mark Done' : 'Undo'}</button>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
