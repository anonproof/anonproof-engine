# Security Policy

## Reporting a Vulnerability

**Do not open a public issue.** Send details to **contact@anonproof.app**.

We respond within 48 hours and aim to publish fixes within 7 days.

## Scope

| Package | Scope |
|---------|-------|
| `@anonproof/stealth` | Key derivation, ECDH, address generation |
| `@anonproof/pool` | Poseidon commitments, Merkle tree, ZK circuits, contracts |
| `@anonproof/oracle` | Label ingestion, risk scoring |
| `@anonproof/score` | Privacy score computation, on-chain updater |
| `@anonproof/engine` | Decision engine, rule evaluation |

## Cryptography Dependencies

- **secp256k1**: [@noble/curves](https://github.com/paulmillr/noble-curves) (audited)
- **keccak256**: [@noble/hashes](https://github.com/paulmillr/noble-hashes) (audited)
- **Poseidon**: [circomlibjs](https://github.com/iden3/circomlibjs) (iden3)

## Out of Scope

- Phishing, social engineering
- Compromised user devices
- Bugs in dependencies (report upstream, then notify us)

## Past Incidents

None at this time.

## Hall of Fame

We maintain a private acknowledgments list and offer bounties for critical findings once the token is live.
