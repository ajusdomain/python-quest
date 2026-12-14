// D4 — offline attempt synchronisation.
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  listPendingAttempts,
  updateAttempt,
  type QueuedAttempt,
} from './db';
import { submitLearningAttempt } from '../learningAttempts';
import type { ChallengeType, LearningErrorType } from '../learningTypes';

export interface SyncResult {
  synced: number;
  failed: number;
  remaining: number;
}

/** Push all pending/failed queued attempts for a user to Supabase. */
export async function syncPendingAttempts(
  supabase: SupabaseClient,
  userId: string
): Promise<SyncResult> {
  const pending = await listPendingAttempts(userId);
  let synced = 0;
  let failed = 0;

  for (const a of pending) {
    const result = await submitLearningAttempt(supabase, {
      missionId: a.missionId,
      challengeId: a.challengeId,
      challengeType: a.challengeType as ChallengeType,
      startedAt: new Date(a.startedAt),
      completedAt: new Date(a.completedAt),
      success: a.success,
      hintsUsed: a.hintsUsed,
      timeTakenSeconds: a.timeTakenSeconds,
      errorType: a.errorType as LearningErrorType,
      idempotencyKey: a.key,
    });

    if (result.ok) {
      await updateAttempt(a.key, { status: 'synced' });
      synced++;
    } else {
      await updateAttempt(a.key, {
        status: 'failed',
        attempts: a.attempts + 1,
        lastError: result.error,
      });
      failed++;
    }
  }

  const remaining = (await listPendingAttempts(userId)).length;
  return { synced, failed, remaining };
}

export function describeAttemptStatus(a: QueuedAttempt): string {
  switch (a.status) {
    case 'synced':
      return 'Synced';
    case 'pending':
      return 'Pending sync';
    case 'failed':
      return `Sync failed (${a.attempts}x)`;
  }
}
