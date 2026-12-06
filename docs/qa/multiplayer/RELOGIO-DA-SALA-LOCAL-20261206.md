# O relógio da sala local do Multiplayer (06/12/2026)

## O problema

O CI derrubava de vez em quando a sala de teste do navegador com `RUNTIME_BUDGET_EXCEEDED` no ensaio dos cem recomeços:

| Navegador | Recomeço |
| --- | --- |
| Firefox | 61 |
| Firefox | 74 (run `47664514443`) |
| WebKit | 19 |

A nova tentativa automática passava. O supervisor da sala local aplicava `kernelDeadlineMs` (100 ms, de `core/src/multiplayer/limits.ts`) a **toda** chamada do kernel, de duas formas:

- pela duração que o calculador mede em volta da chamada;
- por um temporizador de **relógio de parede** no Worker do supervisor.

## A medição (run `47671086691`, só QA)

Os cem recomeços rodaram duas vezes por navegador, sem nova tentativa automática, cada um sozinho num runner. A instrumentação registrou, para cada chamada do kernel, o trabalho medido no calculador e o tempo de parede entre o início e o fim vistos pelo supervisor.

| Navegador | Chamadas | Maior trabalho | Maior parede | Falhas |
| --- | --- | --- | --- | --- |
| Chromium (Ubuntu) | ~18 mil | 27,5 ms | 27,7 ms | 0 de 2 |
| Firefox (Ubuntu) | ~20 mil | 4,6 ms | 10,6 ms | 0 de 2 |
| WebKit (macOS) | ~20 mil | 103 ms | 1 234 ms | 1 de 2 |

Os dois casos que importam saíram do WebKit:

- **Pausa do navegador.** A chamada 9 060 fez **2 ms** de trabalho e levou **1 234 ms** de parede: a thread ficou parada. O temporizador de 100 ms derruba salas corretas quando a máquina engasga. Foi o que aconteceu no Firefox do CI completo (tick 26).
- **Arranque.** As chamadas mais caras são sempre as primeiras de cada partida: de 35 a 55 ms normalmente, e **103 ms** uma vez, no tick 0. Essa chamada derrubou a sala. Nenhum passo de jogo passou de 35 ms.

O kernel tem um orçamento determinístico próprio (`MAX_RULE_OPS_PER_TICK`, `native/src/budget.rs`), igual em qualquer máquina, para regra que roda sem fim.

## A decisão (dona, 06/12/2026)

A mudança vale só para a sala local do navegador. O limite do Core e os 100 ms do servidor online não mudam.

- **Passo de jogo** (qualquer operação fora da lista do arranque, inclusive um nome desconhecido): a sala acaba se o **trabalho medido** passar de `kernelDeadlineMs`.
- **Arranque** (`sz_abi_check`, `sz_init`, `sz_prediction_init`, `sz_restore`, `sz_dispose`): o prazo é o da preparação da sala (`ROOM_SETUP_DEADLINE_MS`).
- **Relógio de parede:** só pega uma chamada que nunca volta. O prazo é o de controle da sala local (2 s), ou o da preparação no arranque.
- O calculador passa o nome da operação ao supervisor. Um nome fora do formato fecha a sala (`SERVICE_UNAVAILABLE`).

Provas:

- `roomSupervisor.test.ts` (18 pass):
  - uma pausa de parede não derruba;
  - 101 ms de trabalho num passo derruba;
  - o arranque tem o prazo da preparação;
  - um nome desconhecido conta como passo de jogo;
  - um nome malformado fecha a sala.
- A prova do calculador que trava, no e2e, para pelo relógio de 2 s com a página ainda usável.
- A validação no navegador está na seção seguinte.

## Validação

Run `47673819023` (só QA), sobre `e0a1fadc9d`. Sem nova tentativa automática, duas vezes por navegador: os cem recomeços (50 no WebKit) e a prova do calculador que trava. Cada chamada lenta teve a operação registrada.

| Navegador | Resultado | Passo de jogo mais caro | Arranque mais caro | Parede > 100 ms |
| --- | --- | --- | --- | --- |
| Chromium | 4 de 4 | 9,6 ms | 21,7 ms | 0 |
| Firefox | 4 de 4 | 12,4 ms | 6,7 ms | 0 |
| WebKit | 4 de 4 | 21 ms | 47 ms (`sz_init`) | 0 |

- As únicas chamadas acima de 25 ms foram `sz_init`, de 30 a 48 ms, no WebKit. Isso confirma que o custo que chegava perto dos 100 ms era do arranque.
- O calculador que trava foi parado pelo relógio de 2 s nos três navegadores, e a sala seguinte abriu normalmente.
