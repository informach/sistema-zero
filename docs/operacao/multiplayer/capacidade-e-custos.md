# Multiplayer: capacidade e custos (MP-54)

Como o serviço de salas decide se cabe uma sala nova, o que ele mede, onde ver e o que fazer quando
um alerta chega. O plano é a MP-54 de
[`08-operacao-qualidade-e-entrega.md`](../../superpowers/plans/2026-11-29-multiplayer-completo/08-operacao-qualidade-e-entrega.md);
o recibo com os números medidos está em
[`docs/qa/multiplayer/MP-54-CAPACIDADE-20261224.md`](../../qa/multiplayer/MP-54-CAPACIDADE-20261224.md).

## Admissão por capacidade global

`CapacityPolicy.admit(node, load): CapacityDecision`
(`packages/multiplayer/src/application/operations/capacity-policy.ts`) decide só se uma sala NOVA
cabe. Sala aberta nunca sai por capacidade nem por orçamento.

- **Onde decide:** na criação (`RoomService.create`), depois das travas do autor e dos anfitriões e
  da conferência dos três lugares do autor, sob a trava própria `mp.capacity` (sempre a última; a
  ordem nunca se inverte). A contagem é feita no banco, na mesma transação que grava a sala: duas
  criações ao mesmo tempo, em nós diferentes, nunca passam do teto.
- **O que conta:** toda sala aberta (`lobby`, `running`, `recovering`, `draining`) e a reservada
  ainda no prazo, de TODAS as contas, inclusive as de teste (capacidade é física). A reservada que
  venceu sem processo dono não conta: ela fecha na varredura sem abrir kernel.
- **Causas da recusa**, nesta ordem:
  1. `node-draining`: o nó está saindo do ar;
  2. `global-rooms`: as salas abertas chegaram à capacidade ativa;
  3. `node-rooms`: o pool de kernels do nó está cheio (8 salas por processo, 4 processos);
  4. `node-memory`: o contêiner usa 90% ou mais da memória (sem o cache de arquivos).
- **A resposta:** `503 { error: { code: 'CAPACITY_REACHED' } }` com `retry-after: 60` e o marcador
  `x-sz-planned-pause: multiplayer-capacity` (Core, `@sistemazero/core/http`). A borda não conta
  essa resposta como falha do serviço (o disjuntor continua fechado para quem já joga) e não tenta
  de novo na hora. A causa fica no serviço (métrica, registro e painel); a tela da criança mostra a
  frase de sempre do contrato ("Não temos espaço para uma nova sala agora...").
- **Não muda:** a repetição da mesma criação (mesma chave) devolve a sala que já existe, cheia ou
  não; entrar numa sala aberta, voltar de uma queda e a retomada em outro nó não passam pela
  capacidade.

### Capacidade ativa

A capacidade ativa é no máximo 70% da maior carga sustentável certificada na MP-58
(`CERTIFIED_CAPACITY`, no código, com a evidência). Enquanto não há certificado, vale o teto
provisório de **21 salas** (70% das 30 salas que a MP-58 precisa certificar antes da abertura).
`MP_MAX_ACTIVE_ROOMS` só baixa o teto; acima dele o serviço não sobe. O certificado mora no código
porque mudar kernel, limites ou infraestrutura invalida o anterior (MP-60).

## Alertas de 70, 85 e 95%

`CapacityMonitor` conta as salas a cada 30 s (e em cada criação) e, com `MP_MONTHLY_BUDGET_BRL`,
compara o custo medido do mês com o orçamento a cada 10 min. Avisa só nas mudanças de nível
(subindo e descendo), no registro `capacity.alert` em nível de aviso (`warn` nos logs do Railway),
com o nível, o consumo e a ação. O painel do Admin mostra o mesmo nível com a mesma ação.

| Nível | A partir de | Ação de quem opera |
| --- | --- | --- |
| `investigate` | 70% | Investigar: salas abertas, nós, memória e métricas. |
| `limit` | 85% | Limitar novas salas: baixar `MP_MAX_ACTIVE_ROOMS` ou segurar a abertura de grupos. |
| `expand` | 95% | Ampliar a capacidade aprovada: réplica, recursos ou certificado novo da MP-58. |

Nenhum alerta encerra sala. Destinatário: a equipe de operação (a dona e o Júlio hoje), pelo painel
e pelo filtro `capacity.alert` nos logs do serviço `multiplayer` no Railway. O dono do plantão real
entra no inventário da MP-63.

## O que é medido

**Métricas** em `GET /internal/v1/metrics` (texto do Prometheus, só com o token interno), por
processo. Cardinalidade fechada: os rótulos têm lista de valores; id de sala, perfil ou conta nunca
vira série (`observability/metrics.ts`).

| Métrica | Tipo | O que é |
| --- | --- | --- |
| `mp_room_create_ms{outcome}` | histograma | Criação de sala (criada, recusada, falhou, preparando). |
| `mp_tick_step_ms` | histograma | Passo do kernel por tick, ida e volta ao pool. |
| `mp_ack_latency_ms` | histograma | Da chegada da ação ao ACK depois do diário durável. |
| `mp_reconnect_ms` | histograma | Da queda à volta da mesma pessoa. |
| `mp_refusals_total{code,cause}` | contador | Recusas da criação por código do contrato e causa de capacidade. |
| `mp_capacity_alerts_total{level}` | contador | Mudanças de nível do alerta. |
| `mp_output_bytes_total{kind}` | contador | Bytes enviados às telas (estado e jogo da sala). |
| `mp_journal_bytes_total`, `mp_journal_writes_total` | contador | Gravações no armazenamento privado. |
| `mp_log_bytes_total` | contador | Bytes de log do serviço. |
| `mp_rooms_local`, `mp_players_connected` | medida | Salas e conexões deste processo. |
| `mp_kernel_processes`, `mp_kernel_in_flight` | medida | Processos e fila do pool de kernels. |
| `mp_memory_used_bytes`, `mp_memory_limit_bytes`, `mp_cpu_seconds` | medida | Consumo do contêiner (cgroup v2). |
| `mp_capacity_active_rooms`, `mp_capacity_open_rooms` | medida | Capacidade ativa e a última contagem global. |

A borda conta as recusas de propósito por marcador em `gateway_planned_pause_total{marker}` (o
`/metrics` dela).

**Rastros** (`observability/tracing.ts`): 5% das criações viram `trace.span` no log, com a sala como
pseudônimo (`p_` + HMAC com chave que nasce com o processo e não sai dele) e os campos redigidos
(token, consulta de endereço, e-mail, nome e ids soltos no texto).

**Consumo por hora** (`multiplayer.capacity_usage_hourly`, migration 0027): CPU e memória do
contêiner (cgroup, GB-segundo como o provedor cobra), bytes às telas (estado e jogo da sala), bytes
e gravações do diário, bytes de log e as recusas por causa. Somado entre os nós, sem sala, pessoa
nem nó. Fica 13 meses.

## Onde ver

- **Admin › Conteúdo › Multiplayer › Uso**, bloco "Capacidade das salas": salas abertas de quantas,
  a base da capacidade (provisória ou certificada), o aviso do nível com a ação, os servidores
  (código curto, lugares, se está saindo do ar) e as recusas das últimas 24 horas por causa.
- **Admin › Negócio › Custos de uso**, cartão "Quanto custou o Multiplayer": o custo medido no mês,
  o ritmo do mês, o orçamento com o aviso e cada parte (processamento, memória, envio às telas,
  gravação das partidas, registros), com a data das tarifas e o dólar.
- Rota do serviço: `GET /v1/admin/capacity` (borda `multiplayer-admin-capacity`, leitura da equipe).

## Custo

O custo é o consumo MEDIDO vezes as tarifas de `observability/cost.ts`, cada uma com data e fonte:
Railway (CPU, memória, saída), Cloudflare R2 (gravações e armazenamento do diário) e o dólar pela
PTAX do Banco Central. Nada consulta o financeiro. Mudou a tarifa: atualize a tabela com a data e a
fonte novas.

Medido em 24/12/2026 ([relatório](custos-20261224.md)): uma sala por hora custa cerca de
US$ 0,68 (R$ 3,82) com a retomada ligada, e 81% disso é a gravação do diário no R2 (um lote gravado
e relido por tick com efeito); a saída às telas é 18%; CPU e memória, menos de 2%. A base do serviço
quase parado e do Redis é R$ 31,48 por mês. Num dos runners, 8 salas 2D no mesmo processo do pool
andaram a 12 Hz (o checkpoint de todas a cada 5 s atrasa a fila): a MP-58 decide salas por processo.

Cenários de simultaneidade e custo de pico: `bun --no-env-file scripts/multiplayer/cost-report.ts
docs/operacao/multiplayer/custos-20261224.json`. A análise junta a medição do CI (uma sala por hora
com o kernel do pool; job `ci-multiplayer`, artefato `multiplayer-capacidade-<sha>`) e a base do
serviço parado e do Redis medida no Railway. Cenário não é promessa de três salas reservadas por
perfil.

### Conferir com o provedor

Depois do deploy, compare o consumo por hora do serviço com o do Railway no mesmo intervalo (RailQL,
ambiente staging):

```
metric railway.cpu.time{service=multiplayer} | sum
metric railway.memory.byte_seconds{service=multiplayer} | sum
metric railway.network.private.tx{service=multiplayer} | sum
metric railway.network.tx{service=api-gateway} | sum
```

contra `select sum(cpu_seconds), sum(memory_gb_seconds), sum(egress_snapshot_bytes +
egress_artifact_bytes) from multiplayer.capacity_usage_hourly where hour >= ... and hour < ...`. A
memória do provedor está em byte-segundo (divida por 10^9). O Redis (`redis-multiplayer`) e a parte
do Postgres compartilhado só aparecem no provedor.

A sala não sai do `multiplayer` direto para as telas: o navegador fala com o `api-gateway`, e o
gateway fala com o serviço pela rede privada. Por isso a saída das salas se compara com a rede
privada do `multiplayer`, e a saída que o provedor cobra aparece no `api-gateway`; a saída pública do
`multiplayer` (`railway.network.tx`) quase não mexe com sala aberta. O registro conta o tamanho do
estado antes da moldura e da compressão do WebSocket, então fica de 17% a 22% acima da rede privada
(medido em 29/12/2026, [recibo](../../qa/multiplayer/MP-54-PROVEDOR-20261229.md)). A CPU bate em 1% e a memória
em 3% na maioria das horas.

## Variáveis

| Variável | Serviço | Padrão | O que faz |
| --- | --- | --- | --- |
| `MP_MAX_ACTIVE_ROOMS` | multiplayer | ausente: 21 (o teto provisório) | Baixa a capacidade ativa global. Acima do teto, o serviço não sobe. |
| `MP_MONTHLY_BUDGET_BRL` | multiplayer | ausente: sem orçamento | Orçamento do mês em reais para os alertas de 70/85/95%. |

As duas aceitam `pendente` (conta como ausente).
