/**
 * Level classifier — maps a 0–100 aggregate score to a privacy level (1–5).
 *
 * Thresholds are policy-configurable.
 */
import { PrivacyLevel } from '../types.js'
import type { PrivacyLevel as PL } from '../types.js'

export interface LevelThresholds {
  /** Score 0–T1 → Level 1 (Public). */
  t1: number
  /** Score T1–T2 → Level 2 (Pseudo-Private). */
  t2: number
  /** Score T2–T3 → Level 3 (Private). */
  t3: number
  /** Score T3–T4 → Level 4 (Ghost). */
  t4: number
  /** Score T4+ → Level 5 (Selective). */
}

export const DEFAULT_THRESHOLDS: LevelThresholds = {
  t1: 20,
  t2: 40,
  t3: 60,
  t4: 80,
}

/**
 * Classify a 0–100 score into a privacy level.
 */
export function classify(
  score: number,
  thresholds: LevelThresholds = DEFAULT_THRESHOLDS,
): PL {
  if (score <= thresholds.t1) return PrivacyLevel.PUBLIC
  if (score <= thresholds.t2) return PrivacyLevel.PSEUDO_PRIVATE
  if (score <= thresholds.t3) return PrivacyLevel.PRIVATE
  if (score <= thresholds.t4) return PrivacyLevel.GHOST
  return PrivacyLevel.SELECTIVE
}

/**
 * Compute scores for all 5 levels (for alternatives display).
 */
export function levelScores(
  weightedScore: number,
  thresholds: LevelThresholds = DEFAULT_THRESHOLDS,
): Record<PL, number> {
  // Distance-based scoring: how close the weighted score is
  // to the "center" of each level's range
  const ranges: { level: PL; min: number; max: number; center: number }[] = [
    { level: PrivacyLevel.PUBLIC, min: 0, max: thresholds.t1, center: thresholds.t1 / 2 },
    { level: PrivacyLevel.PSEUDO_PRIVATE, min: thresholds.t1, max: thresholds.t2, center: (thresholds.t1 + thresholds.t2) / 2 },
    { level: PrivacyLevel.PRIVATE, min: thresholds.t2, max: thresholds.t3, center: (thresholds.t2 + thresholds.t3) / 2 },
    { level: PrivacyLevel.GHOST, min: thresholds.t3, max: thresholds.t4, center: (thresholds.t3 + thresholds.t4) / 2 },
    { level: PrivacyLevel.SELECTIVE, min: thresholds.t4, max: 100, center: (thresholds.t4 + 100) / 2 },
  ]

  const result: Record<PL, number> = {
    [PrivacyLevel.PUBLIC]: 0,
    [PrivacyLevel.PSEUDO_PRIVATE]: 0,
    [PrivacyLevel.PRIVATE]: 0,
    [PrivacyLevel.GHOST]: 0,
    [PrivacyLevel.SELECTIVE]: 0,
  }

  for (const range of ranges) {
    const distance = Math.abs(weightedScore - range.center)
    const rangeWidth = (range.max - range.min) || 1
    result[range.level] = Math.round(Math.max(0, 100 - (distance / rangeWidth) * 100))
  }

  return result
}
