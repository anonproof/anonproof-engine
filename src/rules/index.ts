/**
 * Deterministic rule engine (fast-path).
 *
 * These rules short-circuit the weighted scoring model
 * for unambiguous cases. They run in order of priority.
 */
import { PrivacyLevel } from '../types.js'
import type { Signal } from '../types.js'

export interface Rule {
  name: string
  description: string
  /** Return PrivacyLevel if the rule matches, null otherwise. */
  evaluate(signal: Signal): PrivacyLevel | null
}

// ==================== Built-in Rules ====================

/** OFAC / known-bad addresses → Ghost mode. */
export class OFACRule implements Rule {
  name = 'ofac'
  description = 'OFAC-flagged recipient → Level 4 (Ghost)'

  // In production, this checks against the oracle
  private flaggedAddresses = new Set([
    '0x8589427373d6d84e98730d7795d8f6f8731fda16',
  ])

  evaluate(signal: Signal): PrivacyLevel | null {
    if (this.flaggedAddresses.has(signal.recipient.toLowerCase())) {
      return PrivacyLevel.GHOST
    }
    // Also check via oracle score
    if ((signal.oracleScore ?? 0) >= 90) {
      return PrivacyLevel.GHOST
    }
    return null
  }
}

/** Dust amounts → Public. */
export class ThresholdRule implements Rule {
  name = 'threshold'
  description = 'Dust/trivial amounts → Level 1 (Public)'

  private dustThreshold: bigint

  constructor(dustThreshold: bigint = 1_000_000_000_000_000n /* 0.001 ETH */) {
    this.dustThreshold = dustThreshold
  }

  evaluate(signal: Signal): PrivacyLevel | null {
    if (signal.amount <= this.dustThreshold) {
      return PrivacyLevel.PUBLIC
    }
    return null
  }
}

/** Known CEX deposit addresses → Public. */
export class CEXRule implements Rule {
  name = 'cex'
  description = 'Known CEX deposit address → Level 1 (Public)'

  private cexAddresses = new Set([
    '0x28c6c06298d514db089934071355e5743bf21d60', // Binance
    '0x71660c4005ba85c37ccec55d0c4493e66fe775d3', // Coinbase
  ])

  evaluate(signal: Signal): PrivacyLevel | null {
    if (this.cexAddresses.has(signal.recipient.toLowerCase())) {
      return PrivacyLevel.PUBLIC
    }
    return null
  }
}

/** High-value transfers → Private or Ghost. */
export class HighValueRule implements Rule {
  name = 'high-value'
  description = 'High-value transfers → Level 3-4 based on risk'

  private highValueThreshold: bigint

  constructor(highValueThreshold: bigint = 10_000_000_000_000_000_000n /* 10 ETH */) {
    this.highValueThreshold = highValueThreshold
  }

  evaluate(signal: Signal): PrivacyLevel | null {
    if (signal.amount < this.highValueThreshold) return null

    // High value + high oracle risk → Ghost
    if ((signal.oracleScore ?? 0) >= 70) {
      return PrivacyLevel.GHOST
    }
    // High value → Private
    return PrivacyLevel.PRIVATE
  }
}

/** Plugin rules — user-defined rules injected at config time. */
export class PluginRule implements Rule {
  name: string
  description: string
  private fn: (signal: Signal) => PrivacyLevel | null

  constructor(name: string, description: string, fn: (signal: Signal) => PrivacyLevel | null) {
    this.name = name
    this.description = description
    this.fn = fn
  }

  evaluate(signal: Signal): PrivacyLevel | null {
    return this.fn(signal)
  }
}
