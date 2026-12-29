---
status: resolved
file: packages/auth/src/infrastructure/persistence/drizzle/study-access.repository.ts
line: 130
severity: medium
author: claude-code
provider_ref:
---

# Issue 003: Conservar todos os prazos até o fim do esquecimento

## Review Comment

A última validação de vários filhos descartava validUntil de cada prova depois da verificação imediata. A primeira guarda podia vencer enquanto a segunda era lida, ainda dentro dos dois segundos totais, e o DELETE confirmava. O ramo de aparelho vazio também precisava conservar o prazo do SID/recência após consultas lentas.

## Triage

- Decision: `VALID`
- Notes: Conserva mínimo de SID, recência, associação, provas e guardas até concluir a validação final. VerifiedParentSession inclui expiresAt. RED0/1 reproduziu DELETE indevido com dois filhos; observação de SQL real avança o relógio na segunda leitura após auditoria, sem substituir decisão nem usar sleep. GREEN3/11 inclui dois filhos, aparelho vazio e ordem de exclusão; expiração desfaz aparelho e auditoria. Revisão independente confirmou a correção do loop e dos prazos.
