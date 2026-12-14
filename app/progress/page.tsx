import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getMyProfile } from '@/lib/profile';
import { CURRICULUM_VERSION, type LearningErrorType } from '@/lib/learningTypes';
import { MISSIONS, rewardFor } from '@/lib/curriculum';
import { TopBar } from '@/components/TopBar';

export const dynamic = 'force-dynamic';

export default async function ProgressPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const profile = await getMyProfile(supabase);
  if (!profile) redirect('/login');

  const isMentor = profile.role === 'mentor';

  const { data: completions } = await supabase
    .from('challenge_completions')
    .select('*')
    .eq('student_id', user.id);

  const { data: attempts } = await supabase
    .from('learning_attempts')
    .select('challenge_id, success, error_type, hints_used, xp_awarded, created_at')
    .eq('student_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50);

  const totalXp = (completions ?? []).reduce((s, c) => s + (c.xp_awarded ?? 0), 0);
  const totalChallenges = MISSIONS.reduce((s, m) => s + m.challenges.length, 0);
  const doneCount = completions?.length ?? 0;

  const errorCounts: Record<string, number> = {};
  let hints = 0;
  let successes = 0;
  (attempts ?? []).forEach((a) => {
    if (a.success) successes++;
    hints += a.hints_used ?? 0;
    if (!a.success && a.error_type && a.error_type !== 'NONE') {
      errorCounts[a.error_type] = (errorCounts[a.error_type] ?? 0) + 1;
    }
  });

  return (
    <div className="container">
      <TopBar
        title="My progress"
        userId={isMentor ? undefined : user.id}
        xp={isMentor ? undefined : totalXp}
        homeHref={isMentor ? '/mentor' : '/missions'}
      />
      <div className="card">
        <h1>{profile.displayName || 'Learner'}</h1>
        <p className="muted">Curriculum {CURRICULUM_VERSION}</p>
        {!isMentor && (
          <>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', margin: '12px 0' }}>
              <span className="xp-badge">{totalXp} XP</span>
              <span className="chip">{doneCount}/{totalChallenges} challenges</span>
              <span className="chip">{successes} successful runs</span>
            </div>
            <div className="progress-bar">
              <div style={{ width: `${Math.round((doneCount / totalChallenges) * 100)}%` }} />
            </div>
          </>
        )}
      </div>

      {!isMentor && (
        <>
          <div className="card">
            <h2>Mission progress</h2>
            {MISSIONS.map((m) => {
              const done = (completions ?? []).filter((c) => c.mission_id === m.id).length;
              const missionXp = (completions ?? [])
                .filter((c) => c.mission_id === m.id)
                .reduce((s, c) => s + (c.xp_awarded ?? 0), 0);
              const maxXp = m.challenges.reduce((s, c) => s + rewardFor(m.id, c.id), 0);
              return (
                <div key={m.id} style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <a href={`/missions/${m.id}`}>{m.title}</a>
                    <span className="muted">{done}/{m.challenges.length} · {missionXp}/{maxXp} XP</span>
                  </div>
                  <div className="progress-bar">
                    <div style={{ width: `${Math.round((done / m.challenges.length) * 100)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="card">
            <h2>Recent activity</h2>
            {(attempts ?? []).length === 0 ? (
              <p className="muted">No attempts yet — start a mission!</p>
            ) : (
              <table className="data">
                <thead>
                  <tr><th>Challenge</th><th>Result</th><th>Error</th><th>XP</th></tr>
                </thead>
                <tbody>
                  {(attempts ?? []).slice(0, 20).map((a, i) => (
                    <tr key={i}>
                      <td>{a.challenge_id ?? '—'}</td>
                      <td>{a.success ? <span className="chip success">pass</span> : <span className="chip danger">fail</span>}</td>
                      <td className="muted">{a.error_type && a.error_type !== 'NONE' ? a.error_type : '—'}</td>
                      <td>{a.xp_awarded ?? 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {Object.keys(errorCounts).length > 0 && (
              <p className="muted" style={{ marginTop: 10 }}>
                Common errors:{' '}
                {Object.entries(errorCounts)
                  .sort((a, b) => b[1] - a[1])
                  .map(([k, v]) => `${k} ×${v}`)
                  .join(', ')}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
