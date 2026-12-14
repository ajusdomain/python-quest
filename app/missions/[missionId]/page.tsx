import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getMyProfile } from '@/lib/profile';
import { getMission } from '@/lib/curriculum';
import { TopBar } from '@/components/TopBar';
import { StageList } from '@/components/StageList';

export const dynamic = 'force-dynamic';

export default async function MissionPage({ params }: { params: { missionId: string } }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const profile = await getMyProfile(supabase);
  if (!profile || profile.role !== 'student') redirect('/');

  const mission = getMission(params.missionId);
  if (!mission) notFound();

  const { data: completions } = await supabase
    .from('challenge_completions')
    .select('challenge_id')
    .eq('student_id', user.id)
    .eq('mission_id', mission.id);
  const done = new Set((completions ?? []).map((c) => c.challenge_id));

  const { data: attempts } = await supabase
    .from('learning_attempts')
    .select('challenge_id, success')
    .eq('student_id', user.id)
    .eq('mission_id', mission.id);
  const succeeded = new Set(
    (attempts ?? []).filter((a) => a.success).map((a) => a.challenge_id)
  );

  return (
    <div className="container">
      <TopBar title={mission.title} userId={user.id} homeHref="/missions" />
      <div className="card">
        <h1>{mission.title}</h1>
        <p className="muted">{mission.subtitle}</p>
        {mission.subtitleMl && <p className="muted" style={{ fontSize: '.85rem' }}>മലയാളം: {mission.subtitleMl}</p>}
        <p>{mission.narrative}</p>
      </div>
      <StageList missionId={mission.id} challenges={mission.challenges} done={done} succeeded={succeeded} />
    </div>
  );
}
