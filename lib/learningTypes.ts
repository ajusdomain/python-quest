// D0 — Learning data contracts.
// Reconstructed to match the live Supabase schema (see docs/DATABASE-RECON.md).

export const CURRICULUM_VERSION = '2026.09' as const;
export type CurriculumVersion = typeof CURRICULUM_VERSION;

export type ChallengeType = 'run' | 'modify' | 'create' | 'complete' | 'debug' | 'mission';

// Normalized error taxonomy — must match the server-side allowlist in
// public.record_learning_attempt() exactly:
//   NONE, SYNTAX_ERROR, NAME_ERROR, TYPE_ERROR, INDENTATION_ERROR,
//   VALUE_ERROR, ZERO_DIVISION_ERROR, RUNTIME_ERROR, TIMEOUT,
//   WRONG_OUTPUT, UNKNOWN
export type LearningErrorType =
  | 'NONE'
  | 'SYNTAX_ERROR'
  | 'NAME_ERROR'
  | 'TYPE_ERROR'
  | 'INDENTATION_ERROR'
  | 'VALUE_ERROR'
  | 'ZERO_DIVISION_ERROR'
  | 'RUNTIME_ERROR'
  | 'TIMEOUT'
  | 'WRONG_OUTPUT'
  | 'UNKNOWN';

export interface ChallengeRef {
  curriculumVersion: CurriculumVersion;
  missionId: string;
  challengeId: string;
}

export interface LearningAttemptInput {
  curriculumVersion: CurriculumVersion;
  missionId: string;
  challengeId: string;
  challengeType: ChallengeType;
  startedAt: string; // ISO
  completedAt: string; // ISO
  success: boolean;
  hintsUsed: number;
  timeTakenSeconds: number;
  errorType: LearningErrorType;
  xpAwarded: number;
  idempotencyKey: string;
}

export interface LearningAttempt extends LearningAttemptInput {
  id: string;
  studentId: string;
  attemptNumber: number;
  createdAt: string;
}

export interface MissionSummary {
  missionId: string;
  attempts: number;
  successfulAttempts: number;
  xpAwarded: number;
  challengesTotal: number;
  challengesAttempted: number;
  challengesCompleted: number;
  challengesWithSuccess: number;
  missionCompleted: boolean;
}

// Shape returned by public.get_learning_activity_summary(p_student_id)
export interface LearningActivitySummary {
  totalAttempts: number;
  successfulAttempts: number;
  totalXp: number;
  hintsUsed: number;
  missionsCompleted: number;
  challengesCompleted: number;
  lastActivity: string | null;
  errorCounts: Partial<Record<LearningErrorType, number>>;
  missionSummaries: MissionSummary[];
}

// Raw snake_case row as returned by PostgREST
export interface LearningAttemptRow {
  id: string;
  student_id: string;
  curriculum_version: string;
  mission_id: string;
  challenge_id: string;
  challenge_type: string;
  attempt_number: number;
  started_at: string;
  completed_at: string | null;
  success: boolean;
  hints_used: number;
  time_taken_seconds: number | string;
  error_type: string | null;
  xp_awarded: number | null;
  idempotency_key: string | null;
  created_at: string;
}

export function rowToAttempt(row: LearningAttemptRow): LearningAttempt {
  return {
    id: row.id,
    studentId: row.student_id,
    curriculumVersion: row.curriculum_version as CurriculumVersion,
    missionId: row.mission_id,
    challengeId: row.challenge_id,
    challengeType: row.challenge_type as ChallengeType,
    attemptNumber: row.attempt_number,
    startedAt: row.started_at,
    completedAt: row.completed_at ?? row.created_at,
    success: row.success,
    hintsUsed: row.hints_used,
    timeTakenSeconds: Number(row.time_taken_seconds),
    errorType: (row.error_type ?? 'UNKNOWN') as LearningErrorType,
    xpAwarded: row.xp_awarded ?? 0,
    idempotencyKey: row.idempotency_key ?? '',
    createdAt: row.created_at,
  };
}
