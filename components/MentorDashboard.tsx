import type { LearningActivitySummary } from '@/lib/learningTypes';

interface AttemptRow {
  id: string;
  mission_id: string;
  challenge_id: string;
  challenge_type: string;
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
      ? Math.round((summary.successfulAttempts / summary.totalAttempts) * 100)
      : 0;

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
          <span className="chip">{accuracy}% accuracy</span>
          <span className="chip">{summary.hintsUsed} hints</span>
          <span className="chip">{summary.missionsCompleted} missions done</span>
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
        <h2>Latest 10 attempts</h2>
        {recentAttempts.length === 0 ? (
          <p className="muted">No attempts recorded.</p>
        ) : (
          <table className="data">
            <thead>
              <tr><th>When</th><th>Challenge</th><th>Result</th><th>Error</th><th>Hints</th><th>XP</th></tr>
            </thead>
            <tbody>
              {recentAttempts.map((a) => (
                <tr key={a.id}>
                  <td className="muted">{new Date(a.created_at).toLocaleString()}</td>
                  <td>{a.challenge_id}</td>
                  <td>{a.success ? <span className="chip success">pass</span> : <span className="chip danger">fail</span>}</td>
                  <td className="muted">{a.error_type && a.error_type !== 'NONE' ? a.error_type : '—'}</td>
                  <td>{a.hints_used}</td>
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
