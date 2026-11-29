---
status: resolved
file: packages/hub/src/infrastructure/persistence/drizzle/thread.repository.ts
line: 804
severity: high
author: claude-code
provider_ref:
---

# Issue 005: Recurso republica comentário privado em outro mural

## Review Comment

Move marca hiddenByMove só em comentários visible/pending. Comentário jáhidden/rejected com recurso aberto conserva origem anterior e resolveAppeal pode restaurá-lo emB. Preservar proveniência para todo comentário e condicionar restauração ao contexto permitido, mantendo histórico/motivo/recurso. Testar comentárioAoculto+recurso+moveB+aceite.

## Triage

- Decision: `VALID`
- Notes: causa verificada no código e nos contratos; escrever reprodução antes de alterar a implementação. Correções limitadas à raiz do achado e suas integrações/testes. Sem commit/push automático.

## Solução e provas

- Vermelho confirmado pelo principal em PostgreSQL real na base `becc5f75f6099e5795555d1204afce04ca7bf6c6`; log `root/.tmp/review-19-lotes/testes/red-004-006.log`.
- `comments.origin_channel_id` nullable (FK `ON DELETE SET NULL`) e `moved_at` preservam a origem conhecida e a cerca de deslocamento separadamente da moderação. Toda troca cerca todos os comentários; os já ocultos/recusados mantêm motivo/data/fonte e recurso. Todas as aprovações de comentário recusam contexto deslocado, incluindo aprovação direta e recurso.
- Migration gerada serialmente pelo principal: `0029_condemned_thunderball.sql`, snapshot/journal gerados preservados. Backfill não inventa canal de origem: marca somente troca registrada, recurso com espaço divergente ou comentário anterior ao nascimento atual da vitrine (indício objetivo de contexto incerto). Legado comum continua utilizável; recalcula apenas contadores de posts afetados.
- Registros próprios de moderação permanecem consultáveis, mas sem ação impossível de republicação. Excluir canal de origem não remove `moved_at` nem libera restauração.
- Regressões PostgreSQL cobrem recurso pendente, aprovação direta, origem excluída, backfill afetado e controle legado legítimo. Implementação preparada; aguarda validação serial. Status permanece `valid`.


## Verificação da sessão raiz

Correção validada em testes focados e PostgreSQL real; logs finais e regressões descritos no relatório da revisão. Compilação e validação global permanecem com o CI canônico.
