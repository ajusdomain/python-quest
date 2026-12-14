import type { SupabaseClient } from '@supabase/supabase-js';
import {
  CURRICULUM_VERSION,
  type ChallengeType,
  type LearningAttemptInput,
  type LearningErrorType,
} from './learningTypes';
import { rewardFor } from './curriculum';

export interface SubmitAttemptParams {
  missionId: string;
  challengeId: string;
  challengeType: ChallengeType;
  startedAt: Date;
  completedAt: Date;
  success: boolean;
  hintsUsed: number;
  timeTakenSeconds: number;
  errorType: LearningErrorType;
  /** Client-side idempotency key (UUID). Generated once per attempt. */
  idempotencyKey: string;
}

export interface SubmitAttemptResult {
  ok: boolean;
  /** true when the server recognised a duplicate idempotency key */
  duplicate?: boolean;
  error?: string;
}

/**
 * D1 — record a learning attempt via public.record_learning_attempt().
 * The RPC runs server-side in Postgres: it validates the authenticated
 * student identity, assigns attempt_number, and writes challenge_completions
 * for first successful completions. The browser never writes tables directly.
 */
export async function submitLearningAttempt(
  supabase: SupabaseClient,
  params: SubmitAttemptParams
): Promise<SubmitAttemptResult> {
  const xpAwarded = params.success
    ? rewardFor(params.missionId, params.challengeId)
    : 0;

  const { error } = await supabase.rpc('record_learning_attempt', {
    p_curriculum_version: CURRICULUM_VERSION,
    p_mission_id: params.missionId,
    p_challenge_id: params.challengeId,
    p_challenge_type: params.challengeType,
    p_started_at: params.startedAt.toISOString(),
    p_completed_at: params.completedAt.toISOString(),
    p_success: params.success,
    p_hints_used: params.hintsUsed,
    p_time_taken_seconds: params.timeTakenSeconds,
    p_error_type: params.errorType,
    p_xp_awarded: xpAwarded,
    p_idempotency_key: params.idempotencyKey,
  });

  if (!error) return { ok: true };

  // Idempotent replay: the server already recorded this key.
  const msg = `${error.message} ${error.details ?? ''} ${error.hint ?? ''}`;
  if (/duplicate|unique|idempotency/i.test(msg)) {
    return { ok: true, duplicate: true };
  }
  return { ok: false, error: error.message };
}

export function newIdempotencyKey(): string {
  // record_learning_attempt requires an RFC-4122 UUID v4 idempotency key.
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Re-export for convenience
export type { LearningAttemptInput };
