# Recuperação comprovada da criação financeira: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Execução nesta sessão, com revisão de cada entrega e sem pausas para aprovação.

**Goal:** Recuperar identidades de cobranças/assinaturas incertas a partir de leituras comprovadas da Efí, sem repetir criação e sem depender de uma nova entrega externa do token.

**Architecture:** Parsers próprios de evidência não usam os fallbacks dos leitores históricos. Associação confere a origem local e os fatos devolvidos pelo provedor; efeitos de liquidação continuam no caminho financeiro canônico. Uma fila de notificações conserva o token antes de consultá-lo, com geração por recebimento e leases somente para leituras repetíveis.

**Tech Stack:** Bun, TypeScript, Drizzle/PostgreSQL, gateway Efí, rotas e painel administrativo existentes.

**Spec:** [MP-13](2026-11-29-multiplayer-completo/10-eventos-financeiros.md) e [etapa 5 da durabilidade](2026-11-30-durabilidade-da-criacao-financeira.md).

## Restrições globais

- Não reenviar um POST de criação/ativação incerto. Não inferir associação por e-mail, valor, ordem do histórico ou horário.
- Não inferir primeira captura de `lastChargeId`. Não criar período pago ou data de pagamento quando a fonte não informa.
- Guardar somente token de notificação, IDs e diagnóstico técnico na fila. Nunca token de cartão, PAN, contato ou resposta bruta do provedor.
- Não manter transações ou locks SQL durante rede. Fonte financeira e outbox permanecem na mesma transação de seus fatos.
- Retenção não elimina trabalho pendente ou em conferência. A geração/execução de criação nunca expira; só o lease de leitura é retomável.
- Fonte sem prova continua sem pagamento autorizado. Autorização de Multiplayer e `entitlement_source.changed` continuam desabilitados até concluir o consumidor completo.

## Achados que justificam este detalhamento

O serviço atual resolve o token e depois processa os itens. A [documentação oficial de notificações](https://dev.efipay.com.br/docs/api-cobrancas/notificacoes/) informa que a consulta do token é considerada recebimento: não é suficiente deixar um dedupe não processado e esperar uma reentrega externa. O token precisa estar durável antes desse GET.

Os detalhes documentados de [cobrança](https://dev.efipay.com.br/docs/api-cobrancas/cartao/) e [assinatura](https://dev.efipay.com.br/docs/api-cobrancas/assinatura/) têm ID explícito e `custom_id`. O detalhe de assinatura também tem valor e plano. `custom_id` pode ser alterado no provedor, portanto a associação também confere método, valor, moeda e plano originais; não é autorização isolada. Os parsers históricos aceitam fallbacks e não serão usados como prova de uma associação nova.

## Etapa A: contratos e leitores estritos do provedor

**Arquivos:** criar `packages/payments/src/domain/ports/provider-creation-observation.ts`, `src/infrastructure/gateways/efi/efi-creation-observation.ts` e `tests/unit/efi-creation-observation.test.ts`; modificar `domain/ports/payment-gateway.port.ts`, `infrastructure/gateways/efi/efi.gateway.ts` e fake, sob payments.

**Interfaces produzidas:**

```ts
interface CreatedChargeObservation {
  providerPaymentId: string
  localReference: string | null
  method: 'PIX' | 'BOLETO' | 'CREDIT_CARD' | null
  currency: 'BRL'
  amountInCents: bigint
  status: ProviderChargeStatus
  paidAt: Date | null
}
interface CreatedSubscriptionObservation {
  providerSubscriptionId: string
  localReference: string | null
  currency: 'BRL'
  amountInCents: bigint
  status: ProviderSubscriptionStatus
  method: 'CREDIT_CARD' | null
  planId: string
  intervalMonths: number
  repeats: number | null
}
// Adições obrigatórias a PaymentGateway, implementadas no adapter e no fake.
pixCreationReference(paymentId: string): string
observeCreatedCharge(input: {method: 'PIX' | 'BOLETO' | 'CREDIT_CARD'; id: string}): Promise<CreatedChargeObservation>
observeCreatedSubscription(id: string): Promise<CreatedSubscriptionObservation>
```

- [x] Escrever testes com JSON documentado, IDs ausentes/divergentes/inseguros, total fracionário, itens inválidos, moeda divergente, método ausente/desconhecido e datas inválidas. Exemplo de recusa:

```ts
expect(() => parseCreatedCharge({data:{total:2700,status:'paid'}}, '391')).toThrow()
expect(() => parseCreatedCharge({data:{charge_id:392,total:2700,status:'paid'}}, '391')).toThrow()
```

- [x] Implementar parsers sem `any`, IDs de fallback, arredondamento, conversão de ausência para zero ou seleção da última entrada de histórico como data de pagamento. Na cobrança, usar a soma exata dos itens documentados para o principal; encargos de boleto não viram valor de produto. Status desconhecido não vira pago. Método ainda não definido permanece NULL.
- [x] Implementar somente GETs no adapter. Pix confere o `txid` explícito; Cobranças confere `charge_id`; assinatura confere `subscription_id`, valor e plano. Moeda BRL é do contrato dessa API; se houver moeda explícita diferente, recusar.
- [x] Rodar testes de parser, gateway e typecheck de Payments. Revisar ausência de credenciais/dados livres. Checkpoint privado desta etapa A, sem ligar rotas prematuramente; evidência no recibo de durabilidade.

## Etapa B: associação e liquidação a partir da prova

**Arquivos:** criar `application/recover-provider-creation/recover-provider-creation.service.ts` e testes de aplicação/SQL; modificar process-payment, create-subscription, handlers Pix/Cobranças/assinaturas e reconciliation-worker existentes.

**Interfaces:** `recoverCharge({kind:'PIX',txid} | {kind:'COBRANCAS',chargeId,localReference})` e `recoverSubscription({providerSubscriptionId,localReference})`, ambos devolvendo `Promise<CreationRecoveryResult>`. O resultado é `{kind:'BOUND'|'ALREADY_BOUND',sourceId:string}` ou `{kind:'REVIEW',reason:CreationRecoveryReason}`. Razões finitas: `SOURCE_MISSING`, `CREATION_NOT_STARTED`, `SOURCE_CHANGED`, `PROVIDER_MISMATCH`, `SOURCE_READ_EXPIRED`, `PROVIDER_EVIDENCE_INVALID`. Somente o token consultado na fonte ou o Admin autenticado oferece o candidato; ambos executam o mesmo GET e a mesma conferência. O resultado não transporta permissão paga: a liquidação canônica faz sua própria leitura e continua exigindo valor/data efetivos. O erro tipado `ProviderCreationEvidenceError` distingue uma resposta sem prova de uma indisponibilidade; indisponibilidade continua lançando para nova tentativa de leitura.

- [x] Testar resposta perdida → token consultado → ID recuperado, sem segundo POST, nos handlers de boleto/cartão/assinatura. Conferir `custom_id`, método/valor/plano, fonte ausente/PREPARED, incerteza antiga, data ausente e estado concorrente pelos testes de recovery e liquidação. Ciclo conhecido sem pai no token usa vínculo local e ledger canônico. Três casos vermelhos de referência/escopo/bloqueio do pai foram corrigidos na revisão. A prova de ACK durável do token pertence à etapa C.
- [x] Persistir o txid determinístico do Pix antes da chamada com `pixCreationReference`; não apresentar QR fictício. Webhook e reconciliação conferem e registram o ID externo antes da liquidação. A adoção ASYNC legada conserva a referência sob a mesma execução; a recuperação da janela de crash consulta pelo UUID real, sem outro envio. Revisão com API e SQL real no recibo de durabilidade, sem importar Efí no domínio.
- [x] Projetar o token autenticado com IDs e candidatos locais limitados, incluindo entradas somente de assinatura. Preservar conflito de referência/pai sem escolher primeiro ou último evento; status, mensagens, valores e datas do token não concedem dinheiro. Token inválido é recusado antes da rede. Parser e adapter revistos isoladamente, sem declarar os handlers recuperadores ou o recebimento durável concluídos.
- [x] Proteger a propriedade global da identidade externa antes da associação dos handlers: serviço recusa vínculo já pertencente a outra fonte e a migration gerada 0037 arbitra corridas por unicidade SQL de provedor/ID, separadamente em pagamentos e assinaturas. Revisão com duas conexões e falha atômica do SQL oficial diante de duplicidade antiga no banco descartável. A auditoria de dados reais continua obrigatória antes do rollout; nunca escolher um dono, apagar linhas ou transferir uma captura por suposição.
- [x] Descobrir candidato pelo detalhe atual quando o token só informa o ID externo. `observeInvoiceCharge` lê o boleto/cartão sem adivinhar seu método; recovery de notificação consulta a referência UUID atual e depois executa a associação completa com nova leitura. Falta de referência não é inferida de preço/contato/plano. Descoberta, reconhecimento de vínculo existente e associação continuam sem PAID/ativação. Handlers/fila ainda não ligados neste checkpoint.
- [x] Na associação, verificar estado EXECUTING/UNKNOWN, identidade/consumidor persistidos, método, moeda, valor e referência. Reler e conferir a mesma execução antes de salvar por CAS. Confirmar vínculo não marca PAID. Um conflito de corrida é relido; não substituir a associação vencedora. Serviço revisto isoladamente, ainda sem ligação dos handlers/produtores.
- [x] Na primeira cobrança da assinatura comum, consultar os fatos reais do ID retornado pela criação antes de construir PAID/ledger. Total divergente permanece em conferência. Usar data realmente observada; não converter ausência em agora. Promoção/crédito continuam pelo protocolo próprio. Não adivinhar qual cobrança é a primeira em uma recuperação histórica. Checkpoint revisado inclui proteção na reconciliação e no handler canônico dos novos pais, sem encerrar toda a etapa B.
- [x] Qualificar também o protocolo promocional/crédito com contrato financeiro V2: o handler identifica a referência de compra persistida e usa o leitor estrito. Reserva de ativação/crédito permanece no protocolo próprio. Prova ausente conserva incerteza; data válida permite captura/ledger uma vez. Testes de aplicação e PostgreSQL revistos no recibo, sem usar tratamento histórico como prova nova.
- [x] Conferir a liquidação do cartão avulso na criação: guardar ID antes do GET, exigir método/moeda/valor/data reais e observação válida também depois da releitura local. Não chamar `markPaid()` com data presumida; preservar estorno concorrente e consultar a mesma compra quando a prova ainda não existe.
- [x] Rodar aplicação, HTTP existente, SQL real, diário e outbox. Revisar que somente a liquidação canônica produz eventos pagos e comitar o checkpoint funcional dos handlers. Prova atual: 67 SQL reais, 634 Payments sem banco e 9.583 na suíte ampliada, sem falhas. O fluxo HTTP definitivo com ACK durável/reinício será conferido ao ligar a etapa C; este checkpoint isolado não qualifica deploy.
- [ ] Homologar os estados efetivamente pagos de boleto tradicional/Bolix com respostas saneadas do provedor. O exemplo `waiting` de GET `/charge/:id` e os campos do endpoint beta de listagem não comprovam o formato pago do detalhe. Ausência de instante efetivo continua em conferência, sem usar hora atual, emissão do boleto ou mensagem do histórico como substituto.

## Etapa C: recebimento durável e retomada de notificações

**Arquivos:** criar `domain/ports/provider-notification-queue.port.ts`, `infrastructure/persistence/drizzle/provider-notification-queue.repository.ts`, `application/receive-provider-notification/receive-provider-notification.service.ts`, `infrastructure/workers/provider-notification-worker.ts` e respectivos testes; modificar schema/migrations oficiais, composition-root, rotas de webhook e ciclo de start/stop.

**Interfaces produzidas:**

```ts
type NotificationResult = {kind:'COMPLETE'} | {kind:'RETRY'|'REVIEW'; reason:string}
interface NotificationLease {
  id: string
  token: string
  requestedVersion: bigint
  leaseId: string
  leaseUntil: Date
}
interface ProviderNotificationQueue {
  enqueue(token:string): Promise<void>
  claim(limit:number,leaseMs:number): Promise<NotificationLease[]>
  renew(lease:NotificationLease,leaseMs:number): Promise<boolean>
  finish(lease:NotificationLease,result:NotificationResult): Promise<boolean>
}
```

Tabela `payments.provider_notification_requests`: UUID `id`; `provider`, `token` únicos; `requested_version` e `completed_version` bigints; `lease_id`, `leased_version`, `lease_until`, `next_attempt_at`; `attempts`, `last_reason`, `created_at`, `updated_at`. Token em segmento alfanumérico/hífen/sublinhado de 1–256 caracteres, compatível com o adapter Efí, não registrado em logs. `enqueue` incrementa geração mesmo se o token já foi processado: a Efí reutiliza o token para mudanças posteriores. `leased_version` conserva no banco a geração efetivamente reivindicada, mesmo quando uma nova chegada incrementa `requested_version`; renovar/concluir exige o UUID e essa geração originais, além do prazo vivo. Não confiar somente na versão devolvida pelo executor.

No processamento por cobrança, o dedupe precisa distinguir evento já concluído de evento ainda reservado por outro executor. `registerIfNew:false` sozinho não é prova de conclusão: o segundo caso exige nova tentativa durável. Um pagamento de assinatura, inclusive se o token não trouxer o pai, deve ser encaminhado ao handler canônico pelo vínculo local; não pode cair no caminho avulso e omitir o ledger.

- [x] Reproduzir: queda após consultar token, falha por item, duas conexões reivindicando, lease vencido, conclusão zumbi e novo recebimento durante processamento. SQL real também cobre perda do ACK local depois do commit pago e retomada sem outro evento. Exemplo:

```ts
await queue.enqueue(token)
const [lease] = await queue.claim(1,60000)
await queue.enqueue(token)
await queue.finish(lease,{kind:'COMPLETE'})
expect(await queue.claim(1,60000)).toHaveLength(1)
```

- [x] Gerar migration 0038 com índices de trabalho devido e constraints de versões/lease, sem backfill. `enqueue` confirma antes do GET; erro de banco responde 503, com erro saneado sem parâmetros SQL/token nos logs.
- [x] Worker faz somente leituras no provedor. Lease com UUID por linha e CAS de geração; renova enquanto o processamento continua. Perda da reserva impede ACK pelo executor antigo. Falha transitória e `SOURCE_READ_EXPIRED` agendam nova leitura com backoff limitado; dado não associável fica em conferência durável. Nova chegada preserva trabalho mesmo se a execução anterior termina.
- [x] Handler devolve `NotificationResult`. Lote de 20, concorrência 2, polling 1s, lease 60s/renovação 20s; somente os lugares imediatamente disponíveis são reivindicados. Não consome reserva de checkout, não segura SQL em GET e não registra respostas brutas. Retenção exclui somente concluídos antigos, nunca pendentes/conferência.
- [x] Rota e ciclo de start/stop ligados após SQL/HTTP. Shutdown drena handlers e continua renovando a reserva. Revisão da etapa C: 252 SQL aprovados (cinco opcionais de outro banco pulados); reforço posterior da janela após commit pago: 46 SQL e 330 assertivas; suíte ampliada 9.595 aprovados, sem falhas. Evidências e limites no recibo de durabilidade. O diagnóstico administrativo da etapa D e homologação do boleto pago continuam pendentes; não promover este lote isoladamente.

## Etapa D: diagnóstico e revisão integrada

**Arquivos:** ports/repositório de leitura administrativa de Payments, DTOs do Core se usados, componentes existentes da aba Operações do Admin e seus testes; documentação e recibo do MP-13.

- [x] Mostrar fonte EXECUTING/UNKNOWN, execução e última tentativa real de leitura, sem token de cartão/contato. Mostrar notificações em conferência e pendentes. Diagnóstico ligado e revisado em `MP-13-diagnostico-da-criacao-financeira.md`. Cancelamento continua pelo protocolo próprio, sem anunciar conclusão presumida.
- [x] Ação administrativa de conferir novamente apenas enfileira leitura do mesmo token por seu UUID interno, com autenticação, auditoria permanente e proteção CSRF do painel. Replay/geração concorrente têm prova SQL real. Não oferece recriar cobrança incerta.
- [ ] Conferir os caminhos reais no banco descartável: perda de criação, recebimento durável, associação, liquidação, diário e outbox; callbacks repetidos/fora de ordem; data ausente; reembolso e resposta paga antiga. Rodar suítes completas dos consumidores e tipos dos pacotes tocados.
- [ ] Atualizar recibos, checklist e riscos de rollout, revisar o lote inteiro e comitar. Marcar etapa 5/6 da durabilidade somente quando associação, retomada e diagnóstico estiverem efetivamente ligados. Continuar o restante do MP-13 e a implementação completa do Multiplayer.
