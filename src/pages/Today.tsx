import type { View } from '../App';
import { byPriority, checkGarden, dailyStatus, formatDuration, gardenStatus, hatchCooldown, nextHatchFor } from '../logic';
import { useStore } from '../store';
import { Dot, wizardColor } from '../ui';
import { useDailyToggle } from './Dailies';
import { hatchTitle, useHatchActions } from './Hatches';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function joinAnd(parts: string[]): string {
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0];
}

/** Today: a newspaper front page with only what needs checking. */
export function TodayPage({ view }: { view: View }) {
  const { wizards, shownWizards, inFilter, now, go } = view;
  const { data, put } = useStore();
  const toggleDaily = useDailyToggle();
  const hatch = useHatchActions();
  const byId = new Map(wizards.map((w) => [w.id, w]));

  const dailies = shownWizards.map((w) => ({ w, s: dailyStatus(w.dailyDoneAt, now) }))
    .sort((a, b) => Number(b.s.ready) - Number(a.s.ready));
  const dailyReady = dailies.filter((d) => d.s.ready).length;

  const gardens = data.gardens.filter((g) => inFilter(g.wizardId))
    .map((g) => ({ g, s: gardenStatus(g, now) }))
    .sort((a, b) => Number(b.s.ready) - Number(a.s.ready) || (a.s.final ? 1 : 0) - (b.s.final ? 1 : 0) || a.s.msLeft - b.s.msLeft);
  const gardenReady = gardens.filter((x) => x.s.ready).length;

  const slots = shownWizards.map((w) => ({ w, cd: hatchCooldown(w.hatchAt, now), next: nextHatchFor(data.hatches, w.id) }));
  const readySlots = slots.filter((x) => x.cd.ready && x.next);
  const soonest = slots.filter((x) => !x.cd.ready && x.next).sort((a, b) => a.cd.msLeft - b.cd.msLeft)[0];
  const eggs = byPriority(data.hatches.filter((h) => inFilter(h.wizardId) && h.status === 'Waiting'));

  const need = dailyReady + gardenReady + readySlots.length + eggs.length;
  const parts: string[] = [];
  if (dailyReady) parts.push(`${plural(dailyReady, 'wizard still has a daily assignment', 'wizards still have a daily assignment')} to do`);
  if (gardenReady) parts.push(`${plural(gardenReady, 'garden is', 'gardens are')} ready to be checked`);
  if (readySlots.length) parts.push(`${plural(readySlots.length, 'wizard is', 'wizards are')} ready to hatch`);
  if (eggs.length) parts.push(`${plural(eggs.length, 'egg is', 'eggs are')} waiting in the hatchery`);
  const lede = need === 0
    ? 'All is quiet in the Spiral today. Every assignment is done and every garden is growing; check back when the next timer runs out.'
    : `Good news, wizard: ${joinAnd(parts)}. Here is everything that needs you today.`;

  const date = new Date(now);
  const dayOfYear = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 0)) / 86400000);

  return (
    <div className="paper">
      <div className="masthead">
        <div className="band top">Vol. I · No. {dayOfYear} · Price: one gold coin</div>
        <h1 className="mast">Today in the Spiral</h1>
        <div className="band bottom">
          <span>{date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
          <span>{need ? `${plural(need, 'thing needs', 'things need')} you` : 'Nothing needs you right now'}</span>
        </div>
      </div>

      <p className="lede"><span className="dropcap">{lede.charAt(0)}</span>{lede.slice(1)}</p>

      <div className="columns">
        <section className="column">
          <div className="kicker">Daily Assignments</div>
          <h2>{dailyReady ? cap(plural(dailyReady, 'Assignment Awaits', 'Assignments Await')) : 'Every Assignment Done'}</h2>
          {dailies.map(({ w, s }) => (
            <div key={w.id} className="item">
              <Dot color={wizardColor(w)} size={11} />
              <div className="body">
                <div className="name">{w.name}</div>
                <div className={`status ${s.ready ? 'good' : ''}`}>{s.ready ? 'Ready to do' : `Done · ready again in ${formatDuration(s.msLeft)}`} · {w.account}</div>
              </div>
              <button className={`btn small ${s.ready ? 'primary' : ''}`} onClick={() => toggleDaily(w, now)}>{s.ready ? 'Mark Done' : 'Undo'}</button>
            </div>
          ))}
          {dailies.length === 0 && <p className="quiet">No wizards yet. Add them on the Wizards tab.</p>}
        </section>

        <section className="column">
          <div className="kicker">Gardens</div>
          <h2>{gardenReady ? plural(gardenReady, 'Garden Ready to Check', 'Gardens Ready to Check') : 'Gardens Growing Quietly'}</h2>
          {gardens.map(({ g, s }) => (
            <div key={g.id} className="item">
              <Dot color={wizardColor(byId.get(g.wizardId))} size={11} />
              <div className="body">
                <div className="name">{g.name}</div>
                <div className={`status ${s.ready ? 'gold' : s.final ? 'good' : ''}`}>
                  {s.final ? 'Elder · fully grown' : s.ready ? `Ready to check · still ${s.stageName}` : `${s.stageName} · ${s.nextName} in ${formatDuration(s.msLeft)}`}
                </div>
              </div>
              {s.ready && <button className="btn small warn" onClick={() => put('gardens', checkGarden(g, Date.now()))}>Checked</button>}
            </div>
          ))}
          {gardens.length === 0 && <p className="quiet">No gardens planted.</p>}
          <button className="link-btn start" onClick={() => go('gardening')}>All gardens</button>
        </section>

        <section className="column">
          <div className="kicker">Hatchery</div>
          <h2>{readySlots.length ? plural(readySlots.length, 'Wizard Ready to Hatch', 'Wizards Ready to Hatch') : eggs.length ? plural(eggs.length, 'Egg Waiting', 'Eggs Waiting') : 'A Quiet Hatchery'}</h2>
          {readySlots.map(({ w, next }) => (
            <div key={w.id} className="item">
              <Dot color={wizardColor(w)} size={11} />
              <div className="body">
                <div className="name">{w.name} can hatch</div>
                <div className="status good">Up next: {hatchTitle(next!)}</div>
              </div>
              <button className="btn small primary" onClick={() => hatch.start(w, next!)}>Start Hatch</button>
            </div>
          ))}
          {eggs.map((h) => (
            <div key={h.id} className="item">
              <Dot color={wizardColor(byId.get(h.wizardId))} size={11} />
              <div className="body">
                <div className="name">{hatchTitle(h)}</div>
                <div className="status gold">Egg waiting · {byId.get(h.wizardId)?.name}</div>
              </div>
              <button className="btn small warn" onClick={() => hatch.markHatched(h)}>Hatched</button>
            </div>
          ))}
          {readySlots.length === 0 && eggs.length === 0 && (
            <p className="quiet">No wizard can hatch right now.{soonest && ` ${soonest.w.name} can hatch again in ${formatDuration(soonest.cd.msLeft)}.`}</p>
          )}
          <button className="link-btn start" onClick={() => go('hatches')}>All hatch plans</button>
        </section>
      </div>
    </div>
  );
}
