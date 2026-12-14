import type { ChallengeType } from '../learningTypes';

export interface ChallengeContent {
  id: string;
  type: ChallengeType;
  title: string;
  /** Short narrative shown to the student. */
  story: string;
  /** What the student must do, in plain language. */
  instructions: string;
  /** Code pre-loaded into the editor. */
  starterCode: string;
  /**
   * For auto-graded challenges: stdout the program must produce
   * (compared trimmed). Omit for challenges graded by the mentor.
   */
  expectedOutput?: string;
  /** Hint texts, revealed one at a time. Length should be <= catalog max_hints. */
  hints: string[];
}

export interface MissionContent {
  id: string;
  title: string;
  subtitle: string;
  /** Malayalam translation of the subtitle (student's second language). */
  subtitleMl?: string;
  /** Robot/story framing for the mission. */
  narrative: string;
  challenges: ChallengeContent[];
}
