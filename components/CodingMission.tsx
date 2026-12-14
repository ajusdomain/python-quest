'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { runPython } from '@/lib/python/runner';
import { submitLearningAttempt, newIdempotencyKey } from '@/lib/learningAttempts';
import { enqueueAttempt } from '@/lib/offline/db';
import { CURRICULUM_VERSION, type LearningErrorType } from '@/lib/learningTypes';
import type { ChallengeContent, MissionContent } from '@/lib/curriculum/types';
import { rewardFor, maxHintsFor, getChallenge as findChallenge, getMission } from '@/lib/curriculum';

interface Props {
  missionId: string;
  challengeId: string;
}

type Phase = 'idle' | 'running' | 'ran' | 'passed';

export function CodingMission({ missionId, challengeId }: Props) {
  const mission = getMission(missionId);
  const challenge = findChallenge(missionId, challengeId);
  const [missionContent, setMissionContent] = useState<MissionContent | null>(mission ?? null);
  const [content, setContent] = useState<ChallengeContent | null>(challenge ?? null);

  const [code, setCode] = useState('');
  const [output, setOutput] = useState('');
  const [outputError, setOutputError] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [errorType, setErrorType] = useState<LearningErrorType>('NONE');
  const [hintsUsed, setHintsUsed] = useState(0);
  const [notice, setNotice] = useState('');
  const [userId, setUserId] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<'idle' | 'saving' | 'saved' | 'queued'>('idle');

  const startedAt = useRef<Date>(new Date());
  const runCount = useRef(0);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
  }, []);

  const draftKey = `pq-draft-${missionId}-${challengeId}`;

  useEffect(() => {
    if (content && !code) {
      // Restore any locally saved draft; otherwise use starter code.
      let draft: string | null = null;
      try {
        draft = window.localStorage.getItem(draftKey);
      } catch { /* storage unavailable */ }
      setCode(draft ?? content.starterCode);
      startedAt.current = new Date();
      setHintsUsed(0);
      setPhase('idle');
      setOutput('');
      setNotice('');
      runCount.current = 0;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content?.id]);

  // Persist editor draft locally (offline-safe, per challenge).
  useEffect(() => {
    if (!code) return;
    try {
      window.localStorage.setItem(draftKey, code);
    } catch { /* storage unavailable */ }
  }, [code, draftKey]);

  const maxHints = useMemo(
    () => (missionId && challengeId ? maxHintsFor(missionId, challengeId) : 0),
    [missionId, challengeId]
  );

  if (!missionContent || !content) {
    return <div className="card"><p>Challenge not found.</p></div>;
  }

  const challengeIndex = missionContent.challenges.findIndex((c) => c.id === challengeId);
  const nextChallenge = missionContent.challenges[challengeIndex + 1];
  const xpForChallenge = rewardFor(missionId, challengeId);

  /** Record one learning attempt (D1). Runs async after each execution. */
  async function recordAttempt(opts: {
    success: boolean;
    errType: LearningErrorType;
    runStartedAt: Date;
    runCompletedAt: Date;
  }) {
    if (!userId) return;
    const timeTaken = (opts.runCompletedAt.getTime() - opts.runStartedAt.getTime()) / 1000;
    const supabase = createClient();
    const idempotencyKey = newIdempotencyKey();

    setSyncState('saving');
    try {
      const result = await submitLearningAttempt(supabase, {
        missionId,
        challengeId,
        challengeType: content!.type,
        startedAt: opts.runStartedAt,
        completedAt: opts.runCompletedAt,
        success: opts.success,
        hintsUsed,
        timeTakenSeconds: Math.min(timeTaken, 86400),
        errorType: opts.errType,
        idempotencyKey,
      });

      if (!result.ok) throw new Error(result.error ?? 'submit failed');

      // First successful completion → ensure challenge_completions row exists
      // (idempotent; the DB may also maintain this via trigger — ignore conflicts).
      if (opts.success) {
        try {
          await supabase
            .from('challenge_completions')
            .upsert(
              {
                student_id: userId,
                curriculum_version: CURRICULUM_VERSION,
                mission_id: missionId,
                challenge_id: challengeId,
                xp_awarded: xpForChallenge,
                completed_at: opts.runCompletedAt.toISOString(),
              },
              { onConflict: 'student_id,curriculum_version,mission_id,challenge_id', ignoreDuplicates: true }
            );
        } catch {
          // Direct writes may be restricted; the attempt record is authoritative.
        }
      }

      setSyncState('saved');
    } catch {
      // Offline or network failure — queue locally (D4).
      try {
        await enqueueAttempt({
          key: idempotencyKey,
          userId,
          missionId,
          challengeId,
          challengeType: content!.type,
          startedAt: opts.runStartedAt.toISOString(),
          completedAt: opts.runCompletedAt.toISOString(),
          success: opts.success,
          hintsUsed,
          timeTakenSeconds: Math.min(timeTaken, 86400),
          errorType: opts.errType,
          xpAwarded: opts.success ? xpForChallenge : 0,
        });
        setSyncState('queued');
      } catch {
        setSyncState('idle');
      }
    }
  }

  async function handleRun() {
    setPhase('running');
    setOutput('');
    setErrorMsg('');
    setOutputError(false);
    setSyncState('idle');
    const runStartedAt = new Date();
    runCount.current += 1;

    const result = await runPython(code);
    const runCompletedAt = new Date();
    setOutput(result.stdout || (result.stderr ? '' : '(no output)'));

    let success = false;
    let err: LearningErrorType = 'NONE';

    if (!result.ok) {
      setOutputError(true);
      setErrorMsg(result.error ?? 'Error');
      err = result.errorType ?? 'RUNTIME_ERROR';
      setErrorType(err);
      setPhase('ran');
    } else {
      setErrorType('NONE');
      const expected = content?.expectedOutput;
      if (expected !== undefined) {
        const got = (result.stdout ?? '').trim();
        const want = expected.trim();
        if (got === want) {
          success = true;
          setPhase('passed');
          setNotice(`Correct! Expected output matched.${xpForChallenge > 0 ? ` You earned ${xpForChallenge} XP.` : ''}`);
        } else {
          err = got === '' ? 'WRONG_OUTPUT' : 'WRONG_OUTPUT';
          setErrorType(err);
          setPhase('ran');
          setNotice(
            got === ''
              ? 'Your program produced no output. Did you use print() with the exact text?'
              : 'Output does not match yet. Compare carefully — spaces, capitals and punctuation matter.'
          );
        }
      } else {
        setPhase('ran');
      }
    }

    // D1: every run is a learning attempt — record asynchronously.
    void recordAttempt({ success, errType: success ? 'NONE' : err, runStartedAt, runCompletedAt });
  }

  function revealHint() {
    if (hintsUsed >= maxHints) return;
    setHintsUsed((h) => h + 1);
  }

  const syncLabel =
    syncState === 'saving' ? 'Saving attempt…'
    : syncState === 'saved' ? 'Attempt saved ✓'
    : syncState === 'queued' ? 'Saved offline — will sync later'
    : '';

  return (
    <div>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h2 style={{ marginBottom: 4 }}>{content.title}</h2>
            <span className="chip">{content.type}</span>{' '}
            <span className="chip">Stage {challengeIndex + 1}/{missionContent.challenges.length}</span>{' '}
            {xpForChallenge > 0 && <span className="chip success">+{xpForChallenge} XP</span>}
          </div>
        </div>
        <p style={{ marginTop: 12 }}>{content.story}</p>
        {missionContent.subtitleMl && (
          <p className="muted" style={{ fontSize: '.85rem' }}>മലയാളം: {missionContent.subtitleMl}</p>
        )}
        <p className="muted">{content.instructions}</p>
      </div>

      <div className="card">
        <textarea
          className="code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          spellCheck={false}
          aria-label="Python code editor"
        />
        <div className="btn-row" style={{ marginTop: 10 }}>
          <button className="btn" onClick={handleRun} disabled={phase === 'running'}>
            {phase === 'running' ? 'Running…' : '▶ Run'}
          </button>
          <button className="btn secondary" onClick={() => setCode(content.starterCode)}>
            Reset
          </button>
        </div>

        {(output || errorMsg || notice || syncLabel) && (
          <div style={{ marginTop: 14 }}>
            <h3>Output</h3>
            {output && <div className={`output-box ${outputError ? 'error' : ''}`}>{output}</div>}
            {errorMsg && <div className="output-box error">{errorMsg}</div>}
            {notice && <p style={{ marginTop: 8 }}>{notice}</p>}
            {syncLabel && <p className="muted" style={{ fontSize: '.85rem' }}>{syncLabel}</p>}
          </div>
        )}
      </div>

      <div className="card">
        <h3>Hints ({hintsUsed}/{maxHints})</h3>
        {content.hints.slice(0, hintsUsed).map((h, i) => (
          <div className="hint-box" key={i}>💡 {h}</div>
        ))}
        {hintsUsed < maxHints ? (
          <button className="btn secondary small" style={{ marginTop: 10 }} onClick={revealHint}>
            Show hint
          </button>
        ) : (
          <p className="muted" style={{ fontSize: '.85rem' }}>No more hints — you can do it!</p>
        )}
      </div>

      <div className="card">
        <h3>Mission stages</h3>
        <ol className="stage-list" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {missionContent.challenges.map((c, i) => (
            <li key={c.id}>
              <a href={`/missions/${missionId}/${c.id}`} style={{ flex: 1, color: 'var(--text)' }}>
                {i + 1}. {c.title}
              </a>
              <span className="chip">{c.type}</span>
            </li>
          ))}
        </ol>
        {nextChallenge && phase === 'passed' && (
          <a className="btn" style={{ marginTop: 14, display: 'block' }} href={`/missions/${missionId}/${nextChallenge.id}`}>
            Next stage →
          </a>
        )}
        <a className="btn secondary" style={{ marginTop: 10, display: 'block' }} href={`/missions/${missionId}`}>
          ← Back to stages
        </a>
      </div>
    </div>
  );
}
