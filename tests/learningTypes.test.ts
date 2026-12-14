import { describe, it, expect } from 'vitest';
import { rowToAttempt, CURRICULUM_VERSION } from '@/lib/learningTypes';
import type { LearningAttemptRow } from '@/lib/learningTypes';

describe('rowToAttempt', () => {
  it('maps a snake_case row to camelCase attempt', () => {
    const row: LearningAttemptRow = {
      id: 'abc',
      student_id: 'stu-1',
      curriculum_version: '2026.09',
      mission_id: 'escape-v21',
      challenge_id: 'wake',
      challenge_type: 'run',
      attempt_number: 3,
      started_at: '2026-10-02T10:00:00Z',
      completed_at: '2026-10-02T10:00:05Z',
      success: true,
      hints_used: 1,
      time_taken_seconds: '5.5',
      error_type: 'NONE',
      xp_awarded: 10,
      idempotency_key: 'key-1',
      created_at: '2026-10-02T10:00:06Z',
    };
    const a = rowToAttempt(row);
    expect(a.id).toBe('abc');
    expect(a.studentId).toBe('stu-1');
    expect(a.curriculumVersion).toBe(CURRICULUM_VERSION);
    expect(a.attemptNumber).toBe(3);
    expect(a.timeTakenSeconds).toBe(5.5);
    expect(a.errorType).toBe('NONE');
    expect(a.xpAwarded).toBe(10);
  });

  it('handles null completed_at/error_type/xp', () => {
    const row: LearningAttemptRow = {
      id: 'x',
      student_id: 's',
      curriculum_version: '2026.09',
      mission_id: 'm',
      challenge_id: 'c',
      challenge_type: 'run',
      attempt_number: 1,
      started_at: '2026-01-01T00:00:00Z',
      completed_at: null,
      success: false,
      hints_used: 0,
      time_taken_seconds: 0,
      error_type: null,
      xp_awarded: null,
      idempotency_key: null,
      created_at: '2026-01-01T00:00:01Z',
    };
    const a = rowToAttempt(row);
    expect(a.errorType).toBe('UNKNOWN');
    expect(a.xpAwarded).toBe(0);
    expect(a.completedAt).toBe(row.created_at);
  });
});
