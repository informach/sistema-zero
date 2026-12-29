---
status: resolved
file: packages/hub/src/application/threads/thread.service.ts
line: 386
severity: medium
author: claude-code
provider_ref:
---

# Issue 003: Excluir histórico institucional antes de autorizar o sino geral

## Review Comment

listMyThreadsOperation lê um conjunto misto de tópicos próprios e passou a consultar canAccessChannel para cada canal antes de excluir espaços institucionais. Quando o aluno tem um tópico histórico de instituição, canAccessChannel chama wallAccess, que lança HUB_INSTITUTION_AUTHORITY_UNAVAILABLE pela contenção institucional vigente. Isso interrompe /hub/my-threads inteiro com503, incluindo as notificações dos tópicos permitidos do Mural dos Criadores que estavam na mesma lista. A lista geral deve omitir esse histórico contido, sem tentar abrir autoridade institucional.

Filtrar explicitamente space.institution antes da consulta canAccessChannel nessa agregação. Preservar as verificações atuais para canais gerais e a recusa dos acessos diretos institucionais; não ignorar a exceção e devolver o conteúdo histórico. Cobrir aluno com histórico próprio institucional e manter o sino geral funcionando sem revelar títulos/IDs dos murais contidos.

## Triage

- Decision: `VALID`
- Notes: Defeito sinalizado e reproduzido em RED pelo implementador com assert explícito200 no teste nenhuma lista. Revisor confirmou a causa pelo fluxo e pelo diff do trecho original; releu o fix short-circuit !space.institution antes de canAccessChannel. Teste dirigido independente1/87 passou; arquivo completo institution-walls-isolation11/1285 passou, incluindo recusa dos caminhos diretos e funcionamento do Mural para aluno com vínculo. Nenhuma fonte de produto editada pelo revisor.
