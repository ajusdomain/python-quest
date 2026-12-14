import { describe, it, expect } from 'vitest';
import { MISSIONS, allChallenges, rewardFor, maxHintsFor, getChallenge } from '@/lib/curriculum';
import { CURRICULUM_VERSION } from '@/lib/learningTypes';

// Expected catalog shape verified against live Supabase
// learning_challenge_catalog (curriculum 2026.09).
const EXPECTED: Record<string, Record<string, { type: string; xp: number; hints: number }>> = {
  'escape-v21': {
    wake: { type: 'run', xp: 0, hints: 1 },
    speak: { type: 'modify', xp: 10, hints: 2 },
    introduce: { type: 'create', xp: 20, hints: 2 },
  },
  'robot-energy-v22': {
    display: { type: 'run', xp: 0, hints: 1 },
    boost: { type: 'modify', xp: 10, hints: 1 },
    'add-energy': { type: 'run', xp: 10, hints: 1 },
    remaining: { type: 'create', xp: 20, hints: 1 },
    'door-power': { type: 'mission', xp: 30, hints: 1 },
  },
  'robot-factory-v22': {
    repeat: { type: 'run', xp: 0, hints: 1 },
    'five-robots': { type: 'modify', xp: 10, hints: 1 },
    'complete-loop': { type: 'complete', xp: 10, hints: 1 },
    'write-loop': { type: 'create', xp: 20, hints: 1 },
    'factory-mission': { type: 'mission', xp: 30, hints: 1 },
  },
  'robot-memory-v22': {
    'meet-variable': { type: 'run', xp: 0, hints: 1 },
    'change-name': { type: 'modify', xp: 10, hints: 1 },
    'two-variables': { type: 'run', xp: 0, hints: 1 },
    'power-boost': { type: 'modify', xp: 20, hints: 1 },
    'memory-mission': { type: 'mission', xp: 30, hints: 1 },
  },
  'security-door-v22': {
    ready: { type: 'run', xp: 0, hints: 1 },
    'low-battery': { type: 'modify', xp: 0, hints: 1 },
    'complete-condition': { type: 'complete', xp: 10, hints: 1 },
    'write-condition': { type: 'create', xp: 20, hints: 1 },
    'security-mission': { type: 'mission', xp: 30, hints: 1 },
  },
};

describe('curriculum matches live catalog', () => {
  it('has all 5 missions and 23 challenges', () => {
    expect(MISSIONS).toHaveLength(5);
    expect(allChallenges()).toHaveLength(23);
  });

  it('curriculum version is 2026.09', () => {
    expect(CURRICULUM_VERSION).toBe('2026.09');
  });

  for (const [missionId, challenges] of Object.entries(EXPECTED)) {
    it(`mission ${missionId} matches catalog`, () => {
      const mission = MISSIONS.find((m) => m.id === missionId)!;
      expect(mission).toBeDefined();
      expect(mission.challenges).toHaveLength(Object.keys(challenges).length);
      for (const [challengeId, meta] of Object.entries(challenges)) {
        const c = getChallenge(missionId, challengeId);
        expect(c, `${missionId}/${challengeId} exists`).toBeDefined();
        expect(c!.type).toBe(meta.type);
        expect(rewardFor(missionId, challengeId)).toBe(meta.xp);
        expect(maxHintsFor(missionId, challengeId)).toBe(meta.hints);
        expect(c!.hints.length).toBeGreaterThanOrEqual(meta.hints);
        expect(c!.expectedOutput).toBeTruthy();
        expect(c!.starterCode).toBeTruthy();
      }
    });
  }
});
