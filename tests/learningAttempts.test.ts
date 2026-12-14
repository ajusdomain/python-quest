import { describe, it, expect, vi } from 'vitest';
import { submitLearningAttempt, newIdempotencyKey } from '@/lib/learningAttempts';
import type { SupabaseClient } from '@supabase/supabase-js';

function mockSupabase(rpcImpl: (name: string, args: Record<string, unknown>) => Promise<{ error: unknown }>) {
  return {
    rpc: vi.fn((name: string, args: Record<string, unknown>) => rpcImpl(name, args)),
  } as unknown as SupabaseClient;
}

const base = {
  missionId: 'escape-v21',
  challengeId: 'introduce',
  challengeType: 'create' as const,
  startedAt: new Date('2026-10-02T10:00:00Z'),
  completedAt: new Date('2026-10-02T10:01:00Z'),
  success: true,
  hintsUsed: 1,
  timeTakenSeconds: 60,
  errorType: 'NONE' as const,
  idempotencyKey: 'test-key-1',
};

describe('submitLearningAttempt', () => {
  it('calls record_learning_attempt with catalog reward XP', async () => {
    let captured: Record<string, unknown> | null = null;
    const sb = mockSupabase(async (_n, args) => {
      captured = args;
      return { error: null };
    });
    const res = await submitLearningAttempt(sb, base);
    expect(res.ok).toBe(true);
    expect(captured).toMatchObject({
      p_curriculum_version: '2026.09',
      p_mission_id: 'escape-v21',
      p_challenge_id: 'introduce',
      p_success: true,
      p_hints_used: 1,
      p_xp_awarded: 20, // introduce = 20 XP
      p_idempotency_key: 'test-key-1',
    });
  });

  it('sends xp_awarded=0 for failed attempts', async () => {
    let captured: Record<string, unknown> | null = null;
    const sb = mockSupabase(async (_n, args) => {
      captured = args;
      return { error: null };
    });
    await submitLearningAttempt(sb, { ...base, success: false });
    expect(captured!.p_xp_awarded).toBe(0);
  });

  it('treats duplicate-key errors as ok (idempotent)', async () => {
    const sb = mockSupabase(async () => ({
      error: { message: 'duplicate key value violates unique constraint', details: '', hint: '' },
    }));
    const res = await submitLearningAttempt(sb, base);
    expect(res.ok).toBe(true);
    expect(res.duplicate).toBe(true);
  });

  it('returns error on real failures', async () => {
    const sb = mockSupabase(async () => ({
      error: { message: 'permission denied', details: '', hint: '' },
    }));
    const res = await submitLearningAttempt(sb, base);
    expect(res.ok).toBe(false);
    expect(res.error).toContain('permission denied');
  });
});

describe('newIdempotencyKey', () => {
  it('generates unique keys', () => {
    expect(newIdempotencyKey()).not.toBe(newIdempotencyKey());
  });
});
