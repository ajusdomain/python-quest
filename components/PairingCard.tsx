'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export function PairingCard({ paired }: { paired: boolean }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  if (paired && !open) {
    return (
      <p className="muted" style={{ fontSize: '.85rem' }}>
        Paired with your mentor.{' '}
        <a href="#" onClick={(e) => { e.preventDefault(); setOpen(true); }}>Change pairing</a>
      </p>
    );
  }

  async function redeem(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErr('');
    setMsg('');
    const supabase = createClient();
    const { data, error } = await supabase.rpc('redeem_pairing_code', { p_code: code.trim() });
    setLoading(false);
    if (error) {
      setErr(error.message);
      return;
    }
    setMsg(typeof data === 'string' ? data : 'Paired successfully!');
    setCode('');
    setTimeout(() => window.location.reload(), 1200);
  }

  return (
    <div className="card">
      <h2>Pair with your mentor</h2>
      <p className="muted">Enter the pairing code your mentor gave you.</p>
      <form onSubmit={redeem}>
        <input
          placeholder="e.g. 6FD22-F62F2"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          style={{ textTransform: 'uppercase', letterSpacing: 2, fontWeight: 700 }}
          required
        />
        {err && <p style={{ color: 'var(--danger)' }}>{err}</p>}
        {msg && <p style={{ color: 'var(--success)' }}>{msg}</p>}
        <button className="btn" disabled={loading} type="submit">
          {loading ? 'Pairing…' : 'Redeem code'}
        </button>
      </form>
    </div>
  );
}
