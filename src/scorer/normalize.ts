/**
 * Signal normalization — converts raw signal values to a 0–1 feature vector.
 */
import type { Signal, NormalizedSignal } from '../types.js'

/**
 * Normalize transaction value to 0–1 using log scale.
 *   0 ETH → 0.0
 *   1 ETH → ~0.5
 *   100 ETH → ~0.85
 *   1000 ETH → ~0.95
 */
export function normalizeValue(amountWei: bigint): number {
  if (amountWei <= 0n) return 0

  // Convert to ETH
  const eth = Number(amountWei) / 1e18
  if (eth <= 0) return 0

  // Log scale: log10(eth + 1) / log10(1001)
  return Math.min(1.0, Math.log10(eth + 1) / Math.log10(1001))
}

/** Normalize oracle risk score to 0–1. */
export function normalizeOracleRisk(score: number): number {
  return Math.min(1.0, Math.max(0, score / 100))
}

/** Normalize privacy score to 0–1 (inverted: high hygiene = low concern). */
export function normalizePrivacyScore(score: number): number {
  // 1000 (perfect) → 0.0 concern
  // 0 (terrible) → 1.0 concern
  return 1.0 - Math.min(1.0, score / 1000)
}

/** Normalize user intent to a risk factor 0–1. */
export function normalizeIntentRisk(intent: string): number {
  switch (intent) {
    case 'donate':
      return 0.1 // Low risk
    case 'pay':
      return 0.3
    case 'send':
      return 0.5
    case 'save':
      return 0.6
    case 'invest':
      return 0.7
    default:
      return 0.5
  }
}

/** Produce full normalized feature vector. */
export function normalizeSignal(signal: Signal): NormalizedSignal {
  return {
    valueMagnitude: normalizeValue(signal.amount),
    oracleRisk: normalizeOracleRisk(signal.oracleScore ?? 0),
    privacyScoreNorm: normalizePrivacyScore(signal.privacyScore ?? 500),
    intentRisk: normalizeIntentRisk(signal.userIntent ?? 'send'),
  }
}
