---
status: resolved
file: packages/institutions/src/application/institution-people.service.ts
line: 367
severity: critical
author: codex
provider_ref:
---

# Issue 001: Vínculo órfão conserva autoridade após revogação

## Review Comment

Auth grava autoridade antes da confirmação local; cancelamento concorrente ou timeout deixa efeito sem intenção persistida e a compensação só escreve log. Inclui matrículas e comandos atrasados após término. Persistir preparação/ativação/encerramento versionados por fonte, tombstones e reconciliação durável, agregando fontes válidas. Testar cancelamento durante aceite, save desconhecido, crash, duas fontes e replay atrasado. Escopo: Auth/Institutions/Core/Gateway e respectivas migrações/testes.

## Triage

- Decision: `VALID`
- Notes: causa verificada no código e nos contratos; escrever reprodução antes de alterar a implementação. Correções limitadas à raiz do achado e suas integrações/testes. Sem commit/push automático.

### Reprodução preparada (ainda não executada)

- Arquivo: `packages/institutions/tests/application/institution-people.service.test.ts`, describe `review-001: integridade da autoridade institucional`.
- Caso 1: cancelar o convite durante save, Auth confirma a gravação e o término compensatório retorna 503. O serviço atual recusa o aceite mas deixa autoridade ativa.
- Caso 2: Auth grava e a resposta se perde (504); cancelar o convite depois não conhece o ID do vínculo, deixando autoridade ativa sem origem aceita.
- Os testes invocam o serviço atual e os repositórios em memória existentes; a subclasse de gateway simula apenas falhas na fronteira externa, sem alterar implementação produtiva.
- Comando serial, a partir de `packages/institutions`: `bun test tests/application/institution-people.service.test.ts -t "review-001"`.
- Não executado pelo agente: aguarda RED serial da liderança. Nenhum código produtivo alterado nesta etapa.

### Causa e correção prevista

Intenções e gerações precisam existir antes da RPC. Hoje `authLinkId` só é persistido no aceite/confirmação final; save Auth pode ter commit desconhecido, e end somente por ID recebido não resolve. O upsert Auth exclui linhas ended e pode criar outra autoridade num comando atrasado. Nenhum dos ciclos atuais reconcilia essa situação.

Preparação sem autoridade → confirmação canônica → ativação versionada; encerramento persiste tombstone por fonte. O agregado por sujeito tipado/instituição/papel preserva fontes accepted e operações pendentes válidas da mesma autoridade, sem conceder acesso por um convite pendente ainda não reivindicado. Reconciliador próprio, no padrão operacional do ciclo do mural, retoma estado desconhecido e confirma efeitos externos. Retirar uma fonte não pode revogar outra legítima. Falhas ficam pendentes, observáveis e retomáveis, inclusive após reinício.

Escopo previsto: Auth (domain/ports/service/repository/schema/DTO/rota de vínculos e migration gerada); Institutions (fontes invitation/enrollment, intenção/reconciliador, repositórios/schema, gateway/ciclo/composition-root e migration gerada); Core institutions e rotas S2S explícitas do Gateway. Não antecipar a nova família durável ou a fase1 inteira.

## Implementação e evidências (29/11/2026)

- RED original confirmado pela liderança sobre a base exata `becc5f75f6099e5795555d1204afce04ca7bf6c6`; o worktree avançou depois para staging `a6ac0178` preservando as alterações.
- Auth: ledger/tombstones por fonte e versão; preparação sem claim; agregado por sujeito/instituição/papel; mutações antigas removidas. Institutions: intenção antes da RPC, confirmação canônica sob lock, ativação com recibo, retirada transacional e ciclo com backoff/reinício. Falha externa permanece pendente e não vira sucesso por estado local.
- Nova escolha exige prévia nominal atual, contexto e aceite do responsável; decisão anterior é append-only. Corte legado confere frases nominais: texto de Ana não é atribuído retroativamente a Bia. Perfil arquivado após confirmação conclui tombstone e retorna à escolha, preservando plano e histórico.
- Migrações geradas pelo Drizzle, sem editar `when`: Auth `0029_faulty_mysterio` + custom `0030_institution_source_authority_cutover`; Institutions `0012_bent_lake` + custom `0013_identity_intents_rls_backfill`. Troca coordenada Auth/Institutions/Gateway; nenhum consumidor institucional produtivo exige compatibilidade antiga.
- Novos REDs dos complementos comprovados antes da correção em `red-identity-complements.log`; casos SQL executam os arquivos reais de migração em transação revertida sobre Ana→Bia e uma matrícula válida.
- Evidências em `C:/Users/tocha/projects/sistema-zero/.tmp/review-19-lotes/testes/`: aplicação People 27/0; Enrollment 41/0; Auth unidade 13/0; Auth SQL 9/0; Gateway 31/0; transporte 18/0; BFF 31/0; matrícula HTTP 10/0; pessoas HTTP 8/0; UI 13/0. SQL focado final `review-001|review-008`: 4/0, 34 asserts; SQL isolamento antes dos dois complementos: 47/0, 436 asserts. Bateria completa final de isolamento: **49 pass / 0 fail / 452 asserts**, em `green-identity-institutions-sql-final49.log`, com timeout padrão, incluindo os arquivos reais 0012/0013 executados dentro da transação revertida do caso de cutover.
- Sem commit/push, typecheck/build local ou acesso à produção. Verificações locais seriadas nos bancos isolados autorizados.

### Integração CI 63e: precisão do prazo de retomada

- A bateria CI executou 48 casos com sucesso e falhou no caso SQL de reinício: versão 2, confirmação 0. A fixture escrevia `next_attempt_at=now()` pelo Postgres e consultava a fila com outro instante, `Date` da aplicação. Postgres preserva microssegundos; `Date` tem milissegundos. O teste não garantia que o prazo estivesse vencido no relógio consultado.
- Reprodução causal no Postgres isolado: clock injetado fixo e prazo apenas 500 microssegundos à frente produzem exatamente a falha versão 2/confirmação 0. O filtro `next_attempt_at <= now` corretamente exclui essa intenção; não há claim/lease nesse caminho. O caso original passou localmente, cuja latência pode mascarar a condição. Essa reprodução confirma a lacuna da fixture, sem atribuir ao CI uma medição de relógio que não foi registrada.
- Correção limitada ao teste: provar a exclusão dos 500 microssegundos futuros e a inclusão no instante exato compartilhado entre SQL e clock injetado; então executar uma única volta real do reconciliador após reinício. Permanecem a igualdade de versão/confirmação e a ausência de autoridade ativa. A exigência do comando `ended` agora confere a mesma fonte e versão, impedindo que outro item da fila satisfaça a assertiva.
- Evidências: `D:/sistema-zero-review-fase1-20261129-evidencias/review001-clock-original.log` (1/0), `review001-clock-red.log` (0/1, falha original reproduzida) e `review001-clock-green.log` (1/0, 12 assertivas). Comando em `packages/institutions`, com banco isolado obrigatório: `bun test tests/db/isolation.test.ts -t 'preparo sem recibo'`. Sem sleeps, aumento de timeout, repetição cega ou alteração produtiva. A suíte completa e a tipagem continuam sob o CI.
