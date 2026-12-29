---
status: resolved
file: packages/members/src/application/learning/section-progression.service.ts
line: 729
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Preservar a janela até gravar a evidência da cor

## Review Comment

O action-check de cor resolve o scope atual no Auth e o utiliza para ler a
preferência, mas PlatformActionService.check devolve somente PlatformActionResult.
SectionProgressionService.checkAction grava então progresso e evidência por
LearningRepository.saveSectionProgress, cuja transação legada não recebe nem
revalida a janela utilizada nessa conferência.

Reprodução: ler a cor com scope válido, bloquear a transação de progresso num lock
SQL, avançar o relógio além de validUntil e liberar a escrita. O caminho atual
pode confirmar evidência e conclusão depois de vencer a autorização consultada.
Os testes denied/unavailable anteriores cobrem a recusa antes da leitura, não
essa expiração durante o efeito SQL.

Levar o contexto/janela da conferência de cor até a transação correspondente e
conferi-lo novamente depois do SQL, com rollback integral se vencer. Não renovar
cegamente a prova apenas para persistir um resultado obtido sob outra janela.
Usar a mesma proveniência nas leituras e na gravação, sem reinterpretar o
guardião atual como criador. Não realizar HTTP sob locks.

## Triage

- Decision: `FIXED`
- Notes: Etapa 2 A1+A2, área E0 (02/12/2026). A rota action-check resolve o
  sujeito uma vez (createLearnerSubjectFactory sobre createLearningStorageRequest,
  fora de lock) e chama LearnerSectionProgressionService.checkAction com o mesmo
  contexto: cor, evidência platform_action, recibo do operationId e progresso da
  seção gravam juntos por DrizzleLearningPlatformActionRepository na janela do
  contexto, com rollback integral se vencer. PlatformActionService e o
  saveSectionProgress da rota saíram no mesmo commit; o SectionProgressionService
  legado não grava mais seção na leitura. Corpo {revision, operationId} trocado na
  rota Members, no BFF estrito do member-shell e em section-platform-action.tsx
  (id repetido só sem resposta). Provas: SQL tests/db/learning-storage-context.test.ts
  274/0 (inclui expiração durante o INSERT com trava real e zero evidência, replay
  e conflito do operationId); HTTP platform-action-progression 11/0 (evidência nas
  coordenadas do sujeito e não do autorizador, replay, suporte 403); BFF 11/0;
  componente RED (id novo a cada clique) → GREEN. Aceite e reconferência na
  staging ficam com a coordenação; demais áreas da etapa 2 continuam abertas.
