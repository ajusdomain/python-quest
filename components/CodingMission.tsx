'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { runPython } from '@/lib/python/runner';
import { submitLearningAttempt, newIdempotencyKey } from '@/lib/learningAttempts';
import { enqueueAttempt } from '@/lib/offline/db';
import { CURRICULUM_VERSION, type LearningErrorType } from '@/lib/learningTypes';
import { getChallenge as findChallenge, getMission } from '@/lib/curriculum';
import type { ChallengeContent, MissionContent } from '@/lib/curriculum/types';
import { rewardFor, maxHintsFor } from '@/lib/curriculum';

interface Props {
  missionId: string;
  challengeId: string;
}

type Phase = 'idle' | 'running' | 'ran' | 'passed' | 'submitted';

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
  const [xpEarned, setXpEarned] = useState(0);
  const [notice, setNotice] = useState('');
  const [userId, setUserId] = useState<string | null>(null);

  const startedAt = useRef<Date>(new Date());
  const idempotencyKey = useRef<string>(newIdempotencyKey());
  const lastRunOk = useRef<boolean | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
  }, []);

  useEffect(() => {
    if (content && !code) {
      setCode(content.starterCode);
      startedAt.current = new Date();
      idempotencyKey.current = newIdempotencyKey();
      setHintsUsed(0);
      setPhase('idle');
      setOutput('');
      setXpEarned(0);
      setNotice('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content?.id]);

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

  async function handleRun() {
    setPhase('running');
    setOutput('');
    setErrorMsg('');
    setOutputError(false);
    const result = await runPython(code);
    setOutput(result.stdout || (result.stderr ? '' : '(no output)'));
    if (!result.ok) {
      setOutputError(true);
      setErrorMsg(result.error ?? 'Error');
      setErrorType(result.errorType ?? 'RUNTIME_ERROR');
      lastRunOk.current = false;
      setPhase('ran');
      return;
    }
    lastRunOk.current = true;
    setErrorType('NONE');

    // Auto-grade: compare trimmed stdout to expected output.
    const expected = content?.expectedOutput;
    if (expected !== undefined) {
      const got = (result.stdout ?? '').trim();
      const want = expected.trim();
      if (got === want) {
        setPhase('passed');
        setNotice(`Correct! Expected output matched. Submit to earn ${xpForChallenge} XP.`);
      } else {
        setPhase('ran');
        setNotice(
          got === ''
            ? 'Your program produced no output. Did you use print() with the exact text?'
            : 'Output does not match yet. Compare carefully — spaces, capitals and punctuation matter.'
        );
        setErrorType(got === '' ? 'EMPTY_OUTPUT' : 'WRONG_OUTPUT');
      }
    } else {
      setPhase('ran');
    }
  }

  async function handleSubmit() {
    if (!userId) return;
    const success = phase === 'passed';
    const completedAt = new Date();
    const timeTaken = (completedAt.getTime() - startedAt.current.getTime()) / 1000;
    const supabase = createClient();

    const base = {
      userId,
      key: idempotencyKey.current,
      missionId,
      challengeId,
      challengeType: content!.type,
      startedAt: startedAt.current.toISOString(),
      completedAt: completedAt.toISOString(),
      success,
      hintsUsed,
      timeTakenSeconds: timeTaken,
      errorType: success ? 'NONE' : errorType,
      xpAwarded: success ? xpForChallenge : 0,
    };

    setPhase('submitted');

    try {
      const result = await submitLearningAttempt(supabase, {
        missionId,
        challengeId,
        challengeType: content!.type,
        startedAt: startedAt.current,
        completedAt,
        success,
        hintsUsed,
        timeTakenSeconds: timeTaken,
        errorType: success ? 'NONE' : errorType,
        idempotencyKey: idempotencyKey.current,
      });

      if (result.ok) {
        setXpEarned(success ? xpForChallenge : 0);
        setNotice(
          success
            ? result.duplicate
              ? 'Already recorded — nice work!'
              : `Mission recorded! +${xpForChallenge} XP`
            : 'Attempt recorded. Keep trying!'
        );
        return;
      }
      throw new Error(result.error ?? 'submit failed');
    } catch {
      // Offline or network failure — queue locally (D4).
      try {
        await enqueueAttempt(base);
        setNotice('Saved offline — will sync when you are back online.');
      } catch {
        setNotice('Could not save this attempt. Check your connection and try again.');
        setPhase('passed');
      }
    }
  }

  function revealHint() {
    if (hintsUsed >= maxHints) return;
    setHintsUsed((h) => h + 1);
  }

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
          <button className="btn" onClick={handleRun} disabled={phase === 'running' || phase === 'submitted'}>
            {phase === 'running' ? 'Running…' : '▶ Run'}
          </button>
          <button
            className="btn secondary"
            onClick={() => setCode(content.starterCode)}
            disabled={phase === 'submitted'}
          >
            Reset
          </button>
        </div>

        {(output || errorMsg || notice) && (
          <div style={{ marginTop: 14 }}>
            <h3>Output</h3>
            {output && <div className={`output-box ${outputError ? 'error' : ''}`}>{output}</div>}
            {errorMsg && <div className="output-box error">{errorMsg}</div>}
            {notice && <p style={{ marginTop: 8 }}>{notice}</p>}
          </div>
        )}

        {phase === 'passed' && (
          <button className="btn success" style={{ marginTop: 14 }} onClick={handleSubmit}>
            Submit solution — earn {xpForChallenge} XP
          </button>
        )}
        {phase === 'submitted' && (
          <p className="muted" style={{ marginTop: 14 }}>
            {xpEarned > 0 ? `+${xpEarned} XP earned!` : 'Attempt saved.'}
          </p>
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
        {nextChallenge && phase === 'submitted' && (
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
