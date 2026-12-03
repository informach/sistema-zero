---
status: resolved
file: packages/auth/src/infrastructure/persistence/drizzle/family.repository.ts
line: 178
severity: medium
author: claude-code
provider_ref:
---

# Issue 002: Revalidar sessão e prazos no diretório parental

## Review Comment

O diretório recebia somente userId e confiava no ator resolvido anteriormente pela borda. Revogar o SID depois dessa resolução não impedia a leitura. A consulta também descartava os prazos da prova e da guarda, permitindo devolver nomes/cursor depois de vencerem durante a leitura.

## Triage

- Decision: `VALID`
- Notes: A porta exige VerifiedActor. Uma transação readonly revalida SID/conta e conserva o menor prazo entre dois segundos, sessão, guarda e prova, incluindo a linha de paginação. Expiração impede a página inteira, sem nomes/cursor ou prazos internos no DTO. RED0/1 comprovou reutilização do ator com SID revogado. GREEN6/11 cobre retirada, quatro prazos e retorno antes do vencimento; SQL completo140/614. Revisão independente sem novos problemas neste bloco. Demais comandos e integração pública continuam abertos.
