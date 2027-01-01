# A sala que caiu às 14:00 e não voltou (MP-24, 31/12/2026)

No [aceite da sala pela tela](SALA-PELA-TELA-20261231.md) (divergência 1), a sala do Jogo 3D
Avançado caiu às 14:00:33 UTC, as duas pessoas pediram a vaga de novo e receberam
**409 `STALE_GENERATION`**, e a sala acabou. A sala do Pygame Zero, às 14:17, caiu e voltou sozinha.
A suspeita era a troca do serviço `multiplayer` da staging (implantações `d763882f` e `97a801a9`).
Este recibo diz o que aconteceu, por que a MP-24 não cobria o caso e o conserto.

- **Onde:** worktree esparsa `D:/sz-sala-redeploy-20261231-b` (só `packages/multiplayer` e os
  documentos do Multiplayer), branch `fix/multiplayer-sala-redeploy-20261231`, a partir da
  origin/staging `5c43131506`, com a origin/staging `1bd100a22c` (já com o MP-44) juntada por merge. A pasta `D:/sz-sala-redeploy-20261231` ficou de um checkout inteiro
  interrompido (lento demais neste computador) e não é worktree registrada.
- **Fontes, só leitura:** `railway logs --deployment <id>` do serviço `multiplayer` da staging nas
  implantações `c21b9a3c` (commit `381db6a814`), `d763882f` (`a4de93d731`), `97a801a9`
  (`d2b9893a1c`) e `6f0bba8f` (`162e0d65e5`); o `registro.jsonl` do artefato do run
  [52975219143](https://github.com/informach/sistema-zero/actions/runs/52975219143) (aceite `js-d`).
  Nenhum segredo foi lido; nenhuma variável, ambiente ou implantação foi mexida.

## A linha do tempo (UTC)

| Hora | Quem | O que |
| --- | --- | --- |
| 13:58:38 | serviço antigo (`381db6a814`) | `room.opened` da sala `ffa05480…` (3D Avançado), geração 1 |
| 13:59:04 a 14:00:30 | serviço antigo | `room.journal_failed` e `room.lease_renew_failed` com `sqlstate=55P03` (lock timeout); quem segurava a trava estava no `commit`, esperando `WalSync`/`WALWrite` (o banco demorando a gravar) |
| 14:00:27 e 14:00:30 | serviço antigo | duas renovações da posse seguidas recusadas (55P03) |
| **14:00:33.152** | serviço antigo | **`room.ended reason="lease-expired"`**: a posse venceu no relógio do processo e a sala se cercou (fecha os sockets com "posse perdida", não mexe no banco) |
| 14:00:33.29 e .34 | as duas telas | os sockets fecharam (o cliente trata "posse perdida" como volta, não como fim) |
| 14:00:33.720 | serviço novo (`a4de93d731`) | `app.started` da primeira réplica nova (por coincidência, 0,6 s depois) |
| **14:00:34.53 e .59** | as duas telas | `POST /api/multiplayer/salas/<id>/entrada` → **409 `STALE_GENERATION`**; o cliente encerra a sessão (`multiplayer-client/src/host.ts`: só `SERVICE_UNAVAILABLE` e parentes são tentados de novo) |
| 14:00:34.80 | convidada | `/como-acabou` 200 |
| 14:00:44.835 | serviço novo | `room.recovered` da mesma sala na **geração 2** (`seq=2829`) |
| 14:01:23 | equipe | "Encerrar a sala" com a geração 1 → 409 (a sala já estava na geração 2) |
| 14:01:28 | serviço antigo | SIGTERM; `node.drained` nas duas réplicas antigas com `transferred=0 released=0 closed=0` (nada mais a passar) |
| **14:02:45** | serviço novo | `room.ended reason="empty"`: a sala voltou, mas ninguém voltou para ela |

O mesmo desenho aparece antes, sem relação com o aceite: a sala `5eca45e5…` teve `lease-expired` às
12:07:41, voltou na geração 2 às 12:07:44 e fechou `empty` às 12:09:50 (não achei de que run ela
era, então fica só como sinal).

## A causa

**A troca do serviço não derrubou a sala.** A sala caiu às 14:00:33 porque a posse dela não
renovou no processo antigo, que continuava de pé; a réplica nova subiu 0,6 s depois e só recebeu o
SIGTERM do antigo às 14:01:28. O que fez a sala **não voltar** foi a resposta à volta:

1. A tela pede o lugar (`seats`) com a geração que conhecia (1): 201, a sala ainda estava na
   geração 1 e `running` no banco.
2. A tela pede a conexão (`connect`). Quem atende é o dono da sala no banco
   (`NodeRoutingService.owner`): o processo antigo, que acabara de se cercar. As outras réplicas
   repassam a ele enquanto a posse vale no banco, ou respondem 503 `room-moving` depois.
3. No processo antigo, a sala não estava mais no Colyseus: `RoomGateway.#ensure` chama
   `RoomRuntimeFactory.create` → `RoomRuntimeStore.open`, que recusava toda sala que não fosse
   `reserved` com **`STALE_GENERATION`** ("sala que já abriu não reabre na mesma geração").
4. O cliente lê `STALE_GENERATION` como fim (é o contrato: a sala acabou, ou outra geração que esta
   pessoa não tem). As duas telas pararam; a sala voltou 11 s depois na geração 2, ficou vazia e
   fechou.

O recurso "sala aberta não reabre" está certo; o código da recusa não estava. Enquanto a sala está
aberta no banco e fora do Colyseus de quem pede, ela está **passando de processo**: a resposta tem
de ser passageira, e a admissão seguinte descobre a geração nova (o lugar com a geração velha
devolve a nova) ou que a sala acabou.

**As duas pontas.** O `open` e o roteamento são iguais no `381db6a814` (o processo que respondeu o
409) e no `a4de93d731`. A mudança de hoje no escopo das transações (`withCurrentRoomScope`) não
entra nessa conta: ela só devolve `SERVICE_UNAVAILABLE` (troca de anfitrião em curso) ou
`INVITE_INVALID` (sala sumida), nunca `STALE_GENERATION`, e o processo novo retomou a sala certo.

**O gatilho (a posse que não renovou).** Foi o banco lento no commit: 40 `room.lease_renew_failed`
nas seis horas do `c21b9a3c` e 6 nos 16 minutos do `d763882f`, sempre 55P03 com quem segurava a
trava no `commit`. A outra frente já mexeu nisso hoje: `d2b9893a1c` (a renovação da staging tolera
o commit lento só na primeira trava) e `162e0d65e5` (o diário e o checkpoint da mesma sala não
disputam a trava com o commit da sala). Depois deles, zero `lease_renew_failed` no `97a801a9`
(14:16 a 15:20) e no `6f0bba8f` (desde 15:20). Mesmo assim, a posse pode vencer por outros motivos
(rede, banco fora, processo travado), e a sala precisa voltar sozinha quando isso acontece: é o
conserto abaixo.

**Às 14:17 deu certo** porque foi o caminho da drenagem: o SIGTERM no `d763882f` passou a sala
(`node.drained transferred=1`), o nó que sai já não aceita pedidos (`accepting()` falso: 503), e a
volta esperou a geração nova.

## Por que a MP-24 não cobriu

A [prova real de 27/12](MP-24-PROVA-REAL-20261227.md) e o `multi-node.test.ts` cobrem a drenagem
(o nó que sai responde 503 a tudo) e o processo morto (ninguém responde por ele, as outras réplicas
dão 503 `room-moving`). O caso de 31/12 é o terceiro: **o dono continua vivo e aceitando, mas perdeu
a posse**. Ele atende a volta e respondia com o fim. Nenhum teste deixava o processo de pé depois
de cercar a sala.

## O conserto

- `RoomRuntimeStore.open` (`application/rooms/room-runtime.store.ts`): sala `lobby`, `running` ou
  `recovering` responde **`SERVICE_UNAVAILABLE`** (`PASSING_TO_ANOTHER_PROCESS`). Fechada,
  `draining`, só reservada com a reserva vencida ou de outro processo seguem `STALE_GENERATION`. A
  sala continua sem reabrir na mesma geração: só a retomada a reabre, com geração nova.
- `AuthoritativeRoom` (`infrastructure/colyseus/authoritative-room.ts`): o socket que chega na sala
  que está saindo sem acabar (cercada pela posse, `#end` com `owned=false`, ou drenando, `transfer`)
  ouve `SERVICE_UNAVAILABLE` (`#passing`). A sala que acaba de verdade segue `STALE_GENERATION`.
  É a mesma janela por outra porta: o bilhete saiu antes da saída e o socket chegou no meio dela.
- O oráculo da MP-56 (`tests/model/room-model.ts`) espelha a regra do `open`, e o teste do modelo
  exige que os cenários alcancem `open:SERVICE_UNAVAILABLE` (rodado aqui: 10.000 interleavings,
  verde).
- Nada mudou no cliente, no BFF, no Core, nos prazos (posse de 10 s, retomada de 60 s, volta do
  cliente de ~57 s) nem no 409 da sala que acabou de verdade.

## As provas

`packages/multiplayer/tests/integration/fenced-owner-readmission.test.ts` (Postgres real, o serviço
de verdade, sockets do SDK):

1. **O dono vivo que perdeu a posse.** A sala joga com duas pessoas e checkpoint; a renovação da
   posse passa a ser recusada (55P03), a sala se cerca, e o processo fica de pé. A volta de cada
   pessoa (lugar com a geração 1 e conexão), com a posse ainda válida no banco e depois vencida:
   lugar 201 e conexão **503 `SERVICE_UNAVAILABLE`** (antes: 409 `STALE_GENERATION`). Outro
   processo retoma (geração 2) e as duas voltam pela geração que conheciam: o lugar devolve a
   geração 2, o mesmo lugar, e a sala fala com elas.
2. **O socket no meio da saída.** Com a soltura da posse da drenagem presa, a pessoa que já tinha
   bilhete abre o socket: a recusa é `SERVICE_UNAVAILABLE` (antes: `STALE_GENERATION`); depois a
   drenagem termina e quem jogava recebe "posse perdida".

`tests/db/room-owner.test.ts`: "sala que já abriu não reabre na mesma geração" passa a exigir
`SERVICE_UNAVAILABLE` sem mudar a linha, e `STALE_GENERATION` depois de fechada.
`tests/db/room-interleavings.test.ts` confere o serviço contra o oráculo com a regra nova.

| Versão | Ref | SHA | Run | Resultado |
| --- | --- | --- | --- | --- |
| só os testes | `qa/multiplayer-sala-redeploy-a` | `7f6054bba0` | [53008585928](https://github.com/informach/sistema-zero/actions/runs/53008585928) (`ci-multiplayer`; o resto cancelado) | 694 passaram, 4 reprovaram: `room-owner` (recebeu `STALE_GENERATION`), `room-interleavings` (fase `open` de sala aberta: o serviço `STALE_GENERATION`, o oráculo `SERVICE_UNAVAILABLE`), a drenagem (`ServerError 4900: STALE_GENERATION`) e o dono vivo, que parou antes, em "partida": o Proxy do teste devolvia os métodos do store soltos do objeto, e o diário (membros privados `#owned`/`#writing`) falhava |
| só os testes, com o store preso ao objeto | `qa/multiplayer-sala-redeploy-a2` | `39f999877e` | [53020347649](https://github.com/informach/sistema-zero/actions/runs/53020347649) (`ci-multiplayer`; o resto cancelado) | os mesmos 4 reprovaram; o dono vivo agora pelo motivo da staging: lugar 201 na geração 1 e **conexão 409 `STALE_GENERATION`** (esperado 503 `SERVICE_UNAVAILABLE`) |
| o conserto, com a staging `598c81006f` | `qa/multiplayer-sala-redeploy-b` | `367e5b0944` | [53026414899](https://github.com/informach/sistema-zero/actions/runs/53026414899) | `ci-multiplayer` verde: 698 passaram e 0 reprovaram na fundação, os quatro de cima incluídos (o oráculo alcançou `open:SERVICE_UNAVAILABLE` 1.452 vezes contra o banco); reprovaram, também na reexecução, `ci-pacotes` (o `child-limits.test.tsx` do Família, consertado na staging em `c97d6b4a3d`, depois da junção) e `community-kids-telas-5` (as oficinas do Construtor a 320 px); a staging seguinte foi juntada e o CI completo rodou de novo |
| com a staging `89af2d94c4` | `qa/multiplayer-sala-redeploy-c` | `33dbc49df4` | [53041200791](https://github.com/informach/sistema-zero/actions/runs/53041200791) | cancelado no meio (o `community-kids-telas-5` já tinha passado) para juntar a staging com o MP-44, que a coordenação implantou na staging |
| **final**, com a staging `1bd100a22c` (MP-44) | `qa/multiplayer-sala-redeploy-d` | `c387e32954` | [53045302044](https://github.com/informach/sistema-zero/actions/runs/53045302044) | 56 de 59 jobs verdes, `ci-multiplayer` incluído (698 passaram e 0 reprovaram na fundação, com os quatro testes desta entrega); reprovou só o `ci-pacotes` (e o agregador `ci` por causa dele, e o `deploy-staging` pulado), num teste do Members que esta entrega não toca: `multiplayer-s2s-contract.test.ts` › "MP-24: a prévia Kids da própria conta reconfirma a equipe na retomada pelo contrato real" (esperava `policyVersion: 3`, recebeu 2). **Falha igual na origin/staging**: run [53050331803](https://github.com/informach/sistema-zero/actions/runs/53050331803) (`38f40384b4`, que contém o `1bd100a22c`), job `ci-pacotes`, o mesmo teste; e no run 53043747132 de outra frente (`qa/folha-inteira-na-aula-2`). A reexecução só do `ci-pacotes` (tentativa 2, à meia-noite UTC de 01/01/2027) reprovou no mesmo teste do Members e também em `member-shell/tests/mural-pedidos.test.ts` › "dos 13 aos 17 o Hub verifica…" (idade pela data, virou com o ano; passou na tentativa 1 deste SHA às 22:34 UTC e na staging às 23:29 UTC); nenhum dos dois está em arquivo desta entrega |

## O que a produção vai precisar

Só a implantação do serviço `multiplayer` com este commit (sem migration, sem variável, sem Worker,
sem mudança no cliente, no BFF ou na borda). Hoje o Multiplayer só abre para a equipe da staging.

## O que segue em aberto

- **A implantação de amostra de 31/12, à noite** (`f97a3066`, commit `1bd100a22c`, feita pela coordenação) não serviu de
  prova: os registros dela ainda estavam vazios quando li, e nenhuma sala desta entrega estava aberta.

- **A prova na staging de verdade** fica para depois da implantação: forçar a posse a vencer num
  processo vivo pede mexer no banco ou no serviço da staging, fora desta tarefa. A prova é a do CI
  (o serviço de verdade, com Postgres e dois processos em sequência).
- **`RoomGateway.connect` responde `PLAYER_LIMIT`** quando o Colyseus recusa o lugar
  (`matchMaker.reserveSeatFor`). Na sala cheia é certo; numa sala sendo descartada no mesmo
  milissegundo seria um fim errado. Não consegui reproduzir essa janela (ela dura o
  `disconnect` do Colyseus) e não mexi.

## Decisões tomadas pela recomendação

1. **O conserto é no código da recusa, não no prazo nem no cliente.** O cliente está certo em
   parar com `STALE_GENERATION` (é o fim de verdade em outros casos); o serviço é que respondia fim
   para uma sala que ia voltar. Nenhum prazo mudou.
2. **`open` responde `SERVICE_UNAVAILABLE` também quando a sala aberta já é de outro processo.**
   Só acontece numa corrida (o roteamento manda a conexão ao dono), e a próxima admissão leva ao
   lugar certo.
3. **A recusa do socket na sala que sai sem acabar entrou junto**, com teste: é a mesma janela por
   outra porta (bilhete emitido antes da saída), e a drenagem pode levar segundos.
4. **Worktree esparsa em outra pasta.** O checkout inteiro do repositório no `D:` levou mais de uma
   hora sem chegar aos pacotes; a worktree nova só tem `packages/multiplayer` e os documentos do
   Multiplayer (tudo o que é pesado roda no CI). A pasta do checkout interrompido ficou para ser
   apagada por quem pediu.
5. **O gatilho (renovação recusada pelo banco lento) não foi mexido aqui**: a outra frente já o
   tratou hoje (`d2b9893a1c` e `162e0d65e5`), e os registros depois deles não têm mais renovação
   recusada.
