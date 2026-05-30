/**
 * Signal weight configuration.
 *
 * Weights determine how much each feature contributes to the
 * final privacy level recommendation. These are policy-tuned
 * defaults that can be overridden per profile.
 */
import type { NormalizedSignal } from '../types.js'
import type { PolicyProfile } from '../types.js'

export interface SignalWeights {
  oracleRisk: number
  valueMagnitude: number
  patternAnomaly: number
  intentSignal: number
}

/** Balanced profile weights (default). */
export const BALANCED_WEIGHTS: SignalWeights = {
  oracleRisk: 0.35,
  valueMagnitude: 0.25,
  patternAnomaly: 0.2,
  intentSignal: 0.2,
}

/** Conservative profile — heavy emphasis on oracle risk. */
export const CONSERVATIVE_WEIGHTS: SignalWeights = {
  oracleRisk: 0.5,
  valueMagnitude: 0.2,
  patternAnomaly: 0.15,
  intentSignal: 0.15,
}

/** Aggressive profile — emphasizes value and intent, less on risk. */
export const AGGRESSIVE_WEIGHTS: SignalWeights = {
  oracleRisk: 0.2,
  valueMagnitude: 0.3,
  patternAnomaly: 0.25,
  intentSignal: 0.25,
}

/** Get weights for a policy profile. */
export function getWeights(profile: PolicyProfile): SignalWeights {
  switch (profile) {
    case 'conservative':
      return CONSERVATIVE_WEIGHTS
    case 'aggressive':
      return AGGRESSIVE_WEIGHTS
    case 'balanced':
    default:
      return BALANCED_WEIGHTS
  }
}

/**
 * Compute weighted score from normalized signals.
 * Returns a 0–100 aggregate.
 */
export function computeWeightedScore(
  signal: NormalizedSignal,
  weights: SignalWeights,
): number {
  const raw =
    weights.oracleRisk * signal.oracleRisk +
    weights.valueMagnitude * signal.valueMagnitude +
    weights.patternAnomaly * 0.5 + // placeholder — pattern anomaly is computed externally
    weights.intentSignal * signal.intentRisk

  // Scale to 0–100
  return Math.min(100, Math.round(raw * 100))
}
