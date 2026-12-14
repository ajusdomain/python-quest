import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getMyProfile } from '@/lib/profile';
import { MISSIONS } from '@/lib/curriculum';
import { TopBar } from '@/components/TopBar';
import { PairingCard } from '@/components/PairingCard';

export const dynamic = 'force-dynamic';

export default async function MissionsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const profile = await getMyProfile(supabase);
  if (!profile) redirect('/login');
  if (profile.role !== 'student') redirect('/mentor');

  const { data: completions } = await supabase
    .from('challenge_completions')
    .select('mission_id, challenge_id, xp_awarded')
    .eq('student_id', user.id);

  const { data: myPair } = await supabase
    .from('mentor_students')
    .select('id')
    .eq('student_id', user.id)
    .maybeSingle();

  const done = new Set((completions ?? []).map((c) => `${c.mission_id}/${c.challenge_id}`));
  const totalXp = (completions ?? []).reduce((s, c) => s + (c.xp_awarded ?? 0), 0);

  return (
    <div className="container">
      <TopBar title="Python Quest" userId={user.id} xp={totalXp} />
      <h1 style={{ marginBottom: 4 }}>Choose a mission</h1>
      <p className="muted">Complete stages, earn XP, become a Python master.</p>
      <PairingCard paired={!!myPair} />
      {MISSIONS.map((m) => {
        const total = m.challenges.length;
        const completed = m.challenges.filter((c) => done.has(`${m.id}/${c.id}`)).length;
        const pct = Math.round((completed / total) * 100);
        return (
          <a key={m.id} href={`/missions/${m.id}`} className="card mission-card" style={{ display: 'block', color: 'var(--text)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0 }}>{m.title}</h2>
                <p className="muted" style={{ margin: '4px 0 0' }}>{m.subtitle}</p>
              </div>
              <span className="chip success">{completed}/{total}</span>
            </div>
            <div className="progress-bar"><div style={{ width: `${pct}%` }} /></div>
          </a>
        );
      })}
    </div>
  );
}
