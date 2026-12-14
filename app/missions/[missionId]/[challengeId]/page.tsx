import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getMyProfile } from '@/lib/profile';
import { getChallenge, getMission } from '@/lib/curriculum';
import { TopBar } from '@/components/TopBar';
import { CodingMission } from '@/components/CodingMission';

export const dynamic = 'force-dynamic';

export default async function ChallengePage({
  params,
}: {
  params: { missionId: string; challengeId: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const profile = await getMyProfile(supabase);
  if (!profile || profile.role !== 'student') redirect('/');

  if (!getMission(params.missionId) || !getChallenge(params.missionId, params.challengeId)) {
    notFound();
  }

  return (
    <div className="container">
      <TopBar title="Python Quest" userId={user.id} homeHref={`/missions/${params.missionId}`} />
      <CodingMission missionId={params.missionId} challengeId={params.challengeId} />
    </div>
  );
}
