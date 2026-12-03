---
status: resolved
file: packages/auth/tests/db/family-identity.test.ts
line: 591
severity: medium
author: claude-code
provider_ref: 46673751480/142735791748
---

# Issue001: resposta JSON HTTP sem validação impede qualificação de tipos

## Review Comment

No commit fde59f23, acessar facts.account de Response.json() unknown falha com
TS2571 no check de identidade. Validar pelo AdultRemovalPreflightSchema antes de
inspecionar o DTO conserva o contrato runtime e elimina casts.

## Triage

- Decision: VALID
- Notes: Corrigido localmente com schema real; HTTP139/556 e SQL232/1188 verdes.
  Correção confirmada no check de identidade46684401683/acc4f863e; as quatro
  lanes de tipos passaram, assim como SQL46684401044 e interfaces46684400778.
  Log original preservado em
  adult-removal-preflight-types-identity.log na pasta de evidências da execução.
