---
status: resolved
file: packages/auth/tests/db/family-identity.test.ts
line: 957
severity: medium
author: claude-code
provider_ref: 46689347432/142792103519
---

# Issue001: teste de confirmação espalha conta nullable sem narrowing

## Review Comment

No commit cac575502, o preflight admite account null; espalhar before.account
na expectativa produz propriedades opcionais. O overload tipado de toEqual
rejeita a expectativa incompleta com TS2769 no check de identidade. O cenário
de confirmação garante conta presente antes e depois, até finalização física.
Declarar esse invariante com guard explícito, sem cast/non-null assertion ou
enfraquecer o tipo esperado.

## Triage

- Decision: VALID
- Notes: Guard explícito aplicado; SQL/HTTP do commit anterior passaram.
  Corrigido em984273efa e confirmado nas quatro lanes de tipos46692266042.
  Log original preservado em
  adult-removal-confirmation-types-identity.log na pasta de evidências.
