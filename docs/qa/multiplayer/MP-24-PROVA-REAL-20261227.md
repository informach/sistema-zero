# MP-24: a prova real na staging passou (27/12/2026)

Repete a [prova de 26/12](MP-24-PROVA-REAL-20261226.md), em que a retomada fechava a sala da equipe
com `access-ended`, pelo roteiro do passo 2 de
[`DURAVEL-MP23-MP24-20261225.md`](DURAVEL-MP23-MP24-20261225.md). Mesma conta de teste (domínio
`.invalid`), mesmo script e mesmos perfis. Só o serviço `multiplayer` da staging foi mexido; nenhuma
variável mudou e produção não foi tocada.

**Resultado: passou em todos os critérios.**

- **Onde:** worktree `D:/sz-mp24-prova-20261227`, branch `docs/multiplayer-mp24-prova-20261227`, a
  partir da origin/staging `85a3262748`.
- **Registro** (JSON por linha, sem cookie, bilhete nem token):
  [`evidence/mp24-prova-real-20261227/sessao-redeploy-e-restart.jsonl`](evidence/mp24-prova-real-20261227/sessao-redeploy-e-restart.jsonl).
- **Correções no ar:**
  - Members reconfirma a equipe na retomada (`74f8a75ca1`; deploy do members `82ec5f99`, SHA
    `50156eab4a`);
  - lote F, a geração nova no BFF depois da retomada (`7fadc4c37c`; community-kids no deploy
    `13c3de06`, SHA `85a3262748`, que o contém).

## Montagem

- **Sala:** `96260eed-3d1e-4d1c-8adc-4d5f0c54571d`, aberta às 18:39:35 UTC pelo BFF do Kids, com
  `authorSlot: 1`.
- **Jogadoras:**
  - anfitriã: o perfil Kids da conta admin de teste (a prévia da equipe; a criança não abre sala com
    a extensão Multiplayer por causa do `EXTENSION_LOCKED`);
  - convidadas: as duas crianças da família de teste (outra família), pedido `guardian_pending`,
    aprovado pelo responsável na borda e depois pela anfitriã.
- **Multiplayer no começo:** deploy `f6b8d319-5fa7-46b1-a8fc-3fc2bc6b150b` (`7fadc4c37c`), duas
  réplicas, sem implantação em andamento.
- **Outros serviços durante a prova:** api-gateway `4af06778` (`52ac87568e`). Outro build do Kids
  (`8d534536`, `98fb4e9509`) ficou em BUILDING desde 18:46 e não entrou no ar durante a prova.

## Redeploy (repasse planejado)

- **Comando:** `git fetch origin staging; git rev-parse origin/staging` deu
  `98fb4e95094a9a7727ce39a31b7ac096b69791d9`, que contém `7fadc4c37c` e não muda nada do Multiplayer
  depois dele. Às 18:42:2x, `redeploy` do MCP do Railway com esse `commitSha`.
- **Deploy novo:** `0cdd1ac3-26f6-46c7-b9d9-5535320dacbd`, conferido na lista de implantações no
  commit `98fb4e9509`. Nada de `--from-source`.

| Quando (UTC) | Onde | O quê |
| --- | --- | --- |
| 18:48:26 / 18:48:27 | réplicas novas `c656fa83`, `9c9cbf80` | `app.started` |
| 18:49:01.991 | antigas `f727615f` (dona) e `11537423` | SIGTERM |
| 18:49:07.148–.150 | borda | os três sockets fecham com **4106** (a cerca) |
| 18:49:07.150 | `f727615f` | `room.transferred released=true` |
| 18:49:08.266–.267 | nó novo | `room.opened generation=2`, **`room.recovered generation=2 seq=15582`** (o repasse, 1,1 s depois da soltura, sem esperar a varredura) |
| 18:49:08.270 | `f727615f` | **`node.drained transferred=1 released=0 closed=0`** |
| 18:49:12.67–.81 | clientes | uma admissão nova cada uma, já na geração 2 (BFF) |
| 18:49:15.73–16.11 | borda | três `socket_opened` e nenhum fechamento |
| 18:49:16.1–16.8 | clientes | voltaram em 8,6 / 9,0 / 9,0 s, lugares 1, 2 e 3; primeiro estado no tick 15.789–15.801 (antes: 15.564) |

Nos registros do dono velho não há `node.drain_handoff_failed` nem `room.checkpoint_failed`, e não
houve `access-ended`.

## Restart (soltura e varredura)

Às 18:52:0x, sem implantação do multiplayer em andamento, `restart-service` do multiplayer (MCP do
Railway).

| Quando (UTC) | Onde | O quê |
| --- | --- | --- |
| 18:52:07.86 | as duas réplicas | SIGTERM; `c656fa83` drena vazia |
| 18:52:10.37 / 18:52:13.30 | processos novos `33d1e8da`, `4c082702` | `app.started` |
| 18:52:11.024–.025 | borda | os três sockets fecham com **4106** |
| 18:52:11.025 / .027 | `9c9cbf80` (dona) | `room.transferred released=true`, `node.drained released=1` (sem par vivo: o esperado) |
| 18:52:16.5–17.8 | clientes | 503 `SERVICE_UNAVAILABLE` na admissão enquanto os processos subiam (duas tentativas cada; o host tenta de novo) |
| 18:52:18.634–.636 | nó novo | `room.opened generation=3`, **`room.recovered generation=3 seq=20880`**, `rooms.recovered recovered=1` (a varredura, 7,6 s depois da soltura) |
| 18:52:19.12–.17 | clientes | uma admissão nova cada uma, na geração 3 |
| 18:52:22.49 | borda | três `socket_opened` e nenhum fechamento |
| 18:52:23.0–23.3 | clientes | voltaram em 11,6 / 11,7 / 11,8 s, mesmos lugares; primeiro estado no tick 20.995–21.000 (antes: 20.848) |

Também aqui não houve `access-ended`.

## Encerramento

Às 18:54:50 as três saíram e a anfitriã encerrou a sala: `/fim` **200**, sem 409, com a geração 3
que o BFF devolveu na volta. Depois, o Admin mostra `openRooms: 0`, nenhuma sala e só os dois nós
novos (`33d1e8da`, `4c082702`) com `rooms: 0`.

## Critérios

| Critério | Resultado |
| --- | --- |
| A retomada não fecha a sala da equipe (sem `access-ended`) | **passou**: `room.recovered` gerações 2 e 3; nenhum `room.recovery_closed` |
| Redeploy pelo repasse (`transferred=1`), sem `drain_handoff_failed` nem `checkpoint_failed` | **passou** |
| Restart: `released=1` e a varredura retoma | **passou** |
| Zero 4503 | **passou**: nenhum no cliente nem no log da borda; só os 4106 da cerca e `socket_opened` sem fechamento |
| Os clientes voltam sozinhos à mesma sala, com no máximo uma admissão a mais por queda, sem perder estado | **passou**: 3 admissões cada uma (1 + 1 + 1), mesmos lugares, gerações 1 → 2 → 3, `tick-voltou`: 0 |
| Encerrar depois da retomada (sem 409) | **passou**: `/fim` 200 |
| Vagas e nós limpos | **passou** |

## Medidas

| Trecho | Ticks/s | Controle até o estado, p50 (mediana dos minutos) | Maior p95 | Reação p50 | Estados/min |
| --- | --- | --- | --- | --- | --- |
| 18:40–18:49, antes do redeploy (9 min) | 28,4 | 320 / 338 / 345 ms | 2,5 s | 206–215 ms | 807–910 |
| 18:49–18:52, depois do redeploy | 30,0 | 267 / 259 / 267 ms | 365 ms | 206–210 ms | 913–918 (minuto inteiro) |
| 18:52–18:55, depois do restart | 30,0 | 283 / 271 / 283 ms | 365 ms | 211–212 ms | 914–918 (minuto inteiro) |

Sessão inteira (15 min), por jogadora:
- 431 de 437 controles confirmados; os 6 restantes foram enviados nas duas quedas e não contam;
  nenhum ficou sem resposta mais de 10 s;
- controle p50 291 / 299 / 306 ms e p95 868–876 ms;
- reação p50 207–212 ms e p95 226–229 ms;
- quedas de 8,6 a 9,0 s (redeploy) e de 11,6 a 11,8 s (restart).

Comparação com a prova de 26/12: lá o repasse e a varredura já chegavam ao par (1,2 s e ~8 s), mas a
sala fechava. Aqui ela reabre nos dois casos, com o repasse em 1,1 s e a varredura em 7,6 s depois da
soltura. O ritmo segue o de 26/12 (29,6 ticks/s antes das ações, ~285 ms de p50).

## O que fica de fora

A queda brusca (SIGKILL, sem drenagem) continua provada só no CI
(`multi-node.test.ts::desligamento forçado`). Na staging o serviço é o PID 1 do contêiner, e o
restart e o redeploy do Railway mandam SIGTERM.

## Matriz

MP-24 marcada `[x]` em `09-matriz-de-cobertura.md`, com esta evidência.
