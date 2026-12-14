import type { ChallengeContent } from '@/lib/curriculum/types';
import { rewardFor } from '@/lib/curriculum';

export function StageList({
  missionId,
  challenges,
  done,
  succeeded,
}: {
  missionId: string;
  challenges: ChallengeContent[];
  done: Set<string>;
  succeeded: Set<string>;
}) {
  return (
    <div className="card">
      <h2>Stages</h2>
      <ol className="stage-list">
        {challenges.map((c, i) => {
          const isDone = done.has(c.id);
          const hasSuccess = succeeded.has(c.id);
          return (
            <li key={c.id} className={isDone ? 'done' : ''}>
              <span className="stage-num">{isDone ? '✓' : i + 1}</span>
              <a href={`/missions/${missionId}/${c.id}`} style={{ flex: 1, color: 'var(--text)' }}>
                <div style={{ fontWeight: 600 }}>{c.title}</div>
                <div className="muted" style={{ fontSize: '.8rem' }}>{c.type} · {c.instructions.slice(0, 60)}…</div>
              </a>
              {hasSuccess && rewardFor(missionId, c.id) > 0 && (
                <span className="chip success">+{rewardFor(missionId, c.id)} XP</span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
