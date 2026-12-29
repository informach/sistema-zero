# MP-56: provas integradas de direitos, corridas e contratos (24/12/2026)

Segue a MP-56 do subplano
[`08-operacao-qualidade-e-entrega.md`](../../superpowers/plans/2026-11-29-multiplayer-completo/08-operacao-qualidade-e-entrega.md),
com a [adequação Família/Kids/Escola](../../superpowers/plans/2026-11-29-multiplayer-completo/11-adequacao-familia-kids-escola.md)
e a [Etapa 5](../../superpowers/plans/2026-12-11-multiplayer-etapa5-direitos.md) (o financeiro V2 das
MP-09 a MP-13 não está na staging; a autoridade vigente é a do editor e a das fontes da Família).
Não invade a MP-55 (segurança, retenção e exclusão) nem a MP-57 em diante.

- **Onde:** worktree `D:/sz-mp-mp56b-20261224`, branch `feat/multiplayer-mp56-integracao-20261224`,
  base origin/staging `e633732370`, com a staging juntada (`d83da87786`, que traz a MP-54).
- **SHA qualificado:** `c8dbf84079`, CI completo verde na run `51594568676` (ref
  `qa/multiplayer-mp56-20261224-g`); o commit deste recibo só acrescenta documentos.
- **Migration nova:** `packages/members/src/infrastructure/persistence/drizzle/migrations/0348_equal_human_torch.sql`
  (tabela `members.purchase_subscription_ends`), gerada pelo `db:generate` oficial, sem `when` à mão.
  O Multiplayer continua na 0027.
- **Variáveis novas:** nenhuma.

## O que a MP-56 pede e onde está

| Pedido do plano | Prova | Banco |
| --- | --- | --- |
| Propriedade com permutações reais de eventos e oráculo puro | `packages/members/tests/db/hosting-lifecycle-order.test.ts`: três ciclos pagos da Família (contíguos ou com buraco maior que a carência) e o encerramento a pedido, em TODAS as ordens (24 com o encerramento, 6 sem), cada uma com duas reentregas sorteadas; o que conflita volta para o fim da fila, como o funil reentrega. O oráculo puro é a união de [início, fim pago + carência) de cada ciclo, cortada no maior fim pago quando a renovação parou; a regra do jogo hospedado (`resolveHostedPlayRule`) sobre as concessões tem de dar o mesmo que sobre o oráculo em cada borda (início, fins ±1 ms, T + 12 meses). | PostgreSQL real (`ci-banco`, `ACCESS_RIGHTS_TEST_DATABASE_URL`) |
| Calendário, renovação futura, compra empilhada, buraco, licenças simultâneas, revogação imediata, restauração sem prazo adicional | `packages/multiplayer/tests/model/rights-intervals.test.ts`: 4 000 histórias sorteadas (assinatura mensal com renovações e buracos, renovação parada, compra de 12 meses empilhada que começa no futuro, licenças e concessões simultâneas, às vezes sem fim) em datas difíceis (31/01, 29/02, 31/12 23:59:59.999, 2100-02-28), contra o oráculo `tests/model/rights-oracle.ts` escrito à parte do Core (calendário, união e estados refeitos pela definição). Em cada caso: ordem e repetição de entrega não mudam a decisão; revogar nunca melhora o estado nem estende o T e a fonte revogada não cobre o instante da revogação; restaurar não passa do fim que a fonte já tinha. Mais os casos nomeados do calendário e de cada regra. | Sem banco |
| Parent-only | `packages/members/tests/unit/multiplayer-hosting-coverage.test.ts`: a compra só para os pais não dá o Estúdio Completo, logo a sala não abre (`editor_rights`); junto com a fonte do Estúdio, só ela conta para o fim. | Sem banco |
| Transação interrompida, outbox reentregue | A reentrega está nas permutações (a mesma operação repetida) e no contrato do webhook (abaixo). A transação interrompida já tem prova no mesmo caminho: "falha ao persistir recibo final reverte toda a entrega e retry conclui uma única vez" (`tests/db/commerce-fulfillment.test.ts`, `ci-banco`). | PostgreSQL real |
| Dez mil interleavings de slot, vaga, fence, close e recovery | `packages/multiplayer/tests/db/room-interleavings.test.ts` (o serviço de verdade, `RoomService` e `RoomRuntimeStore`, sobre o Postgres descartável) contra o oráculo `tests/model/room-model.ts`. Ver a seção própria. | PostgreSQL real (`ci-multiplayer`) |
| Contrato HTTP/HMAC | Seis contratos com o cliente real de um lado e a rota real do outro (seção própria). | Sem banco |
| Suítes antigas dos quatro serviços | Payments, Members, Auth e Hub rodam inteiras no CI completo (`ci-pacotes`, `ci-banco`, tipos), sem `.env` e com bancos descartáveis. | Os dois |

`scripts/multiplayer/test-integration.ts` repete tudo isso com uma semente, um arquivo por processo,
com o banco num container próprio da execução (`--sem-banco` pula as provas de banco). No CI os
mesmos arquivos já rodam nos passos de sempre; o comando não ganhou passo próprio (seria rodar os
dez mil interleavings duas vezes).

## Sementes e reprodução

- Semente base padrão `1444947474` (`0x56202612`); `MP56_SEED` troca, `MP56_CASE` roda só um caso.
- A falha diz a semente base, a do caso e o comando: por exemplo
  `[room-interleavings] caso 0 reprovou (semente base 1444947474, semente do caso 3078794281). Repetir: MP56_SEED=1444947474 MP56_CASE=0.`
- O sorteio nunca usa `Math.random` (gerador `mulberry32` em `tests/model/seeded.ts`); a mesma semente
  gera o mesmo cenário (há teste disso).
- A prova de mutação do oráculo: com o oráculo errado de propósito por 1 ms na cauda dos 12 meses, a
  suíte reprovou no caso 0 com a semente e o comando; desfeito o erro, passou (feito à mão nesta
  máquina, sem commit).

## Interleavings das salas

- **Mundo por cenário:** dois autores (três slots cada), quatro anfitriões, sete pessoas (quatro
  lugares por sala), três processos (`X` cria e é dono; `Y` e `Z` disputam a retomada) e um relógio
  só do mundo. Os cenários correm em paralelo (4 rigs com 4 conexões, 4 mundos por rig) sem se tocar.
- **Operações:** criar (com a vaga do anfitrião presa em sala vencida de outro autor), abrir, reservar
  lugar (com geração velha, nova e de depois da retomada), conectar com reserva atual ou velha, cair,
  sair, renovar posse, soltar posse (drenagem), começar a partida, fechar pelo anfitrião ou por outra
  pessoa, eleger a retomada (`claimRecovery`), terminar a retomada e o tempo andando (1 s a 2 min,
  nas bordas de 10 s, 30 s e 60 s).
- **Fases:** 30% das fases têm duas ou três operações SIMULTÂNEAS; alguma ordem delas tem de explicar
  os desfechos e o estado do banco (linearizabilidade). Fase de uma operação: desfecho e estado
  iguais aos do oráculo.
- **Depois de cada fase, no banco:** no máximo três salas abertas por autor e uma por anfitrião;
  slot do autor e vaga do anfitrião presos só a sala aberta (e sempre presos a ela); no máximo quatro
  lugares ativos, sem lugar repetido; sala fechada sem ninguém e sem mudar; geração só sobe, de um em
  um, e só com outro processo; época do lugar nunca volta. No fim de cada cenário o dono fecha as
  salas abertas e nada fica preso.
- **Números (run `51594568676`, `ci-multiplayer`, semente base `1444947474`):** 10 000
  interleavings, 104 833 fases (25 815 simultâneas), 143 633 operações em 355 s, 24 mundos em
  paralelo. Desfechos alcançados, entre outros: `create` em cada slot 1, 2 e 3 (17 974, 5 024 e
  746), `AUTHOR_ROOM_LIMIT` 53, `HOST_ROOM_LIMIT` 6 145, lugar 1 a 4 (8 966, 2 433, 507 e 69),
  `PLAYER_LIMIT` 5, `TICKET_INVALID` 929, conexão com época 2 do lugar 17, retomada eleita 163,
  retomada vencida fechando a sala 102, retomada ocupada 9 583, retomada terminada 6, queda com
  volta guardada 9, fechamento pelo anfitrião 3 684 e por outra pessoa recusado 527. Nenhuma
  divergência entre o serviço e o oráculo e nenhuma invariante violada: os limites do Postgres,
  as travas e os gatilhos da 0026 seguraram todas as corridas geradas.
- **O job:** `ci-multiplayer` levou 19,8 min (a fundação, com os interleavings, 8,5 min). Na
  primeira medição (run `51577277606`, cinco leituras por fase e 16 mundos) foram 558 s e o job
  chegou a 26,5 dos 30 min; a leitura virou um `select` só e o prazo do job foi a 40 min.
- **Anomalia do próprio teste (não do serviço):** nas runs `51583113881` e `51589260889`, duas
  fases simultâneas voltaram com as duas operações "puladas" (sala ainda não criada nesta ordem)
  embora a sala estivesse na lista do mundo antes da fase; o serviço nem chegou a ser chamado.
  A consulta foi reescrita (`get` em vez de `has`) e a operação pulada passou a registrar o que viu
  (sala, tipo, salas conhecidas e a consulta de novo) para o relatório. Na run `51594568676` os
  10 000 cenários passaram, os mesmos 533 e 6 511 incluídos. Se voltar, o relatório traz o
  registro.

## Contratos HTTP/HMAC (cliente real, rota real)

| Chamada | Prova |
| --- | --- |
| BFF → borda → Members: regra do jogo hospedado (MP-26) | `packages/members/tests/integration/hosted-play-gateway-contract.test.ts`: assinado como o `gatewayFetchHmac` do member-shell, pela borda real (rota de `gateway.config.ts`, estratégia HMAC, consumidor, injeção do token) até `studioHostedPlayRoutes` + `HostedPlayService`. Coberto, guardado, sem assinatura (401), segredo errado (401), outro consumidor (403), corpo fora do contrato (400); o Members recebe o token da borda, nunca o forjado pelo cliente. `packages/member-shell/tests/hosted-play-client-route.test.ts`: o cliente do BFF usa a chamada assinada no caminho que a borda expõe ao member-shell. |
| Multiplayer → Members: abrir sala e apelido/guarda | `packages/members/tests/integration/multiplayer-s2s-contract.test.ts`: `MembersHostingPolicy` e `MembersPlayPeople` do Multiplayer contra `multiplayerHostingRoutes` com os serviços reais, por HTTP: o fim da cobertura vira o prazo da sala; sem o Estúdio, `HOSTING_UNAVAILABLE`; token errado vira indisponível (nunca libera); identidade de fora 401; corpo fora do contrato 400. |
| Members → Auth: condição do autor | Mesmo arquivo: `multiplayerSessionProof().standing` contra `subjectStandingRoutes` real: ativo, inativo e token errado (lança, o serviço de salas trata como indisponível). |
| Members → Hub: `play-check` | `packages/hub/tests/integration/showcase.test.ts` ("o cliente real do Members (checkPlay) contra a rota real"): visível, inexistente e segredo errado (`null`, nunca "visível"). |
| Members/Auth → Multiplayer: aviso de revogação | `packages/multiplayer/tests/integration/revocation-contract.test.ts`: `sendProfileRevocation` do Core contra a rota real `/internal/v1/revocations`; token errado ou ausente não passa e o cliente responde falso sem lançar. |
| Payments → borda → funil: webhook do dinheiro | `packages/funnel/tests/integration/payments-webhook-gateway-contract.test.ts`: o `WebhookDeliveryWorker` real do Payments, a rota real `webhooks-payments` (verify-webhook e path-rewrite) e o `handlePaymentWebhook` real: entrega e deduplicação, segredo errado (401, nada chega ao funil, a entrega fica para depois), corpo adulterado (401) e o mesmo corpo assinado com outro `x-delivery-id` (400). |

## Defeitos achados e corrigidos (pela causa)

1. **A borda não tinha a rota da regra do jogo hospedado.** O BFF pergunta
   `POST /members/internal/studio/hosted-play` pela borda (chamada assinada), mas `gateway.config.ts`
   não tinha a rota: a borda respondia 404 e, com `MULTIPLAYER_HOSTED_PLAY_RULE=enforced` na staging,
   todo jogo do Mural recusava com 503 ("Não foi possível conferir este jogo agora."). Correção: a
   rota `members-studio-hosted-play` (POST, HMAC, só o member-shell, token interno injetado, corpo
   até 4 KiB, cota de 600 por minuto por jogo). Teste: o contrato pela borda e a configuração em
   `packages/api-gateway/tests/unit/config.test.ts`. ⚠️ O efeito na staging só some quando a borda
   for publicada com esta rota (deploy é da integração).
2. **Ciclo pago antes do encerramento a pedido, entregue depois dele, se perdia (Família).** O
   encerramento (`endSubscription`) cria uma revisão da fonte e a entrega do ciclo conferia a
   geração contra a versão: o ciclo atrasado caía em conflito para sempre (409, revisão no funil) e
   o mês pago se perdia; às vezes a geração coincidia com a versão e o ciclo entrava COM a carência,
   abrindo um buraco. E o encerramento que chegava antes da base virava `not_delivered`, e a
   carência voltava quando os ciclos chegavam. Prova antes da correção: o CI focado da ref
   `qa/multiplayer-mp56-20261224-b` (run `51572908298`, "banco members") reprovou 22 de 24 ordens
   (contíguos) e 23 de 24 (com buraco) com a renovação parada; sem ela, passou. Exemplo:
   `ciclo1 → ciclo3 → ciclo2 → renovação-parada → …`: a cobertura parou em 2027-02-01 (o oráculo,
   2027-03-01) e o `ciclo3` não converge. Correção (Members, migration 0348): o encerramento grava
   `purchase_subscription_ends` mesmo antes da base; o ciclo que chega depois dele grava o período
   pago e refaz a cobertura de TODOS os períodos pagos (`stoppedSubscriptionGrants`, domínio puro:
   carência entre ciclos, corte no maior fim pago), em qualquer ordem, publicando revisão só se
   mudar, com a mesma conferência de biblioteca publicada da entrega de sempre. Testes:
   `tests/db/hosting-lifecycle-order.test.ts` e `tests/unit/purchase-delivery-stopped.test.ts`.
   A revisão independente da correção (subagente, só leitura) pediu quatro ajustes, feitos em
   `927ea723ae`: a geração 1 que chega depois de outra aloca os perfis escolhidos; a cobertura
   vigente entra na conta e nunca diminui (fonte de antes dos períodos gravados); o caminho novo
   vale só para a base familiar cobrada por ciclo; a comparação "não mudou" usa JSON canônico. O
   CI da ref `-d` (run `51577277606`, `ci-banco`) achou ainda que o período era gravado antes da
   fonte existir (encerramento antes da base: a chave estrangeira recusava); corrigido em
   `87957294d9`.
3. **Corpo fora do contrato nas rotas privadas do Multiplayer no Members respondia 500.**
   `hosting-decisions` e `play-people` validavam o corpo só no serviço (`ZodError` sem tratamento).
   Correção: a rota declara o esquema do Core (`HostingDecisionRequestSchema`,
   `PlayPeopleRequestSchema`) e responde 400. O cliente do Multiplayer já tratava qualquer não-200
   como indisponível; o 500 só sujava o registro de erros.
4. **O id da entrega do webhook do dinheiro não era o assinado.** O Payments assina só o corpo
   (que leva o `id` da entrega); o funil deduplicava pelo cabeçalho `x-delivery-id`, que não é
   assinado: a mesma notícia assinada, repetida com outro id dentro da janela da assinatura, escapava
   da deduplicação. Correção: o funil usa o id do corpo e recusa (400 `DELIVERY_ID_MISMATCH`) o
   cabeçalho diferente dele. As concessões já eram idempotentes por pagamento, então não havia
   acesso em dobro; era a deduplicação que não valia.

## Achados sem correção nesta MP (para decisão)

- **Estorno não revoga acesso na staging.** O funil não trata `payment.refunded` (só marca a entrega)
  nem no fluxo antigo nem no pedido familiar, e o Payments não tem chargeback. A regra "revogação e
  estorno têm efeito explícito" (subplano 10) depende do financeiro V2 que a Etapa 5 deixou fora da
  staging. A prova de modelo cobre a revogação imediata e a restauração sem prazo; falta o produtor
  (o que o estorno deve revogar, garantia de 7 dias, estorno parcial) ser decidido. Não foi inventado
  aqui.
- **Fiscal também deduplica pelo cabeçalho do webhook** (fora dos quatro serviços da MP-56); o
  mesmo ajuste do funil serve para ele.
- **Criança extra que acompanha a mensalidade, depois do encerramento.** O ciclo dela usa a versão
  da base gravada no recibo da base (`riderCycleComponent`, `riderBaseVersion` no funil); o
  encerramento sobe a versão da base e o ciclo atrasado da extra vai para revisão (já era assim
  antes desta MP). O caminho novo ficou restrito à base de propósito: mexer na extra é mexer no
  contrato funil × Members das extras (P1-05). Recomendação: a mesma marca de encerramento,
  conferida pela base da extra, com a extra refeita pelos períodos dela.
- **Encerramentos anteriores à migration 0348 não têm a marca.** Na staging não há pagantes reais;
  em produção o pedido familiar V2 ainda não encerrou assinatura a pedido pela proposta nova
  (MP-62 parada). Se houver, a marca sai dos recibos `purchase-subscription-end-v1` em
  `access_rights_operations` (os `completed` levam a base em `sources`).

## Decisões tomadas pela recomendação

1. As provas ficam onde o código mora: o modelo de direitos e o das salas no Multiplayer
   (`tests/model`, `tests/db`), a ordem dos eventos da Família no Members (`tests/db`, porque o
   caminho real é o `DrizzlePurchaseFulfillmentRepository`), os contratos no pacote do servidor de
   cada chamada (o Multiplayer não tem Elysia; o Members não importa o member-shell, que puxa o
   Estúdio). O plano listava `multiplayer/tests/model/event-order.test.ts` e
   `tests/integration/financial-lifecycle.test.ts`; os equivalentes reais são
   `members/tests/db/hosting-lifecycle-order.test.ts` e os contratos acima.
2. "Eventos V2" na staging são os do pedido familiar V2 (ciclo pago, encerramento a pedido): o
   financeiro V2 das MP-09 a MP-13 não está aqui (Etapa 5).
3. O ciclo que chega depois do encerramento a pedido entra (o dinheiro foi pago antes do cancelamento:
   o Payments não cobra assinatura cancelada) e termina no fim pago, sem a carência. Isso substitui a
   anotação antiga do Members ("a renovação em voo cai em conflito, e é o certo"), que perdia o mês
   pago, contra a regra confirmada pela dona ("cancelar renovação conserva o período pago").
4. A rota nova da borda conta a cota por jogo (600/min): cada visita pergunta uma vez, e um jogo
   popular não pode ficar guardado por excesso de pedidos.
5. Sem passo novo de CI: os arquivos novos entram nos passos que já rodam a pasta de cada pacote.

## O que é de mentira

- Nos interleavings: a regra de hospedagem é a da construção (equipe), a origem é a publicação de
  teste (`RegisteredPublications`) e a capacidade é folgada; o resto (transações, travas, gatilhos,
  restrições) é o Postgres de verdade. Não há kernel nem socket: a prova é do estado durável.
- Nos contratos: as leituras dos serviços (Hub, registro, matrículas, regra do editor, chaves dos
  pais, provas no Auth, a reação ao aviso de revogação, os repositórios do funil e a fila do Payments).
  Transporte, assinatura, rotas, esquemas e serviços de cada lado são os reais.
- Na ordem dos eventos: o funil não entra (o teste entrega direto ao serviço do Members, com a mesma
  semântica de reentrega).

## Limites

- Nenhuma prova toca a staging nem dados reais; a correção da borda só vale na staging depois do
  deploy (a integração é da coordenação).
- Os dez mil interleavings rodam só no CI; nesta máquina rodaram os modelos (10 000 cenários no
  oráculo, 4 000 histórias de direitos) e os contratos, um arquivo por vez.
- A cobertura do "parent-only" é a da regra do editor (sala). O jogo individual hospedado continua
  contando todas as fontes da conta (decisão 2 da MP-26).

## CI

**Run final:** [51594568676](https://github.com/informach/sistema-zero/actions/runs/51594568676),
ref `qa/multiplayer-mp56-20261224-g`, SHA `c8dbf84079`, `ci.yml` completo disparado à mão (o CI
focado da ref foi cancelado). Todos os jobs verdes: `typecheck-0` a `-3`, `multiplayer-kernel`,
`ci-pacotes`, `ci-banco`, `ci-multiplayer`, `ci-estudio`, `ci-sandbox`, `ci-demais`, os e2e do
Estúdio (Chromium, Firefox, WebKit), `community-kids-e2e`, `community-kids-scenes`,
`multiplayer-online-browser`, `molda-cenarios-e2e`, `virada-browser`, `arquipelago`,
`desktop-windows`, `studio-python-extensions`, `studio-storage-macos`, `members-image` e o agregador
`ci`; `deploy-staging` pulado (ref `qa/**`). Sem rerun.

Rodadas anteriores (refs apagadas, runs superadas canceladas):

| Ref | Run | O que mostrou |
| --- | --- | --- |
| `-a` | `51572348800` | Tipos: o contrato do Members importava o member-shell (puxa o Estúdio). Interleavings: instante do banco chegando como texto. |
| `-b` | `51572908298` (CI focado) | A prova de ordem no Postgres ANTES da correção: 22 de 24 e 23 de 24 ordens sem convergir com a renovação parada (defeito 2). |
| `-d` | `51577277606` | 10 000 interleavings verdes (558 s, job a 26,5 de 30 min); `ci-banco`: o período gravado antes da fonte (chave estrangeira); tipos do script da MP-56 (`postgres` fora do pacote). |
| `-e` | `51583113881` | `ci-banco` verde com a correção; a anomalia do teste dos interleavings (caso 523); tipo do contrato do aviso. |
| `-f` | `51589260889` | A anomalia de novo (caso 6 511), com o diagnóstico; tipos verdes. |

Nesta máquina (Bun 1.3.11, um arquivo por vez, sandbox desligado): os modelos
(`rights-intervals`, `room-state`), os contratos (`hosted-play-gateway-contract`,
`multiplayer-s2s-contract`, `revocation-contract`, `payments-webhook-gateway-contract`,
`hosted-play-client-route`, `showcase` do Hub), `purchase-delivery-stopped`,
`multiplayer-hosting-coverage`, `api-webhook` do funil, `config` da borda e
`staging-deploy-workflow`/`ci-paralelo`; Biome nos arquivos mexidos; tipos só por subconjunto de
arquivos (o `typecheck` inteiro do Multiplayer estourou a memória e não foi repetido).
