# Os `lock timeout` do Multiplayer na staging (30/12/2026)

Continua o item 3 do [recibo das falhas de 30/12](FALHAS-STAGING-20261230.md) (`/fim` 503). Só
leitura no Railway (logs do `multiplayer`, do `api-gateway` e do `Postgres`, e métricas pelo
RailQL): nenhum deploy, nenhuma variável, nenhuma mudança no banco.

## Resumo

| Pergunta | Resposta |
| --- | --- |
| Quem pega a trava | `withRoomTransaction` (`transaction.ts`): toda transação de sala toma `pg_advisory_xact_lock` do AUTOR e de cada ANFITRIÃO do escopo, com `lock_timeout` 1,5 s e `statement_timeout` 5 s. Usam: `RoomRuntimeStore.inRoom` (posse a cada 3 s, diário a cada tick com efeito, checkpoint a cada 5 s, lugares, sem anfitrião, direitos, fechamento), `RoomService` (criar, lugar, `close`), convites, Família, Admin, escola e exclusão |
| Quem esperava | sempre o `pg_advisory_xact_lock` (os 104 `lock timeout` do Postgres em 30/12, todos nesse comando); nenhum `statement timeout`, `deadlock` nem `idle-in-transaction` no log do Postgres |
| Quem segurava | uma transação de sala da MESMA sala (o diário, a posse, os lugares), na réplica dona. Nenhum pedido HTTP do Multiplayer durante a partida (borda) e a outra réplica parada (CPU 0,01 núcleo) |
| Por que segurava mais de 1,5 s | a escrita dela demorou no Postgres compartilhado: no mesmo período, escritas do `members` levaram de 0,8 a 4,7 s (119 `usage/heartbeat` acima de 800 ms, dentro e fora das salas) e o checkpointer do Postgres registrou `fsync` de 1 a 2 s num arquivo (05:22, 05:52, 07:11). Detalhe abaixo |
| Defeito de código | a trava única do autor/anfitrião em toda escrita da sala transforma a escrita lenta em erro de quem espera (posse, diário, checkpoint e `close`); e o 55P03 não dizia quem segurava. Não há transação que segure a trava fazendo I/O fora do banco nem transação aninhada no mesmo processo (lido abaixo) |
| Conserto nesta branch | `errorLogFields` (SQLSTATE e frase do Postgres em todo registro de erro) e `room.lock_holder` (no 55P03, quem segurava: estado, `wait_event`, idade da transação e comando sem valores). Teste no Postgres real do CI |
| Não feito (decisão dela) | aumentar o `lock_timeout`, repetir o `close`, mudar o desenho das travas ou o armazenamento do Postgres. Ver "O que fica para decidir" |

## 1. O código: quem pega a trava e por quanto tempo

- `packages/multiplayer/src/infrastructure/persistence/drizzle/transaction.ts` (`withRoomTransaction`):
  `set local lock_timeout='1500ms'`, `set local statement_timeout='5000ms'`, a trava do autor
  (`mp.author:<público>:<perfil>`), a de cada anfitrião (`mp.host:<perfil>`), os três slots do
  autor `for update` e só então o trabalho. Quem espera desiste em 1,5 s; quem segura pode levar
  até 5 s POR COMANDO.
- `application/rooms/room-runtime.store.ts` (`inRoom`, ~180): cada escrita da sala viva é uma
  transação dessas, com 11 a 13 idas e voltas ao banco (`begin`, dois `set local`, duas travas,
  slots, sala `for update`, escrita, `commit`). Chamadores na sala
  (`infrastructure/colyseus/authoritative-room.ts`): `#renew` a cada 3 s (`processLeaseRenewMs`),
  `#confirm`/`#flushJournal` (o diário em grupo da MP-58: uma gravação atrás da outra enquanto
  houver tick com efeito), `#periodicCheckpoint` a cada 5 s (`recordCheckpoint`, depois do envio ao
  R2, que fica FORA da transação: `checkpoint.service.ts` ~417), `#sweepSeats`, `#persist`,
  `#storeHostless`, `#handOver` (`transferHost`).
- `application/rooms/room.service.ts:676` (`close`): a mesma trava do autor e do anfitrião.
- Conferido e descartado:
  - **I/O fora do banco dentro da trava:** nas transações da sala viva, nenhum (só `context.db`). O
    único caminho com rede dentro da trava é `reserveSeat` (`room.service.ts:533`,
    `policy.authorizeSeat` → `members` para quem entrou por pedido aprovado). Na staging, a borda
    não registrou nenhum pedido `multiplayer-*` durante as partidas com falha (ex.: sala
    `49634d3f`, 06:34:01 a 06:44:02), então não é ele;
  - **transação aninhada ou concorrente no mesmo processo esperando a si mesma:** nenhuma chamada
    a `deps.db` dentro dos trabalhos das transações de sala; o `pg_advisory_xact_lock` é reentrante
    na sessão; e o pool do postgres.js (10) só recebe um `begin` quando há conexão livre ou
    ocupada com comando avulso, nunca uma reservada;
  - **outra réplica ou varredura:** todos os registros de falha são da réplica `7ecda592` (dona das
    salas); a `423f1c38` ficou em 0,01 a 0,02 núcleo e sem nenhum registro de sala. A varredura de
    salas abandonadas só toca sala com posse vencida;
  - **outra trava presa:** o Postgres registraria 55P03 no comando que esperasse uma linha ou uma
    tabela por mais de 1,5 s (todas as transações de sala usam o mesmo `lock_timeout`); só há
    55P03 no `pg_advisory_xact_lock`. Um `deadlock` seria detectado em 1 s (`deadlock_timeout`)
    e registrado: nenhum;
  - **CPU:** a réplica dona tem limite de 24 núcleos e usou 0,3 a 0,8 (com os processos do kernel).

## 2. Os dados de 30/12 (Railway, só leitura)

- **Postgres:** 104 `canceling statement due to lock timeout`, todos em
  `select pg_advisory_xact_lock(hashtextextended($1,0))`. 30 dos 84 entre 03:00 e 08:00 caem
  dentro da espera de 1,5 s de uma escrita lenta do `members` vista pela borda (abaixo): 36%, contra
  3% do tempo dessas cinco horas coberto por escritas lentas (a amostra do `members` é esparsa: uma
  escrita a cada ~7 s por criança).
- **Multiplayer:** as falhas só aparecem em salas com partida (o kernel rodando), em média a cada
  75 a 90 s (`f587663d`: 03:43:42, 03:45:02, 03:46:33, 03:47:56, 03:50:38, 03:51:59; `49634d3f`:
  06:37:34, 06:38:58, 06:40:13, 06:41:34, 06:42:56). Sala só no saguão não falha, com UMA exceção:
  o `close` do run `-j` (07:44:29), com a sala vazia, em que a única escrita era a posse a cada 3 s.
- **Escritas lentas no mesmo Postgres:** a borda registrou 212 POST acima de 800 ms entre 03:00 e
  08:00 (119 `members-usage-heartbeat`, a escrita a cada ~7 s de cada criança do aceite, normalmente
  30 a 90 ms; também `learner-reserve`, `retirement-claim`, `auth-login`). Coincidências com o
  55P03 (a escrita lenta começa antes e termina depois do início da espera):
  `03:47:54 + 4,7 s` (renovação 03:47:56 e 03:47:59), `05:31:49 + 1,9 s` (diário 05:31:50 e
  05:31:51), `06:41:32 + 2,0 s` (posse 06:41:34), `06:42:54 + 1,2 s` (diário 06:42:56),
  `07:51:19 + 3,0 s` (07:51:20 e 07:51:21), entre outras. As escritas lentas acontecem dentro
  (74) e fora (45) das salas, na proporção do tempo: não são causadas pelo Multiplayer.
- **Checkpointer do Postgres** (`checkpoint complete`, `sync=`/`longest=`): 05:22:10 (2,1 s,
  maior arquivo 1,0 s) com os 55P03 de 05:22:06 a 05:22:15; 05:52:17 (2,7 s, 1,0 s) com o de
  05:52:16; 07:11:51 (2,0 s, 1,2 s) com os de 07:11:48 e 07:11:51. O volume do banco passa de 1 s
  num `fsync` de vez em quando.

**Conclusão.** A transação que segurava a trava era uma escrita da própria sala (diário, posse,
lugares) parada mais de 1,5 s dentro do Postgres, nos momentos em que o banco compartilhado demorava
nas escritas (as do `members` também). Como TODA escrita da sala e o `close` disputam a mesma trava
do autor e do anfitrião, quem chegava atrás desistia em 1,5 s: a posse e o diário repetem sozinhos;
o `close` virou 503. **O que ainda não está provado** é em que exatamente a sessão que segurava
esperava (o `wait_event`: `IO`/`WalSync` no `commit`, por exemplo): o Postgres da staging não registra
esperas (`log_lock_waits` desligado) e o serviço não registrava nada além do nome do erro. É o que
o conserto abaixo passa a registrar no próximo 55P03.

## 3. O conserto

- `packages/multiplayer/src/infrastructure/observability/error-fields.ts` (novo):
  `errorLogFields(error)` devolve `name` e, quando há erro do Postgres na cadeia de `cause` (o
  Drizzle embrulha), `sqlstate`, `dbMessage` (trechos entre aspas trocados por `"…"`, até 160
  caracteres), `dbConstraint` e `dbTable`. `detail`, `where` e parâmetros nunca saem. O campo não se
  chama `code` porque a redação do MP-55 apaga todo campo terminado em `code`.
- Os 44 registros de erro do serviço que levavam só `name` (`composition-root.ts`,
  `authoritative-room.ts`, drenagem, exclusão, retenção do diário, retomada, retirada, revogação)
  passam a usar `...errorLogFields(error)`. `room.lease_renew_failed`, `room.journal_failed`,
  `room.checkpoint_failed` e `http.unexpected_error` saem com `sqlstate="55P03"`.
- `transaction.ts`: `withRoomTransaction` passa pela `roomTransaction`, que, no 55P03, lê em
  `pg_locks` + `pg_stat_activity` quem segura as travas do autor e dos anfitriões do escopo
  (a chave `bigint` aparece partida em `classid`/`objid`, `objsubid = 1`) e avisa quem assina
  `watchRoomLockTimeouts`. O erro sobe como veio (nada é repetido nem engolido); o diagnóstico
  roda depois, sem atrasar a resposta.
- `composition-root.ts`: um `room.lock_holder` por sessão que segurava: `lock` (`author`/`host`),
  `holderState`, `holderWaitType`, `holderWait`, `holderTransactionMs`, `holderStateMs`,
  `holderStatement` (o comando com `$1`, 120 caracteres, sem valores). Leitura falhou:
  `room.lock_holders_unavailable`.
- `packages/multiplayer/CLAUDE.md`: a regra das travas e dos prazos, com este recibo.
- Core: não mudou. Migration: nenhuma. Variável: nenhuma.

## 4. As provas

| Teste | O que prova | Antes do conserto | Depois |
| --- | --- | --- | --- |
| `tests/unit/error-log-fields.test.ts` | o 55P03 embrulhado sai com `sqlstate`/`dbMessage`; valores entre aspas e o `detail` não saem; erro de rede não vira SQLSTATE; a redação deixa os campos passarem | ver abaixo | ver abaixo |
| `tests/db/room-lock-timeout.test.ts` (Postgres real, `ci-banco`) | uma transação que segura a trava do autor e não termina (`pg_sleep(3)`) faz o `close` desistir com 55P03 entre 1,4 e 2,9 s (o 503 da staging); o diagnóstico mostra a sessão que segurava: `active`, `Timeout`/`PgSleep`, o comando e mais de 1,4 s de transação; solta a trava, o mesmo `close` passa | ver abaixo | ver abaixo |

- **Antes do conserto**: reprovou: `qa/multiplayer-lock-timeout-a` (`515240af91`, só os testes sobre a origin/staging), run [52800266196](https://github.com/informach/sistema-zero/actions/runs/52800266196), job `typecheck-3`: `TS2307 Cannot find module .../error-fields` e `TS2305 has no exported member 'watchRoomLockTimeouts'` (as funções não existiam). O run foi cancelado depois do vermelho, para liberar as máquinas.
- **Depois do conserto**: `qa/multiplayer-lock-timeout-b` (`50174a66b9`, conserto + origin/staging
  juntada), run [52800460956](https://github.com/informach/sistema-zero/actions/runs/52800460956),
  job `ci-multiplayer` (Postgres real pelo `scripts/multiplayer/test-foundation.ts`):
  `(pass) o close que desiste da trava do autor (55P03) registra quem a segurava e no que esperava
  [3049.00ms]` e os três testes de `error-log-fields.test.ts` passaram. Isso também confere no
  Postgres real a leitura da chave `bigint` em `pg_locks` (`classid`/`objid`).
- **CI completo do commit deste recibo**: ref `qa/multiplayer-lock-timeout-c`; o número do run
  fica no relatório da entrega (um commit não sabe o próprio run).

## 5. O que fica para decidir (não feito por regra desta tarefa)

1. **O volume/plano do Postgres compartilhado da staging** (escritas de 1 a 5 s; o mesmo vale
   para a produção se usar o mesmo tipo de volume). Ligar `log_lock_waits` e
   `log_min_duration_statement` (por exemplo 1000 ms) no banco de staging mostraria o comando lento
   do lado do banco; é configuração dela.
2. **O desenho das travas**, se o próximo `room.lock_holder` confirmar a escrita parada no banco:
   hoje quem segura pode levar 5 s por comando e quem espera desiste em 1,5 s, e o diário a cada
   tick disputa a mesma trava do `close` e da criação. Caminhos possíveis (cada um muda o que a
   sala garante e precisa de prova própria): (a) as escritas da sala que não mexem em slot nem em
   vaga de anfitrião (diário, checkpoint, posse, lugares) travarem só a linha da sala, sem as travas
   do autor e do anfitrião (tira a disputa ENTRE salas do mesmo autor; dentro da mesma sala o
   `close` ainda espera a escrita parada); (b) prazos coerentes (quem espera, ao menos o que quem
   segura pode levar); (c) o `close` pedido pela tela ir ao processo dono, que fecha depois das
   próprias escritas. Nenhum dos três foi feito aqui.
3. **A produção** recebe só registros (deploy do `multiplayer`). O 503 ao encerrar pode acontecer
   lá do mesmo jeito enquanto o banco tiver escritas de mais de 1,5 s.
