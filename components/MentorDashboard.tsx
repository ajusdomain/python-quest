import type { LearningActivitySummary } from '@/lib/learningTypes';
import { getMission } from '@/lib/curriculum';

function titleFor(missionId: string, challengeId: string): string {
  const m = getMission(missionId);
  const c = m?.challenges.find((x) => x.id === challengeId);
  return c ? `${m!.title} — ${c.title}` : `${missionId}/${challengeId}`;
}

const dateFmt = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

interface AttemptRow {
  id: string;
  mission_id: string;
  challenge_id: string;
  challenge_type: string;
  attempt_number: number;
  success: boolean;
  error_type: string | null;
  hints_used: number;
  time_taken_seconds: number | string;
  xp_awarded: number | null;
  created_at: string;
}

export function MentorDashboard({
  summary,
  recentAttempts,
  studentName,
}: {
  summary: LearningActivitySummary;
  recentAttempts: AttemptRow[];
  studentName: string;
}) {
  const accuracy =
    summary.totalAttempts > 0
      ? Math.round((summary.successfulAttempts / summary.totalAttempts) * 1000) / 10
      : null;

  return (
    <>
      <div className="card">
        <h1>{studentName}</h1>
        <p className="muted">
          Last activity:{' '}
          {summary.lastActivity ? new Date(summary.lastActivity).toLocaleString() : 'never'}
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', margin: '12px 0' }}>
          <span className="xp-badge">{summary.totalXp} XP</span>
          <span className="chip">{summary.totalAttempts} attempts</span>
          <span className="chip success">{summary.successfulAttempts} passed</span>
          <span className="chip">{summary.hintsUsed} hints</span>
          <span className="chip">{summary.missionsCompleted} missions done</span>
          <span className="chip">
            {accuracy === null ? 'No attempts yet' : `${accuracy}% accuracy`}
          </span>
        </div>
      </div>

      <div className="card">
        <h2>Mission activity</h2>
        {summary.missionSummaries.length === 0 ? (
          <p className="muted">No mission activity yet.</p>
        ) : (
          <table className="data">
            <thead>
              <tr>
                <th>Mission</th><th>Attempts</th><th>Passed</th><th>Challenges</th><th>XP</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {summary.missionSummaries.map((m) => (
                <tr key={m.missionId}>
                  <td>{m.missionId}</td>
                  <td>{m.attempts}</td>
                  <td>{m.successfulAttempts}</td>
                  <td>{m.challengesCompleted}/{m.challengesTotal}</td>
                  <td>{m.xpAwarded}</td>
                  <td>{m.missionCompleted ? <span className="chip success">done</span> : <span className="chip">in progress</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {Object.keys(summary.errorCounts).length > 0 && (
          <p className="muted" style={{ marginTop: 10 }}>
            Failed errors:{' '}
            {Object.entries(summary.errorCounts)
              .sort((a, b) => b[1] - a[1])
              .map(([k, v]) => `${k} ×${v}`)
              .join(', ')}
          </p>
        )}
      </div>

      <div className="card">
        <h2>Recent coding activity</h2>
        <p className="muted" style={{ fontSize: '.8rem' }}>Showing latest 10 attempts</p>
        {recentAttempts.length === 0 ? (
          <p className="muted">No attempts yet.</p>
        ) : (
          <table className="data">
            <thead>
              <tr><th>When</th><th>Challenge</th><th>Attempt</th><th>Result</th><th>Error</th><th>Hints</th><th>Time</th><th>XP</th></tr>
            </thead>
            <tbody>
              {recentAttempts.map((a) => (
                <tr key={a.id}>
                  <td className="muted">{dateFmt.format(new Date(a.created_at))}</td>
                  <td>{titleFor(a.mission_id, a.challenge_id)}</td>
                  <td>#{a.attempt_number}</td>
                  <td>{a.success ? <span className="chip success">✓</span> : <span className="chip danger">✗</span>}</td>
                  <td className="muted">{a.error_type && a.error_type !== 'NONE' ? a.error_type : '—'}</td>
                  <td>{a.hints_used > 0 ? a.hints_used : '—'}</td>
                  <td className="muted">{a.time_taken_seconds != null ? `${Number(a.time_taken_seconds).toFixed(0)}s` : '—'}</td>
                  <td>{a.xp_awarded ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
