---
status: pending
file: packages/auth/tests/db/family-identity.test.ts
line: 598
severity: medium
author: claude-code
provider_ref: 46673751480/142735791748
---

# Issue002: union de headers contém undefined e viola RequestInit

## Review Comment

No commit fde59f23, a array de objetos de cabeçalhos heterogêneos infere chaves
opcionais undefined. Espalhar essa union em RequestInit falha com TS2769. Declarar
a coleção Record<string,string>[] mantém entradas reais sem casts/undefined.

## Triage

- Decision: VALID
- Notes: Anotação explícita aplicada; HTTP139/556 e SQL232/1188 verdes.
  Pendente confirmação do check remoto corrigido; mesmo run/log do issue001.
