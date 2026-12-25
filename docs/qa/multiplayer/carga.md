# Carga, soak e caos do Multiplayer (MP-58)

Como rodar e ler a certificação de carga do serviço de salas. O resultado de cada rodada (números,
runs, decisões) fica no recibo datado: [MP-58-CARGA-20261224.md](MP-58-CARGA-20261224.md).

## Onde roda

Só no GitHub Actions, no workflow manual `.github/workflows/multiplayer-carga.yml`. Nunca nesta
máquina e nunca contra a staging do Railway: a pilha inteira nasce no runner a cada execução.

- **Banco e Redis:** contêineres descartáveis (`scripts/multiplayer/disposable-services.ts`, as
  mesmas imagens fixadas por digest da fundação).
- **R2:** um R2 falso local (`packages/multiplayer/load/fake-r2.ts`), falado pelo MESMO cliente S3
  do Bun que fala com o R2 em produção (`R2CheckpointStore` com `endpoint`). Nenhum custo no R2 de
  verdade. A lentidão e as falhas do R2 são injetadas no nó (`load/node.ts`).
- **Nós:** dois processos do serviço de verdade (`createApplication`), cada um com 4 processos de
  kernel, o registro no Redis e a retomada ligada. O que é do ensaio: as publicações dos jogos da
  carga, a capacidade do ensaio (`overrides.capacity`, para passar do teto provisório e achar o
  limite) e a porta de controle das falhas (só no loopback).
- **Borda:** um `api-gateway` de verdade na frente de cada nó, com `TRUST_PROXY`: cada jogador
  simulado manda o próprio `x-forwarded-for`, como crianças em redes diferentes.
- **Jogadores:** três processos (`load/clients.ts`), quatro pessoas por sala, cada uma com JWT
  próprio: lugar, bilhete e socket pela borda, movimento a 30 por segundo e ações confirmáveis.

O runner hospedado tem 4 vCPU e 16 GB, e TUDO divide a mesma máquina (nós, kernels, banco, Redis,
R2 falso, bordas e jogadores). O número certificado vale para essa topologia; o Railway da abertura
precisa repetir a medição (MP-59/MP-62).

## Como disparar

Antes de o arquivo chegar à `main`, o disparo manual não aparece; o caminho é um push numa ref
própria (apagada depois da run):

```bash
git push origin <sha>:refs/heads/carga/multiplayer-mp58-<data>-a        # carga, caos, diário e rollback
git push origin <sha>:refs/heads/carga/multiplayer-mp58-soak-<data>-a   # só o soak (5 h 30)
```

Depois da `main`: `gh workflow run multiplayer-carga.yml --ref <branch> -f modos=carga,caos -f soak_segundos=19800`.

Localmente (só Linux, com Docker): `bun --no-env-file scripts/multiplayer/test-load.ts --mode <modo> --out .cache/multiplayer-carga`.

## As partes

| Modo | O que faz | Passa quando |
| --- | --- | --- |
| `carga` | Rampas de 4, 8, 10, 20, 30 e 100 salas em cada cenário (as do plano são 10, 30 e 100; as menores acham o limite quando 10 já não cabe) (coop 2D, turnos privados, ação 3D no teto de corpos e o mix). Um nível que estoura um orçamento encerra a subida daquele cenário. O limite sustentável é o MENOR entre os cenários; o maior cenário sustentável roda de novo (repetição). | Achar o limite é o resultado; só os invariantes (ação perdida, dono duplo, slot, cota) reprovam a run. |
| `caos` | Com quatro salas jogando (o mix: duas 2D cooperativas, uma de turnos e uma 3D): kill -9, Redis perdido e recriado, R2 lento e fora, upload incompleto com queda, banco lento, rede dividida, processo zumbi, kernel travado, bilhete repetido e relógio adiantado. | Volta ≤ 60 s ou fim com motivo, zero ação confirmada perdida, nenhuma sala em dois nós, quem não foi atingido sem buraco > 5 s. |
| `diario` | A escolha do diário pela medição: um objeto por lote no R2 (o caminho até a MP-54) contra a cauda no banco, com o R2 local sem atraso e com 40 ms por operação. | Relatório (não reprova). |
| `rollback` | Código N (esta árvore) e N-1 (`origin/staging`) no mesmo banco: a sala do N cai e o N-1 a elege; a sala do N-1 cai e o N a elege. | N-1 → N volta no prazo sem perda; N → N-1 volta ou fecha com motivo. |
| `soak` | O mix com 8 salas (o que o runner de 4 vCPU sustenta na carga) por 5 h 30, com a memória lida a cada 30 s. | Sem crescimento da memória depois do aquecimento (fim ≤ começo + máx(5%, 32 MiB)). |

## Os orçamentos (o avaliador)

`packages/multiplayer/load/report.ts` (`evaluateLoadReport`), com teste em
`tests/unit/load-report.test.ts` (no `ci-multiplayer`). Os percentis saem das amostras BRUTAS; falha
e prazo vencido entram no denominador como o pior valor (um jogador lento nunca some da conta).

| Orçamento | Limite | De onde vem |
| --- | --- | --- |
| CPU por tick por sala, p95 | 2 ms no 2D, 5 ms no 3D | `mp_kernel_work_ms{dimension}`: o passo dentro do kernel (o mesmo tempo que o juiz do orçamento confere) |
| Laço de eventos, p99 | 20 ms | `mp_event_loop_lag_ms`: um relógio de 50 ms em cada nó; o pior nó decide |
| Admissão, p95 | 2 s | do pedido de lugar à primeira mensagem da sala, no lado de quem joga |
| Saída por sala | 256 KiB/s | `mp_output_bytes_total` por nó, dividido pelas salas dele |
| Memória no soak | fim ≤ começo + máx(5%, 32 MiB) | RSS somado dos nós e dos processos do kernel |
| Volta depois da falha | ≤ 60 s, ou fim com motivo no banco | as quedas e voltas que cada jogador viu |
| Rollback especulativo | ≤ 5 s sem estado confirmado | os buracos > 1 s das salas que a falha não atingiu |
| Invariantes | zero | ações com ACK fora de `room_commands`; sala aberta em dois nós em duas leituras seguidas; slot duplo; mais de 3 salas por autor ou 4 lugares por sala |

## O que sai

Artefato `multiplayer-carga-<modo>-<sha>` (30 dias): `<modo>.json` (cada etapa com as amostras,
os histogramas, a memória, os contadores do R2 e do banco, a avaliação e o custo do diário por
sala-hora), `<modo>.md` (o resumo que também vai ao resumo da run), os resultados de cada processo de
jogadores e o registro de cada nó por etapa.
