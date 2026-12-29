---
status: resolved
file: packages/auth/src/application/study-access/study-access.service.ts
line: 84
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Normalizar o perfil antes do comando de estudo

## Review Comment

O schema da decisão normaliza UUID, mas create enviava input.profileId original ao repositório. A comparação JavaScript com o perfil canônico recusava UUID válido com letras maiúsculas, tanto em current quanto em code, depois de já autorizar a operação.

## Triage

- Decision: `VALID`
- Notes: Correção usa scope.profile.id lido do banco nos dois comandos. Dois testes SQL públicos reproduziram STUDY_ACCESS_REQUIRED (RED0/2), depois passaram no conjunto GREEN9/28. Evidências locais: phase1-study-uuid-red.log e phase1-study-public-nine.log. Revisão independente confirmou a correção dos dois payloads.
