# Recuperação privada do contrato financeiro original

**Objetivo:** permitir que Members encontre o contrato original e seu comprador confirmado a partir de uma referência financeira autenticada, inclusive quando a fonte atual está pendente ou sem cobertura. Essa consulta não concede acesso e não cria comprador.

**Arquitetura:** endpoint privado de Funil, acessível apenas pelo HMAC de Members via Gateway, usando as credenciais já existentes. A consulta observa a fonte real em Payments fora de SQL, confere consumidor, referência atual e hash da oferta original, e relê o contrato aceito antes da resposta. Dados de lead, contato, catálogo atual e status físico de matrícula nunca fornecem autoridade.

**Plano de origem:** itens 6/7 de `2026-12-01-primeira-entrega-financeira.md` e `2026-12-01-cobertura-dos-acessos-financeiros.md`. O consumidor público continua recusando o evento até a integração completa e a revisão do financiamento com crédito.

1. [x] Definir contrato estrito e limitado no Core. Pedido só contém a referência; resposta distingue original ausente, vínculo de fonte incompleto, comprador ainda não confirmado e contrato recuperado. Só o último contém conta e oferta original. Nenhum resultado é uma autorização de acesso.
2. [x] Implementar consulta de Funil sobre `acceptedPurchase`, sem escrita nem Auth: observar Payments, conferir o vínculo/hash/intervalo e reler o original. Conferir a identidade inicial nativa da assinatura quando disponível, sem inferi-la de posições ou contadores. Recusar divergência e observação vencida, inclusive depois da releitura.
3. [x] Ligar HTTP privado com corpo limitado, cancelamento e respostas sem cache nem contatos do comprador. Registrar rota exclusiva de Members no Gateway, sobrescrevendo token/contexto financeiro recebidos do chamador. Não ampliar a rota de Payments.
4. [x] Implementar cliente de Members com seu HMAC, prazo limitado e validação estrita da resposta. Não compor automaticamente o consumidor público ainda.
5. [x] Testar contratos, zero/pendência/estorno, ausência de comprador/original, referência mais nova, divergências, abortos e limites. Exercitar Gateway HTTP/HMAC e persistência real de Funil em banco descartável; confirmar ausência de alterações de comprador/concessão/marcador.
6. [x] Revisar, rodar regressões/tipos apropriados, registrar evidências e comitar localmente. Não encerrar MP-13 nem ativar evento público.

## Mapa de arquivos

- Core: `packages/core/src/commerce/financial-source-recovery.ts`, exportado pelo índice commerce; testes adjacentes em `financial-source-recovery.test.ts`.
- Funil: `server/accepted-purchase-financial-recovery.ts`, `server/financial-recovery-http.ts`, `pages/api/internal/financial-source-recovery.ts`; reutilizar as portas do contrato aceito e `observeFinancialSource` existentes. Prova SQL em `packages/funnel/tests/integration/financial-source-recovery.db.test.ts`, incluída no runner protegido de fundação.
- Gateway: `infrastructure/config/financial-recovery-route.ts`, registro no `gateway.config.ts` e testes reais da borda.
- Members: porta `financial-source-recovery.port.ts` e adaptador `financial-source-recovery.gateway.ts`, sem ligação pública nesta entrega.

## Autoridade histórica disponível

`accepted_purchase_contracts` preserva a oferta V2 completa, o hash do contexto e o comprador confirmado. `lead_payments.offer_snapshot` V1 e ponteiros mutáveis do lead não preservam o manifesto completo e não servem como substitutos. Resgates de Referrals preservam política/data/anúncio, mas a identificação da oferta e a atribuição não demonstram todos os benefícios antigos. `courtesy_grants` institucional conserva identificação/expiração/ack; isso tampouco demonstra sozinho o manifesto original. Ausência de prova permanece explícita, sem backfill por cópia da matrícula corrente.

Revisão local concluída em `docs/qa/multiplayer/MP-13-recuperacao-do-contrato-original.md`. A recuperação/aplicação transacional, o financiamento com crédito e a ativação pública continuam pendentes nos planos de origem.
