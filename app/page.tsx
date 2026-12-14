import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getMyProfile } from '@/lib/profile';

export default async function Home() {
  const supabase = createClient();
  const profile = await getMyProfile(supabase);
  if (!profile) redirect('/login');
  redirect(profile.role === 'mentor' ? '/mentor' : '/missions');
}
