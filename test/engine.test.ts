import { describe, it, expect } from 'vitest'
import { PrivacyEngine } from '../src/engine.js'
import { PrivacyLevel } from '../src/types.js'

describe('PrivacyEngine', () => {
  const engine = new PrivacyEngine({ profile: 'balanced' })

  it('dust amount → Public', async () => {
    const decision = await engine.decide({
      recipient: '0x0000000000000000000000000000000000000001',
      amount: 100_000_000_000_000n, // 0.0001 ETH
      chain: 1,
    })

    expect(decision.level).toBe(PrivacyLevel.PUBLIC)
    expect(decision.confidence).toBeGreaterThan(0.9)
  })

  it('OFAC-flagged recipient → Ghost', async () => {
    const decision = await engine.decide({
      recipient: '0x8589427373d6d84e98730d7795d8f6f8731fda16',
      amount: 1_000_000_000_000_000_000n, // 1 ETH
      chain: 1,
    })

    expect(decision.level).toBe(PrivacyLevel.GHOST)
  })

  it('known CEX address → Public', async () => {
    const decision = await engine.decide({
      recipient: '0x28c6c06298d514db089934071355e5743bf21d60',
      amount: 5_000_000_000_000_000_000n, // 5 ETH
      chain: 1,
    })

    expect(decision.level).toBe(PrivacyLevel.PUBLIC)
  })

  it('high value + risky recipient → Private or Ghost', async () => {
    const decision = await engine.decide({
      recipient: '0x1234567890abcdef1234567890abcdef12345678',
      amount: 50_000_000_000_000_000_000n, // 50 ETH
      chain: 1,
      oracleScore: 75,
    })

    expect([PrivacyLevel.PRIVATE, PrivacyLevel.GHOST]).toContain(decision.level)
  })

  it('moderate transfer → weighted scoring model', async () => {
    const decision = await engine.decide({
      recipient: '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd',
      amount: 2_000_000_000_000_000_000n, // 2 ETH
      chain: 1,
      oracleScore: 40,
      privacyScore: 600,
      userIntent: 'send',
    })

    expect(decision.level).toBeGreaterThanOrEqual(PrivacyLevel.PUBLIC)
    expect(decision.level).toBeLessThanOrEqual(PrivacyLevel.SELECTIVE)
    expect(decision.justification.length).toBeGreaterThan(0)
    expect(decision.alternatives.length).toBeGreaterThan(0)
    expect(decision.factors.length).toBeGreaterThan(0)
  })

  it('conservative profile biases towards higher privacy', async () => {
    const conservative = new PrivacyEngine({ profile: 'conservative' })
    const balanced = new PrivacyEngine({ profile: 'balanced' })
    const aggressive = new PrivacyEngine({ profile: 'aggressive' })

    const signal = {
      recipient: '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd',
      amount: 3_000_000_000_000_000_000n,
      chain: 1,
      oracleScore: 50,
    }

    const c = await conservative.decide(signal)
    const b = await balanced.decide(signal)
    const a = await aggressive.decide(signal)

    // Conservative should recommend >= privacy than aggressive
    expect(c.level).toBeGreaterThanOrEqual(a.level)
  })

  it('decision trace includes rule evaluation', async () => {
    const engine = new PrivacyEngine()

    const trace = await engine.decideWithTrace({
      recipient: '0x8589427373d6d84e98730d7795d8f6f8731fda16',
      amount: 1_000_000_000_000_000_000n,
      chain: 1,
    })

    expect(trace.ruleResults.length).toBeGreaterThan(0)
    expect(trace.ruleResults.find((r) => r.ruleName === 'ofac')?.matched).toBe(true)
    expect(trace.decision.level).toBe(PrivacyLevel.GHOST)
  })
})
