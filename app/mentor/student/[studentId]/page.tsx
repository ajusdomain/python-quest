import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getMyProfile } from '@/lib/profile';
import type { LearningActivitySummary, LearningErrorType } from '@/lib/learningTypes';
import { TopBar } from '@/components/TopBar';
import { MentorDashboard } from '@/components/MentorDashboard';

export const dynamic = 'force-dynamic';

interface SummaryRow {
  total_attempts: number;
  successful_attempts: number;
  total_xp: number;
  hints_used: number;
  missions_completed: number;
  challenges_completed: number;
  last_activity: string | null;
  error_counts: Record<string, number> | null;
  mission_summaries: {
    mission_id: string;
    attempts: number;
    successful_attempts: number;
    xp_awarded: number;
    challenges_total: number;
    challenges_attempted: number;
    challenges_completed: number;
    challenges_with_success: number;
    mission_completed: boolean;
  }[] | null;
}

export default async function MentorStudentPage({ params }: { params: { studentId: string } }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const profile = await getMyProfile(supabase);
  if (!profile) redirect('/login');
  if (profile.role !== 'mentor') redirect('/missions');

  // Verify pairing (RLS also enforces this server-side).
  const { data: pair } = await supabase
    .from('mentor_students')
    .select('student_id')
    .eq('mentor_id', user.id)
    .eq('student_id', params.studentId)
    .maybeSingle();
  if (!pair) notFound();

  const { data: student } = await supabase
    .from('students')
    .select('preferred_name')
    .eq('user_id', params.studentId)
    .maybeSingle();
  const { data: studentProfile } = await supabase
    .from('profiles')
    .select('display_name')
    .eq('user_id', params.studentId)
    .maybeSingle();

  const studentName = student?.preferred_name || studentProfile?.display_name || 'Student';

  const { data: summaryRaw, error } = await supabase.rpc('get_learning_activity_summary', {
    p_student_id: params.studentId,
  });

  const summary: LearningActivitySummary | null = summaryRaw
    ? (() => {
        const r = summaryRaw as unknown as SummaryRow;
        return {
          totalAttempts: r.total_attempts,
          successfulAttempts: r.successful_attempts,
          totalXp: r.total_xp,
          hintsUsed: r.hints_used,
          missionsCompleted: r.missions_completed,
          challengesCompleted: r.challenges_completed,
          lastActivity: r.last_activity,
          errorCounts: (r.error_counts ?? {}) as Partial<Record<LearningErrorType, number>>,
          missionSummaries: (r.mission_summaries ?? []).map((m) => ({
            missionId: m.mission_id,
            attempts: m.attempts,
            successfulAttempts: m.successful_attempts,
            xpAwarded: m.xp_awarded,
            challengesTotal: m.challenges_total,
            challengesAttempted: m.challenges_attempted,
            challengesCompleted: m.challenges_completed,
            challengesWithSuccess: m.challenges_with_success,
            missionCompleted: m.mission_completed,
          })),
        };
      })()
    : null;

  const { data: recent } = await supabase
    .from('learning_attempts')
    .select('id, mission_id, challenge_id, challenge_type, attempt_number, success, error_type, hints_used, time_taken_seconds, xp_awarded, created_at')
    .eq('student_id', params.studentId)
    .order('created_at', { ascending: false })
    .limit(10);

  return (
    <div className="container">
      <TopBar title={studentName} homeHref="/mentor" />
      {error ? (
        <div className="card"><p style={{ color: 'var(--danger)' }}>Could not load summary: {error.message}</p></div>
      ) : !summary ? (
        <div className="card"><p className="muted">Loading…</p></div>
      ) : (
        <MentorDashboard summary={summary} recentAttempts={recent ?? []} studentName={studentName} />
      )}
    </div>
  );
}
