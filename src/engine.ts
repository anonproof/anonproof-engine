/**
 * PrivacyEngine — the core decision system.
 *
 * Input:  Transaction signal (recipient, amount, chain, context)
 * Output: Privacy level (1–5) + justification + alternatives
 *
 * Pipeline:
 *   [1] Signal normalization → feature vector
 *   [2] Deterministic rule engine (fast-path, short-circuits if matched)
 *   [3] Weighted scoring model (for ambiguous cases)
 *   [4] Level classifier (score → level 1–5)
 *   [5] Justification generator (human-readable explanation)
 */
import { SignalSchema } from './types.js'
import type {
  Signal,
  Decision,
  DecisionTrace,
  PolicyProfile,
} from './types.js'
import { OFACRule, ThresholdRule, CEXRule, HighValueRule } from './rules/index.js'
import type { Rule } from './rules/index.js'
import { normalizeSignal } from './scorer/normalize.js'
import { computeWeightedScore, getWeights } from './scorer/weights.js'
import { classify, levelScores } from './classifier/classifier.js'
import { generateJustification, extractFactors } from './justify/justifier.js'

export interface EngineConfig {
  profile?: PolicyProfile
  plugins?: Rule[]
  rules?: Rule[]
}

export class PrivacyEngine {
  private rules: Rule[]
  private profile: PolicyProfile

  constructor(config: EngineConfig = {}) {
    this.profile = config.profile ?? 'balanced'

    this.rules = config.rules ?? [
      ...(config.plugins ?? []),
      new OFACRule(),
      new ThresholdRule(),
      new CEXRule(),
      new HighValueRule(),
    ]
  }

  /**
   * Decide the appropriate privacy level for a transaction signal.
   */
  async decide(signal: Signal): Promise<Decision> {
    SignalSchema.parse(signal)

    const normalized = normalizeSignal(signal)

    // Fast-path: deterministic rules
    for (const rule of this.rules) {
      const result = rule.evaluate(signal)
      if (result !== null) {
        const factors = extractFactors(signal, result)
        return {
          level: result,
          confidence: 0.95,
          justification: generateJustification(signal, result, factors),
          alternatives: this.buildAlternatives(signal, result),
          factors,
          profile: this.profile,
        }
      }
    }

    // Weighted scoring model
    const weights = getWeights(this.profile)
    const weightedScore = computeWeightedScore(normalized, weights)

    // Classify
    const level = classify(weightedScore)
    const scores = levelScores(weightedScore)
    const confidence =
      weightedScore > 50
        ? Math.min(0.95, 0.5 + weightedScore / 200)
        : Math.max(0.3, weightedScore / 100)

    // Justify
    const factors = extractFactors(signal, level)
    const justification = generateJustification(signal, level, factors)

    // Alternatives (exclude the chosen level)
    const alternatives = Object.entries(scores)
      .filter(([lvl, s]) => Number(lvl) !== level && s > 10)
      .map(([lvl, s]) => ({ level: Number(lvl) as Decision['level'], score: s }))
      .sort((a, b) => b.score - a.score)

    return {
      level,
      confidence,
      justification,
      alternatives,
      factors,
      profile: this.profile,
    }
  }

  /**
   * Return the full decision trace for debugging/explainability.
   * Does NOT re-call decide() — computes everything inline once.
   */
  async decideWithTrace(signal: Signal): Promise<DecisionTrace> {
    SignalSchema.parse(signal)

    const normalized = normalizeSignal(signal)
    const ruleResults: DecisionTrace['ruleResults'] = []

    // Run rules
    for (const rule of this.rules) {
      const result = rule.evaluate(signal)
      ruleResults.push({
        ruleName: rule.name,
        matched: result !== null,
        output: result !== null ? `Level ${result}` : undefined,
      })

      if (result !== null) {
        const factors = extractFactors(signal, result)
        return {
          signal,
          normalized,
          ruleResults,
          weightedScore: result * 20, // Approximate
          levelScores: levelScores(result * 20),
          decision: {
            level: result,
            confidence: 0.95,
            justification: generateJustification(signal, result, factors),
            alternatives: this.buildAlternatives(signal, result),
            factors,
            profile: this.profile,
          },
        }
      }
    }

    // Weighted scoring
    const weights = getWeights(this.profile)
    const weightedScore = computeWeightedScore(normalized, weights)
    const scores = levelScores(weightedScore)
    const level = classify(weightedScore)
    const confidence =
      weightedScore > 50
        ? Math.min(0.95, 0.5 + weightedScore / 200)
        : Math.max(0.3, weightedScore / 100)
    const factors = extractFactors(signal, level)
    const alternatives = Object.entries(scores)
      .filter(([lvl, s]) => Number(lvl) !== level && s > 10)
      .map(([lvl, s]) => ({ level: Number(lvl) as Decision['level'], score: s }))
      .sort((a, b) => b.score - a.score)

    return {
      signal,
      normalized,
      ruleResults,
      weightedScore,
      levelScores: scores,
      decision: {
        level,
        confidence,
        justification: generateJustification(signal, level, factors),
        alternatives,
        factors,
        profile: this.profile,
      },
    }
  }

  getProfile(): PolicyProfile {
    return this.profile
  }

  getRules(): Rule[] {
    return this.rules
  }

  /** Build alternatives, excluding the already-chosen level. */
  private buildAlternatives(
    signal: Signal,
    chosenLevel: number,
  ): { level: Decision['level']; score: number }[] {
    const normalized = normalizeSignal(signal)
    const weights = getWeights(this.profile)
    const ws = computeWeightedScore(normalized, weights)
    const scores = levelScores(ws)

    return Object.entries(scores)
      .filter(([lvl]) => Number(lvl) !== chosenLevel)
      .map(([lvl, s]) => ({ level: Number(lvl) as Decision['level'], score: s }))
      .sort((a, b) => b.score - a.score)
  }
}
