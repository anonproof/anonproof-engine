/**
 * Core types for the AnonProof privacy decision engine.
 */
import { z } from 'zod'

/** The 5 privacy levels. */
export const PrivacyLevel = {
  PUBLIC: 1,
  PSEUDO_PRIVATE: 2,
  PRIVATE: 3,
  GHOST: 4,
  SELECTIVE: 5,
} as const

export type PrivacyLevel = (typeof PrivacyLevel)[keyof typeof PrivacyLevel]

/** Human-readable privacy level labels. */
export const PRIVACY_LEVEL_LABELS: Record<PrivacyLevel, string> = {
  [PrivacyLevel.PUBLIC]: 'Public',
  [PrivacyLevel.PSEUDO_PRIVATE]: 'Pseudo-Private',
  [PrivacyLevel.PRIVATE]: 'Private',
  [PrivacyLevel.GHOST]: 'Ghost',
  [PrivacyLevel.SELECTIVE]: 'Selective',
}

/** Policy profile — tunes the engine's conservatism. */
export type PolicyProfile = 'conservative' | 'balanced' | 'aggressive'

/** Transaction signal input to the engine. */
export const SignalSchema = z.object({
  recipient: z.string().startsWith('0x'),
  amount: z.bigint().min(0n),
  chain: z.number(),
  oracleScore: z.number().min(0).max(100).optional(),
  oracleConfidence: z.number().min(0).max(1).optional(),
  privacyScore: z.number().min(0).max(1000).optional(),
  userIntent: z.enum(['send', 'pay', 'donate', 'invest', 'save', 'other']).optional(),
  metadata: z.record(z.unknown()).optional(),
})

export type Signal = z.infer<typeof SignalSchema>

/** Decision output from the engine. */
export interface Decision {
  /** Recommended privacy level (1–5). */
  level: PrivacyLevel
  /** Confidence in the recommendation (0.0–1.0). */
  confidence: number
  /** Human-readable justification. */
  justification: string
  /** Alternative levels with scores (for user override). */
  alternatives: { level: PrivacyLevel; score: number }[]
  /** Which signals most influenced the decision. */
  factors: string[]
  /** Policy profile used. */
  profile: PolicyProfile
}

/** Decision trace — for explainability/debugging. */
export interface DecisionTrace {
  signal: Signal
  normalized: NormalizedSignal
  ruleResults: { ruleName: string; matched: boolean; output?: string }[]
  weightedScore: number
  levelScores: Record<PrivacyLevel, number>
  decision: Decision
}

/** Normalized feature vector. */
export interface NormalizedSignal {
  valueMagnitude: number // 0–1, normalized by log scale
  oracleRisk: number // 0–1
  privacyScoreNorm: number // 0–1 (inverted: high score = low concern)
  intentRisk: number // 0–1 based on intent type
}
