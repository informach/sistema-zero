# O limite do passo nas salas do Multiplayer (10/12/2026)

Decisão da dona em 10/12/2026, para a sala local do editor e para a sala online. Ela substitui o
"100 ms estrito" de 06/12 (`RELOGIO-DA-SALA-LOCAL-20261206.md`). A causa medida está em
`WEBKIT-E2E-20261209.md`: uma pausa isolada de 400 ms do WebKit num `sz_prediction_accept`
(QA `48363656675`) derrubava uma partida correta.

## A regra

- **Estouro:** um passo de jogo com trabalho medido acima de `kernelDeadlineMs`, que continua em
  100 ms no Core.
- **Estouros repetidos:** a sala cai com **3 estouros entre as últimas 20 medições** de passo de
  jogo, com `RUNTIME_BUDGET_EXCEEDED`.
- **Teto:** um único passo acima de **1 000 ms** derruba a sala na hora.
- Sem mudança:
  - a parede de travamento (2 s), que só pega a chamada que nunca volta;
  - o arranque (`sz_abi_check`, `sz_init`, `sz_prediction_init`, `sz_restore`, `sz_dispose`), que
    continua no prazo da preparação (20 s);
  - o orçamento determinístico do kernel (`MAX_RULE_OPS_PER_TICK`).
- O que é uma medição:
  - na sala local, cada chamada de jogo do kernel que o supervisor recebe;
  - na sala online, cada pedido `step` ao processo do kernel, com o maior trabalho das chamadas de
    jogo daquele pedido. No servidor, o passo é um `sz_step` só.

### Por que "3 em 20" e não "N seguidos"

- Na sala local, os passos pesados se intercalam com chamadas baratas: `sz_step` da autoridade,
  depois `sz_prediction_accept` e `sz_prediction_step` de cada vaga. O aceite sem entradas
  pendentes quase não custa.
- "N seguidos" zeraria a contagem a cada chamada barata. Uma regra que custa 500 ms por passo na
  autoridade, com aceites baratos no meio, nunca derrubaria a sala local, e a online derrubaria.
- A janela conta medições, não tempo. Por isso ela é determinística e não depende do relógio do
  aparelho.
- Com 20 medições, a regra pesada ainda cai quando só 1 chamada em cada 5 é pesada: a janela
  sempre pega 4.
- 3 estouros é o N pequeno pedido. Uma pausa do aparelho cai inteira numa chamada só, porque o fim
  da chamada só é medido depois da pausa. Na medição, as pausas foram 1 em 25 rodadas do ensaio.
  Três pausas dentro de 20 chamadas, poucos ticks, não são um engasgo isolado.

### Onde ficam os valores

Os valores ficam no Estúdio e no serviço. O Core não mudou.

| Sala | Arquivo | Constantes |
| --- | --- | --- |
| Local | `packages/studio/src/official-extensions/multiplayer/simulator/roomDeadlines.ts` | `ROOM_STEP_OVERRUN_LIMIT = 3`, `ROOM_STEP_OVERRUN_WINDOW = 20`, `ROOM_STEP_CEILING_MS = 1_000`, juiz `createRoomStepJudge` |
| Online | `packages/multiplayer/src/infrastructure/simulation/watchdog.ts` | `STEP_OVERRUN_LIMIT = 3`, `STEP_OVERRUN_WINDOW = 20`, `STEP_CEILING_MS = 1_000`, juiz `createStepJudge` |

- O teste de paridade confere os valores e o veredito das duas salas, medição a medição.
- Sala local (`roomSupervisor.ts`): o diagnóstico `RoomBudgetDiagnostic` continua saindo na falha
  e ganhou `overruns`, o número de estouros na janela. O `limitMs` mostra a regra que encerrou a
  sala: 100 nos estouros repetidos, 1 000 no teto.
- Sala online (`process-pool.ts`):
  - há um juiz por rodada da sala, criado na abertura;
  - o estouro isolado emite o evento `work-overrun`, que aparece no log como
    `kernel.work-overrun`;
  - o encerramento emite `work-exceeded` com `overruns`.

## Testes que reprovam antes

| Sala | Teste | Antes do conserto |
| --- | --- | --- |
| Local | `roomSupervisor.test.ts` › "one isolated 400 ms pause of the device does not end the room" | reprovou: a sala caiu no primeiro estouro |
| Local | › "repeated overruns of the step limit end the room, wherever the cheap calls fall" (pesado, barato, pesado, barato, pesado) | reprovou: caiu no primeiro estouro, sem o diagnóstico com `overruns` |
| Local | › "overruns spread beyond the count window do not add up" | reprovou |
| Local | › "a step above the ceiling is rejected at once…" | reprovou: `limitMs` e `overruns` diferentes |
| Online | `kernel-pool.test.ts` › "trabalho acima de 100 ms repetido acaba a sala…; o primeiro estouro não" (processo que diz 150 ms em todo passo) | reprova por construção: o pool antigo caía no 1º passo e o teste exige os 2 primeiros de pé |
| Online | › "uma pausa isolada de 400 ms num passo não acaba a sala" (processo `pause`) | reprova por construção: o pool antigo caía no 1º passo |
| Online | › "um passo só acima do teto acaba a sala na hora" (processo `ceiling`) | prova o teto |
| Paridade | `local-room-parity.test.ts` › "o juiz do passo decide igual nas duas salas, medição a medição" | 8 sequências (pausa isolada, seguidos, intercalados, espalhados, terceiro fora da janela, três dentro, teto, limite exato) com o mesmo veredito e o mesmo fim |

- Prova local antes do conserto: as fontes da sala voltaram a `HEAD` por um patch salvo fora da
  árvore, sem `stash`, e só as constantes foram acrescentadas para o teste carregar. Resultado:
  9 testes reprovados de 22. Os testes do diagnóstico reprovam pela falta de `overruns`; os quatro
  da tabela, pelo comportamento.
- Depois do conserto: 22 de 22 aprovados.
- As suítes do serviço não rodam na máquina local, porque o worktree não tem as dependências do
  pacote `multiplayer` instaladas. Elas foram qualificadas no CI.

## Commits e CI

- Código: `69499dd4bf` (`fix(multiplayer): a sala só cai por estouros repetidos do passo ou por um
  passo acima de 1 s`), sobre a staging local `392451bd59`.
- CI completo: run `48508791010`, `workflow_dispatch` na ref
  `qa/multiplayer-limite-passo-20261210`. O CI focado do push (`48508794198`) foi cancelado.

Resultado do run `48508791010`, sobre `69499dd4bf`: 27 jobs verdes.

| Job | Resultado |
| --- | --- |
| `typecheck-0` a `typecheck-3` | verde |
| `ci-estudio` | verde |
| `ci-multiplayer` (pool, paridade e testes do serviço) | verde |
| `studio-e2e-webkit-1` a `studio-e2e-webkit-4` | verde |
| `studio-e2e-chromium-1` a `-3`, `studio-e2e-firefox`, `studio-e2e-firefox-webgl` | verde |
| `ci-pacotes` | vermelho, por outra frente |

O `ci-pacotes` caiu num teste do admin, `Route Handlers da moderação do Hub > anexo validado é
resolvido no Hub, assinado no R2 e redirecionado sem vazar storageRef`. Esse teste não toca o
Multiplayer. O agregador `ci` ficou vermelho por causa dele.

O recibo foi acrescentado depois, num commit só de documentação.
