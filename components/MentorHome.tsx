'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

interface StudentRow {
  id: string;
  name: string;
  pairedAt: string;
}

export function MentorHome({ students, mentorId }: { students: StudentRow[]; mentorId: string }) {
  const [code, setCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function generateCode() {
    setLoading(true);
    setError('');
    const supabase = createClient();
    const { data, error } = await supabase.rpc('generate_pairing_code');
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    // Function may return text or a row object
    setCode(typeof data === 'string' ? data : JSON.stringify(data));
  }

  return (
    <>
      <div className="card">
        <h1>Student pairing</h1>
        <p className="muted">
          Generate a pairing code and give it to your student. They enter it in the app to connect.
        </p>
        {code ? (
          <div style={{ textAlign: 'center', padding: '18px 0' }}>
            <div style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: 4, color: 'var(--accent-2)' }}>
              {code}
            </div>
            <p className="muted">Valid for 7 days. One use only.</p>
            <button className="btn secondary" onClick={() => setCode(null)}>Done</button>
          </div>
        ) : (
          <button className="btn" onClick={generateCode} disabled={loading}>
            {loading ? 'Generating…' : 'Generate pairing code'}
          </button>
        )}
        {error && <p style={{ color: 'var(--danger)' }}>{error}</p>}
      </div>

      <div className="card">
        <h2>Your students</h2>
        {students.length === 0 ? (
          <p className="muted">No students paired yet. Generate a code above and have your student redeem it.</p>
        ) : (
          <ul className="stage-list">
            {students.map((s) => (
              <li key={s.id}>
                <span className="stage-num">👦</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{s.name}</div>
                  <div className="muted" style={{ fontSize: '.8rem' }}>
                    Paired {new Date(s.pairedAt).toLocaleDateString()}
                  </div>
                </div>
                <a className="btn secondary small" href={`/mentor/student/${s.id}`}>
                  View progress
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
