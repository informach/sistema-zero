# A sala online do Turtle que acabou no WebKit (31/12/2026)

O job `multiplayer-online-browser` do CI da staging (run 52898618997, `d36bf9b0fe`, job
163790449268), que segura a produção (`productionMultiplayerProofs`), reprovou no passo "Sala online
do Turtle com duas pessoas e o Python de verdade", no WebKit:

```
✘ [webkit] › e2e-runtime/python-turtle-online.spec.ts:350:1 › o executor da rodada antiga do Turtle não muda a partida nova no servidor (24.7s)
Expected: "playing"   Received: "failed"
Tela: A sala foi encerrada.
```

Tudo pesado rodou no GitHub (refs `qa/multiplayer-turtle-webkit-*`, já apagadas). Nenhum deploy.

## Resumo

| Pergunta | Resposta |
| --- | --- |
| O que a tela mostrou | Quem ficou na sala (`gf`) saiu com "A sala foi encerrada." logo depois de quem abriu (`ge`) sair com `protocol`, no ponto em que o teste espera que ela continue jogando |
| De quem é o erro | Do serviço de salas (`packages/multiplayer`), não do navegador, da ponte nem do kernel. O WebKit só deu o azar: a corrida é do servidor e vale nos três navegadores |
| Causa | A escrita do processo dono da sala lia o anfitrião SEM trava, esperava as travas que a troca de anfitrião (`transferHost`) segurava e depois travava a sala no escopo do anfitrião VELHO. A sala saía do escopo (`lockRoom` volta `null`), a posse renovada (`renew`, a cada 3 s) voltava "não é mais sua" e a sala acabava com `lease-lost` |
| As linhas `o BFF falhou error: Unable to connect` | Não têm relação: saem da queda da borda de 15 s do primeiro caso do arquivo (`/ensaio/borda/cair`) e aparecem igual nos runs verdes (360 no job 163874927548 do run verde 52929628714) |
| Taxa antes | 1 em 102 execuções do caso no WebKit (run 52957719454); no CI, 1 em ~14 runs do `ci.yml` |
| Conserto | `withCurrentRoomScope` (`transaction.ts`) relê o escopo e repete a transação com o anfitrião novo; vale para o `RoomRuntimeStore` (posse, diário, lugares), a reserva de lugar e os convites |
| Teste que reprovava antes | Três testes no Postgres real (`tests/db/invitations.test.ts`, "durante a troca de anfitrião"): 15 de 15 reprovados sem o conserto (run 52961064433), 15 de 15 aprovados com ele (run 52961413745) |
| Taxa depois | 0 em 120 execuções do caso no WebKit (run 52961413733), nenhuma sala acabou com `lease-lost` |

## 1. O que o registro do CI mostrou

- O trace do WebKit (artefato `multiplayer-online-browser` do run 52898618997) tem a janela de quem
  ficou (`gf`): às 05:38:14.366 ela passa a ler os pedidos e "Na sala" como anfitriã (a resposta de
  `/participantes` diz `"host":true` para ela, sozinha na sala); às 05:38:14.636 a volta à sala
  (`POST /api/multiplayer/salas/<sala>/entrada`, geração 1) recebe **409
  `{"error":{"code":"STALE_GENERATION"}}`**; a tela da rodada sai e a sala fica `failed` com
  "A sala foi encerrada.".
- A volta só existe se o socket fechou com um código que não é fim (`terminalClose` em
  `multiplayer-client/src/host.ts`): a sala não mandou `ended`. A recusa `STALE_GENERATION` da
  volta é a de sala que não está mais aberta.
- O serviço não imprimia os eventos da sala no ensaio (`online-stack.ts` só mostra três eventos),
  então a causa precisou de reprodução com o registro inteiro.

## 2. Reprodução no GitHub

Workflow temporário na ref `qa/multiplayer-turtle-webkit-a` (`305d444f54`): só o WebKit, o kernel e
o Pyodide do run verde 52929628714 (mesmo kernel e mesmo Python da staging), o serviço imprimindo
todos os eventos com hora (`MP_ONLINE_STACK_LOG_ALL=1`), a borda com o registro de acesso, e as
páginas registrando o código de fechamento do socket, a recusa da volta e o fim da sessão
(`console.warn('[mp-diag] …')`, só nessa ref). Run 52957719454:

| Parte | O que rodou | Execuções do caso | Falhas |
| --- | --- | --- | --- |
| `spec-1` | o arquivo inteiro, 16 vezes | 16 | 0 |
| `spec-2` | o arquivo inteiro, 16 vezes | 16 | **1** (`repeat3`) |
| `executor-1` | só o caso, 35 vezes | 35 | 0 |
| `executor-2` | só o caso, 35 vezes | 35 | 0 |

A falha reproduzida, com o registro (sala `99df273c`):

```
11:47:04.934 [ge] teardown failed {"code":"screen-closed","detail":"protocol"}   (o teste forja o pacote velho)
11:47:04.943 [ge] onLeave 4000 → sessão fechou left                             (saída consentida)
11:47:05.007 serviço: room.host_transferred                                     (a vez passa a gf)
11:47:05.052 serviço: room.ended {"reason":"lease-lost"}                        (45 ms depois)
11:47:05.059 [gf] onLeave 4106 (fenced)                                         (posse perdida: tenta voltar)
11:47:05.406 [gf] volta recusada STALE_GENERATION → sessão fechou ended
11:47:05.407 [gf] teardown failed {"code":"ended"}                              ("A sala foi encerrada.")
```

## 3. A causa no código

- `RoomRuntimeStore.inRoom` (`application/rooms/room-runtime.store.ts`) lia o escopo da sala
  (`scope`: público, autor, anfitrião) sem trava e abria `withRoomTransaction` com as travas do
  autor e DESSE anfitrião. Dentro, `RoomTransaction.lockRoom` (`transaction.ts`) só acha a sala com
  `host_profile_id` no escopo; fora dele, volta `null`, e o `inRoom` recusava `INVITE_INVALID`.
- `transferHost` segura as travas do autor, do anfitrião que sai e de quem recebe a vez enquanto
  troca o `host_profile_id`. O `#renew` da sala (`authoritative-room.ts`, a cada 3 s) que começa
  nesse intervalo lê o anfitrião velho, espera a trava do autor e, quando a troca termina, procura
  a sala no escopo velho: `null`.
- `renew` traduz qualquer `RoomRefusal` em `false`; o `#renew` trata `false` como posse perdida e
  chama `#end('lease-lost', fenced, false)`: a sala para, tira todos com `fenced` e não volta. A
  volta de quem ficou encontra a sala sem dono e recebe `STALE_GENERATION`.
- A janela é o tempo da transação da troca (dezenas de milissegundos) num ciclo de 3 s: por isso
  1 em ~100. O caso do executor antigo é o único do arquivo em que o anfitrião sai no meio da
  partida, com quem ficou ainda nela.
- O mesmo buraco estava na reserva de lugar (`RoomService.reserveSeat`: quem volta durante a troca
  era recusado com `INVITE_INVALID`) e nos convites (`InvitationService.inRoom`: o pedido de entrada,
  a decisão e a expulsão durante a troca). O Admin, a escola, o responsável e a exclusão já
  liam o escopo de novo (o `inRoom` de cada um, desde a MP-48 e a MP-55).

## 4. O conserto

- `withCurrentRoomScope` (`infrastructure/persistence/drizzle/transaction.ts`): lê o escopo, abre a
  transação e, se a sala saiu do escopo sem sumir, lê o escopo de novo e repete com o anfitrião de
  agora (até três vezes). Devolve `locked`, `missing` (a sala não existe) ou `moving` (a vez passou
  adiante em todas as tentativas).
- `RoomRuntimeStore.inRoom`: `missing` segue `INVITE_INVALID`; `moving` vira `SERVICE_UNAVAILABLE`,
  e a posse trata essa recusa como falha passageira de renovação (o `#renew` continua com a posse
  enquanto o prazo dela vale), nunca como posse perdida.
- `RoomService.reserveSeat`: `moving` vira `SERVICE_UNAVAILABLE` (o host do navegador tenta de novo).
- `InvitationService.inRoom`: `moving` vira `STALE_GENERATION`, como nos outros serviços.
- Nada mudou no Core, no kernel, no cliente nem no teste do Turtle.

## 5. Os testes que reprovavam antes

`packages/multiplayer/tests/db/invitations.test.ts` (Postgres real; rodam no CI pelo
`scripts/multiplayer/test-foundation.ts`). A troca é a de verdade (`transferHost`) e para no meio de
propósito: o teste segura a trava de quem recebe a vez, a troca pega a do autor e espera; a operação
começa nesse intervalo (lê o anfitrião velho e espera a trava do autor, conferido em `pg_locks`) e
o teste solta a troca.

| Teste | Sem o conserto (run 52961064433, `81f2146917`) | Com o conserto (run 52961413745, `47992efa88`) |
| --- | --- | --- |
| a posse que a sala renova durante a troca de anfitrião continua com a sala | 5 de 5 reprovados (`renew` voltou `false`) | 5 de 5 aprovados |
| quem já joga volta durante a troca de anfitrião e conserva o lugar | 5 de 5 reprovados (`INVITE_INVALID`) | 5 de 5 aprovados |
| o pedido de entrada feito durante a troca de anfitrião chega à sala | 5 de 5 reprovados (`INVITE_INVALID`) | 5 de 5 aprovados |
| o arquivo inteiro (23 testes) | 20 aprovados, os 3 novos reprovados | 23 aprovados |

## 6. Depois do conserto

A mesma repetição no WebKit, com o conserto (ref `qa/multiplayer-turtle-webkit-c`, `47992efa88`:
a branch com a staging juntada, mais o workflow temporário e o registro do ensaio; sem os
`[mp-diag]` do cliente), run 52961413733:

| | Antes (run 52957719454) | Depois (run 52961413733) |
| --- | --- | --- |
| Execuções do caso do executor antigo | 102 | 120 (2 × 20 no arquivo inteiro, 2 × 40 só o caso) |
| Falhas do caso | **1** (`lease-lost`) | **0** |
| Execuções do primeiro caso (queda da borda) | 32, 0 falhas | 40, 0 falhas |
| Trocas de anfitrião registradas (`room.host_transferred`) | 102 | 120 |
| Fim das salas (`room.ended`) | 133 `host-closed`, **1 `lease-lost`** | 160 `host-closed`, 0 `lease-lost` |

A taxa de antes é baixa (1 em ~100): a repetição sozinha não prova a ausência. A prova é o teste no
Postgres, que reproduz a corrida toda vez (15 de 15 antes, 0 de 15 depois). A repetição confirma
que nada mais quebrou no caminho do Turtle online com o conserto.

CI completo no SHA final: ver o relatório da entrega.

## 7. O que a produção vai precisar

Só o deploy do serviço `multiplayer` (código; sem migration, sem variável, sem Worker, sem mudança
na borda nem no studio-runtime). Até lá, em produção, uma sala em que quem hospeda sai no meio da
partida pode acabar para quem ficou (1 em ~100 trocas), e quem volta ou pede para entrar no
instante da troca pode ser recusado.

## 8. O que não foi provado

- O caso na staging pública (a troca de anfitrião com duas pessoas de verdade): só no CI e no
  Postgres do teste.
- Duas trocas seguidas no mesmo instante (o caminho `moving`): coberto pela leitura do código, sem
  teste próprio.
