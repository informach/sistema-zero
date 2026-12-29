---
status: resolved
file: packages/auth/tests/db/family-identity.test.ts
line: 377
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Cursor esperado da fixture pode ser undefined

## Review Comment

O job de tipos142660634844 do commitfbee44ca4 reprova TS2769: ordered[0] tem
tipo string|undefined com noUncheckedIndexedAccess, enquanto nextCursor exige
string|null. O teste de runtime passa porque a fixture cria dois perfis, mas
a checagem estática não tem essa prova. Validar explicitamente a existência do
primeiro ID antes da asserção; não mascarar a fixture vazia com null ou cast.

## Triage

- Decision: `VALID`
- Notes: Guard explícito do cursor implementado. Caso SQL focado1/7 aprovado;
  log staff-recipient-directory-type-fix-sql.log. Checagem de tipos somente no
  GitHub, conforme regra da sessão. Run46658085737 confirmou a lane
  identidade/comunidade aprovada no commit75e0452e3; Auth compilado semTS2769.
