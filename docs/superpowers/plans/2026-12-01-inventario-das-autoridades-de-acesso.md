# Inventário das autoridades de acesso Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Execução na sessão atual, como já autorizado pela dona, sem nova pausa entre tarefas.

**Goal:** Fornecer o levantamento paginado e somente de leitura necessário à qualificação histórica da MP-13, distinguindo metadados alegados da autoridade conferida.

**Architecture:** O diagnóstico usa as funções de prova já aprovadas em uma transação PostgreSQL `repeatable read read only`. O resultado é uma página observacional, sem função de autorização, recuperação, concessão ou ativação. A CLI exige URL própria explícita e não executa migrations.

**Tech Stack:** TypeScript 5.9.3, Bun, Zod 4, Drizzle/PostgreSQL 16.

**Spec:** `2026-12-01-leitores-efetivos-dos-acessos.md`, item 6; `2026-12-01-cobertura-dos-acessos-financeiros.md`, itens 7/8; `2026-12-01-modelo-da-projecao-de-acesso.md`.

## Global Constraints

- O consumidor financeiro público continua fechado. Este diagnóstico não concede, reconcilia nem qualifica autoridade.
- Metadados de origem/status da matrícula são alegações; a classificação vem de `members.inspect_entitlement_access_authority`, e o estado corrente vem de `members.projected_entitlement_access_window`.
- Nenhum snapshot, corpo de contrato/observação, contato ou segredo de conexão aparece no relatório.
- Uma página tem de 1 a 500 linhas (padrão 100), com UUID opcional de conta e cursor estrito de matrícula. O resultado serializado tem teto de 4 MiB, sem saída parcial em erro.
- Não afirmar prontidão global a partir de páginas de instantes diferentes. `hasMore` refere-se ao snapshot da página atual.
- Sem nova variável obrigatória dos serviços, push, deploy ou uso de banco de staging/produção nesta execução.

## Task 1: Contrato e leitor de diagnóstico

**Files:** criar `packages/members/src/infrastructure/persistence/drizzle/entitlement-access-audit.ts`; criar `packages/multiplayer/tests/integration/entitlement-access-audit.test.ts`.

- [x] Escrever o ensaio SQL real com originais financeiro/nativo e uma linha histórica desconhecida, antes de implementar o leitor. A linha `status=active` sem original deve resultar em `currentStatus=review`, conservando `physicalStatus=active` e `claimedSourceKind` separado de `classification`.
- [x] Implementar e validar a entrada com este contrato:

```ts
type AccessAuditRequest = { accountId?: string; afterId?: string; limit?: number }
// UUIDs pelo IdentityUuidSchema, normalizados em minúsculas.
// Limite inteiro 1..500, padrão 100; objeto estrito.
```

- [x] Executar a leitura com `db.transaction(work, { isolationLevel: 'repeatable read', accessMode: 'read only' })`. Dentro dela, conferir `current_setting('transaction_read_only')`, capturar `clock_timestamp()` uma vez e fixar timeout local de statement em 5 segundos. A projeção usa a mesma visão MVCC e o mesmo relógio.
- [x] Aplicar o cursor/conta antes do limite e das funções de prova. Ler `limit+1` para calcular a continuação. A consulta tem esta estrutura; os argumentos são parâmetros SQL, não concatenação de valores:

```sql
with selected as materialized (
  select id, user_id, source_kind, source_id, status
  from members.entitlements
  where (:account_id is null or user_id = :account_id)
    and (:after_id is null or id > :after_id)
  order by id limit :limit_plus_one
)
select e.id, e.user_id, e.source_kind, e.status,
  case when octet_length(e.source_id) <= 4096 then e.source_id end as source_id,
  octet_length(e.source_id) > 4096 as source_id_omitted,
  p.classification, p.licensed_status, p.licensed_current,
  p.manual_status, p.manual_current, p.reason as proof_reason,
  w.status as current_status, w.authority, w.reason as current_reason
from selected e
cross join lateral members.inspect_entitlement_access_authority(e.user_id,e.id,:at) p
cross join lateral members.projected_entitlement_access_window(e.user_id,e.id,:at) w
order by e.id;
```

- [x] Validar a resposta inteira antes de retornar. Omissão por tamanho de `source_id` deve ter flag explícita, sem promover dados inválidos. Datas do relatório são ISO UTC; estados correntes aceitos são `active`, `inactive`, `review`. A classificação/motivos são textos limitados, preservados como diagnóstico. Não retornar hashes como se fossem prova.
- [x] Devolver `kind: 'entitlement-access-audit-page'`, `evaluatedAt`, `readOnly: true`, linhas, contagens por estado corrente, `hasMore` e `nextAfterId`. Não devolver `ready`, `canActivate`, modelos de permissão nem agregados de escrita.
- [x] Rodar o teste com `bun --no-env-file scripts/multiplayer/test-database.ts -- bun test packages/multiplayer/tests/integration/entitlement-access-audit.test.ts`. Conferir paginação sem duplicação, filtro de conta, recusa de limite/cursor inválidos, origem enorme omitida e ausência do corpo secreto da fixture na saída.
- [x] Rever o leitor e confirmar que recibos/cabeças/fontes não mudaram antes/depois do diagnóstico. Marcar a tarefa só após o SQL real passar.

## Task 2: CLI sem caminho de escrita

**Files:** criar `packages/members/scripts/audit-entitlement-access.ts`; criar `packages/members/tests/unit/access-audit-options.test.ts`.

- [x] Exportar o parser de `--account`, `--after` e `--limit`; rejeitar flag desconhecida, repetida, valor ausente, número parcial, UUID inválido e `--apply`. Não aceitar DSN na linha de comando.
- [x] Guardar a execução por `import.meta.main`. Exigir `MEMBERS_ACCESS_AUDIT_DATABASE_URL`, validar protocolo postgres/postgresql e usar `createDbConnection` com uma conexão. Não usar fallback de `DATABASE_URL` nem executar migrations. Fechar em `finally`.
- [x] Imprimir um JSON completo de diagnóstico apenas após a validação/orçamento. Falha imprime código seguro e retorna exit code 1; não imprimir DSN, stack, parâmetros SQL ou corpo de erros de conexão. Não alterar bancos para tentar corrigir uma falha.
- [x] Testar parser e invocação real com `Bun.spawn`, ambiente somente do servidor descartável e conta sintética. Conferir JSON, código de saída, fechamento da conexão e recusa de `--apply`/URL ausente. Erro não pode produzir relatório parcial.
- [x] Rodar testes direcionados, tipos completos de Members/testes Multiplayer e Biome. Rever o fluxo inteiro da CLI antes de marcar a tarefa.

## Task 3: Runbook e integração na qualificação

**Files:** atualizar `docs/qa/multiplayer/MP-13-leitura-das-provas-de-acesso.md` e `docs/superpowers/plans/2026-12-01-leitores-efetivos-dos-acessos.md`.

- [x] Documentar a execução explícita da CLI, o cursor, o caráter observacional da página e os limites. A URL é passada por ambiente privado; não incluí-la no relatório ou nos exemplos com credenciais.
- [x] Registrar que `review` exige localizar a autorização original no produtor/recibo auditado. Status ativo, maior prazo, hash ou posse da conta não permitem inventar original. Uma autorização administrativa nova não reescreve a história; concessões escolares continuam dependendo da MP-14.
- [x] Registrar evidência SQL/CLI, contagens reais e limites. Manter a recuperação histórica e o consumidor público pendentes; esta tarefa não substitui seus aceites.
- [x] Fazer o review conjunto, conferir o diff e comitar localmente. A execução segue diretamente para a próxima parte do plano principal, sem pedir reconfirmação já dispensada pela dona.
