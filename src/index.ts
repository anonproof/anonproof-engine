/**
 * @anonproof/engine
 *
 * Adaptive privacy decision engine — the brain of AnonProof.
 * Converts transaction signals into 5-level privacy recommendations.
 */
export { PrivacyEngine } from './engine.js'
export type { EngineConfig } from './engine.js'

export {
  PrivacyLevel,
  PRIVACY_LEVEL_LABELS,
  SignalSchema,
} from './types.js'
export type {
  Signal,
  Decision,
  DecisionTrace,
  NormalizedSignal,
  PolicyProfile,
} from './types.js'

// Rules
export {
  OFACRule,
  ThresholdRule,
  CEXRule,
  HighValueRule,
  PluginRule,
} from './rules/index.js'
export type { Rule } from './rules/index.js'

// Scorer
export { normalizeSignal, normalizeValue, normalizeOracleRisk } from './scorer/normalize.js'
export { computeWeightedScore, getWeights, BALANCED_WEIGHTS, CONSERVATIVE_WEIGHTS, AGGRESSIVE_WEIGHTS } from './scorer/weights.js'
export type { SignalWeights } from './scorer/weights.js'

// Classifier
export { classify, levelScores, DEFAULT_THRESHOLDS } from './classifier/classifier.js'
export type { LevelThresholds } from './classifier/classifier.js'

// Justifier
export { generateJustification, extractFactors } from './justify/justifier.js'
