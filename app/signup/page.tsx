'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { provisionProfile, type AppRole } from '@/lib/profile';

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<AppRole>('student');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setNotice('');
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: name, role } },
    });
    if (error) {
      setLoading(false);
      setError(error.message);
      return;
    }
    if (data.user) {
      const { error: provErr } = await provisionProfile(supabase, data.user.id, role, name || email);
      if (provErr) {
        setLoading(false);
        setError(`Account created but profile setup failed: ${provErr}`);
        return;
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
        <h1>Create account</h1>
        <form onSubmit={onSubmit}>
          <label htmlFor="name">Your name</label>
          <input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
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
          <label>I am a…</label>
          <div className="btn-row" style={{ marginBottom: 12 }}>
            <button
              type="button"
              className={`btn ${role === 'student' ? '' : 'secondary'}`}
              onClick={() => setRole('student')}
            >
              Student
            </button>
            <button
              type="button"
              className={`btn ${role === 'mentor' ? '' : 'secondary'}`}
              onClick={() => setRole('mentor')}
            >
              Mentor
            </button>
          </div>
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
