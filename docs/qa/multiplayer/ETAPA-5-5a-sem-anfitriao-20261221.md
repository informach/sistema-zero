# Etapa 5.5a: a sala sem anfitrião fica gravada e a reserva recusa gente nova (MP-25), 21/12/2026

Este lote faz parte da Etapa 5 do Multiplayer (direitos). O desenho está em
[`2026-12-11-multiplayer-etapa5-direitos.md`](../../superpowers/plans/2026-12-11-multiplayer-etapa5-direitos.md),
seção 5.5. Ele fecha a pendência que a revisão da 5.3c parte 2 deixou
([`ETAPA-5-3c2-denuncia-e-vez-20261221.md`](ETAPA-5-3c2-denuncia-e-vez-20261221.md)) e precisa estar
pronto antes de a trava da equipe sair.

- **Onde:** branch `feat/multiplayer-etapa5-5a-sem-anfitriao-20261221` e worktree `D:/sz-mp-servidor-20261207`.
- **Commits:**
  - `8da8b72452`: o lote;
  - `c0d1aba42c`: as correções da revisão.

## O problema

Quando quem hospeda sai de vez e ninguém conectado pode receber a vez, a sala fica sem anfitrião e
fecha em 60 s. Até aqui esse estado vivia só na memória da sala:

- a reserva de lugar era emitida para gente nova, que depois era recusada na conexão;
- uma sala retomada em outro processo esquecia o estado: gente nova entrava e o prazo recomeçava.

## O que funciona

- **Coluna `rooms.hostless_since`** (migration `0013_room_hostless_since`, gerada pelo
  `db:generate` oficial, `when` acima da 0012). `null` quer dizer que a sala tem anfitrião.
- **Quem grava:** só o processo dono, só nesta geração e só em nome de quem hospeda agora
  (`RoomRuntimeStore.markHostless`). Gravação atrasada em nome de quem já não hospeda não muda nada.
  O banco guarda o valor exato que a sala manda (um começo por episódio).
- **A reserva** (`reserveSeat`) recusa gente nova com `INVITE_INVALID`, o mesmo que a pessoa vê quando
  a sala fechou. Quem só reservou e nunca conectou conta como novo. Voltam quem joga, quem caiu e
  quem hospedava (que pode receber a vez de volta).
- **Apagar:** a troca de anfitrião apaga o estado na mesma transação; a volta de quem hospedava
  também apaga.
- **Falha do banco:** a gravação fica pendente e a limpeza tenta de novo a cada segundo. Se o estado
  mudar enquanto grava, a sala grava o novo em seguida.
- **Drenagem:** antes de soltar a posse, a sala espera a fila de gravações e grava o estado pendente.
- **Retomada:** a sala retomada lê o começo gravado e continua o mesmo prazo de 60 s, com quem
  hospedava como "saindo", e segue recusando gente nova até alguém hospedar de novo.

O Core não mudou. Os textos do contrato são os de `INVITE_INVALID`.

## Revisão independente

| Achado | Severidade | Correção |
| --- | --- | --- |
| Quem só reservou (nunca conectou) recebia a reserva renovada e era recusado no socket | média | a reserva recusa também `reserved` sem lugar no jogo |
| O "apagar" podia esperar até 1 s atrás de outra gravação, e um episódio novo herdava o começo do anterior | baixa | a gravação lê o estado na hora, grava de novo se mudou; o banco grava o valor exato |
| A drenagem não levava o estado pendente | baixa | espera a fila e grava antes de soltar a posse |
| Faltava teste do caminho da retomada | baixa | teste com dois processos em `process-recovery.test.ts` |
| A sala retomada conta o tempo da queda no prazo | desenho | mantido: o plano pede "continua o prazo"; ninguém novo entra nesse tempo e quem hospedava volta pela borda assim que a sala reabre |

## Testes

- `tests/db/invitations.test.ts`, "sem anfitrião (5.5)": quem grava (anfitrião, geração, processo),
  valor exato, recusa de gente nova e de quem só reservou, volta de quem tem lugar e de quem
  hospedava, apagar, troca que apaga na mesma transação, gravação atrasada sem efeito, retomada que
  herda o começo.
- `tests/integration/room-review.test.ts`, "5.5: sem anfitrião…": sala de verdade; a primeira
  gravação falha e a nova tentativa grava; a reserva responde `404 INVITE_INVALID`; quem hospedava
  volta, o banco apaga e gente nova entra.
- `tests/integration/process-recovery.test.ts`, "5.5: a sala sem anfitrião retomada…": dois
  processos no mesmo banco; o processo novo herda o começo, recusa gente nova e apaga na volta de
  quem hospedava.
- Aqui: Biome nos arquivos, `tsc` do pacote e dos testes limpos (fora os erros do Molda que vêm da
  resolução do Core nesta worktree), `members-hosting-policy` 19/19.

## CI

- CI completo `50875707639` verde sobre `46371b5a07` (ref `qa/multiplayer-etapa5-5a3-20261221`).
- Integrado na origin/staging em `9bdb51b3ac` (21/12).
