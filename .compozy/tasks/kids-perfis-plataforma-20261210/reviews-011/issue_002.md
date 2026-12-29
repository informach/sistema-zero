---
status: resolved
file: packages/hub/src/infrastructure/persistence/drizzle/migrations/0042_kids_community_age_filter.sql
line: 4
severity: high
author: claude-code
provider_ref:
---

# Issue 002: Evitar a validação bloqueante da CHECK nos tópicos existentes

## Review Comment

A migration0042 adiciona threads_published_kids_band_check diretamente, sem NOT VALID, à tabela threads existente. Isso valida as linhas sob ACCESS EXCLUSIVE durante o preDeploy, contrariando a regra explícita em packages/hub/CLAUDE.md102–112. A coluna ser nova e nullable mantém o legado admissível, mas não elimina a varredura do ADD CHECK. O teste de segurança existente reproduz a violação e identifica exatamente esta constraint.

Regenerar a migration pelo script do projeto, sem editar manualmente SQL gerado. Como0042 ainda não foi publicada e a coluna é nova, um enum PostgreSQL próprio com as sete faixas é uma alternativa coerente: restringe os novos valores pelo tipo sem converter coluna existente nem validar uma CHECK sobre os tópicos históricos. Outra alternativa seria ADD CHECK NOT VALID e validação em uma transação/deploy posterior, conforme a regra do Hub. Apenas separar arquivos não libera a trava: o migrador Drizzle aplica todas as pendentes na mesma transação. Os índices normais continuam tendo seu próprio custo de construção; a correção não deve ser descrita como uma migration inteira sem bloqueios.

Conferir SQL/snapshot/journal gerados, preservação do prefixo publicado0041, recusa de faixa inválida no banco e conservação dos tópicos antigos sem atribuição inventada. Se alguma0042 já tivesse sido aplicada em ambiente compartilhado, a regeneração não seria válida; seria necessária uma migration posterior. A publicação futura permanece sujeita aos gates operacionais do plano.

## Triage

- Decision: `VALID`
- Notes: Corrigido pelo implementador com enum PostgreSQL próprio hub.kids_publication_band, gerando0042 novamente antes de publicação. SQL contém somente CREATE TYPE, nova coluna nullable e os dois índices; não há ADD CHECK nem conversão de coluna existente. Revisor conferiu sete valores/coluna no snapshot, prefixo do journal e snapshot0041 intactos. migration-safety passou3/6; PostgreSQL descartável com migrations oficiais passou3/303, incluindo valor inválido recusado pelo enum, legado preservado e portfólio paginado. O primeiro recheck SQL encontrou apenas CASE textual no seed do teste; o implementador acrescentou cast para o enum e a repetição inteira ficou verde. Avisos SQL são NOTICE de índices legados. Não se alega migration inteira sem bloqueios: a construção dos índices continua normal. Sem migração em ambiente compartilhado ou alteração de produto pelo revisor.
