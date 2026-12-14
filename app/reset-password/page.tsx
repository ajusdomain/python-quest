'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    setError('');
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    router.push('/login');
  }

  return (
    <div className="auth-wrap">
      <div className="card">
        <h1>Choose a new password</h1>
        <form onSubmit={onSubmit}>
          <label htmlFor="pw">New password</label>
          <input
            id="pw"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <label htmlFor="pw2">Confirm password</label>
          <input
            id="pw2"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
          {error && <p style={{ color: 'var(--danger)' }}>{error}</p>}
          <button className="btn" disabled={loading} type="submit">
            {loading ? 'Saving…' : 'Update password'}
          </button>
        </form>
        <p style={{ marginTop: 16, fontSize: '.9rem' }}>
          <Link href="/login">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
