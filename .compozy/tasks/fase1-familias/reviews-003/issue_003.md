---
status: resolved
file: packages/core/src/activity-library/content.ts
severity: medium
author: codex
provider_ref: spec_aprendizagem_bibliotecas
---

# Issue 003: Guia exigido para audiência inexistente

## Review Comment

Exigir simultaneamente os dois guias impedia uma atividade exclusivamente profissional, contrariando a audiência prevista no capítulo03 da proposta técnica.

## Resolution

Os campos admitem null; cada guia é obrigatório quando existe variante para aquela audiência. O rascunho continua salvável sem guia. Testes RED/GREEN e revisão independente concluídos. A disponibilização de variantes e guias continua dependente do direito e da audiência atuais no serviço.
