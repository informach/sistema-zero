# MP-54: métricas, custo e admissão por capacidade global, 24/12/2026

Segue a MP-54 do subplano
[`08-operacao-qualidade-e-entrega.md`](../../superpowers/plans/2026-11-29-multiplayer-completo/08-operacao-qualidade-e-entrega.md)
(sem invadir a MP-55 a 64) e a [adequação Família/Kids/Escola](../../superpowers/plans/2026-11-29-multiplayer-completo/11-adequacao-familia-kids-escola.md)
(a família com sete autores e 21 salas lógicas não reserva capacidade física). Como operar:
[`docs/operacao/multiplayer/capacidade-e-custos.md`](../../operacao/multiplayer/capacidade-e-custos.md).

- **Onde:** worktree `D:/sz-mp-mp54-20261224`, branch `feat/multiplayer-mp54-capacidade-20261224`,
  base origin/staging `a59c1a4f7a` (e a staging juntada depois, `git merge origin/staging`).
- **SHA qualificado:** o da última ref `qa/multiplayer-mp54-20261224-*`, com o run no relatório da
  entrega (o commit deste recibo muda o SHA; o código é o mesmo da run 51551929462, abaixo).
- **Migration:** `packages/multiplayer/migrations/0027_capacidade_e_custo.sql`, gerada pelo
  `db:generate` oficial (a tabela `capacity_usage_hourly`, arquivo de schema próprio
  `schema-operations.ts` somado ao `drizzle.config.ts`). Nasceu como 0025; a escola entrou antes na
  staging com a 0025 e a 0026, e a minha foi apagada e gerada de novo depois das dela (0027), sem
  `when` à mão.
- **Variáveis novas (declaradas em `.railway/variables.ts`, não criadas no painel):** só no serviço
  `multiplayer` da staging. Valores recomendados:
  - `MP_MAX_ACTIVE_ROOMS` = `21` (o teto provisório; `pendente` ou ausente dá o mesmo; acima de 21 o
    serviço não sobe sem o certificado da MP-58);
  - `MP_MONTHLY_BUDGET_BRL` = `150` (liga os alertas de orçamento; ausente, o painel fica sem
    orçamento).

## O que funciona

### Admissão por capacidade global (testes negativos primeiro)

`CapacityPolicy.admit(node, load): CapacityDecision`
(`packages/multiplayer/src/application/operations/capacity-policy.ts`). A sala NOVA é recusada com
`CAPACITY_REACHED` e a causa; nenhuma sala aberta sai.

- Decide dentro da transação da criação, sob a trava `mp.capacity` (depois das travas do autor e dos
  anfitriões, sem inverter a ordem), com a contagem feita no banco (`capacityOpenRooms`). As
  criações concorrentes em dois nós nunca passam do teto.
- Causas, nesta ordem: `node-draining`, `global-rooms`, `node-rooms` (lugares do pool de kernels:
  4 processos × 8 salas), `node-memory` (90% da memória do contêiner, sem o cache de arquivos).
- Resposta: `503 { error: { code: 'CAPACITY_REACHED' } }`, `retry-after: 60` e
  `x-sz-planned-pause: multiplayer-capacity`. A borda não conta como falha (o disjuntor segue fechado
  para quem já joga, sair, voltar e a equipe encerrar) e não repete na hora. O editor já tratava
  `CAPACITY_REACHED` como passageiro; a frase da criança é a do contrato.
- A repetição da mesma criação devolve a sala que já existe; entrar numa sala aberta, voltar e a
  retomada em outro nó não passam pela capacidade.

### Métricas, rastros e consumo medido

- `GET /internal/v1/metrics` (token interno): histogramas de tick, ACK, criação e volta; contadores
  de recusas por código e causa, de alertas, de bytes às telas, do diário e de log; medidas de
  salas, conexões, pool, memória, CPU e capacidade. Rótulos com lista fechada de valores.
- Rastros: 5% das criações, com a sala em pseudônimo (HMAC com chave do processo) e redação.
- `capacity_usage_hourly`: CPU e memória do contêiner (cgroup v2, GB-segundo), bytes às telas
  (estado e jogo da sala), bytes e gravações do diário, bytes de log e recusas por causa, somados
  entre os nós, sem sala, pessoa nem nó. Fica 13 meses.
- Borda: `gateway_planned_pause_total{marker}` no `/metrics` dela.

### Alertas de 70/85/95% e painel

- `CapacityMonitor`: conta a cada 30 s e em cada criação; com orçamento, compara o custo do mês a
  cada 10 min. Avisa só na mudança de nível (`capacity.alert`, nível `warn`), com a ação:
  investigar, limitar novas salas, ampliar a capacidade aprovada. Nada fecha sala.
- Admin › Conteúdo › Multiplayer › Uso: bloco "Capacidade das salas". Admin › Negócio › Custos de
  uso: cartão "Quanto custou o Multiplayer". Rota `GET /v1/admin/capacity`, borda
  `multiplayer-admin-capacity` (leitura da equipe), BFF conferido pelo `AdminCapacitySchema`.

## Números medidos e de onde vieram

Relatório completo: [`docs/operacao/multiplayer/custos-20261224.md`](../../operacao/multiplayer/custos-20261224.md),
gerado por `bun --no-env-file scripts/multiplayer/cost-report.ts docs/operacao/multiplayer/custos-20261224.json`.

**Medição no CI** (passo "Multiplayer (medição de capacidade e custo)" do `ci-multiplayer`): 8
salas por cenário num processo do pool, 4 pessoas por sala mexendo a cada tick e uma ação a cada
2 s por pessoa, checkpoint de cada sala a cada 5 s, 5 s de aquecimento e 45 s medidos, Bun 1.3.11,
kernel `8d3671312581`. Duas medições, em runners diferentes:

- **Oficial** (a do SHA candidato, a que o relatório usa): run
  [51551929462](https://github.com/informach/sistema-zero/actions/runs/51551929462), SHA
  `5df01a6e83`, AMD EPYC 9V74 (4 núcleos), artefato copiado em
  [`medicoes/medicao-capacidade-5df01a6e83.json`](../../operacao/multiplayer/medicoes/medicao-capacidade-5df01a6e83.json).
- **Comparação:** run [51536796500](https://github.com/informach/sistema-zero/actions/runs/51536796500),
  SHA `dec0b568c9`, Intel Xeon 6975P-C (4 núcleos),
  [`medicoes/medicao-capacidade-dec0b568c9.json`](../../operacao/multiplayer/medicoes/medicao-capacidade-dec0b568c9.json).

| Cenário (runner) | Ritmo por sala | Checkpoints por sala | Passo p95 / p99 (ms) | CPU do kernel por tick (ms) | CPU s por sala-hora | GB-s por sala-hora | Saída por sala-hora | Gravações por sala-hora |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| coop 2D (AMD) | 12,2 Hz | 3 | 14,1 / 16,7 | 3,58 | 1.235 | 108,9 | 1,74 GB | 112.192 |
| ação 3D (AMD) | 30,0 Hz | 8 | 17,6 / 27,0 | 1,75 | 603 | 95,7 | 2,40 GB | 112.240 |
| coop 2D (Xeon) | 30,0 Hz | 8 | 19,1 / 22,0 | 1,32 | 461 | 102,7 | 1,74 GB | 112.233 |
| ação 3D (Xeon) | 30,0 Hz | 8 | 18,8 / 24,4 | 1,56 | 548 | 99,8 | 2,40 GB | 112.190 |

O passo é a ida e volta ao processo com as 8 salas na mesma fila. Nenhuma sala caiu e nenhum
processo do pool foi perdido nas duas medições; todos os ticks tiveram efeito das regras de tick
(o relógio do servidor), logo todos foram gravados no diário.

**Achado de capacidade (para a MP-58):** no runner AMD, as 8 salas 2D num mesmo processo do pool
andaram a **12,2 Hz em vez de 30** (todas por igual, 547 ticks cada) e fizeram só 3 checkpoints em
45 s em vez de 8; o 3D, no mesmo runner, ficou nos 30 Hz. No Xeon, os dois ficaram em 30 Hz. A
fila é do processo (uma chamada por vez), e o checkpoint de 8 salas 2D a cada 5 s atrasou os passos
de todas. O pool enche um processo até 8 salas antes de abrir outro: com a capacidade provisória
(21 salas em 2 réplicas) isso pode acontecer. Não mudei o pool nem o ritmo do checkpoint aqui (são
da MP-18/MP-23, e o número de salas por processo é o que a MP-58 certifica); a MP-58 precisa medir o
tempo do checkpoint 2D e decidir salas por processo antes do certificado.

**Uma sala por hora** (o pior cenário de cada grandeza, medição oficial), com as tarifas de
24/12/2026: CPU US$ 0,0095, memória US$ 0,0004, saída US$ 0,1198, gravação das partidas US$ 0,5456
(só com a retomada ligada), total **US$ 0,68 = R$ 3,82**.

**Base no provedor** (Railway, staging, 17 a 24/12/2026, RailQL, só leitura): o serviço
`multiplayer` (2 réplicas) usou 17.284 s de CPU e 287.066 GB-s de memória na semana (cerca de
0,03 vCPU e 0,47 GB em média), saída pública de 19,9 MB; o `redis-multiplayer`, 1.952 s de CPU e
11.624 GB-s. Com as tarifas, a base do mês é **R$ 31,48** (serviço quase parado e Redis).

**Cenários de simultaneidade** (salas ao mesmo tempo × horas por dia × 30 dias, mais a base):

| Cenário | Salas | h/dia | Total no mês | Hora de pico |
| --- | --- | --- | --- | --- |
| Hoje na staging (a dona e o marido) | 1 | 1 | R$ 146,08 | R$ 3,86 |
| Grupo pequeno | 3 | 2 | R$ 719,11 | R$ 11,50 |
| Uma família com 7 autores e 21 salas | 21 | 1 | R$ 2.438,21 | R$ 80,27 |
| Capacidade provisória cheia | 21 | 3 | R$ 7.251,67 | R$ 80,27 |
| Meta de certificação da MP-58 | 30 | 4 | R$ 13.784,22 | R$ 114,65 |

**O achado da medição:** com a retomada ligada, **81% do custo de uma sala é a gravação do diário
no R2**: cada tick com efeito grava um lote (classe A) e o relê para conferir (classe B), 30 vezes
por segundo nas regras com efeito de tick (o relógio do servidor das duas regras medidas). A saída
às telas é o segundo (18%); CPU e memória somam menos de 2%. Não mudei a durabilidade aqui (o ACK
só sai depois do diário durável, contrato da MP-23): agrupar os lotes em janelas curtas é decisão
da MP-23/MP-58, com o ACK e o prazo de retomada medidos de novo. Até lá, o alerta de orçamento e o
teto provisório seguram o gasto.

**Ausência de cardinalidade crescente:** 5.000 ids diferentes de sala, perfil e conta nos rótulos
dobram numa série `other` por métrica (teste `observability-metrics.test.ts`); o texto do
Prometheus não tem nenhum UUID.

## Decisões tomadas pela recomendação

Aprovação prévia da dona para esta noite (multiplayer, staging, sem produção).

1. **Core (duas mudanças pequenas e aditivas):**
   - `@sistemazero/core/http`: o marcador `MULTIPLAYER_CAPACITY_PLANNED_PAUSE =
     'multiplayer-capacity'` na lista fechada das pausas planejadas. Sem ele, cada recusa por
     capacidade (503 do contrato) contaria como falha na borda e abriria o disjuntor do serviço
     inteiro, derrubando a saída, a volta e o encerramento pela equipe de quem já joga.
   - `@sistemazero/core/multiplayer/admin-rooms`: `AdminCapacitySchema`, as causas, os níveis e
     `capacityLevelOf` (o Admin e o serviço usam o mesmo contrato e o mesmo limiar).
2. **Capacidade ativa provisória: 21 salas** no total (70% das 30 salas que a MP-58 precisa
   certificar antes da abertura), até existir o certificado (`CERTIFIED_CAPACITY`, no código).
   `MP_MAX_ACTIVE_ROOMS` só baixa; acima do teto o serviço não sobe.
3. **Lugares do nó contam todas as salas abertas** (inclusive no saguão e reservadas): sala admitida
   precisa poder começar. A defesa antiga (kernel cheio no começo, a sala fica no saguão) continua e
   o teste dela simula o nó com salas retomadas além dos lugares (`capacityNode`, só testes).
4. **Memória do nó: 90%** do limite do contêiner, sem o cache de arquivos (o mesmo "working set" que
   o provedor mostra).
5. **`retry-after` de 60 s** na recusa.
6. **Rastros em 5%** das criações, chave de pseudônimo por processo (não casa entre processos).
7. **Alertas só na mudança de nível**, nos logs em `warn` e no painel; destinatário: a operação (a
   dona e o Júlio hoje). O plantão real entra no inventário da MP-63.
8. **Tarifas conferidas em 24/12/2026:** Railway (US$ 20/vCPU-mês, US$ 10/GB-mês, US$ 0,05/GB de
   saída), Cloudflare R2 (US$ 4,50 por milhão de gravações, US$ 0,0185/GB-mês, a tarifa nova; a
   antiga, US$ 0,015, vale até 15/03/2027 para contas anteriores), dólar a R$ 5,6568 (PTAX de venda
   de 23/12/2026). Log sem tarifa (o provedor não cobra à parte).
9. **Diário guardado no máximo um dia** no custo de armazenamento (a retenção da 6.5b limpa a sala
   fechada em 24 h e compacta a aberta).
10. **Orçamento recomendado para a staging: R$ 150 por mês** (`MP_MONTHLY_BUDGET_BRL=150`). A base
    medida no provedor dá R$ 31,48 por mês; uma sala por uma hora por dia com a retomada ligada leva
    o mês a R$ 146,08. O alerta de 70% chega perto de R$ 105.
11. **Frases de tela novas** (Admin, equipe):
    - Uso: "Capacidade das salas"; "N de M salas abertas agora (X%), contando as contas de teste.";
      "Teto provisório, até a medição de carga certificada" / "70% das N salas da medição de carga
      certificada"; os avisos "Passou de 70%. Confira as salas abertas, os servidores e a memória
      antes de chegar ao limite.", "Passou de 85%. Segure a abertura de salas novas: baixe o teto ou
      adie a entrada de grupos.", "Passou de 95%. Salas novas podem ser recusadas. Amplie a
      capacidade aprovada (servidor ou medição de carga nova)." e "Nenhuma sala aberta é encerrada
      por este aviso."; "Servidores", "(respondeu agora)", "saindo do ar", "N de M lugares", "A
      lista dos outros servidores não respondeu agora."; "Salas novas recusadas nas últimas 24
      horas", "Capacidade total ocupada", "Servidor sem lugar livre", "Servidor sem memória livre",
      "Servidor saindo do ar", "Nenhuma sala nova foi recusada."; "O custo em dinheiro fica em
      Negócio › Custos de uso."; "Abrindo a capacidade…".
    - Custos de uso: "Quanto custou o Multiplayer", "Medido em MM/AAAA", "No ritmo de agora, o mês
      fecha em", "Ainda sem medição", "Orçamento do mês", "Sem orçamento", "X% usado", os avisos
      "O mês já usou 70% do orçamento. Confira o que mais custa abaixo.", "O mês já usou 85% do
      orçamento. Segure a abertura de salas novas até rever o orçamento.", "O mês já usou 95% do
      orçamento. Aprove um orçamento maior ou reduza a capacidade." e "Nenhuma sala aberta é
      encerrada pelo orçamento."; as partes "Processamento", "Memória", "Envio às telas", "Gravação
      das partidas", "Registros do serviço"; a linha da medição com a data das tarifas e o dólar;
      "Abrindo o custo das salas…", "O custo das salas não carregou. Atualize a página.".
    - A criança não ganhou frase nova (vale a do contrato `CAPACITY_REACHED`).

## O que é de mentira

- Nos testes de banco, o consumo do contêiner é uma leitura de mentira (`resources`) e a política de
  direitos é a da construção; a contagem, as travas e as recusas são do Postgres de verdade.
- A medição do CI roda o kernel de verdade nos processos do pool, mas as salas não passam pelo
  Colyseus nem pela rede: a saída é o tamanho do estado que iria às telas (sem a moldura do
  WebSocket), e o diário é o tamanho dos quadros e dos checkpoints antes da cifra.

## Limites

- **Não é a certificação de carga.** Rampas de 10/30/100 salas, soak de 8 h e caos são a MP-58; até
  lá a capacidade é provisória (21).
- **Conferência com o provedor só depois do deploy:** o registro por hora só existe quando o serviço
  rodar esta versão na staging. A base do provedor (serviço e Redis) foi lida no Railway; a
  comparação do registro com o provedor no mesmo intervalo está descrita no documento de operação.
- Postgres compartilhado e o armazenamento dos artefatos ficam fora da conta em dinheiro (aparecem
  no painel do provedor).
- A medição da memória fora do Linux (desenvolvimento local) é a do processo, não a do contêiner.

## Testes

Aqui, um arquivo por vez (sandbox desligado), Biome nos arquivos mexidos e o typecheck do
`multiplayer` e do `api-gateway`:

| Arquivo | Resultado |
| --- | --- |
| `packages/core/src/multiplayer/admin-rooms.test.ts`, `packages/core/src/http/planned-pause.test.ts` | 10 pass |
| `packages/multiplayer/tests/unit/capacity-policy.test.ts` | 6 pass |
| `packages/multiplayer/tests/unit/capacity-monitor.test.ts` | 3 pass |
| `packages/multiplayer/tests/unit/observability-{metrics,cost,tracing,resources}.test.ts` | 13 pass |
| `packages/multiplayer/tests/unit/http-api.test.ts` | 37 pass |
| `packages/multiplayer/tests/unit/supervision-api.test.ts`, `rooms-http-routes.test.ts`, `room-origin.test.ts` | 19 pass |
| `packages/multiplayer/tests/db/capacity.test.ts` | pulado aqui (sem banco); roda no `ci-multiplayer` |
| `packages/api-gateway/tests/unit/{planned-pause-breaker,finalize,multiplayer-supervision-routes}.test.ts` | 18 pass |
| `packages/admin/tests/multiplayer-admin-bff.test.ts`, `multiplayer-capacidade-tela.test.tsx` | 16 pass |
| `scripts/ci/{ci-paralelo,ci-focado-plano,multiplayer-kernel,railway-config}.test.ts` | pass |

Negativos cobertos: capacidade esgotada recusa com a causa e conserva as abertas (mesmas salas, mesmo
estado, nada preso: slots, vagas de anfitrião e chaves); 12 criações concorrentes em dois nós com teto
3 criam exatamente 3; nó sem lugar, drenando ou sem memória recusa com a sua causa enquanto outro nó
admite; reserva vencida e sala fechada devolvem a capacidade; a repetição não é recusada; acima do
teto sem certificado o serviço não sobe; 5.000 ids diferentes não criam série nova; o rastro não
carrega id, token, consulta, e-mail nem nome; 25 recusas por capacidade não abrem o disjuntor; o
painel recusa quem não é da equipe e quem fala em nome de outra pessoa; a sala que já jogava segue
recebendo estado depois da recusa (integração com o Colyseus e o kernel de verdade).

## CI completo

Runs completos (`gh workflow run ci.yml`), cada um cancelado quando o seguinte o substituiu:

- `-a` [51530082123](https://github.com/informach/sistema-zero/actions/runs/51530082123): o teste do
  registro por hora usava uma expressão que casava `refused_node_rooms`; trocado pela lista exata.
- `-b` [51532728968](https://github.com/informach/sistema-zero/actions/runs/51532728968): o teste do
  painel esperava total acima de zero com 20 GB-s (arredonda a zero centavo); medido por parte.
- `-c` [51536796500](https://github.com/informach/sistema-zero/actions/runs/51536796500): o
  `ci-multiplayer` verde, com a primeira medição (Xeon).
- `-d` [51541211344](https://github.com/informach/sistema-zero/actions/runs/51541211344) e `-e`
  [51545129544](https://github.com/informach/sistema-zero/actions/runs/51545129544): a medição
  reprovava (sala com menos da metade dos ticks; depois, o descarte do pool contado como queda).
  Corrigido: custo pelo tempo que as salas rodaram, eventos lidos antes do descarte, ritmo por sala
  no relatório.
- `-g` [51551929462](https://github.com/informach/sistema-zero/actions/runs/51551929462), SHA
  `5df01a6e83` (a staging juntada, com a migration regenerada como 0027): `ci-multiplayer` verde
  (banco, integração, medição), `ci-banco`, `ci-estudio`, `ci-sandbox`, `ci-demais`,
  `multiplayer-online-browser`, os typechecks 1 a 3 e os e2e verdes. Reprovaram três jobs, os
  MESMOS da staging na run [51549833368](https://github.com/informach/sistema-zero/actions/runs/51549833368)
  (`1ca8c07196`), com o mesmo erro, de outras frentes: `typecheck-0`
  (`studio/src/blockly/__tests__/cenaVivaExpansion.integration.test.ts(143,73)`), `ci-pacotes`
  (`studio-runtime`: "the pinned staging baseline promotes to the reviewed Multiplayer release") e
  `studio-e2e-chromium-3` (`pedagogical-presentation.spec.ts`, Explorador). Nos `ci-pacotes`, todos
  os pacotes que esta entrega toca passaram (core, api-gateway, admin e os demais, 0 fail).
- O run do SHA final (com a staging mais nova juntada) fica no relatório da entrega.
