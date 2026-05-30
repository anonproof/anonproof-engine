# @anonproof/engine

Adaptive privacy decision engine — context-aware routing to 5 privacy levels.

Part of the [AnonProof](https://anonproof.app) adaptive privacy layer.

## Features

- **5-level privacy system** — Public → Pseudo-Private → Private → Ghost → Selective
- **Deterministic rule engine** — fast-path for unambiguous cases (OFAC, CEX, dust, high-value)
- **Weighted scoring model** — multi-signal fusion with policy profiles
- **3 policy profiles** — conservative, balanced, aggressive
- **Decision trace** — full explainability for every decision
- **Plugin rules** — inject custom rules at config time
- **Human-readable justification** — natural-language explanation per decision

## Install

```bash
npm install @anonproof/engine
```

## Quick Start

```typescript
import { PrivacyEngine, PrivacyLevel } from '@anonproof/engine'

const engine = new PrivacyEngine({ profile: 'balanced' })

const decision = await engine.decide({
  recipient: '0xabcdef...',
  amount: 5_000_000_000_000_000_000n, // 5 ETH
  chain: 1,
  oracleScore: 45,
  privacyScore: 720,
  userIntent: 'send',
})

console.log(decision.level)          // 1–5
console.log(decision.confidence)     // 0.0–1.0
console.log(decision.justification)  // "Recommended level: Private. Routes through..."
console.log(decision.alternatives)   // [{ level: 4, score: 62 }, ...]
```

## The 5 Levels

| Level | Name | Mechanism | When |
|-------|------|-----------|------|
| 1 | Public | Standard on-chain | Dust, CEX, trusted recipient |
| 2 | Pseudo-Private | Stealth address (ERC-5564) | Low risk, standard amounts |
| 3 | Private | Stealth + privacy pool mixing | Moderate risk, significant value |
| 4 | Ghost | One-time burner wallet | High risk, OFAC-flagged |
| 5 | Selective | Default-private, selectively revealable | Compliance, auditing |

## Pipeline

```
Signal (recipient, amount, chain, context)
    ↓
[1] Normalization → 0–1 feature vector
    ↓
[2] Rule Engine → OFAC? CEX? Dust? High-value? → short-circuit
    ↓
[3] Weighted Scoring → w1·oracleRisk + w2·valueMagnitude + w3·patternAnomaly + w4·intentSignal
    ↓
[4] Classifier → score 0-20→L1, 21-40→L2, 41-60→L3, 61-80→L4, 81+→L5
    ↓
[5] Justifier → human-readable explanation + alternatives
```

## Policy Profiles

```typescript
// Conservative: heavy emphasis on oracle risk (default-private bias)
new PrivacyEngine({ profile: 'conservative' })

// Balanced: equal weight across signals
new PrivacyEngine({ profile: 'balanced' })

// Aggressive: emphasizes value and intent, less on risk
new PrivacyEngine({ profile: 'aggressive' })
```

## Custom Rules

```typescript
import { PluginRule } from '@anonproof/engine'

const myRule = new PluginRule(
  'my-rule',
  'Custom logic',
  (signal) => signal.amount > 100n ? PrivacyLevel.GHOST : null
)

const engine = new PrivacyEngine({ plugins: [myRule] })
```

## Decision Trace

```typescript
const trace = await engine.decideWithTrace(signal)
// trace.ruleResults → which rules matched
// trace.weightedScore → aggregate score
// trace.levelScores → per-level scoring
// trace.normalized → feature vector
```

## Security

For security disclosures, see [SECURITY.md](./SECURITY.md).

## License

MIT — see [LICENSE](./LICENSE)
