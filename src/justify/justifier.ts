/**
 * Justifier — converts decision path into human-readable explanation.
 */
import { PrivacyLevel, PRIVACY_LEVEL_LABELS } from '../types.js'
import type { Decision, PrivacyLevel as PL, Signal, DecisionTrace } from '../types.js'

export function generateJustification(
  signal: Signal,
  level: PL,
  factors: string[],
): string {
  const levelLabel = PRIVACY_LEVEL_LABELS[level]
  const parts: string[] = []

  // Amount-based context
  const ethAmount = Number(signal.amount) / 1e18
  if (ethAmount > 10) {
    parts.push(`High-value transfer (${ethAmount.toFixed(2)} ETH)`)
  } else if (ethAmount > 1) {
    parts.push(`Moderate-value transfer (${ethAmount.toFixed(2)} ETH)`)
  } else if (ethAmount > 0.001) {
    parts.push(`Standard transfer (${ethAmount.toFixed(4)} ETH)`)
  }

  // Oracle risk context
  const oracleScore = signal.oracleScore ?? 0
  if (oracleScore >= 76) {
    parts.push('recipient is flagged (high risk score)')
  } else if (oracleScore >= 51) {
    parts.push('recipient has moderate exposure')
  } else if (oracleScore >= 21) {
    parts.push('recipient has partial identity links')
  }

  // Level description
  const levelDescriptions: Record<PL, string> = {
    [PrivacyLevel.PUBLIC]:
      'Standard on-chain transaction. Recipient is trusted or amount is trivial.',
    [PrivacyLevel.PSEUDO_PRIVATE]:
      'Uses a stealth address to break the sender-recipient link on-chain. No mixing.',
    [PrivacyLevel.PRIVATE]:
      'Routes through a stealth address and privacy pool mixer for full unlinkability.',
    [PrivacyLevel.GHOST]:
      'Uses a one-time burner wallet with minimized metadata. Maximum privacy.',
    [PrivacyLevel.SELECTIVE]:
      'Default-private with cryptographic selective reveal capability for auditors.',
  }

  let justification = `Recommended level: ${levelLabel}. ${levelDescriptions[level]}`

  if (parts.length > 0) {
    justification += ` Rationale: ${parts.join('; ')}.`
  }

  return justification
}

/** Extract influencing factors from the decision trace. */
export function extractFactors(
  signal: Signal,
  level: PL,
): string[] {
  const factors: string[] = []

  if ((signal.oracleScore ?? 0) >= 70) {
    factors.push('High recipient risk score')
  }
  if (signal.amount > 10_000_000_000_000_000_000n) {
    factors.push('High transaction value')
  }
  if (level >= PrivacyLevel.PRIVATE) {
    factors.push('Privacy-preserving mechanism activated')
  }
  if (signal.userIntent === 'invest') {
    factors.push('Investment intent — higher privacy recommended')
  }

  return factors.length > 0 ? factors : ['Default context-based routing']
}
