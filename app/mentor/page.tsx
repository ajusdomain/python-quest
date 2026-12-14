import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getMyProfile } from '@/lib/profile';
import { TopBar } from '@/components/TopBar';
import { MentorHome } from '@/components/MentorHome';

export const dynamic = 'force-dynamic';

export default async function MentorPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const profile = await getMyProfile(supabase);
  if (!profile) redirect('/login');
  if (profile.role !== 'mentor') redirect('/missions');

  const { data: pairs } = await supabase
    .from('mentor_students')
    .select('student_id, created_at')
    .eq('mentor_id', user.id);

  const studentIds = (pairs ?? []).map((p) => p.student_id);
  const { data: students } = studentIds.length
    ? await supabase.from('students').select('user_id, preferred_name').in('user_id', studentIds)
    : { data: [] };
  const { data: profiles } = studentIds.length
    ? await supabase.from('profiles').select('user_id, display_name').in('user_id', studentIds)
    : { data: [] };

  const studentList = (pairs ?? []).map((p) => {
    const s = students?.find((x) => x.user_id === p.student_id);
    const pr = profiles?.find((x) => x.user_id === p.student_id);
    return {
      id: p.student_id,
      name: s?.preferred_name || pr?.display_name || 'Student',
      pairedAt: p.created_at,
    };
  });

  return (
    <div className="container">
      <TopBar title="Mentor" userId={undefined} homeHref="/mentor" />
      <MentorHome students={studentList} mentorId={user.id} />
    </div>
  );
}
