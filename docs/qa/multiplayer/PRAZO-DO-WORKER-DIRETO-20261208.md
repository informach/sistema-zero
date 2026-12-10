# O prazo do Worker direto da sala local (08/12/2026)

## Sintoma

O CI da staging caiu no job `ci-estudio` (run `48111638258`, tentativa 2). O teste que falhou foi `bridge/localExecution.test.ts` › "carregar a janela não perde os efeitos confirmados antes do vínculo", com `LocalRoomError: RUNTIME_BUDGET_EXCEEDED` depois de 538 ms. O erro saiu de `close` em `simulator/roomClient.ts:139`, chamado por um timer do happy-dom.

## Causa

- Os testes de ponte abrem a sala com `openLocalRoom(..., { createWorker: realWorker })`: o Worker real da sala, sem o supervisor.
- Em `request`, o Worker direto tinha um prazo de **parede** marcado pela página: `kernelDeadlineMs` (100 ms) em cada passo. Quando esse prazo passava, a sala fechava com `RUNTIME_BUDGET_EXCEEDED`.
- Só o timer desse caminho fecha a sala com essa razão. Os outros prazos (2 s e 20 s) não cabem nos 538 ms do teste. Foi, então, o prazo de 100 ms de um `step`.
- Esse relógio mede a velocidade do runner, não o trabalho do kernel. Ele contradiz a decisão de 06/12 (`RELOGIO-DA-SALA-LOCAL-20261206.md`): o passo de jogo é limitado pelo trabalho **medido** no supervisor, e a parede só pega a chamada que nunca volta.
- O comentário do código atribuía o prazo curto aos "fault-injection rigs", mas qualquer teste com Worker direto o herdava. Isso incluía os testes de ponte e o `runtime/javascript/multiplayerDocument.test.ts`.

## O teste que reprova antes do conserto

`simulator/roomClient.test.ts` › "o Worker direto não mede a página: transporte lento com o kernel rápido não derruba a sala":

- usa o Worker real com o transporte lento: a resposta de cada passo chega 150 ms depois de o kernel terminar;
- registra o trabalho medido pelo calculador em cada passo de jogo.

Antes do conserto, ele caiu com a mesma assinatura do CI: `LocalRoomError: RUNTIME_BUDGET_EXCEEDED` em `roomClient.ts:139`, vindo do timer do happy-dom. O kernel não estourou: o trabalho medido em cada passo ficou abaixo de 100 ms.

## Conserto

- `OpenLocalRoomOptions` ganhou `faultInjectionPageDeadlines`, documentada no tipo. Ela só existe junto de `createWorker`.
- Com `true`, o Worker direto mantém os prazos de parede da página e fecha com `RUNTIME_BUDGET_EXCEEDED`, como antes.
- Sem a opção, o Worker direto segue a regra de produção: a parede só pega o transporte perdido (`ROOM_TRANSPORT_DEADLINE_MS`) e fecha com `SERVICE_UNAVAILABLE`.
- Os dois equipamentos de injeção de falhas que provam o prazo curto da página agora pedem a opção. Os dois estão em `roomClient.test.ts`: "um passo que passa do prazo encerra o Worker…" e "um lote de N ticks não amplia o prazo do tick bloqueado".
- Novo teste da regra padrão: um Worker direto que não responde ao passo continua aberto depois de `kernelDeadlineMs`.

O que não mudou:

- nenhum prazo de produção foi mexido ou ampliado;
- nenhuma nova tentativa foi acrescentada;
- o supervisor, o kernel e o Core estão como estavam;
- a sala do editor e os e2e usam o supervisor (sem `createWorker`) e não passam por este caminho.

## Quem usa o Worker direto

| Arquivo | Uso | Prazo curto da página |
| --- | --- | --- |
| `simulator/roomClient.test.ts` (2 testes) | injeção de falhas do prazo da página | sim, com a opção |
| `simulator/roomClient.test.ts` (demais) | Worker real ou falso, sem provar prazo | não |
| `simulator/confirmationClient.test.ts` | Worker real e interceptado (resposta corrompida) | não |
| `bridge/localExecution.test.ts` | Worker real | não |
| `runtime/javascript/multiplayerDocument.test.ts` | Worker real | não |

## Validação

- Local, um arquivo por vez: `roomClient.test.ts` 19 pass, `localExecution.test.ts` 8 pass, `confirmationClient.test.ts` 7 pass.
- CI completo, run `48133347384`, sobre `5c27553d2438afd7aa4fb9187e26c3386da4bc8d` (ref `qa/multiplayer-prazo-direto-20261208`):
  - o job `ci-estudio` (`147718159897`) passou sem nenhum `(fail)`;
  - o teste que caía passou ("carregar a janela…", 453 ms), assim como o novo teste do transporte lento (556 ms), os dois de injeção de falhas com a opção e o da regra padrão.
- No mesmo run, o `studio-e2e-webkit` (macOS) foi cancelado no limite de 20 min do job, durante o passo "E2E da gravação de saída no WebKit". Os e2e abrem a sala supervisionada, sem `createWorker`, e não passam pelo caminho mudado.
