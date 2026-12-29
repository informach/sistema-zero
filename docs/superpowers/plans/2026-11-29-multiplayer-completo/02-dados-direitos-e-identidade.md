# Multiplayer: implementação dos dados, direitos e identidade

> **Revisão vigente:** aplicar a [adequação Família/Kids/Escola de 03/12/2026](11-adequacao-familia-kids-escola.md). Os critérios novos prevalecem sobre pressupostos anteriores; evidências históricas não qualificam automaticamente a composição remota nova.

> **Para execução por agentes:** aplicar `executing-plans`; usar bancos descartáveis e migrações seguras. Registrar teste e SHA por tarefa.

**Objetivo:** ligar execução à autoria e ao direito efetivo, incluindo família, convidados e dispositivos, com contexto Escola em etapa própria.

**Arquitetura:** Members resolve política temporal; Auth prova identidade; eventos versionados conectam serviços. Postgres garante reservas e idempotência.

**Tecnologias:** TypeScript, Elysia, Zod, Drizzle/Postgres e outbox/inbox.

**Especificação:** [contratos](00-contratos-e-decisoes.md) e [plano principal](../2026-11-29-multiplayer-completo.md).

## Restrições globais

Aplicam-se as restrições do plano principal. Não trocar a semântica de cancelamento pela leitura isolada de um endpoint. Não rodar testes com fallback para um banco real. Mudanças em contratos têm leitura compatível antes da escrita nova.

## MP-09 · Esquema, migrações e rig transacional

**Adequação Família:** aceite integrado reaberto conforme a revisão 11. A implementação e as evidências anteriores são preservadas; conferir sujeito, fonte e contrato no remoto antes de escrever ou publicar.

**Estado:** concluída e revisada localmente em 02/12/2026. Ver [recibo final MP-09](../../../qa/multiplayer/MP-09.md); o [progresso anterior](../../../qa/multiplayer/MP-09-progresso.md) preserva os checkpoints SQL.

**Depende de:** MP-01, MP-03. **Produz:** tabelas do contrato §9; `createMultiplayerRig():Promise<MultiplayerRig>` em testes.

**Arquivos:** criar `packages/multiplayer/src/infrastructure/persistence/drizzle/{schema,room.repository,slot.repository,event.repository}.ts`, `drizzle.config.ts`, `tests/helpers/rig.ts`, `tests/db/schema.test.ts`; modificar schemas e journals de Members/Auth apenas para tabelas de sua propriedade. Gerar SQL com `db:generate` em cada pacote; não escolher números de migrations antecipadamente.

O rig expõe `clock.set(iso)`, `db` descartável, `api.request(method,path,{actor,body})`, `seedPublication(binding,manifest)`, `grantInterval(profileId,interval)`, `startNode(id)`, `stopNode(id)`, `dispose()`. `api` usa HTTP real nas integrações. Seeds só gravam dados válidos por factories públicas de domínio. O rig não finge sucesso de rede ou direito.

- [x] Testar constraints reais no banco:

```ts
test('o banco recusa slot quatro mesmo sem passar pela aplicação', async () => {
  const rig = await createMultiplayerRig()
  try {
    await expect(rig.db.insertAuthorSlot({ profileId: 'author-1', slot: 4 }))
      .rejects.toThrow()
  } finally { await rig.dispose() }
})
```

`insertAuthorSlot` é helper SQL do rig, não método do domínio. Incluir unique de vaga, host ativo, chave idempotente e operação de comando.
- [x] Rodar `bun scripts/multiplayer/test-env.ts -- bun test packages/multiplayer/tests/db/schema.test.ts` **novo runner MP-01**; implementar schemas com checks, índices e locks ordenados. Migração expand primeiro, backfill custom gerado separado, verificação e tighten depois.
- [x] Ensaiar banco vazio, banco com dados antigos, reaplicação e interrupção de backfill. Conferir journal, snapshot e SQL gerados; configurar orçamento de lock e relatório de índices. Reversão de aplicação mantém tabelas aditivas.
- [x] Qualificar o contrato completo do rig com HTTP real, Auth/Hub, Worker/R2 e Members, relógio, seeds validados, dois listeners e pools independentes, reinício e falhas de limpeza. Capacidade ausente é recusada, sem autorização simulada.
- [x] Repetir testes SQL reais e typechecks dos pacotes alterados; guardar plano de migração, contagem antes/depois e recibo MP-09, sem credenciais. Comitar arquivos explícitos.

**Evidência final:** [aceite MP-09](../../../qa/multiplayer/MP-09.md) e [objetos/journals SQL conferidos](../../../qa/multiplayer/MP-09-banco.json). Suíte completa: 366 testes, zero falhas; tipos completos de Multiplayer, Members e Core aprovados. A expansão cria tabelas novas e não tem backfill; a interrupção exercitada é do migrador real aguardando lock. As demais migrações de dados seguem exigidas em suas tarefas. A composição do rig é qualificada com serviços já disponíveis; salas, admissão, duas réplicas de partidas, recuperação e publicação Multiplayer aprovada continuam obrigatórias nas MP-17/18/23/24/27/31. Esses aceites não são substituídos pelos dois listeners Members. Não há stub de autorização ou sucesso HTTP.

## MP-10 · Vínculo confiável de autoria e inventário das publicações

**Adequação Família:** aceite integrado reaberto conforme a revisão 11. A implementação e as evidências anteriores são preservadas; conferir sujeito, fonte e contrato no remoto antes de escrever ou publicar.

**Estado:** implementado e revisado em `a21d616c6`; ver [recibo MP-10](../../../qa/multiplayer/MP-10-progresso.md). O rig MP-09 agora inclui a composição com os serviços reais de autoria e hospedagem.

**Depende de:** MP-09. **Produz:** `resolvePublicationBinding(publicationId,revision):Promise<PublicationBinding>`; nenhum fallback financeiro por nickname/authorId.

**Arquivos:** criar `packages/members/src/application/studio/publication-binding.service.ts`, `domain/ports/studio-publication-binding.port.ts`, persistência correspondente e `tests/integration/publication-binding.test.ts`; modificar `packages/member-shell/src/server/studio-publication-ownership.ts`, `packages/hub/src/domain/ports/studio-reservation-repository.port.ts`, `packages/hub/src/application/showcase/showcase.service.ts`; criar `scripts/multiplayer/inventory-publications.ts`.

- [x] Criar teste com authorId histórico representando conta e novo perfil homônimo, impedindo atribuição automática:

```ts
test('não transforma identificador legado ambíguo em direito do perfil', async () => {
  await seedAmbiguousLegacyPublication()
  await expect(bindingService.resolvePublicationBinding('legacy-play', 'r1'))
    .rejects.toMatchObject({ code: 'OWNERSHIP_UNRESOLVED' })
})
```

Fixtures e serviço são configurados no teste por factories do rig e portas reais de Auth/Hub em ambiente integrado.
- [x] Rodar o teste novo por `test-env.ts`; implementar prova por recibo da publicação, reserva Hub, propriedade Auth e conta/perfil/público. `authorAccountId ?? authorId` não pode sustentar decisão de cobrança.
- [x] Produzir inventário read-only em JSON/CSV: publicação, revisão, tipo de identificador, recibo, prova e resolução. Escrita exige plano aprovado e hash do inventário; casos ambíguos ficam preservados para revisão, sem atribuir benefício errado nem apagar conteúdo. Comando e ensaio local qualificados; coleta de staging/produção pertence à ativação, sem tratar fixture como inventário real.
- [x] Rodar integração, testes de publicação/ownership de member-shell e Hub. Testar reenvio idempotente de recibo e tentativa de vincular publicação alheia. Registrar MP-10 e comitar.

## MP-11 · Resolver temporal de hospedagem

**Adequação Família:** aceite integrado reaberto conforme a revisão 11. A implementação e as evidências anteriores são preservadas; conferir sujeito, fonte e contrato no remoto antes de escrever ou publicar.

**Estado:** concluída e revisada localmente em 03/12/2026; ver [aceite MP-11](../../../qa/multiplayer/MP-11.md). Core, projeção transacional e API financeira foram conferidos com 32 testes SQL/HTTP/contrato e tipos completos. A prova de calendário bissexto, limite exato e renovação conserva publicação, revisão e artefato reais. Contexto familiar/institucional, salas e todos os players continuam obrigatórios nas MP-14/17/25/26; esse aceite não afirma a implementação dessas tarefas.

**Depende de:** MP-03, MP-09, MP-10. **Consome:** RightsInterval/HostingPolicyInput; **produz:** `resolveHostingPolicy` puro e HostingPolicyService de Members.

**Arquivos:** criar `packages/core/src/multiplayer/hosting-policy.ts`, `hosting-policy.test.ts`, `packages/members/src/application/studio/hosting-policy.service.ts`, `tests/integration/hosting-policy.test.ts`; modificar rotas internas de Members para `authorize-execution`.

- [x] Testar limite exato T, cancelamento de renovação, fonte vitalícia real, buraco entre intervalos e meses de calendário:

```ts
test('intervalo futuro não cobre um intervalo vazio atual', () => {
  const input = hostingFixture({ now: '2027-02-10T00:00:00Z', mode: 'multiplayer',
    periods: [['2027-01-01T00:00:00Z','2027-02-01T00:00:00Z'],
      ['2027-03-01T00:00:00Z','2027-04-01T00:00:00Z']] })
  expect(resolveHostingPolicy(input).allowed).toBe(false)
})
```

`hostingFixture` preenche binding válido e manifesto conforme modo; `periods` vira RightsInterval completo com benefícios explícitos.
- [x] Rodar teste Core; implementar união por capacidade e resolução do segmento contínuo vigente. Não reutilizar `latestActiveFixedExpiry` como política. Reusar calendário canônico da plataforma, normalizar UTC e clamp do fim do mês.
- [x] Construir projeção transacional em Members com rightsEpoch, recheckAt e fence de exclusão. Testar sobreposição, compras empilhadas com accessStartsAt futuro e entitlement revogado. `isActiveAt` existente não deve ser alterado globalmente para resolver apenas esta feature. Os ensaios usam fatos normalizados; os produtores financeiros reais são conectados em MP-13.
- [x] Rodar Core e integração; comprovar individual adormecendo exatamente em T+12 meses, multiplayer em T e renovação reativando mesmo endereço. Registrar MP-11 e comitar.

## MP-12 · Benefícios estruturados no catálogo e snapshots

**Adequação Família:** aceite integrado reaberto conforme a revisão 11. A implementação e as evidências anteriores são preservadas; conferir sujeito, fonte e contrato no remoto antes de escrever ou publicar.

**Estado:** concluída e revisada localmente em 03/12/2026; ver [aceite MP-12](../../../qa/multiplayer/MP-12.md). A proprietária aprovou a regra das dezessete ofertas; o plano real de staging permanece somente leitura e não aplicado. Contratos/snapshots, Catálogo/Admin e a API de homologação foram conferidos com seus limites explícitos. A aplicação comercial aguarda os leitores da release e a reconferência do plano; a transição histórica continua na MP-28.


**Depende de:** MP-11. **Produz:** `studioHosting:{singlePlayer:boolean,multiplayer:boolean}` em fulfillment e snapshot versionados, com leitura de legado explícita.

**Arquivos:** modificar `packages/catalog/src/domain/product/fulfillment.ts`, `interfaces/http/dtos.ts`, `packages/members/src/domain/entitlement/fulfillment.ts` e factories de snapshot de compra; criar `packages/core/src/multiplayer/hosting-benefits.ts`, `packages/catalog/tests/hosting-benefits.test.ts`, `packages/members/tests/integration/hosting-snapshot.test.ts`; criar `scripts/multiplayer/plan-catalog-benefits.ts`.

- [x] Escrever teste que preserva o benefício adquirido mesmo após edição da oferta:

```ts
test('uma compra usa seu snapshot, não o catálogo editado depois', async () => {
  const purchase = await purchaseFixture({ multiplayer: false })
  await changeOfferFixture({ multiplayer: true })
  expect(await benefitsFromPurchase(purchase.id)).toEqual({ singlePlayer: true, multiplayer: false })
})
```

As funções são helpers da integração que chamam catálogo/compra reais; `benefitsFromPurchase(id)` é adaptador de leitura da aplicação sob teste.
- [x] Rodar teste via runner protegido; implementar leitores do formato novo antes de ativar escritores. Dado legado usa tabela de mapeamento versionada por produto/contrato, nunca inferência por nome visível ou slug parcialmente parecido. [Checkpoint local](../../../qa/multiplayer/MP-12-progresso.md); ativação pública e mapa comercial continuam pendentes.
- [x] Gerar plano read-only de ofertas e licenças selecionadas. Regra histórica: assinaturas/licenças explícitas podem receber multiplayer; cursos avulsos e presentes não recebem automaticamente. Não reescrever snapshots históricos ou fim de compras antigas.
- [x] Rodar testes catálogo/Members, DTOs Admin e compra real em sandbox financeiro, sem QA em métricas de produção. Registrar MP-12, versão do mapa e decisão comercial necessária para ativação; comitar.

## MP-13 · Ciclo financeiro V2 e outbox/inbox

**Adequação Família:** aceite integrado reaberto conforme a revisão 11. A implementação e as evidências anteriores são preservadas; conferir sujeito, fonte e contrato no remoto antes de escrever ou publicar.

**Aceite local em 03/12/2026:** [revisão integrada](../../../qa/multiplayer/MP-13.md). Os checkpoints abaixo conservam o histórico de implementação; suas pendências intermediárias foram conferidas no aceite. A fronteira de dois proprietários segue o [detalhamento financeiro](10-eventos-financeiros.md): dinheiro versionado em Payments, contrato V2 e conta confirmada no consumidor. Não há conta inventada no produtor anônimo. O exemplo de ordem abaixo é um oráculo de comportamento; a prova executável usa os produtores e snapshots atuais, o consumidor HTTP autenticado e SQL real.

**Depende de:** MP-11, MP-12. **Produz:** evento V2 do contrato §8, projeção monotônica e evento de rightsEpoch.

**Arquivos:** modificar `packages/payments/src/domain/subscription/subscription.events.ts`, `application/cancel-subscription/cancel-subscription.service.ts`, `application/event-handlers/payment-event-handlers.ts`, consumidor em `packages/funnel/src/server/webhook.ts`, `packages/members/src/interfaces/http/routes/webhooks.routes.ts`, `application/revoke-entitlement/revoke-entitlement.service.ts`; criar inbox/outbox de hosting e `packages/members/tests/db/hosting-event-order.test.ts`.

- [x] Testar renovação e cancelamento fora de ordem:

```ts
test('um cancelamento antigo não remove um período confirmado novo', async () => {
  await deliverLifecycle({ kind: 'period-confirmed', sourceVersion: 12, coveredUntil: '2027-04-01T00:00:00Z' })
  await deliverLifecycle({ kind: 'renewal-stopped', sourceVersion: 11, coveredUntil: '2027-03-01T00:00:00Z' })
  expect(await currentCoveredUntil()).toBe('2027-04-01T00:00:00Z')
})
```

Helpers da fixture completam eventId, fonte, conta, effectiveAt e datas, passando pelo consumidor HTTP real com HMAC de teste.
- [x] Rodar teste protegido e registrar falha; mapear todos os produtores/consumidores de cancelamento antes de alterar contratos. A divergência entre métodos locais é risco a esclarecer, não prova de defeito já publicado.
- [x] Implementar readers V2 e roteamento explícito renewal-stopped/effective revoke; depois writers e outbox na transação da alteração financeira. Dedupe por eventId e sourceVersion por fonte, com registro de eventos obsoletos. Projeção/inbox/outbox de Members na mesma transação; falha de entrega não perde evento.
- [x] Construir e revisar o produtor de fatos financeiros por fonte real, com fence anterior ao agregado, ledger do pai, snapshots imutáveis, head e outbox no mesmo commit; leitura privada da cabeça atual e retry sem confirmar antes de Members. [Checkpoint de fontes](../../../qa/multiplayer/MP-13-fontes-financeiras.md). Não é o aceite V2 completo e não pode ser publicado isoladamente.
- [x] Preparar a concessão fora dos locks e aplicá-la no escopo da transação do consumidor, com conta explícita e rollback conjunto com a inbox. [Checkpoint transacional](../../../qa/multiplayer/MP-13-concessao-transacional.md). A inbox usada no ensaio é sintética; a integração financeira real permanece pendente.
- [x] Persistir recibos e cabeça financeira em Members, inclusive com zero acessos, conferindo prova fresca após locks/aplicação, versão monotônica, proprietário e exclusão terminal. [Checkpoint da inbox](../../../qa/multiplayer/MP-13-inbox-financeira.md). Normalização, projeção e proteção de todos os writers permanecem pendentes.
- [x] Calcular a cobertura financeira por fonte com períodos confirmados, lacunas preservadas, estorno por captura e âncora real de compra empilhada. [Checkpoint de cobertura](../../../qa/multiplayer/MP-13-cobertura-financeira.md). A aplicação aos benefícios, fontes independentes e projeção continua pendente.
- [x] Compor concessão, recibo financeiro, projeção, época e outbox na mesma transação real de Members, com rollback conjunto e conta explícita. [Checkpoint da projeção](../../../qa/multiplayer/MP-13-projecao-transacional.md). Os intervalos do ensaio são normalizados; a ligação com todas as autoridades reais permanece pendente.
- [x] Registrar a intenção administrativa e a alteração real da matrícula no mesmo commit, com ator explícito e estados anterior/posterior. [Checkpoint de proveniência](../../../qa/multiplayer/MP-13-proveniencia-admin.md). A precedência dessa autoridade no normalizador e a proteção dos writers continuam pendentes.
- [x] Impedir gravações sem recibo de escritor em fontes financeiras já registradas, preservando ações administrativas reais, expiração natural e purga cercada. [Checkpoint dos escritores](../../../qa/multiplayer/MP-13-fence-escritores.md). A primeira concessão, os caminhos legados/síncronos e o consumidor completo ainda precisam ser integrados.
- [x] Preservar o prazo pedido pelo Admin separado da validade resultante, com formato versionado e sem inventar solicitações históricas. [Checkpoint da intenção](../../../qa/multiplayer/MP-13-intencao-admin.md). A interpretação dessa intenção na autoridade ainda precisa ser integrada.
- [x] Validar os registros administrativos V1/V2 contra sua matrícula e snapshot reais, preservando hashes anteriores e a intenção legada desconhecida. [Checkpoint da leitura](../../../qa/multiplayer/MP-13-leitura-admin.md). A linha do tempo e sua aplicação à autoridade ainda estão pendentes.
- [x] Normalizar compras avulsas, concessões manuais e licenças em HostingSourceChange, preservando a fonte e sua precedência. Testar revogação de assinatura enquanto uma licença escolar independente continua vigente, e vice-versa; não criar subscriptionId artificial nem remover intervalos de outra origem.
- [x] Exigir a unidade transacional administrativa no serviço e remover a escrita alternativa sem auditoria. [Checkpoint](../../../qa/multiplayer/MP-13-transacao-admin-obrigatoria.md). As fixtures de aplicação ficam explicitamente em testes; a integração usa o adaptador SQL real.
- [x] Interpretar o histórico administrativo por matrícula real, limitando extensões ao pedido, preservando suspensões e lacunas e recusando intenção desconhecida. [Checkpoint](../../../qa/multiplayer/MP-13-linha-do-tempo-admin.md). A composição com fatos financeiros e benefícios continua pendente.
- [x] Preparar o candidato administrativo com benefícios congelados, vínculo ao estado real e evidência estável, separando o CAS humano da revisão normalizada. [Checkpoint](../../../qa/multiplayer/MP-13-candidato-admin.md). A composição financeira continua pendente.
- [x] Persistir a cabeça e o histórico normalizados, inclusive zero e pendência, preservando versões conhecidas e definição/proprietário imutáveis. Exigir referência de outbox no mesmo commit, rollback, duas conexões e leitura com hash recalculado. [Checkpoint](../../../qa/multiplayer/MP-13-heads-normalizadas.md).
- [x] Substituir a seleção de intervalos antigos pela leitura das cabeças atuais, com orçamento acumulado antes dos corpos, beneficiário individual e evidência de zero/pendência na projeção. Conferir a indisponibilidade por capacidade sem bloquear uma fonte independente confirmada. [Checkpoint](../../../qa/multiplayer/MP-13-leitura-atual.md). Os normalizadores reais e a prova financeira fresca continuam pendentes.
- [x] Compor a autoridade administrativa por captura antes de unir a cobertura financeira, sem restaurar dinheiro antigo nem ativar pré-pagamento feito durante suspensão. Conferir restauração menor, ordem desconhecida no mesmo instante e histórico Admin em SQL real. [Checkpoint](../../../qa/multiplayer/MP-13-precedencia-financeira-admin.md). A aplicação conjunta aos acessos/cabeças e o consumidor real continuam pendentes.
- [x] Ligar a normalização dos contratos novos à unidade financeira real, lendo matrículas e histórico em lote, conferindo o contrato original e mantendo manual/financeiro separados. Comprovar a projeção conjunta sem fonte manual artificial, estorno, replay, rollback e os 128 produtos sob lease real. [Checkpoint](../../../qa/multiplayer/MP-13-normalizacao-transacional-real.md). Prova fresca no leitor, reação automática do Admin, caminhos legados e consumidor público continuam pendentes.
- [x] Conferir a cabeça financeira atual no leitor, com deduplicação e orçamento antes dos corpos, e limitar decisão/projeção à observação original de quinze segundos. Recusar relógio divergente, fonte obsoleta e prova ausente sem retirar outra permissão confirmada. [Checkpoint](../../../qa/multiplayer/MP-13-lease-financeiro-na-execucao.md). Refresh autenticado automático, reação do Admin e consumidor completo continuam pendentes.
- [x] Implementar o transporte limitado da consulta financeira e sua conferência contra compra, conta e fonte originais, com negativas de propriedade, contrato, hash, estorno atual, prazo e stream. [Checkpoint](../../../qa/multiplayer/MP-13-transporte-refresh-financeiro.md). Endpoint S2S e atualização automática entre réplicas continuam pendentes.
- [x] Ligar a entrada S2S de atualização com HMAC exclusivo de Members na borda, token/consumidor atestados, corpo limitado e resposta privada no Funil. [Checkpoint](../../../qa/multiplayer/MP-13-refresh-s2s.md). Coordenação, orçamento financeiro e aplicação automática continuam pendentes.
- [x] Separar o limite de consultas financeiras do orçamento de checkout/assinaturas, com dependência obrigatória e regressão HTTP que falhava com 429 indevido antes da correção. [Checkpoint](../../../qa/multiplayer/MP-13-orcamento-refresh-financeiro.md). Não substitui coordenação distribuída nem dimensionamento de capacidade.
- [x] Implementar a porta e o cliente de Members com HMAC próprio, pedido/leitor compartilhados, validação da observação e prazo que cobre fetch não cooperativo e stream. [Checkpoint](../../../qa/multiplayer/MP-13-cliente-refresh-members.md). Coordenação durável e aplicação automática continuam pendentes.
- [x] Persistir a reserva de refresh por fonte real, com propriedade/contrato conferidos, recuperação por prazo e conclusão por token. Provar disputa por duas conexões, ausência de lock após retorno e invariância da observação financeira. [Checkpoint](../../../qa/multiplayer/MP-13-reserva-refresh-financeiro.md). Composição automática ainda pendente.
- [x] Compor reserva, consulta fora dos locks e normalização na unidade financeira real, com prova de mesma versão, estorno atual, rollback, exclusão durante RPC e timeout de lock sem vazamento de SQL. [Checkpoint](../../../qa/multiplayer/MP-13-refresh-normalizacao-compostos.md). Descoberta limitada e composição automática ainda pendentes.
- [x] Selecionar fontes financeiras por benefícios originais verificados, deduplicar compras e limitar corpos/escopo. Manter negativa explícita sem consulta monetária e recusar janelas contraditórias; política V4 com proteção contra réplica anterior. [Checkpoint](../../../qa/multiplayer/MP-13-beneficios-originais-e-selecao.md). Ligação automática e demais aceites ainda pendentes.
- [x] Propagar cancelamento pelos clientes e handler financeiro, descartar observação tardia e liberar a reserva real sem renovar prova. [Checkpoint](../../../qa/multiplayer/MP-13-cancelamento-refresh.md). A conexão interrompida nos ambientes de implantação ainda exige homologação integrada.
- [x] Ligar atualização à execução após autoria/revisão, com lote de quatro trabalhos, teto de doze segundos e prioridade pela agenda durável. Conferir fábrica produtiva, SQL real, independência de fontes e falha fechada após expiração. [Checkpoint](../../../qa/multiplayer/MP-13-refresh-automatico-na-execucao.md). Consumidor completo e demais aceites ainda pendentes.
- [x] Reagir ao Admin na transação dos contratos novos já cumpridos, conservando a observação financeira original e invalidando decisões anteriores com época/outbox. Conferir revogação, restauração própria e rollback conjunto. [Checkpoint](../../../qa/multiplayer/MP-13-reacao-administrativa-transacional.md). Leitura contra Admin desatualizado e fontes legadas/manuais/institucionais completas continuam pendentes.
- [x] Conferir a revisão administrativa atual na leitura financeira e nas fontes manuais derivadas, com metadata limitada, lock de matrícula e recusa de normalização antiga; política V5. [Checkpoint](../../../qa/multiplayer/MP-13-conferencia-admin-na-leitura.md). Autoridades manuais iniciais/legadas/institucionais e consumidor completo continuam pendentes.
- [x] Disponibilizar consulta inicial autenticada da fonte atual por tipo/UUID, sem evento ou versão inventados, com verificação de dono, orçamento compartilhado e transporte que recusa redirects. [Checkpoint](../../../qa/multiplayer/MP-13-consulta-inicial-da-fonte.md). A ligação à primeira concessão/revogação permanece pendente.
- [x] Persistir advertências qualificadas nos consumidores canônicos e projetar somente capturas válidas, preservando Admin independente. Leitura vinculada ao CAS/prazo original até o commit; normalizador financeiro V2 e política V6 recusam resultado antigo. Conferir [consumidores](../../../qa/multiplayer/MP-13-consumidores-da-revisao-financeira.md) e [normalização por captura](../../../qa/multiplayer/MP-13-revisao-por-captura-na-hospedagem.md). Estorno externo integral, primeira concessão e consumidor completo continuam pendentes.
- [x] Na primeira concessão/renormalização de troca com crédito, conferir a captura que o financiou e a reserva original. Distinguir dinheiro efetivamente recebido no destino da capacidade de executar novos efeitos na origem. Testar revisão/liberação da origem e pagamento tardio do destino depois de uma reversão; preservar o dinheiro registrado sem conceder autoridade a crédito já liberado. Essa integração de direitos ainda não é provada pela correção local da reversão.
- [x] Rodar testes de paid-cycle, cancellation-record, outbox atomicity e integração com estorno/admin/renovação. Injetar queda antes/depois do commit e reentrega. Exigir que cancelamento preserve período pago e revogação efetiva encerre no instante correto. Registrar MP-13 e comitar.

## MP-14 · Supervisão familiar e contexto escolar separado

**Depende de:** MP-11, MP-13. **Produz:** `resolvePlayPermissions(actor,binding):Promise<PlayPermissions>`, com `{canParticipate,canPublish,canModerate,reason,version,expiresAt}`.

**Arquivos:** modificar `packages/core/src/parent-controls/index.ts`, `packages/members/src/application/parent-controls/parent-controls.service.ts`, DTO/repositório de controles, `packages/auth/src/application/internal/read-guardian-subject-context.service.ts` e gateways de vínculo do modelo por sujeito; criar `packages/members/src/application/studio/play-permissions.service.ts`, `tests/integration/multiplayer-parent-controls.test.ts` e `packages/members/tests/integration/multiplayer-school-scope.test.ts` para o aceite escolar futuro. Não criar produto de instituições/cortesia como pré-requisito familiar.

- [ ] Testar diferença entre proibir participação e proibir publicação:

```ts
test('desligar participação não revoga a hospedagem de jogos do perfil', async () => {
  await saveControls({ multiplayerParticipate: false, multiplayerPublish: true })
  const p = await resolvePlayPermissions(childActor, childPublication)
  expect(p).toMatchObject({ canParticipate: false, canPublish: true })
})
```

Fixtures da integração têm pai vinculado e perfil filho reais no ambiente descartável.
- [ ] Rodar testes novos; adicionar dois campos com default false para Kids, readers compatíveis, versionamento e evento de revogação. Desligar participação remove apenas a criança; desligar publicação fecha salas das suas criações. Limite diário é aplicado no servidor, sem congelar colegas.
- [ ] Integrar guarda/permissão atual de cada responsável, sujeito e fonte de cobertura familiar. Ambos os responsáveis confirmados têm a gestão autorizada, sem acessar dados adultos privados ou ganhar aprendizagem por guarda. Escola terá contrato/licença e contexto próprios, sem bloquear Família. Vínculo escolar sozinho não inventa direito de hosting ou guarda. Staff só age no escopo escolar qualificado; cotas continuam por autor tipado. Retirada de vínculo invalida somente a admissão que dele depende.
- [ ] Rodar testes familiares de controles e autoria: dois adultos, terceiro guardião sem vaga de aprendizagem, adulto sem vínculo, convite cruzando espaço, saída de responsável e cobertura independente. No aceite escolar futuro, conferir licença sobreposta, mesma criança e recusa do histórico doméstico. Registrar MP-14 e comitar.

## MP-15 · Identidade gratuita para convidados patrocinados

**Depende de:** MP-14. **Produz:** `createSponsoredPlayProfile({guardianSession,inviteRequestId,displayAlias}):Promise<ActorContext>` e `approvePlayLink({guardian,requestId}):Promise<void>` em Auth/aplicação de admissão.

**Arquivos:** criar `packages/auth/src/application/sponsored-play/{create-profile,approve-link}.service.ts`, rotas/DTOs/persistência próprios e `tests/integration/sponsored-play.test.ts`; modificar contrato de purpose em Core/Auth e `packages/members/src/application/profile-allowance/get-profile-allowance.service.ts` apenas para distinguir leitura de participação, mantendo franquia paga inalterada.

- [ ] Criar teste ponta a ponta com conta gratuita e tentativa de acessar criação:

```ts
test('convidado participa sem receber direito de editor ou curso', async () => {
  const guest = await sponsoredGuestFixture({ paidEntitlements: [] })
  expect((await requestAs(guest, 'POST', '/api/multiplayer/v1/invitations/request')).status).toBe(202)
  expect((await requestAs(guest, 'POST', '/api/studio/publications')).status).toBe(403)
  expect(await grantedEntitlements(guest.accountId)).toEqual([])
})
```

Helpers usam rotas reais e registros de Auth/Members; não mockam perfil permitido.
- [ ] Rodar testes; implementar purpose `sponsored-play`, até três perfis gratuitos por responsável, alias controlado e aprovações verificadas de responsável e anfitrião. Não basta formulário de idade, e-mail confirmado ou código encaminhado para provar vínculo. Validar processo de supervisão existente com revisão de privacidade; o futuro contexto Escola só pode usar identidade gerida aprovada em seu escopo, sem compartilhar a sessão parental.
- [ ] Criar allowlist do guest token: próprio perfil, controles relevantes, convite, sessão e publicação exata, incluindo criar sala dessa publicação quando autorizado como anfitrião. Isso debita o autor, sem conceder hospedagem de criação própria ao convidado. Negar curso, edição, postagem, recompensas, compras pela criança e consulta de outras famílias. Responsável que joga usa perfil pessoal de participação com ID real no Auth, separado dos até três perfis infantis patrocinados; não usar accountId como profileId por fallback. Upgrade para `learning` só com franquia legítima, preservando ID sem entitlement artificial.
- [ ] Rodar negativas em Gateway/Auth/Members, replay de consentimento, remoção de vínculo e reenvio de convite. Verificar não enumeração de crianças e exclusão de dados. Registrar MP-15 e comitar.

## MP-16 · Autorização de dispositivo studio-play

> **Retirada (11/12/2026, pela revisão de 07/12 "sem desktop"):** esta tarefa existia para o app de desktop entrar na sala com um token próprio. Não há app de desktop nem binário assinado. O projeto baixado pelo "Baixar fonte" roda no computador da pessoa, ou em outra hospedagem dela, sem nenhum vínculo com a plataforma: não usa conta, token, pareamento nem o servidor da plataforma, que existe só para os jogos hospedados nela. No navegador, o Kids já usa a sessão do aparelho autorizado, que não muda. Por isso a MP-16 não é implementada. O texto abaixo fica só como histórico.

**Depende de:** MP-14, MP-15. **Produz:** sessões de dispositivo com `app:'studio-play'`, escopo de perfil/publicação, aprovação, refresh e revogação próprios.

**Arquivos:** modificar `packages/core/src/security/desktop-session.ts`, `packages/auth/src/application/desktop/desktop-session.service.ts`, `interfaces/http/routes/desktop.routes.ts`, `domain/ports/desktop-session-repository.port.ts`, persistência; criar `packages/auth/tests/db/studio-play-device.test.ts`, `packages/api-gateway/tests/studio-play-desktop-jwt.test.ts`.

- [ ] Testar que token novo não abre Marketing e token Marketing não abre jogo:

```ts
test('os propósitos de desktop não são intercambiáveis', async () => {
  const token = await approveStudioPlayDevice({ profileId: 'child-1', publicationId: 'play-1' })
  expect((await callGateway('/api/marketing/campaigns', token)).status).toBe(403)
  expect((await callGateway('/api/multiplayer/v1/rooms/room-1', token)).status).toBe(200)
})
```

Seed da sala tem o perfil admitido; token nunca carrega permissão global de todas as salas.
- [ ] Rodar testes; manter fluxo Marketing/staff restrito, adicionando purpose discriminado e leitores antes de escritores. Usar dispositivo/código/PKCE S256, validade de dez minutos e credenciais de sessão curtas, com code polling limitado, sem segredo do app embutido no export.
- [ ] Implementar aprovação no browser pelo responsável quando Kids, seleção de perfil e publicação, refresh com rechecagem, revogação por dispositivo/conta e armazenamento no cofre do sistema operacional pelo broker. Sem colocar token em arquivo do projeto, CLI arg ou log. Expiração do acesso do autor continua valendo mesmo com dispositivo ativo.
- [ ] Rodar testes Auth/Gateway de desktop existentes e novos; testar código usado duas vezes, challenge errado, conta desativada e logout remoto durante partida. Registrar MP-16 e comitar.
