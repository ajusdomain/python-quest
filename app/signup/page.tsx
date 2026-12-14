'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { provisionProfile } from '@/lib/profile';

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setNotice('');
    const supabase = createClient();
    // NOTE: the database trigger handle_new_auth_user() creates the profile
    // with role='student' automatically — signup can never self-assign mentor.
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: name || email } },
    });
    if (error) {
      setLoading(false);
      setError(error.message);
      return;
    }
    // Safety net: if the profile trigger did not run (older project state),
    // provision a student profile explicitly.
    if (data.user && data.session) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('user_id', data.user.id)
        .maybeSingle();
      if (!profile) {
        await provisionProfile(supabase, data.user.id, 'student', name || email);
      }
    }
    setLoading(false);
    if (data.session) {
      router.push('/');
      router.refresh();
    } else {
      setNotice('Check your email to confirm your account, then sign in.');
    }
  }

  return (
    <div className="auth-wrap">
      <div className="card">
        <h1>Create student account</h1>
        <p className="muted">New accounts are always students. Mentor accounts are set up by the administrator.</p>
        <form onSubmit={onSubmit}>
          <label htmlFor="name">Your name</label>
          <input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Akhiljith" />
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <label htmlFor="password">Password (min 6 characters)</label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && <p style={{ color: 'var(--danger)' }}>{error}</p>}
          {notice && <p style={{ color: 'var(--success)' }}>{notice}</p>}
          <button className="btn" disabled={loading} type="submit">
            {loading ? 'Creating…' : 'Sign up'}
          </button>
        </form>
        <p style={{ marginTop: 16, fontSize: '.9rem' }}>
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
