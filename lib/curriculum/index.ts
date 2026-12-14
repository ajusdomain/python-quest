import { escapeV21 } from './escape-v21';
import { robotEnergyV22 } from './robot-energy-v22';
import { robotFactoryV22 } from './robot-factory-v22';
import { robotMemoryV22 } from './robot-memory-v22';
import { securityDoorV22 } from './security-door-v22';
import type { MissionContent } from './types';
import { CURRICULUM_VERSION } from '../learningTypes';

export const MISSIONS: MissionContent[] = [
  escapeV21,
  robotEnergyV22,
  robotFactoryV22,
  robotMemoryV22,
  securityDoorV22,
];

export const CATALOG_VERSION = CURRICULUM_VERSION;

export function getMission(missionId: string): MissionContent | undefined {
  return MISSIONS.find((m) => m.id === missionId);
}

export function getChallenge(missionId: string, challengeId: string) {
  return getMission(missionId)?.challenges.find((c) => c.id === challengeId);
}

/** All challenges flattened, in catalog order. */
export function allChallenges() {
  return MISSIONS.flatMap((m) =>
    m.challenges.map((c, i) => ({
      missionId: m.id,
      challengeId: c.id,
      type: c.type,
      rewardXp: rewardFor(m.id, c.id),
      maxHints: MAX_HINTS[m.id]?.[c.id] ?? c.hints.length,
      stageIndex: i,
    }))
  );
}

// max_hints mirrors learning_challenge_catalog (curriculum 2026.09).
const MAX_HINTS: Record<string, Record<string, number>> = {
  'escape-v21': { wake: 1, speak: 2, introduce: 2 },
  'robot-energy-v22': { display: 1, boost: 1, 'add-energy': 1, remaining: 1, 'door-power': 1 },
  'robot-factory-v22': { repeat: 1, 'five-robots': 1, 'complete-loop': 1, 'write-loop': 1, 'factory-mission': 1 },
  'robot-memory-v22': { 'meet-variable': 1, 'change-name': 1, 'two-variables': 1, 'power-boost': 1, 'memory-mission': 1 },
  'security-door-v22': { ready: 1, 'low-battery': 1, 'complete-condition': 1, 'write-condition': 1, 'security-mission': 1 },
};

// XP rewards mirror learning_challenge_catalog (curriculum 2026.09).
const REWARDS: Record<string, Record<string, number>> = {
  'escape-v21': { wake: 0, speak: 10, introduce: 20 },
  'robot-energy-v22': { display: 0, boost: 10, 'add-energy': 10, remaining: 20, 'door-power': 30 },
  'robot-factory-v22': { repeat: 0, 'five-robots': 10, 'complete-loop': 10, 'write-loop': 20, 'factory-mission': 30 },
  'robot-memory-v22': { 'meet-variable': 0, 'change-name': 10, 'two-variables': 0, 'power-boost': 20, 'memory-mission': 30 },
  'security-door-v22': { ready: 0, 'low-battery': 0, 'complete-condition': 10, 'write-condition': 20, 'security-mission': 30 },
};

export function rewardFor(missionId: string, challengeId: string): number {
  return REWARDS[missionId]?.[challengeId] ?? 0;
}

export function maxHintsFor(missionId: string, challengeId: string): number {
  return MAX_HINTS[missionId]?.[challengeId] ?? 0;
}
