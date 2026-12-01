---
status: pending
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

- Decision: `UNREVIEWED`
- Notes: Achado confirmado pelo mantenedor. A nova porta de progresso por sujeito
  está em preparação local, mas ainda não está ligada ao action-check; o achado
  permanece aberto. Registro por revisão somente leitura, sem nova execução de
  testes pelo revisor. Fora do escopo: conversão geral de avatar/quarto e demais
  writers ainda pendentes da P1-02.
