'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { listAttempts } from '@/lib/offline/db';
import { syncPendingAttempts } from '@/lib/offline/sync';

export function SyncBadge({ userId }: { userId: string }) {
  const [pending, setPending] = useState(0);
  const [failed, setFailed] = useState(0);
  const [online, setOnline] = useState(true);

  async function refresh() {
    try {
      const all = await listAttempts(userId);
      setPending(all.filter((a) => a.status === 'pending').length);
      setFailed(all.filter((a) => a.status === 'failed').length);
    } catch {
      /* IndexedDB unavailable */
    }
  }

  useEffect(() => {
    setOnline(navigator.onLine);
    refresh();
    const on = () => { setOnline(true); doSync(); };
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    const iv = setInterval(refresh, 15000);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
      clearInterval(iv);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  async function doSync() {
    const supabase = createClient();
    await syncPendingAttempts(supabase, userId);
    refresh();
  }

  const total = pending + failed;
  const cls = !online ? 'warn' : failed > 0 ? 'danger' : total > 0 ? 'warn' : 'success';
  const label = !online
    ? 'Offline'
    : failed > 0
      ? `${failed} sync failed`
      : total > 0
        ? `${total} pending sync`
        : 'All synced';

  return (
    <span className={`chip ${cls}`} title={label} onClick={total > 0 ? doSync : undefined} style={total > 0 ? { cursor: 'pointer' } : undefined}>
      <span className={`sync-dot ${cls}`} />
      {label}
    </span>
  );
}

export function TopBar({
  title,
  userId,
  xp,
  homeHref = '/',
}: {
  title: string;
  userId?: string;
  xp?: number;
  homeHref?: string;
}) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="topbar">
      <a href={homeHref} className="brand" style={{ color: 'var(--text)' }}>
        ◈ {title}
      </a>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {xp !== undefined && <span className="xp-badge">{xp} XP</span>}
        {userId && <SyncBadge userId={userId} />}
        <div style={{ position: 'relative' }}>
          <button
            className="btn secondary small"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Menu"
          >
            ☰
          </button>
          {menuOpen && (
            <div
              className="card"
              style={{
                position: 'absolute',
                right: 0,
                top: 44,
                zIndex: 50,
                minWidth: 160,
                padding: 8,
                margin: 0,
              }}
            >
              <a href="/progress" className="btn secondary small" style={{ display: 'block', marginBottom: 6 }}>
                My progress
              </a>
              <button className="btn secondary small" style={{ width: '100%' }} onClick={signOut}>
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
