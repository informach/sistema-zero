# MP-58 · A recusa na publicação (medida, à espera da decisão) e a volta rápida do pacote local (29/12/2026)

Duas pendências: a da MP-58 ("a recusa na publicação do jogo que projeta passar de 256 KiB/s") e a da
MP-49 (no ensaio da rede de casa, o computador que ficou 30 s sem rede levou cerca de 52 s para voltar, e
a sala guarda o lugar só 60 s). Branch `feat/multiplayer-mp58-vigia-20261229` (worktree
`D:/sz-mp58-vigia-20261229`), a partir da origin/staging `42423f848e` e juntada por merge com a `1f8724cbf5`.

## Resultado

- **Código verificado:** `3791d5f4d2076c1c4946e1c0eacdc68ccc402e47` (ref `qa/multiplayer-mp58-20261229-d`, com a origin/staging
  `1f8724cbf5` juntada por merge), CI completo run
  [`52476299297`](https://github.com/informach/sistema-zero/actions/runs/52476299297), na primeira
  tentativa. Verdes os 45 jobs que rodaram, entre eles `multiplayer-rede-de-casa` (a volta em 0,766 s,
  exigida em até 3 s), os três `multiplayer-pacote-local` (os testes novos do servidor em Windows, macOS
  e Linux), `multiplayer-baixar-fonte`, `multiplayer-raylib-mac`, `multiplayer-kernel`, `ci-multiplayer`
  (o teste da projeção com o kernel), `ci-estudio`, `ci-demais`, `ci-banco`, `ci-sandbox`, typecheck 0, 2
  e 3 (o Core, o `multiplayer-sim` e o `multiplayer-python`) e as e2e do Estúdio e do Multiplayer.
- **Reprovados iguais na origin/staging** (nada desta entrega toca neles; o agregador `ci` reprova com
  eles, como na staging):
  - `ci-pacotes`: `core/src/kids-platform/learning.test.ts` ("orientação cresce por faixa sem remover apoio
    e fundamentos do Realizador": a frase do Realizador não tem "apoio"). Igual na staging `1f8724cbf5`
    (run `52465067240`, job 162302952141) e na `42423f848e` (run `52449200304`, job 162273208696).
  - `typecheck-1`: o typecheck do `admin` sem memória ("JavaScript heap out of memory"). Igual na staging
    `1f8724cbf5` (job 162302952271) e na `42423f848e` (job 162273208781).
- **Runs anteriores, o mesmo código sem a staging nova:** `52464036824` (ref `-b`, `398946b346`, os mesmos
  verdes e reprovados; um teste do community-kids, `bibliotecas/carregamento-do-mapa.test.ts`, reprovou uma
  vez e passou na tentativa 2) e `52457367828` (ref `-a`, limite provisório de 5 s; o `ci-demais` foi
  cancelado com o checkout parado 30 min, infraestrutura).
- Depois do código verificado, só documentação mudou (este recibo).

## Parte 1: a saída de um jogo pelas regras, e por que a recusa ainda não está ligada

**Onde a projeção estava:** em lugar nenhum. A MP-54 e a MP-58 MEDEM a saída das salas na carga
(`packages/multiplayer/load/stage.ts`, `report.ts`) e o serviço aplica o teto na execução
(`RoomOutputBudget`, 256 KiB/s com rajada de 512 KiB: o retrato que não cabe espera, e a tela recebe o
seguinte). Nada calculava, a partir das regras, quanto um jogo vai precisar.

**O que foi feito:** `projectRoomOutput` no Core (`@sistemazero/core/multiplayer/output-projection`):
o retrato do pior momento que as regras permitem (todos os modelos com `maxInstances` vivos, cada valor
na forma mais longa do tipo, números da física com 19 caracteres, zero onde o contrato garante zero),
no ritmo normal da sala (15 por segundo) para quatro pessoas, no mesmo JSON que o teto conta. Mostra os
modelos que mais pesam. Testes:

- `packages/core/src/multiplayer/output-projection.test.ts`: o jogo pequeno cabe; o de 64 moedas passa e
  aponta a moeda; o teto separa exatamente (uma instância a mais recusa); a instância pesa nas quatro
  telas e o campo do dono só na do dono; o campo do servidor não pesa; a conta nunca diminui.
- `packages/multiplayer-sim/tests/output-projection.test.ts`: com o kernel qualificado, em cada um dos
  dez mil ticks da corrida 2D e da 3D, a projeção das regras com as instâncias vivas daquele tick nunca
  fica abaixo da entrega real às quatro pessoas (o envelope, o público e o privado de cada uma, como o
  `projectRecipients`), e em média fica abaixo do dobro do real (1,4 no 2D, 1,5 no 3D).

**O que a medida mostrou** (retrato inteiro a cada entrega, 15 por segundo, quatro pessoas):

| Jogo (fixture) | Entidades no máximo | Projeção com tudo vivo | Real medido no kernel (15 Hz) |
| --- | --- | --- | --- |
| Cartas por vez (`cards.json`) | 4 | 175 KiB/s, cabe | 125 KiB/s na carga da MP-58 |
| Turtle simples do kernel (`turtle.json`) | 4 | 168 KiB/s, cabe | não medido |
| Pygame Zero cooperativo (MP-40) | 8 | 284 KiB/s, passa | não medido |
| Jogo 2D avançado cooperativo (MP-35) | 12 | 334 KiB/s, passa | não medido |
| Jogo 3D cooperativo (MP-37) | 15 | 457 KiB/s, passa | não medido |
| Coleta da família (a corrida 2D, MP-20/22, também a carga `coop-2d`) | 18 | 537 KiB/s, passa | **251 KiB/s** com só 2 das 8 faíscas vivas |
| Jogo 3D avançado cooperativo | 18 | 575 KiB/s, passa | não medido |
| Corrida 3D (`3d-race.json`) | 22 | 745 KiB/s, passa | **326 KiB/s** com 1 das 8 faíscas viva |
| Turtle de desenho da família (MP-39), cooperativo | 40 | 1.227 KiB/s, passa | **853 KiB/s** com os 32 pontos do desenho |

Ou seja: com o retrato inteiro a cada entrega, quase todo jogo de verdade já passa de 256 KiB/s na
sala real (o real foi medido com o kernel, `.cache` da worktree, os mesmos números do teste acima). O
teto segura a conta (a sala manda menos retratos: a corrida 3D cai para cerca de 12 por segundo, o
desenho do Turtle cheio para cerca de 4,5), mas a recusa que o plano pede ("recusa de publicação que
projete excedê-lo") recusaria a coleta da família, o Turtle de desenho, o Pygame Zero, os jogos 3D e o
2D avançado, e quebraria os testes e e2e que usam esses jogos. A causa é o protocolo, não o jogo: o
contrato prevê deltas a 15 por segundo e um retrato de referência por segundo (`deltaHz` 15,
`referenceSnapshotHz` 1 em `MULTIPLAYER_LIMITS_V1`), e a sala manda o retrato inteiro a cada entrega.

Por isso a recusa não foi ligada: ligar é uma decisão da dona (ver "Decisões" abaixo). O cálculo está
pronto e provado para quando ela decidir.

## Parte 2: a volta rápida depois de uma queda (pacote local, MP-49)

**A causa:** a rede que some (o Wi-Fi que cai; no ensaio, `docker network disconnect`) não fecha a
conexão. O `cliente.py` ficava preso na leitura do socket, sem saber que a sala tinha parado de
chegar; só percebia quando a rede voltava e uma retransmissão do TCP da sala chegava (no ensaio, cerca de
22 s depois de a rede voltar). As esperas da volta ainda dobravam até 8 s.

**O que mudou** (`packages/multiplayer-python/pacote/sistemazero_multiplayer/cliente.py`):

- a leitura passa pelo `_Leitor`: o `recv` só com dados prontos (`select` a cada 0,25 s), então nada se
  perde e o envio do jogo continua como antes;
- o vigia do silêncio: com a rodada correndo (o `status` que a sala manda é `running`) e estados já
  chegando nesta conexão, 3 s sem nenhum byte (`SILENCIO_MAXIMO`) é a rede que caiu. A thread fecha a
  conexão morta e volta pela chave na hora. No saguão, na pausa e esperando a próxima rodada a sala fica
  calada sem ninguém ter caído, e o vigia não arma;
- a volta tenta logo (0,25 s, 0,5 s, 1 s) e depois a cada segundo, cada tentativa com no máximo 2 s,
  até o prazo da sala (`reconnectMs`, 60 s). A janela de 60 s da sala não mudou;
- a resposta da sala na entrada também tem prazo (antes, uma sala calada segurava a entrada para sempre).

**O limite do silêncio pela medida:** no ensaio verde da MP-49 (run `52402255071`), o maior intervalo
entre dois estados nos três computadores que não caíram foi 41 a 42 ms (2.344 a 2.345 intervalos cada).
3 s é cerca de 70 vezes isso: o ritmo da sala nunca chega perto, e a queda de verdade é percebida bem
antes do fim dos 30 s sem rede.

**Testes** (`packages/multiplayer-python/testes/test_servidor.py`, servidor e kernel de verdade):

- `test_a_rede_que_some_sem_fechar_e_percebida_pelo_silencio_e_ele_volta_pela_chave`: a sala continua
  "mandando" para a conexão antiga, mas nada chega (como a rede que sumiu); o computador volta pela
  chave, à mesma vaga, depois de pelo menos 3 s, e os estados voltam a chegar;
- `test_a_volta_acha_a_sala_em_ate_um_segundo_depois_que_a_rede_volta`: a rede do computador fica fora
  8 s depois da queda; a volta acontece em até 2,5 s depois de a rede voltar;
- `test_no_saguao_e_na_pausa_a_sala_calada_nao_derruba_ninguem` (controle): 4 s calados no saguão e 4 s
  na pausa, ninguém volta nem cai.

Vermelho provado: com o `cliente.py` de antes (só a constante acrescentada, para o teste ler o prazo),
os dois primeiros reprovam ("a volta pela chave depois do silêncio em 8.0 s" e "a volta logo depois de a
rede voltar em 2.5 s") e o controle passa. Com o novo, os 23 testes do servidor, os da partida e os das
versões passam no Windows (CPython 3.14.2, wasmtime 51) e no CI nos três sistemas.

**O ensaio da rede de casa** (`scripts/multiplayer/rede-de-casa.ts`) agora mede e exige a volta: o
silêncio do pc3 menos o tempo sem rede (do fim do `disconnect` ao começo do `connect`) é o limite de
cima da volta depois que a rede voltou. Ele também registra quanto levou cada comando do Docker e o
maior intervalo entre estados dos que não caíram.

A medida (run [`52457367828`](https://github.com/informach/sistema-zero/actions/runs/52457367828), ref
`qa/multiplayer-mp58-20261229-a`, job `multiplayer-rede-de-casa`, zip do Chromium com o pygame-ce):

| | Antes (run `52402255071`) | Agora |
| --- | --- | --- |
| Silêncio do pc3 (30 s sem rede) | 52,6 s | **30,8 s** |
| Volta depois que a rede voltou (limite de cima) | cerca de 22,6 s | **0,77 s** |
| Ticks vistos pelo pc3 (de cerca de 2.347) | 864 | **1.423** |
| Maior intervalo entre estados nos que não caíram | 41 a 42 ms | 44 ms |

A sala mostrou "Jogador 3 caiu. O lugar fica guardado por 60 segundos." e o pc3 voltou pela chave à
vaga 3, com todo tick com o hash do kernel. Os comandos do Docker levaram 43 ms (`disconnect`) e 35 ms
(`connect`). **O limite do ensaio ficou em 3 s** (`VOLTA_MAXIMA_SEGUNDOS`): a espera de 1 s entre
tentativas mais uma tentativa inteira de 2 s (a de uma rede que volta no meio dela), cerca de 4 vezes o
medido. O run `-a` mediu com o limite provisório de 5 s; o código final exige 3 s e mediu 0,769 s no run `52464036824` e 0,766 s no `52476299297` (silêncio 30,8 s, 1.423 ticks, maior intervalo dos outros 40 a 41 ms).

**Regenerados:** `packages/studio/src/export/multiplayerPythonPackage.generated.ts`
(`packages/multiplayer-python/scripts/gerar.ts`) e o manifesto `packages/multiplayer-sim/releases/1.0.0.json`
(`scripts/multiplayer/release-artifacts.ts --gravar` com o CPython 3.14.2): só o pacote local mudou
(SHA-256 `be562f31d62c…`, 5.344.461 bytes); o SDK do navegador e o kernel são os mesmos. Conferidos
também: `check:adapter-support` (com o kernel do CI), `check:pro-engine-copies`,
`check:multiplayer-bootstrap`, `check:scene3d-runtime` e o `check:validation-profile` do studio-runtime.

## Mudanças no Core

- Novo `packages/core/src/multiplayer/output-projection.ts` e o subpath
  `@sistemazero/core/multiplayer/output-projection` (`package.json`). Função pura; nada a usa em
  produção ainda (a recusa espera a decisão). Sem mudança em contrato, limites, erros ou esquemas.

## Serviços para deploy

Nenhum. O pacote local vai no zip do "Baixar o código" pelo próprio Estúdio (gerado), e o Core novo não
é importado por serviço.

## Decisões tomadas pela recomendação

1. **A recusa na publicação não foi ligada.** A medida mostra que, com o retrato inteiro a cada entrega,
   ela recusaria quase todos os jogos de hoje (tabela acima). Recomendo à dona decidir entre: (a) a
   causa, que é o protocolo: mandar deltas no ritmo de 15 por segundo e o retrato inteiro uma vez por
   segundo, como o contrato prevê, e então ligar a recusa com a projeção do delta; ou (b) aceitar jogos
   menores online (cerca de 6 a 8 entidades vivas) e ligar a recusa já; ou (c) manter o teto só na
   execução (a sala manda menos retratos por segundo) e tirar a recusa do plano. Sem essa decisão, a
   linha da MP-58 continua aberta na matriz.
2. **A projeção é do pior momento das regras** (todas as instâncias vivas), no ritmo normal de 15 por
   segundo, sem efeitos e resultados (que saem fora do ritmo e cabem na rajada de 512 KiB), no JSON que
   o teto conta. Números da física com 19 caracteres (17 algarismos: a física guarda em 32 bits e o JSON
   escreve o número de 64 bits), zero onde o contrato garante zero.
3. **O vigia só arma com a rodada correndo e estados chegando**, para o saguão, a pausa e a espera da
   próxima rodada nunca derrubarem ninguém, e para o pacote novo funcionar com uma sala de um download
   anterior (o protocolo não mudou: nenhuma mensagem nova).
4. **3 s de silêncio** (cerca de 70 vezes o maior intervalo medido) e **volta a cada segundo** até o
   prazo da sala; a janela de 60 s da sala não mudou.
5. **A leitura com `select`** em vez de um prazo no socket: o prazo no socket valeria também para o
   envio do jogo e cortaria uma mensagem ao meio.
