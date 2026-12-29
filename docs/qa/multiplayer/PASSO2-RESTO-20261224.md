# Passo 2 do Multiplayer: o que faltava dos direitos (MP-09 a MP-15), 24/12/2026

Fecha a tabela "O que falta (passo 2)" do
[aceite do Passo 2](PASSO2-DIREITOS-ACEITE-20261224.md), pela
[matriz](../../superpowers/plans/2026-11-29-multiplayer-completo/09-matriz-de-cobertura.md), pela
[Etapa 5](../../superpowers/plans/2026-12-11-multiplayer-etapa5-direitos.md), pela
[adequação Família/Kids/Escola](../../superpowers/plans/2026-11-29-multiplayer-completo/11-adequacao-familia-kids-escola.md)
(seções 3, 4, 7 e 10) e pelo recibo do [estorno e fiscal](ESTORNO-FISCAL-20261224.md). Só staging;
nada de produção, deploy, Railway ou Cloudflare.

- **Onde:** worktree `D:/sz-mp-passo2-20261224`, branch `feat/multiplayer-passo2-resto-20261224`, a
  partir da origin/staging `f2435232ae` (avançada para `6c2814eabf` antes do primeiro commit), com a
  staging juntada por merge duas vezes (`e4d365fe04`, que traz o Passo 1 do Multiplayer, e
  `99694f2bae`).
- **SHA qualificado:** `99694f2bae` (com a staging `abd7ae7bc0` juntada), CI completo na run
  `51714155692` (ref `qa/multiplayer-passo2-20261224-c`). O commit deste recibo só acrescenta e
  atualiza documentos.
- **Migration nova (gerada pelo `db:generate` oficial do Multiplayer, `when` de relógio acima do
  maior da origin/staging):** `packages/multiplayer/migrations/0030_autor_tipado_e_convidado.sql`
  (`when` 1798159749099, acima da `0029_privacidade_cerca`, 1798109837868). Gerada com
  `MP_DATABASE_URL=postgres://gerar@127.0.0.1:1/nada bunx drizzle-kit generate --name
  autor_tipado_e_convidado`; a ordem das instruções foi ajustada à mão (a coluna nasce antes da
  chave primária, a chave única da sala antes da estrangeira) e o preenchimento das linhas que já
  existem foi acrescentado. Snapshot e journal são os do gerador. Members, Auth e funil: nenhuma
  migration.
- **Variáveis novas:** nenhuma. A purga do convidado no Auth usa o par que o Auth já tem
  (`MULTIPLAYER_REVOCATION_URL` e `MULTIPLAYER_REVOCATION_TOKEN`, declarados em
  `.railway/variables.ts` desde a 5.5c); a rota de exclusão do Multiplayer aceita o mesmo token do
  aviso imediato.
- **Core:** uma mudança, em `core/src/multiplayer/subject-purge.ts`: a fonte `guest_removal` na lista
  das exclusões (ver "Decisões tomadas pela recomendação"). O editor não importa o índice
  `@sistemazero/core/multiplayer`.

## Por item

### MP-09 · Cota de salas por autor tipado

**O que mudou.** `author_room_slots` ganhou `author_audience` (`adult` = `adult_account`,
`kids` = `learner_profile`, o mesmo mapa que o `saved-project.resolver` já usava para o caminho
canônico) e a chave primária passou a `(author_audience, profile_id, slot)`. Na sala, o índice
único das salas abertas e a chave única que a estrangeira do slot referencia passaram a incluir o
público (`audience`). A trava consultiva do autor é `mp.author:<público>:<id>` e o escopo da
transação (`RoomLockScope`) leva `authorAudience`; quem trava uma sala gravada usa
`roomAuthorScope(sala, anfitriões)`. A sala vencida de "outro autor" que prende a vaga do anfitrião
compara o autor tipado. A exclusão (MP-55) continua apagando os slots livres pelo id, nos dois tipos.

**Prova.**

| Teste | O que prova | Onde |
| --- | --- | --- |
| `multiplayer/tests/db/schema.test.ts::MP-09: a cota é do autor tipado; o mesmo UUID adulto e infantil não dividem slots nem salas` | seis slots para o mesmo UUID (três por tipo); salas abertas no slot 1 dos dois tipos; o terceiro no mesmo slot do mesmo tipo recusado pelo índice; o slot de um tipo não prende a sala do outro (estrangeira); tipo fora da lista recusado | `ci-multiplayer` |
| `multiplayer/tests/db/room-concurrency.test.ts::MP-09: o mesmo UUID como conta adulta e como perfil infantil são dois autores, cada um com três salas` | pelo `RoomService` de verdade: três salas de cada, a quarta de cada uma recusada com `AUTHOR_ROOM_LIMIT` | `ci-multiplayer` |
| os testes de banco que gravam slot direto (`schema`, `repositories`, `migration-lifecycle`, `privacy-purge`) | o tipo vai junto | `ci-multiplayer` |

### MP-10 · Autoria pelo sujeito

**O que mudou.** No `HostedPlayService` (Members), um post do público adulto cujo id é um perfil
infantil do registro não vira dono (`unresolved`, nenhuma fonte lida, a sala da publicação não
abre). Na criança, o autor é o perfil do registro, com a conta que o criou (o instantâneo imutável
`creatorAccountSnapshotId`, o mesmo que o post guarda): a criança que muda de família continua
autora, e a cobertura dela vem da vaga do pacote da família de agora (alocação ao perfil). Os slots
do autor são do perfil, não da conta.

**Prova.**

| Teste | O que prova | Onde |
| --- | --- | --- |
| `members/tests/unit/studio-hosted-play.test.ts::MP-10 (Passo 2)` (3 casos) | post adulto com id infantil não vira dono nem lê fontes (também na autoria da sala da MP-27); registro fora do ar não comprova; a criança que mudou de família continua dona e coberta pela vaga da família nova | local 31/31 |
| `multiplayer/tests/db/room-concurrency.test.ts::MP-10: a criança que muda de família conserva as três salas de autora` | a mesma criança com outra conta continua com a mesma cota | `ci-multiplayer` |

Os dois primeiros casos reprovaram no código da origin/staging (negativos primeiro) e passaram
depois da mudança.

### MP-11 · T por escopo, o pacote da Família e a continuidade do projeto do Estúdio

**T por escopo (decisão tomada).** Vale o 11 §4 que a dona confirmou ("resolver o fim efetivo da
última fonte aplicável ao seu escopo… não usar o fim de qualquer assinatura da conta como T
universal"), no lugar da união de todas as fontes da conta (decisão 2 da
[MP-26](MP-26-autorizacao-comum-20261224.md), agora marcada como superada lá). O
`HostedPlayService.intervalsOf` lê só as fontes que dão o Estúdio Completo a este sujeito, como o
editor:

- criança: as matrículas da conta com `estudio-completo` (curso ou comunidade) e as licenças do
  perfil que cobrem a ferramenta do Estúdio para iniciar trabalho (a vaga do pacote da Família
  entra pela alocação ao perfil);
- adulto: as matrículas com `adult-estudio-completo` e os períodos do pacote base da Família
  (`familyPackageIntervalsOn`: catálogo digital da família, compra conferida com período gravado
  ou a experiência gratuita gravada; extra não entra; fonte estornada vale até a revogação), das
  famílias que o Auth prova agora (`adultCommunityScope`). Auth fora do ar: indisponível, nunca
  "sem fonte".

**Continuidade do projeto do Estúdio.** `domain/creations/studio-work-continuity.ts`: depois de T,
salvar o projeto do Estúdio que já existia (revisão conhecida > 0, nascido antes de T) vale até
T + 30 dias; abrir e baixar (a rota do "Guardado na sua conta", que é o que o editor usa para abrir e
exportar) até T + 90, contados do mesmo T. Projeto novo nunca; projeto nascido depois de T não tem
continuidade; sem fonte nenhuma não existe T e nada muda (nenhum prazo inventado); a equipe e as
leituras sem dono (Pensa, sala online) não passam pela janela. Frases novas na tela (403): "O prazo
para editar este projeto terminou. Você ainda pode abrir e baixar uma cópia." e "O prazo para abrir
este projeto terminou."

**Prova.**

| Teste | O que prova | Onde |
| --- | --- | --- |
| `members/tests/unit/studio-hosted-play.test.ts::MP-11 (Passo 2)` (7 casos) | outro curso da conta e licença de outra coisa não entram no T; a matrícula do Estúdio de um público não cobre o outro; adulto só com o pacote: coberto, cauda até T + 12 meses e guardado depois; Auth fora do ar recusa; a criança não lê o pacote do adulto | local 31/31; 6 dos 7 reprovavam antes |
| `members/tests/unit/studio-work-continuity.test.ts` (9) | bordas exatas T, T + 30 dias − 1 ms, T + 30 dias, T + 90 dias − 1 ms e T + 90 dias; projeto depois de T; sem fonte; renovação; salvar o existente até T + 30 e recusar o novo; abrir até T + 90; equipe e leitura sem dono fora da janela | local 9/9 |
| `members/tests/db/family-trial.test.ts` (acréscimo) | os períodos do pacote (a experiência gratuita) no SQL real, também depois do fim, e só da família pedida | `ci-banco` |
| `members/tests/unit/hosting-rule-preview.test.ts`, `members/tests/integration/hosted-play-gateway-contract.test.ts` | ajustados à matrícula do escopo certo | local 2/2 e 3/3 |

### MP-12 · Compra sandbox do pacote familiar

**Não feita: depende da dona (classe d).** A staging usa a homologação da Efí (`EFI_SANDBOX=true`,
`docs/ambientes-e-fluxo.md`), mas a compra do pacote familiar ponta a ponta precisa de uma conta
adulta de teste na staging com sessão (login com OTP no e-mail) e de passar pelo checkout da
Família com o cartão de teste da homologação. Não há conta de teste para isso e usar a conta logada
da dona para comprar seria agir em nome dela. O roteiro antigo
(`scripts/multiplayer/qualify-purchase-sandbox.ts`, recibo `MP-12-efi-sandbox-20261203.json`) ficou na
branch do V2 e pede o arquivo de credenciais da homologação. **O que falta, exatamente:** (1) uma conta
adulta de teste na staging autorizada pela dona (ou a autorização para criar uma, com acesso ao
e-mail do OTP); (2) com ela, comprar o pacote familiar mensal no funil da staging com o cartão de
teste da Efí; (3) conferir no Members a fonte `purchase` confirmada com o período, o Estúdio Completo
do adulto pelo pacote e a decisão `host` do Multiplayer permitida com `accessEnd` no fim do pacote
mais a carência. Nenhum código falta para isso: a compra, a entrega e a decisão já têm prova no
PostgreSQL real (`family-order-postgres`, `commerce-fulfillment`, `multiplayer-s2s-contract`).

### MP-13 · A criança extra depois do encerramento a pedido

**O que mudou.** A recomendação da MP-56: a marca de encerramento da base (`purchase_subscription_ends`)
é conferida pela base da extra, sob a trava da base, e a extra é refeita pelos períodos pagos dela.

- `purchaseDeliveryPlan(..., { baseSubscriptionEnded })`: com a marca, a versão cotada da base pode
  ser anterior à de agora (o encerramento a subiu), nunca posterior; base revogada ou de outra
  família continua indo para revisão. Sem a marca, nada muda.
- `DrizzlePurchaseFulfillmentRepository.fulfill`: a extra de uma base encerrada vai pelo mesmo
  caminho da base (`deliverAfterSubscriptionEnd`): grava o período pago dela e refaz a cobertura de
  todos os períodos pagos dela (`stoppedSubscriptionGrants`), terminando no fim pago, sem a carência.
- O contrato funil × Members das extras (P1-05) não muda: o funil continua mandando a versão da base
  do recibo do mesmo ciclo (`riderCycleComponent`, `riderBaseVersion`).

**Prova.**

| Teste | O que prova | Onde |
| --- | --- | --- |
| `members/tests/db/extra-after-subscription-end.test.ts` (5) | na ordem real (a extra entra cotada na versão da base daquele momento, e o ciclo dela só depois da base do mesmo ciclo): o ciclo 2 da extra pago antes do encerramento e entregue depois entra até o fim pago; as duas ordens do ciclo e do encerramento, com reentregas (também da extra já entregue), convergem; a extra cotada antes do encerramento e entregue depois dele entra até o fim pago do ciclo dela; sem encerramento, a carência de sempre; a marca de OUTRA base não libera a versão velha | `ci-banco` (PostgreSQL real) |
| `members/tests/unit/purchase-delivery-existing-base.test.ts::MP-13 (Passo 2)` (3) | a regra da versão com e sem a marca | local 23/23 (com `purchase-delivery-stopped`); 1 reprovava antes |

O chargeback (contestação perdida na Efí) continua sem produtor no Payments, como o
[recibo do estorno](ESTORNO-FISCAL-20261224.md) registrou: falta provar na Efí qual sinal diz que a
disputa foi perdida. Por isso a MP-13 não fecha.

### MP-14 · Limite do dia na sala viva e o segundo adulto

| Teste | O que prova | Onde |
| --- | --- | --- |
| `multiplayer/tests/integration/access-cutoff.test.ts::MP-14 (Passo 2): o limite do dia tira da sala viva só aquela pessoa…` | sala jogando com quem hospeda, um colega e a criança que entrou pelo convite; o dia acaba para ela (o Members nega a reconferência do lugar, `daily_limit` vira `ACCESS_ENDED`): ela sai com o código, quem hospeda e o colega seguem conectados e o jogo continua confirmando; a sala não fecha | `ci-multiplayer` |
| `auth/tests/db/family-identity.test.ts::MP-14 (Passo 2): o segundo adulto responde pela criança no Multiplayer…` | o segundo adulto com `organize_activities` responde pela criança (a condição que o Multiplayer pede para aprovar e reconferir o lugar pelo aparelho dele) e deixa de responder quando a guarda dele sai; o responsável que só acompanha o progresso não responde; o terceiro responsável sem vaga paga não tem família no escopo do pacote (`adult_community_scope`), logo não hospeda obra própria pela Família | `ci-banco` |

### MP-15 · Apagar de vez o convidado e os dois testes

**O que mudou.** O apagar do responsável só marcava `deleted_at`. Agora o ciclo de purga do Auth
(`SponsoredGuestPurgeService`, no ciclo periódico que já existe) pede ao Multiplayer a exclusão do
convidado (`POST /internal/v1/privacy/purge`, `guest_removal`, sem conta, em lotes de 50: lápide,
lugares, pedidos e o resto do que é dele lá) e, só com o recibo, tira a linha do convidado, os
códigos e as sessões (cascata). Multiplayer fora do ar: nada sai e o próximo ciclo repete (a linha
apagada é a fila). Ambiente sem Multiplayer: o Auth apaga o seu. A conta de quem criou o convidado
não é cercada.

| Teste | O que prova | Onde |
| --- | --- | --- |
| `auth/tests/unit/sponsored-guest-purge.test.ts` (5) | Multiplayer fora: nada sai; com o recibo: sai; sem Multiplayer: sai; lotes de 50; nada apagado: nenhum pedido | local 5/5 |
| `auth/tests/db/sponsored-play.test.ts::MP-15 (Passo 2)` (2) | **zero direitos**: o convidado não tem conta, nem perfil de aprendizagem, nem condição de criança da conta (só a de convidado); a purga tira só o apagado, com códigos e sessões, e nunca o vivo | `ci-banco` |
| `multiplayer/tests/integration/privacy-purge.test.ts::MP-15 (Passo 2)` | o lugar do convidado sai da sala aberta de outra família, a lápide fica com `guest_removal`, o pedido atrasado é recusado no banco e a conta de quem o criou segue abrindo salas | `ci-multiplayer` |
| `multiplayer/tests/db/invitations-other-family.test.ts::MP-15 (Passo 2): gerar outro convite derruba o pedido do convidado…` | **convite girado**: o pedido do convidado esperando o responsável e o já aprovado por ele, esperando quem hospeda, viram `revoked`; ninguém os aprova; o código antigo não serve mais | `ci-multiplayer` |

## Comandos rodados aqui (Bun 1.3.11, um arquivo por vez, sem sandbox)

`members`: `studio-hosted-play` (31), `hosting-rule-preview` (2), `hosted-play-gateway-contract` (3),
`studio-work-continuity` (9), `purchase-delivery-existing-base` + `purchase-delivery-stopped` (23).
`auth`: `sponsored-guest-purge` + `sponsored-play` de unidade (15). `core`: `subject-purge` (4).
`tsc --noEmit -p tsconfig.json` do Multiplayer (o `src`) limpo antes e depois do merge da staging.
Biome nos arquivos mexidos. Os testes de banco (`tests/db` do Members, do Auth e do Multiplayer) e os
tipos dos pacotes grandes ficam com o CI.

## CI completo

Run `51714155692` no SHA `99694f2bae` (ref `qa/multiplayer-passo2-20261224-c`). Verdes de primeira:
os quatro `typecheck-*`, `ci-banco` (onde rodaram e passaram os 5 de
`members/tests/db/extra-after-subscription-end.test.ts`, o acréscimo de `family-trial`, os 2 do
MP-15 em `auth/tests/db/sponsored-play.test.ts` e o do MP-14 em `auth/tests/db/family-identity.test.ts`),
`ci-demais`, `ci-estudio`, `ci-sandbox`, `community-kids-scenes`, `community-kids-e2e`,
`multiplayer-online-browser`, os e2e do Estúdio e os demais. No `ci-multiplayer` passaram todos os
testes novos (os 2 do MP-09, o do MP-10, o do MP-14 na sala viva e os 2 do MP-15).

**Falhas e o que foi feito:**

- `ci-multiplayer`: só o aleatório conhecido "10000 interleavings" (caso 8442, semente base
  1444947474: uma fase `open | consume | renew` da mesma sala, sem slot de autor envolvido; "socket
  já caiu"). No rerun só dos jobs que falharam, o `ci-multiplayer` passou inteiro.
- `ci-pacotes`: `packages/referrals/tests/application/gift-audience.test.ts` ("presente adulto:
  resgate > conta nova…") espera "2026" na validade do presente, que desde 25/12 cai em
  "1 de janeiro de 2027". Teste preso à data, fora deste trabalho; reprovou de novo no rerun (job
  `159887239711`, só ele). **Aceita:** o mesmo job falhou
  do mesmo jeito no CI da origin/staging, run `51705010938` (SHA `abd7ae7bc0`), job
  `159875203406`.
- O agregador `ci` reprova por causa do `ci-pacotes`, como na staging.

**Runs superadas:** `51699930728` (ref `-a`, cancelada: só os quatro primeiros commits) e
`51704143516` (ref `-b`): o `ci-banco` reprovou no teste novo da MP-13, que cotava a extra numa
versão da base que ela não teria (a fixture passou a seguir a ordem real em `2db3bf069b`), e
o `ci-multiplayer` no teste novo da MP-14, que usava alguém da equipe (dispensada da reconferência
do lugar; corrigido em `ba56fc68bb`); o `community-kids-scenes` falhou ali num teste do Faísca
(Barracas, 768 px), que passou na ref `-c`. Os CI focados das três refs foram cancelados.

## Decisões tomadas pela recomendação

1. **T por escopo (MP-11).** Vale o 11 §4 confirmado pela dona; a decisão 2 da MP-26 (união de todas
   as fontes da conta) ficou superada e marcada assim no recibo dela. O escopo de um jogo do Estúdio é
   o do Estúdio Completo do sujeito, como o editor o lê.
2. **O tipo do autor é o público da sala (MP-09).** `adult` = `adult_account` e `kids` =
   `learner_profile` (o mesmo mapa do caminho canônico do projeto salvo). Nenhuma coluna nova na
   sala: o público já está nela e entra nas chaves; só `author_room_slots` ganhou a coluna.
3. **O slot livre sai na migration (MP-09).** O slot sem sala não diz de que tipo é; ele é recriado
   pelo serviço na próxima transação do autor (o contador de geração do slot livre não tem uso).
4. **A vaga de anfitrião e os lugares continuam pelo id do sujeito.** O item do aceite é a cota do
   autor (11 §3: "a publicação e as cotas precisam de identidade tipada de autor"). A vaga de
   anfitrião (uma sala por vez) e os lugares são da pessoa da sessão, que a borda já identifica com o
   tipo dela; a colisão de UUID entre os dois tipos só limitaria a uma sala por vez as duas pessoas,
   sem dar direito a ninguém. Tipar a vaga de anfitrião é a mesma mudança feita aqui para o autor.
5. **Continuidade do projeto só no Estúdio (MP-11).** É o que o item pede ("no Estúdio"); o Pinta e o
   Molda seguem como antes. A consulta até T + 90 vale na rota em que a pessoa abre o próprio
   projeto; o Pensa e a sala online leem como antes.
6. **Convidado apagado sai no ciclo de purga do Auth (MP-15)**, que já roda a cada 6 h e no boot,
   sem prazo de retenção a mais: nada precisa dele depois de apagado. A fonte nova `guest_removal`
   no Core (aprovação prévia da dona vale) é a única mudança no Core.
7. **MP-12 fica com a dona.** Comprar com a conta logada dela seria agir em nome dela; a conta de
   teste é dela decidir.
8. **A extra da base encerrada (MP-13)** aceita a versão cotada anterior à de agora só com a marca
   do encerramento da base DELA; a versão posterior nunca.

## O que ficou e por quê

- **MP-12, compra sandbox do pacote familiar:** depende da dona (conta adulta de teste na staging e
  a autorização para comprar com o cartão de teste da homologação). Passo a passo acima.
- **MP-13, chargeback:** sem produtor no Payments; falta provar na Efí o sinal de disputa perdida
  (recibo do estorno). Não estava entre os itens desta tarefa e não foi inventado.
- **Deploy na staging:** é da integração (Multiplayer com a migration 0030 no preDeploy; Members e
  Auth). Com a 0030 aplicada, uma réplica antiga do Multiplayer ainda no ar durante a troca grava o
  slot sem o tipo e é recusada pelo banco (`not null`): a troca precisa terminar antes de abrir salas
  novas, como nas migrations anteriores das salas.
