---
status: resolved
file: packages/auth/src/infrastructure/persistence/drizzle/study-access.repository.ts
line: 357
severity: medium
author: claude-code
provider_ref:
---

# Issue 002: Aplicar prazo da guarda também ao retornar nomes

## Review Comment

O reconhecimento validava a guarda por candidato e descartava os prazos da relação e da prova. Se um desses fatos expirasse durante a leitura, antes do retorno e ainda dentro dos dois segundos, a resposta continuava mostrando nome e available:true com base apenas nos prazos do aparelho e do grant.

## Triage

- Decision: `VALID`
- Notes: readGuardianAuthority conserva o menor prazo autorizador; readGuardian mantém seu contrato delegando ao leitor comum. profileDelegationScope carrega esse prazo até recognizedProfiles, que elimina candidatos vencidos em completedAt antes de projetar nomes. Dois casos SQL com relógio injetado reproduziram a exposição (RED0/2) e passaram no conjunto GREEN9/28, sem sleep. Evidências locais: phase1-study-recognition-red.log e phase1-study-public-nine.log. Revisão independente confirmou a correção, sem achado remanescente neste ajuste.
