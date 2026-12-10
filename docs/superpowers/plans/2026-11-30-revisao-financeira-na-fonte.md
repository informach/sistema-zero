# Revisão financeira por captura: plano de implementação

**Objetivo:** fazer uma advertência autenticada da operadora retirar a autoridade indevida da captura correspondente, no mesmo diário/CAS/outbox financeiro, preservando capturas verificadas e concessões independentes.

**Arquitetura:** metadata reservada do Payment existente, schema estrito compartilhado no Core, campo opcional sem default em cada captura do snapshot financeiro e normalização por captura. A fila TOKEN/PIX já concluída continua apenas operacional. Nenhuma cobrança, pedido de estorno ou autoridade manual é fabricada.

**Base:** entrega 3 de `2026-11-30-qualificacao-financeira-e-estornos-externos.md` e MP-13 do plano completo. Execução sequencial com revisão própria, já autorizada; sem delegação ou pausas de aprovação.

## 1. Contrato preservando snapshots históricos

Arquivos: `packages/core/src/commerce/provider-financial-review.ts`, `financial-source-snapshot.ts`, exports e testes.

- [x] Criar registro estrito com versão, origem `AUTHENTICATED_PROVIDER_DETAIL`, identidade local/nativa, consumidor, método, moeda e principal; até 64 ocorrências com ID local de auditoria, motivo finito e instante de observação explícito.
- [x] Contrato conserva observação original e resolução identificada. Hora da observação não é hora monetária; resposta positiva não resolve contestação/devolução. A transição terminal e a exigência de GET novo/versão atual ainda serão impostas pelo agregado/chamador e SQL nos checkpoints 2/3, não por um JSON do usuário.
- [x] Acrescentar `providerReview?` por captura, sem null/default para históricos. Conferir vínculo exato da revisão com captura/consumidor/principal. Malformado não vira ausência.
- [x] Provar regressão vermelha/verde, hash/JSON canônicos anteriores idênticos, limites e vínculos. Core/Payments: 5.353 passaram, zero falhas. Tipos completos Core/Payments/Members passaram. Revisão registrada em `docs/qa/multiplayer/MP-13-contrato-revisao-por-captura.md`.

## 2. Agregado e diário existentes

Arquivos: `packages/payments/src/domain/payment/provider-financial-review.ts`, `payment.aggregate.ts`, `refund-operation.ts` (guard de metadata reservada), `application/mappers/payment-view.ts`, `infrastructure/persistence/drizzle/financial-source-journal.ts` e testes.

- [x] Reservar `providerFinancialReview` em entradas públicas de pagamento e assinatura; restaurar/validar esse campo com identidade completa e cópias defensivas. Não publicar o JSON em self-service.
- [x] Agregado registra/mescla advertências com principal/identidade/método/moeda; resolução manual confere versão, início e prazo original da prova paga. A autenticação/releitura real e a gravação automática pelo chamador ainda são o checkpoint 3. Repetição aberta não muda fatos; reabertura conserva auditoria nova.
- [x] `markPaid` idempotente e confirmação especial de ciclo não limpam revisão. Resolução manual exige prova positiva específica atual. REFUNDED não regride. Persistência e captura do diário pertencem ao save/CAS existente.
- [x] Incluir registro opcional na captura atual, sem alterar snapshots históricos. Head/outbox no mesmo commit, falhas e duas conexões comprovadas. Payments: 679 passaram/zero falhas; SQL completo: 272 passaram/cinco pulados/zero falhas; tipos passaram. Recibo: `docs/qa/multiplayer/MP-13-revisao-no-pagamento-e-diario.md`. Não promover antes de concluir 3/4/5.

## 3. Handlers e proteção de writers anteriores

Arquivos: leitores estritos e handlers Pix/Cobranças/assinatura/reconciliação; migrations customizadas geradas oficialmente.

Checkpoint interno concluído e revisado: leitor vinculado à fonte, CAS antes/depois do GET e prazo original até o commit SQL. Recibo em `docs/qa/multiplayer/MP-13-leitura-financeira-vinculada.md`. A integração dos consumidores foi concluída depois desse checkpoint; o aceite com a normalização de Members continua na seção 5.

- [x] Separar observação de identidade e aplicação financeira. Pix, boleto/cartão, confirmação síncrona, primeira cobrança, ciclos e varredura persistem o sinal qualificado antes de REVIEW. Fonte sem captura não ganha filho artificial. Conferência em `docs/qa/multiplayer/MP-13-consumidores-da-revisao-financeira.md`.
- [x] Uma leitura positiva iniciada antes de uma revisão concorrente não a resolve. Versão diferente exige GET novo; o retry de inserção de ciclo não reaproveita a prova. Prazo original cobre banco/commit, sem rede sob lock. Payments: 694 passaram; SQL: 285 passaram/cinco pulados; zero falhas; tipos completos passaram. A revisão integrada com Members continua no aceite 5.
- [x] Gerar migration customizada 0041 com guard de metadata reservada e check diferido: a cabeça atual reflete as revisões persistidas de suas capturas. Remoção/substituição de ocorrência, resolução reaberta e omissão por writer anterior são recusadas. Histórico anterior permanece intocado.
- [ ] Antes de eventual publicação, auditar somente por leitura colisões históricas da chave reservada nova. Não inferir ausência de uso anterior nem apagar dado desconhecido em migration automática.
- [x] Provar old-writer que preserva metadata mas publica captura sem advertência, tentativa de limpar JSON, rollback fonte/head/outbox e alterações indevidas no histórico. SQL completo: 277 passaram/cinco pulados/zero falhas; tipos passaram; geração sem drift. Ordem de rollout e correção da interferência de eventos diferidos em `docs/qa/multiplayer/MP-13-fence-da-revisao-financeira.md`. Concorrência/reordenação do fluxo nativo completo continua no aceite 5.

## 4. Normalização e autoridade

Arquivos: `packages/members/src/domain/entitlement/financial-coverage.ts`, `financial-admin-coverage.ts`, `infrastructure/persistence/drizzle/financial-hosting-normalizer.ts`, testes unitários e SQL de normalização real.

- [x] Captura em revisão não cria janela positiva nem cauda por data monetária inventada. Capturas verificadas conservam sua autoridade. Fonte manual auditada permanece independente, com prazo/snapshot próprios. Fontes de licença não foram modificadas e seguem dependentes de MP-14.
- [x] Diferenciar advertência explicitamente isolada de uma fonte estruturalmente desconhecida. Sem outra captura válida, manter source review; com outros ciclos verificados, projetar somente suas janelas e reter a advertência na cobertura/proveniência.
- [x] Preservar revisões estruturais e semântica de cancelamento/período pago. Normalizador financeiro V2 e leitor compartilham versão/hash; política de execução V6 invalida projeções anteriores. Ausência explícita de hospedagem continua zero conhecido, mesmo com pendência monetária.
- [x] Conferir avulso, ciclos, restauração, execução, rollback, replay e writer anterior. SQL completo Multiplayer: 159 passaram; Core/Members: 7.604 passaram/834 pulados; zero falhas. Tipos Core/Members/Multiplayer completos passaram, incluindo testes. Recibo e correções da revisão em `docs/qa/multiplayer/MP-13-revisao-por-captura-na-hospedagem.md`.

## 5. Revisão integrada da entrega

- [ ] Matriz HTTP → fila → GET autenticado → Payment → diário/head/outbox → Members → execução. Provar concorrência, perda de resposta/ACK, nova ocorrência, PAID antigo, zero intervalos e rollback real.
- [ ] Tipos/testes dos pacotes atingidos, SQL real descartável, formatação e migração sem drift. Atualizar QA e checklists; commit somente depois da revisão.
- [ ] Seguir para prova externa de reembolso integral, primeira concessão/consumidor e demais etapas do plano. Esta entrega não encerra MP-13, a homologação externa do boleto ou o Multiplayer completo.
