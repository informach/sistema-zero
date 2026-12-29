# Durabilidade da criação financeira: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Execução nesta sessão, conforme autorização da dona, com revisão entre etapas e sem pausas para aprovação.

**Goal:** Persistir a identidade e uma autorização irreversível de envio antes de criar uma cobrança ou assinatura, impedindo outro efeito quando expira a reserva HTTP ou se perde a resposta.

**Architecture:** O próprio pagamento/assinatura conserva `providerCreation`, separado dos fatos de liquidação. O CAS do agregado permite somente uma transição PREPARED → EXECUTING antes da rede; EXECUTING e UNKNOWN nunca voltam à fila. CONFIRMED exige a identidade externa efetivamente obtida. O diário financeiro continua no mesmo commit dos fatos monetários, sem versões provocadas apenas por essa operação.

**Tech Stack:** Bun, TypeScript, Drizzle ORM, PostgreSQL, gateway Efí existente.

**Spec:** [MP-13, eventos financeiros](2026-11-29-multiplayer-completo/10-eventos-financeiros.md).

## Restrições globais

- Payments não inventa conta Auth, pagamento, captura, instante de estorno ou período pago.
- Nenhuma chamada a APIs financeiras reais nos testes. Banco descartável pelo executor existente.
- Token de cartão permanece apenas na memória da requisição original.
- Fonte e outbox usam a mesma transação; nenhum lock SQL atravessa rede.
- Registro legado sem prova continua explicitamente desconhecido. Não reconstruir o hash original a partir de dados atuais.
- Timeout, falha do processo, vencimento de reserva e ausência de resposta não comprovam ausência de efeito.
- Preparação da primeira cobrança promocional e crédito de troca de plano conservam suas próprias reservas existentes.
- Sem deploy isolado: este lote privado ainda não conclui MP-13 ou habilita Multiplayer.

## Decisões de integração

Documentação consultada em 30/11/2026: [notificações](https://dev.efipay.com.br/docs/api-cobrancas/notificacoes/), [assinaturas](https://dev.efipay.com.br/docs/api-cobrancas/assinatura/), [cartão](https://dev.efipay.com.br/docs/api-cobrancas/cartao/). Um token de notificação recebido é consultado no provedor antes de usar dados. `custom_id` ajuda a conferir a associação, mas não constitui chave idempotente para reenviar POST. A consulta de detalhe requer identidade externa: não procurar por valor, e-mail ou horário para presumir uma associação.

## Etapa 1: estado de criação no agregado e persistência

**Arquivos:** criar `packages/payments/src/domain/shared/provider-creation.ts` e `packages/payments/tests/unit/provider-creation.test.ts`; modificar `domain/payment/payment.aggregate.ts`, `domain/subscription/subscription.aggregate.ts`, `infrastructure/persistence/drizzle/schema.ts`, `payment.repository.ts`, `subscription.repository.ts`, sob `packages/payments/src/`.

**Interface produzida:**

```ts
type ProviderCreation = {
  version: 1
  mode: 'SYNC' | 'ASYNC'
  requestHash: string | null // null exclusivamente para fila legada comprovadamente nunca enviada
  state: 'PREPARED' | 'EXECUTING' | 'UNKNOWN' | 'CONFIRMED'
  executionId: string | null
  startedAt: string | null
}
// Funções puras, retornam cópias e lançam ValidationError para estrutura inválida.
readProviderCreation(value: unknown): ProviderCreation | null
prepareProviderCreation(mode: 'SYNC' | 'ASYNC', requestHash: string): ProviderCreation
startProviderCreation(value: ProviderCreation, executionId: string, now: Date): ProviderCreation
observeUnknownProviderCreation(value: ProviderCreation): ProviderCreation
confirmProviderCreation(value: ProviderCreation): ProviderCreation
```

- [x] Testar estado ausente legado, cópia defensiva, hash vazio/grande, UUID/data inválidos, transição repetida, UNKNOWN sem execução e tentativa de trocar identidade.
- [x] Implementar os cinco métodos e comandos nos agregados `prepareProviderCreation`, `startProviderCreation`, `markProviderCreationUnknown`. `providerCreation` no snapshot é opcional para leitura histórica; estado interno sempre nullable. `registerProviderCharge`/`registerProviderSubscription` confirma uma criação executada, sem reabrir estado nem substituir ID externo existente.
- [x] Adicionar duas colunas JSONB nullable, sem default/backfill. Mapear INSERT/UPDATE/restauração explicitamente; preservar retirada do token no mapper de cartão. Gerar DDL somente com `bun --no-env-file run db:generate --name provider_creation`, dentro de payments.
- [x] Rodar testes de domínio e typecheck de payments. Revisar transições, compatibilidade histórica e ausência de nova autoridade financeira. Checkpoint local desta etapa; evidência no recibo de durabilidade.

## Etapa 2: proteção SQL e concorrência entre versões

**Arquivos:** migration customizada via `bun --no-env-file run db:generate --custom --name provider_creation_guards`; criar `packages/payments/tests/db/provider-creation.test.ts`. Reutilizar `tests/db/test-database.ts`, repositórios reais e o diário real.

**Contrato:** o JSON é validado no banco; hash, modo e execução não podem ser apagados/trocados. A alteração do contador/instante de claim antigo sem transição nova ASYNC PREPARED → EXECUTING é rejeitada antes de o worker antigo fazer RPC. Migrar não transforma linhas históricas em executáveis.

```ts
const [a, b] = await Promise.allSettled([startFromConnectionA(), startFromConnectionB()])
expect([a, b].filter(r => r.status === 'fulfilled')).toHaveLength(1)
expect((await repo.findById(id))?.providerCreation?.state).toBe('EXECUTING')
```

- [x] Reproduzir em SQL real dois CAS concorrentes, tentativa de apagar/modificar execução e claim emitido pelo SQL da réplica anterior. Conferir `code` e constraint nominal.
- [x] Implementar trigger de validação/transição, conservando leitura/escritas históricas que não tentam uma nova execução. O registro NULL não pode receber EXECUTING diretamente pelo worker antigo.
- [x] Testar rollback do agregado e outbox juntos e ausência de versão financeira para mera alteração operacional. Executor de banco e revisão concluídos; checkpoint local desta etapa.

## Etapa 3: Pix, boleto e cartão síncronos

**Arquivos:** `packages/payments/src/application/process-payment/process-payment.service.ts`, `packages/payments/tests/application/process-payment.test.ts`, `tests/fakes/in-memory.ts`.

**Consome:** estado da etapa 1 e CAS protegido da etapa 2. Antes de criar, localizar fonte por consumidor/chave, comparar hash permanente; hash divergente é conflito, mesmo após apagar a reserva temporária. Fonte existente EXECUTING/UNKNOWN/CONFIRMED nunca autoriza um novo envio. PREPARED pode ser iniciada pelo mesmo pedido, com token de cartão fornecido novamente, sem persistir esse token.

```ts
await service.execute(command).catch(() => {})
idempotency.clockSkewMs = 121_000
await service.execute(command).catch(() => {})
expect(gateway.createdCount).toBe(1)
expect(repo.byId.size).toBe(1)
```

- [x] Escrever e reproduzir RED: nenhum pagamento local durante a chamada e dois efeitos depois da perda de resposta/expiração. Recibo `.cache/mp13-synchronous-payment-durability-red.log`.
- [x] Persistir PREPARED; reler agregado; iniciar e salvar por CAS; reler antes do RPC. Reler novamente na resposta para preservar estado mais recente. Ao erro remoto, conservar execução e marcar UNKNOWN sem sobrescrever estado terminal.
- [x] Tornar o catch explícito: conflito de hash não vira resposta antiga; resultado incerto nunca recebe `paymentCreation:not_started`. Manter resposta idempotente e consulta do mesmo pagamento.
- [x] Cobrir boleto/cartão, falha de save antes da rede, falha depois da rede, perda de complete, expiração e limpeza da idempotência, body alterado e resposta tardia com webhook concorrente. Revisão síncrona realizada antes da etapa 4; checkpoint das etapas 3/4 conjunto para não deixar o worker incompatível com a preparação ASYNC.

## Etapa 4: emissão assíncrona sem repetição incerta

**Arquivos:** `payment.repository.ts`, `domain/ports/payment-repository.port.ts`, `infrastructure/workers/charge-creation-worker.ts`, fake e testes de worker de payments.

**Contrato:** `claimPendingCharges` seleciona exclusivamente ASYNC/PREPARED. Para legado NULL, apenas `charge_attempts = 0 AND charge_claimed_at IS NULL` prova ausência de envio pelo worker: registrar preparação legada sem fabricar hash, depois fazer a transição protegida no mesmo commit. SYNC e EXECUTING/UNKNOWN nunca são selecionados.

```ts
await worker.tick()
clock.advance(120_000)
await worker.tick()
expect(gateway.boletoCreatedCount).toBe(1)
expect((await repo.findById(id))?.providerCreation?.state).toBe('UNKNOWN')
```

- [x] Reproduzir resposta perdida de boleto, worker morto após claim e réplica antiga concorrente. Preservar a identidade e a incerteza, sem marcar FAILED depois de tentativas de resultado desconhecido.
- [x] Alterar claim, worker, documentação e opções antigas de retry para corresponder ao comportamento real, sem parâmetros mortos. Falha antes de obter autorização não envia RPC.
- [x] Rodar SQL real e testes de worker. Revisão de paridade SYNC/ASYNC e reentrada realizada; evidência no recibo da etapa, com checkpoint conjunto 3/4.

## Etapa 5: assinatura normal e recuperação comprovada

**Arquivos:** `application/create-subscription/create-subscription.service.ts`, `domain/ports/payment-gateway.port.ts`, `infrastructure/gateways/efi/efi.gateway.ts`, parsers Efí e `application/handle-subscription-notification/handle-subscription-notification.service.ts`; testes de assinatura, gateway e notificações.

**Contrato:** assinatura normal usa o mesmo registro permanente antes do `createCardSubscription`. Fluxos promocionais/crédito mantêm suas reservas, sem disparar novamente ativação ou primeira cobrança. O retorno autenticado de detalhes pode associar `custom_id` ao ID local apenas depois de verificar provedor, identidade, consumidor persistido, moeda/valor e tipo. Payload externo não concede pagamento ou período.

- [x] Testar resposta perdida na assinatura, expiração, conflito de hash, preservação dos fluxos promocional/crédito e child/ledger original.
- [x] Aplicar preparação/CAS/UNKNOWN no caminho normal e retomar somente PREPARED do mesmo pedido. Recusar recriação de assinatura incerta.
- [ ] Estender parser de detalhes/notificação somente com campos documentados. Testar ID local diferente, valor diferente, metadados ausentes, detalhes indisponíveis e evento repetido. Sem associação inequívoca, manter conferência e retry de leitura, nunca novo POST.
- [x] Expor estado de criação no diagnóstico administrativo existente, sem contato/token e sem botão de repetir cobrança incerta. Diagnóstico/releitura auditada revisados com SQL, HTTP/Gateway, BFF, Chromium, tipos e build local; recibo `MP-13-diagnostico-da-criacao-financeira.md`. Revisão financeira integrada permanece pendente.

## Etapa 6: revisão integrada e retorno ao MP-13

**Arquivos:** `packages/payments/CLAUDE.md`, `docs/qa/multiplayer/MP-13-progresso.md`, novo recibo `docs/qa/multiplayer/MP-13-durabilidade-criacao-financeira.md` e subplano `2026-11-29-multiplayer-completo/02-dados-direitos-e-identidade.md`.

- [ ] Rodar `bun --no-env-file test packages/payments` e `node packages/payments/node_modules/typescript/bin/tsc --noEmit -p packages/payments/tsconfig.json`; SQL real com `bun --no-env-file scripts/multiplayer/test-database.ts -- bun test packages/payments/tests/db/provider-creation.test.ts packages/payments/tests/db/financial-source-journal.test.ts`.
- [ ] Conferir transporte e consumidores afetados com `bun --no-env-file test packages/core packages/members packages/api-gateway packages/funnel packages/payments`, Biome nos arquivos tocados e tipos dos consumidores alterados.
- [ ] Auditar commits e matriz: nenhum prazo HTTP libera segundo efeito, nenhuma política usa criação como liquidação, token de cartão não foi persistido, histórico mantém lacunas conhecidas e rollback é real. O token de notificação é guardado intencionalmente antes do GET/ACK, sem aparecer no Admin/logs.
- [ ] Registrar evidência e limites, revisar a etapa inteira e comitar. Continuar a primeira concessão/consumidor financeiro do MP-13; manter a contagem global em 9/64 até o aceite integral da etapa.
