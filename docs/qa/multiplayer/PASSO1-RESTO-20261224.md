# Passo 1 do Multiplayer: o que faltava (MP-17 a MP-25), 24/12/2026

Continuação do [aceite do Passo 1](PASSO1-SERVIDOR-ACEITE-20261224.md): cada item da tabela "O que
falta (passo 1)" de lá, implementado de verdade, com a prova e o CI. Branch
`feat/multiplayer-passo1-resto-20261224` (worktree `D:/sz-mp-passo1-20261224`).

Caminhos abreviados: `mp/` = `packages/multiplayer/tests/`, `mc/` =
`packages/multiplayer-client/tests/`.

## O que mudou, item a item

| MP | Item | O que mudou | Prova | Commit |
| --- | --- | --- | --- | --- |
| MP-17 | Duas réplicas reais com o processo morto depois de cada etapa da reserva; os 20 concorrentes em duas réplicas | teste novo com dois nós em processos próprios, duas bordas reais, Postgres, Redis e armazenamento da retomada; o nó de teste aceita um autor fixo para os dois nós (`MP_TEST_PUBLICATION_AUTHOR`) | `mp/integration/replica-reservation.test.ts` (5 casos: vinte criações metade por cada borda = 3 salas; queda depois de criar; depois do lugar; depois do bilhete, com o bilhete velho e um forjado recusados; com quatro na sala, quinto recusado) | `61222887ef` |
| MP-18 | Retomar as salas vizinhas quando o processo do kernel morre | **implementado**: o aviso de perda diz quem era a rodada em voo (culpada) e quem só dividia o processo; a vizinha, com diário durável, grava o que já tinha calculado, monta a autoridade nova pelo checkpoint e pelo diário num processo novo e segue na mesma geração, com as mesmas conexões; limite de 3 em 10 min | `mp/integration/kernel-neighbour-recovery.test.ts`; `mp/integration/kernel-pool.test.ts::processo travado é morto: … a vizinha … é avisada como vizinha` | `9833479836` |
| MP-18 | Cliente lento num socket real | teste novo: jogador do SDK num processo próprio congelado com SIGSTOP; a fila cresce de verdade, só ele cai, o anfitrião segue | `mp/integration/slow-client.test.ts` | `369420ddf9` |
| MP-18 | Descarte de cem ciclos conferindo as salas do Colyseus | o teste dos cem ciclos confere também o Colyseus do processo sem sala e sem conexão | `mp/integration/authoritative-room.test.ts::cem ciclos de abrir, jogar e fechar…` | `369420ddf9` |
| MP-19 | Prazos da sala vazia (120 s) e do lobby parado (300 s) | **implementado**: relógio próprio dos prazos de convivência na sala (`deadlineClock`, o do processo fora dos testes); posse, tick e diário seguem o relógio do processo | `mp/integration/room-idle-deadlines.test.ts` (vazia fecha só depois de 120 s; lobby parado só depois de 300 s; a partida começada não tem esse prazo e o recomeço conta de novo) | `ade1062b4c` |
| MP-21 | Suspensão e retorno de aba no host | **implementado**: `pagehide` guardada e `freeze` fecham o socket sem saída consentida (a sala guarda o lugar) e seguram a volta; `pageshow` do cache, `resume` e a aba visível pedem a admissão nova na hora; a escuta sai com a sessão | `mc/host.test.ts` ("suspensão e volta da aba", 5 casos) | `de5bcd342c` |
| MP-21 | Ponte online no navegador | teste novo no editor de verdade, nos três navegadores, com uma sonda só de teste; **conserto**: o Recomeçar online deixava a tela em "Jogando" com a sala no lobby | `packages/studio/e2e/multiplayer-online-bridge.spec.ts` (3 casos); `labOnline.test.ts::Recomeçar volta ao lobby…`, `::a sala que volta ao lobby enquanto a tela monta…` | `27d380f91a`, `2814f99dd9`, `96699d1249` |
| MP-22 | Executor antigo não muda o placar no servidor | caso novo no Turtle online, nos três navegadores | `packages/studio/e2e-runtime/python-turtle-online.spec.ts::o executor da rodada antiga do Turtle não muda a partida nova no servidor` | `06481d1e2b` |
| MP-53 | O SDK do navegador mudou (efeito da MP-21) | o manifesto `packages/multiplayer-sim/releases/1.0.0.json` (não publicado nem sucedido) recebeu o SHA-256 e o tamanho do artefato `navegador` montado no CI, o mesmo do `release-artifacts.ts --gravar` | job `multiplayer-pacote-local-*` | `01e24dc1e7` |
| MP-23 | Vitória por chegada sem comando preservada na retomada | teste novo com regra automática de chegada (`mp/fixtures/arrival-action.json`, conferida no kernel real); o processo cai no instante em que o ponto aparece na tela | `mp/integration/process-recovery.test.ts::MP-23: vitória por chegada, sem comando…` | `760a1dbefd` |
| MP-23 | Prefixo durável de 5 s, `durability-lost` em 60 s, falha de 10 s seguida de queda | testes novos com o armazenamento privado derrubado (`mp/helpers/flaky-blobs.ts`) | `mp/integration/durable-prefix.test.ts` (para em até 5 s além do diário e volta; 60 s fecham com `durability-lost`); `mp/integration/process-recovery.test.ts::MP-23: armazenamento fora por 10 s e depois a queda…` | `760a1dbefd` |
| MP-23 | A vez em tempo real não pausa durante a retomada | **implementado**: lotes e checkpoints guardam `created_at` no relógio do serviço; a retomada mede o tempo fora do ar e anda a rodada de turnos com quadros vazios no diário até o fim da vez, antes de alguém voltar | `mp/unit/turn-catch-up.test.ts`; `mp/integration/process-recovery.test.ts::MP-23: a vez em tempo real não para durante a queda…` | `760a1dbefd` |
| MP-23 | `R2CheckpointStore` real na retomada | **não mexido** (a MP-58, diário gravado em blocos, mexe no checkpoint e no diário agora) | — | — |
| MP-25 | Retirada de visibilidade fecha as salas da publicação | **implementado**: contrato novo no Core (`@sistemazero/core/multiplayer/publication-withdrawal`); o Hub avisa depois da mudança gravada (moderação esconde, recusa ou apaga; a família tira do Mural); o serviço manda as salas da publicação conferirem já pela fonte de sempre e fecha com `publication-withdrawn`; a reconferência periódica e a retomada também conferem | `mp/integration/notice-to-close.test.ts` (aviso fecha em menos de 15 s; sem aviso, a reconferência fecha; fonte fora não fecha até responder); `mp/unit/publication-origin.test.ts` (visibilidade); `mp/unit/http-api.test.ts`, `mp/unit/rooms-http-routes.test.ts` (rota); `mp/unit/recover-room-rights.test.ts`; `packages/core/src/multiplayer/publication-withdrawal.test.ts`; `packages/hub/tests/integration/publication-withdrawal-notice.test.ts`, `packages/hub/tests/unit/multiplayer-publication-withdrawal.test.ts` | `52a7473e44`, `104a3729df` |
| MP-25 | Aviso de revogação até o socket fechado em 15 s, com métrica | **implementado**: medida `mp_notice_close_ms` (do aviso imediato ao fechamento que ele causou, sala ou lugar) | `mp/integration/notice-to-close.test.ts::aviso de revogação de ponta a ponta…` (menos de 15 s, e a medida no `GET /internal/v1/metrics`) | `52a7473e44` |

## Ponte online e executor antigo

**MP-21, ponte online** (`packages/studio/e2e/multiplayer-online-bridge.spec.ts`, no
`playwright.multiplayer-online.config.ts`, job `multiplayer-online-browser`). Uma sonda só de teste
(`packages/studio/e2e/fixtures/multiplayer-online-probe/`), instalada antes da página, guarda a
porta e a função que o host registrou para cada execução, forja pacotes como o quadro do jogo
mandaria e conta os timers da página por ciclo. Pessoas próprias por navegador (não colidem com o
outro spec).

1. **Vinte voltas à sala e vinte rodadas.** Em cada ciclo uma pessoa sai e entra de novo pelo
   código (sessão e socket novos), a rodada começa (execução, quadro, porta e nonce novos) e quem
   abriu recomeça. Prova: a escuta da porta antiga sai a cada ciclo; quadros antigos desanexados e
   um `iframe[data-online-screen]` por janela; um socket aberto por janela no fim (21 abertos ao
   todo por quem voltou); nenhum timer criado nos ciclos fica pendente (espera de 15 s, acima do
   maior prazo da ponte, 10 s); o quadro é só `allow-scripts`, a CSP tem `connect-src 'none'` e o
   jogo não consegue `fetch` nem `WebSocket`; a porta e a função da rodada anterior não mandam nada
   e o personagem não anda, enquanto a mesma forja pela execução atual anda (controle positivo);
   zero sockets ao encerrar.
2. **Quadro irmão hostil** com a mesma origem `null` e o nonce do `hello`: o host nunca oferece a
   porta, a ponte desiste no prazo e a sala das outras pessoas segue.
3. **Pacotes recusados**: sequência já usada, nonce da execução anterior na sequência certa e
   mensagem de 3 MiB fecham a ponte com `protocol`, sem nenhuma mensagem de movimento na rede.

"Recarregar 20 vezes" virou vinte saídas e voltas à sala mais vinte rodadas: depois da importação o
editor fica em `/editor/<id>` sem o parâmetro da sala online, e a sessão da sala mora na memória;
recarregar é o mesmo caminho da volta (importar e entrar de novo), com o navegador fechando o socket
em vez do editor. "Projeto trocado" no editor JavaScript segue provado em unidade
(`labOnline.test.ts::trocar de projeto ou de fontes revoga…`); no navegador, o caminho de revogação
provado é o do Recomeçar (o playground não tem gancho para editar as fontes).

**Conserto achado no caminho:** o Recomeçar online deixava a tela em "Jogando" com a sala no lobby,
sem "Estou pronto" (ninguém começava outra rodada). Agora a volta ao lobby revoga a execução da
rodada que acabou e tira a tela sem sair da sala, e a tela nova monta quando a rodada começa (o
servidor usa o mesmo `simulationId`, o id da sala, em todas as rodadas).

**MP-22, executor antigo** (`python-turtle-online.spec.ts`, job `multiplayer-online-browser`): na
rodada 1 a forja pela execução de quem abriu move a tartaruga na tela da outra pessoa (controle
positivo); depois do Recomeçar e da rodada 2, a função e a porta da rodada 1 não mandam nada e a
tartaruga fica parada na tela da outra pessoa (o estado que o servidor confirmou), enquanto a mesma
forja pela execução nova anda; um pacote com o nonce da rodada 1 entregue à execução nova fecha a
ponte com `protocol`. Usa a release de QA do ensaio (`PYTHON_PROBE_*`): a release Python do produto
ainda não publicada não é necessária para esta prova.

## CI

Ref `qa/multiplayer-passo1-20261224-d`, SHA `fd997f3032` (a branch com a origin/staging `3faaf527bc`
juntada), CI completo run `51684735086`: **verde** o agregador `ci` e todos os jobs — `ci-multiplayer`
(568 testes do serviço com Postgres e Redis reais, os novos inclusos), `multiplayer-online-browser`
(a ponte online nos três navegadores e o executor antigo do Turtle), `ci-pacotes` (Hub e Core),
`ci-estudio`, `ci-banco`, `ci-demais`, `ci-sandbox`, `typecheck-0` a `typecheck-3`, os três
`multiplayer-pacote-local-*` (o manifesto 1.0.0 atualizado confere), `multiplayer-kernel` e todos os
`studio-e2e-*`. Depois dela, só este recibo, a matriz, o subplano 03 e o aceite do Passo 1 mudaram
(documentação).

Falha aceita:

| Job | Causa | Prova |
| --- | --- | --- |
| `community-kids-e2e` | cancelado pelo prazo de 45 min do job, em telas do Kids sem relação com o Multiplayer | também cancelado na staging `80b966cb2c`, run `51665821059` |

Rodadas anteriores (superadas e canceladas, refs apagadas): `-a` `51670885556`; `-b` `51674673314`
(achou o JSON sem formatação, três erros de tipo, o manifesto do SDK, a medida fora da lista
publicada, o prefixo medido com entrada e o encerramento com a vez passada); `-c` `51679641801`
(achou os tipos da sonda, o irmão hostil sem ataque no WebKit e a expectativa da descarga do diário).

## Migrations

Nenhuma. As colunas usadas (`room_input_batches.created_at`, `room_checkpoints.created_at`) já
existiam; o serviço passou a gravá-las com o próprio relógio.

## Variáveis

Novas no Hub, só no staging (declaradas em `.railway/variables.ts`, `extra.staging.hub`):

| Variável | Valor de staging |
| --- | --- |
| `MULTIPLAYER_REVOCATION_URL` | `http://multiplayer.railway.internal:3019` (o mesmo do Members e do Auth, recibo da [5.5c](ETAPA-5-5c-aviso-imediato-20261221.md)) |
| `MULTIPLAYER_REVOCATION_TOKEN` | o mesmo valor do `MP_REVOCATION_TOKEN` do multiplayer (o que o Members e o Auth já usam) |

Sem as duas, o Hub não avisa e as salas fecham na reconferência periódica.

## Mudança no Core

`packages/core/src/multiplayer/publication-withdrawal.ts` (subpath
`@sistemazero/core/multiplayer/publication-withdrawal`): `PublicationWithdrawalSchema`
(`publicationId`, `reason` = o estado novo do post: `hidden`, `rejected` ou `deleted`),
`PUBLICATION_WITHDRAWAL_PATH = '/internal/v1/publication-withdrawals'`, o mesmo cabeçalho de token do
aviso imediato e `sendPublicationWithdrawal` (prazo curto, nunca lança). Aprovado pela aprovação
prévia da dona.

## Decisões tomadas pela recomendação

1. **O aviso da publicação retirada usa o token do aviso imediato.** Quem avisa que um direito mudou
   é quem avisa que uma publicação saiu: nenhum segredo novo no serviço de salas. O aviso leva só a
   publicação e o estado novo do post, sem dado pessoal, e só manda reconferir (o padrão da 5.5c):
   quem decide é a fonte de sempre (o Members pergunta ao Hub).
2. **Quem avisa é o Hub, depois da mudança gravada, sem fila própria.** A visibilidade do post é do
   Hub; os dois caminhos vivos que tiram um jogo do ar são a moderação geral e a retirada pela
   família. Como no aviso do Members, falha do envio só registra: a reconferência periódica das
   salas é a rede de segurança.
3. **Prazos de convivência num relógio próprio.** Para provar 120 s e 300 s sem esperar, a sala
   recebe o relógio dos prazos de convivência separado; a posse, o tick e o diário continuam no
   relógio do processo (adiantar a posse faria a sala se cercar antes).
4. **A vizinha do kernel caído retoma no mesmo processo e na mesma geração.** A posse no banco
   continua dela, então não há eleição; a culpada é a rodada em voo quando o processo caiu (sem
   pedido em voo, todas são vizinhas). Três quedas em 10 min acabam a sala, para nunca tentar em laço.
5. **A vez em tempo real anda com quadros vazios no diário.** Em vez de um crédito na memória, a
   retomada anda a rodada de turnos até o fim da vez e anota os quadros: uma segunda queda não
   devolve o tempo. Só a rodada com vez correndo anda; ação, lobby e pausa ficam como estavam.
6. **Cliente lento de verdade.** O jogador do SDK roda num processo próprio congelado com SIGSTOP (o
   CI é Linux): o socket para de ser lido e a fila do servidor cresce de fato.
7. **Worktree esparsa e sem `bun install` local.** O HD `D:` estava saturado por outras sessões
   (a cópia completa levaria horas). A worktree ficou com a lista exata de arquivos mexidos; o Biome
   rodou aqui em cada arquivo, e os testes e os tipos rodaram só no CI completo. As simulações das
   regras novas (chegada e fim da vez) rodaram aqui no kernel real.

## O que ficou

| MP | Item | Motivo |
| --- | --- | --- |
| MP-20 | Proxy do Railway e conexão de 30 minutos na staging | depende de conta de teste na staging (dona) |
| MP-24 | Redeploy com sala aberta e queda forçada na staging | depende de conta de teste na staging (dona) |
| MP-22 | Publicar a release Python do produto com o Multiplayer | release (dona) |
| MP-23 | `R2CheckpointStore` real na retomada | depois da MP-58 (o diário gravado em blocos está mudando o checkpoint e o diário agora) |
