import type { SupabaseClient } from '@supabase/supabase-js';

export type AppRole = 'student' | 'mentor';

export interface Profile {
  userId: string;
  role: AppRole;
  displayName: string;
}

export interface ProfileRow {
  user_id: string;
  role: string;
  display_name: string | null;
}

export function rowToProfile(row: ProfileRow): Profile {
  return {
    userId: row.user_id,
    role: row.role as AppRole,
    displayName: row.display_name ?? '',
  };
}

export async function getMyProfile(supabase: SupabaseClient): Promise<Profile | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from('profiles')
    .select('user_id, role, display_name')
    .eq('user_id', user.id)
    .single();
  return data ? rowToProfile(data as ProfileRow) : null;
}

/**
 * Called right after sign-up to create the profile + role row.
 * The original schema has students/mentors tables keyed by profiles.user_id.
 */
export async function provisionProfile(
  supabase: SupabaseClient,
  userId: string,
  role: AppRole,
  displayName: string
): Promise<{ error?: string }> {
  const { error: pErr } = await supabase.from('profiles').insert({
    user_id: userId,
    role,
    display_name: displayName,
  });
  if (pErr) return { error: pErr.message };

  if (role === 'student') {
    const { error } = await supabase
      .from('students')
      .insert({ user_id: userId, preferred_name: displayName });
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase.from('mentors').insert({ user_id: userId });
    if (error) return { error: error.message };
  }
  return {};
}
