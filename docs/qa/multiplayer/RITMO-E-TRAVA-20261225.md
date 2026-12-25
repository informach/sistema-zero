# Ritmo da sala e trava da extensão no servidor (25/12/2026)

Dois defeitos achados na prova real da staging de 25/12/2026
([MP-20/24 na staging](MP-20-24-STAGING-20261225.md), branch `feat/multiplayer-prova-staging-20261225`):

1. a sala de duas jogadoras do Jogo 2D do laboratório andou a ~7,5 ticks/s em vez de 30 Hz;
2. o servidor abriu sala (`POST /api/multiplayer/salas` 201 no BFF do Kids) com um projeto cuja
   extensão (Multiplayer) a criança ainda vai ganhar; o editor dela nem abria o projeto.

- **Onde:** worktree `D:/sz-mp-ritmo-20261225`, branch `fix/multiplayer-ritmo-sala-20261225`, a
  partir da origin/staging `3b6c63595c` (MP-58), com a origin/staging `4a49213d86` juntada por merge.
- Só leitura na staging (métricas internas do serviço `multiplayer` por `railway ssh`); nada de
  redeploy, restart ou variável.

## Defeito 1: o ritmo da sala

### O ritmo previsto para esse jogo

O projeto do laboratório (`studio/e2e/fixtures/multiplayer-editor-lab`) usa as regras da corrida 2D
(`multiplayer-sim/tests/fixtures/2d-race.json`, `familyRules('cooperative', 'game-2d')`). As regras
não declaram ritmo próprio: a sala roda no `MULTIPLAYER_LIMITS_V1.authoritativeHz` (30 Hz) e entrega
o estado a 15 Hz (`deltaHz`). 30 Hz é o previsto: 7,5 é defeito.

### Causa, com a medição

Eram duas causas em sequência.

**(a) Até a MP-58 (o deploy da prova, `f1c4a78c8d`): o tick esperava a gravação durável do diário.**
No código de antes, o tick que precisava do diário fazia `await this.#confirm()` dentro do `#tick`
(o lote ia ao armazenamento, o R2 na staging, era lido de volta e registrado no banco) e nenhum tick
novo começava antes. Medido no CI com a prova rodando sobre o código de `f1c4a78c8d` (refs
`qa/multiplayer-ritmo-20261225-antes` e `-antes2`, job `ci-multiplayer`, tabela abaixo): com a sala
durável, **1,8 a 2,8 Hz** e o controle em p50 0,55 a 0,84 s; na mesma prova e na mesma carga, o
código de agora anda a 29,4 a 30 Hz. Com a sala volátil (sem diário no caminho do tick), o código
antigo andava a 26,7 Hz: a espera era o diário. A staging, com o R2 de verdade, mediu 7,5 Hz e 1,3 s.
A MP-58 (`3b6c63595c`, gravação em grupo com a cauda no Postgres e o R2 só nos checkpoints) tirou
essa espera do tick e **não foi reescrita aqui**: na staging com a MP-58 a prova da coordenação
mediu 26,7 ticks/s (28,8 depois do restart) e controle → estado p50 0,30 a 0,34 s (evidência
`docs/qa/multiplayer/evidence/mp20-24-staging-20261225/2-sessao-30min-redeploy-restart-3b6c63595c.jsonl`).
Fica a prova de regressão (o segundo caso abaixo): sala durável com o R2 a 100 ms por gravação.

**(b) Depois da MP-58 (a staging de agora): o `setInterval` do tick acumula o atraso.** Medido na
staging às 13:28 UTC, com a MP-58 no ar, uma sala com duas pessoas aberta num nó
(`/internal/v1/metrics` lido de dentro do contêiner, `mp_tick_step_ms_count` a cada 5 s por 60 s):

| Medida (60 s, sala de 2 pessoas) | Valor |
| --- | --- |
| Passos do tick por segundo | 27,4 a 28,2 a cada 5 s; **27,8 Hz** no minuto (1.667 passos) |
| Passo do kernel (ida e volta ao processo do pool) | média 7 a 11 ms; 22 de 1.667 acima de 33 ms |
| Atraso de cada disparo do laço de eventos (`mp_event_loop_lag_ms`) | média **3,9 ms** por disparo |

O passo cabe folgado no período (33,3 ms), mas o ritmo ficou 7% abaixo, constante. O tick era um
`setInterval(…, 33,3)`: o Bun (como o Node) agenda o disparo seguinte a partir do disparo anterior,
então o atraso de cada disparo soma ao período. Com ~4 ms por disparo, 33,3 + ~3,9 ms ≈ 37 ms por
tick ≈ 27 Hz. Com o laço mais ocupado (mais salas, coleta de lixo), cai mais. É a hipótese "laço de
tick baseado em setInterval com atraso acumulado" do pedido. **Não é jitter do relógio:** jitter
espalha os disparos em volta da grade e não muda a média; aqui cada atraso entra no período seguinte,
e a média cai de forma constante (o mesmo 27,0 Hz no CI com o laço ocupado, abaixo). É defeito. As outras hipóteses foram descartadas
pela medida: o tick não espera o banco nem o R2 (MP-58; `mp_journal_writes_total` agora só conta
os checkpoints no R2, 2 em 10 s), não há `await` de banco, R2 ou publicação no caminho do tick além
do passo do kernel, o relógio do kernel é em ticks (o servidor monta o quadro com `tick + 1`) e não há
limite de taxa no envio (o estado sai a cada dois ticks, `DELIVERY_EVERY_TICKS`).

### Correção

O tick passou para uma grade fixa (`packages/multiplayer/src/infrastructure/colyseus/fixed-rate-ticker.ts`,
`startFixedRateTicker`): cada disparo mira o próximo ponto de início + k × 33,3 ms (`setTimeout` com
a espera que falta), então o atraso de um disparo encurta a espera do seguinte e o ritmo médio fica
nos 30 Hz enquanto o atraso for menor que um período. Atrasado um período inteiro ou mais (o
processo parou), a grade pula para o próximo ponto futuro: os ticks perdidos não voltam em rajada
(continua "sem recuperar ticks perdidos", como a sala já prometia). A posse e a limpeza seguem no
`setInterval` (não pedem precisão). A guarda de um tick por vez (`#ticking`) não mudou.

### Testes

- `packages/multiplayer/tests/integration/room-tick-rate.test.ts` (banco real, roda no CI em
  `ci-multiplayer` pelo `test-foundation.ts`): o servidor de salas, o kernel certificado nos
  processos do pool e o Postgres de verdade, relógio real, duas pessoas mexendo (um controle a cada
  200 ms cada uma) por 8 s, as regras da corrida 2D.
  1. **O relógio:** sala volátil (nada além do kernel no caminho do tick) com o laço de eventos do
     processo do serviço ocupado (8 ms síncronos a cada 8 ms do relógio). Exige ritmo entre 29,4 e
     30,6 Hz para cada jogadora, todo controle de volta, controle → estado confirmado p50 ≤ 3 ticks e
     p95 ≤ 5 ticks (sem rede no meio: o tick seguinte e a próxima entrega a 15 Hz).
  2. **A regressão da MP-58:** sala durável (cauda do diário no banco, checkpoints no armazenamento,
     como na staging) com o armazenamento (o R2) a 100 ms por gravação, sem carga. Exige o mesmo
     ritmo, todo controle de volta e p95 abaixo de 1 s (o teto de 1 s à frente do diário); se o tick
     voltar a esperar a gravação durável, o ritmo desaba.
- `packages/multiplayer/tests/unit/fixed-rate-ticker.test.ts` (relógio de mentira, sem banco):
  4 ms de atraso em cada disparo dão 1.800 ticks em 60 s (o `setInterval` daria ~1.665); atraso
  variável abaixo de um período não ganha nem perde tick; parada de 1 s pula os ticks perdidos sem
  rajada; parar (inclusive de dentro do tick) não agenda mais.

### O que o CI mediu (job `ci-multiplayer`, `room-tick-rate.test.ts`)

Ritmo de cada jogadora / controle → estado p50, p95. "Carga" = o laço ocupado 8/8 ms.

| Código (SHA da run) | Sala e condição | Ritmo / p50, p95 | Run |
| --- | --- | --- | --- |
| `f1c4a78c8d` + a prova (`585f72c972`) | volátil, carga | 26,67 Hz / 37, 59 ms | [51800540578](https://github.com/informach/sistema-zero/actions/runs/51800540578) |
| `f1c4a78c8d` + a prova (`585f72c972`) | durável, diário e R2 a 100 ms, carga | **2,79 Hz** / 545, 791 ms | idem |
| `f1c4a78c8d` + a prova (`cc46d8ac57`) | durável, carga | **2,18 Hz** / 656, 1.106 ms | [51811949617](https://github.com/informach/sistema-zero/actions/runs/51811949617) |
| `f1c4a78c8d` + a prova (`cc46d8ac57`) | durável, R2 a 100 ms, carga | **1,76 Hz** / 839, 1.390 ms | idem |
| `3b6c63595c` (MP-58) + a prova (`cb91a2593e`) | volátil, carga | **27,04 Hz** / 40, 57 ms (reprova) | [51795480127](https://github.com/informach/sistema-zero/actions/runs/51795480127) |
| grade fixa (`2823a43289`) | durável, carga | 29,46 Hz / 649, 1.097 ms | [51811937817](https://github.com/informach/sistema-zero/actions/runs/51811937817) |
| grade fixa (`2823a43289`) | durável, R2 a 100 ms, carga | 29,41 Hz / 662, 1.069 ms | idem |
| **grade fixa (`37b0afdc33`, a prova final)** | volátil, carga | **30,04 Hz** / 37,5, 59,5 ms | [51817540575](https://github.com/informach/sistema-zero/actions/runs/51817540575) |
| **grade fixa (`37b0afdc33`, a prova final)** | durável, R2 a 100 ms, sem carga | **29,98 Hz** / 37,4, 44,6 ms | idem |

- O relógio: com a mesma carga, 27,0 Hz no código da MP-58 e 30,0 com a grade fixa. O controle volta
  em ~1 a 2 ticks mais a entrega a 15 Hz (sem rede no teste): "rede + 1 a 2 ticks", como pedido.
- A espera do diário: com a sala durável, o código antigo fica em 1,8 a 2,8 Hz; o de agora, a 29,4 a
  30 Hz. A prova final da regressão (sala durável, R2 lento, sem carga) não rodou sobre o código
  antigo (a run `qa/multiplayer-ritmo-20261225-antes3` foi cancelada para liberar os runners, que
  estavam todos ocupados); as linhas de `f1c4a78c8d` com sala durável são a medida de antes.
- **Nota de medição:** com a sala durável E a carga 8/8 ms, o controle → estado ficou em ~650 ms nos
  dois códigos, mesmo com o armazenamento rápido. A carga deixa o laço quase todo ocupado e cada ida
  ao banco (a transação do diário tem várias) espera o laço: é a medida da carga, não do tick. Por isso
  a prova final separa o relógio (sala volátil com carga) da durabilidade (sala durável sem carga).
- Primeiras versões da prova: a sala sem armazenamento é volátil (o caso "diário de 100 ms" de
  `cb91a2593e` e `d719681d5f` não exercitava o diário); corrigido em `2823a43289`.

## Defeito 2: a sala com extensão que a criança ainda vai ganhar

### Onde o editor decide

O aviso "Este projeto usa ferramentas que você ainda vai ganhar nas aventuras" sai de
`studio/src/components/projects/importProjectFile.ts` com o `allowedExtensions` que o host passa.
O host (member-shell, `server/studio-unlocks.ts`, `studioTierFromTools`) monta essa lista pela regra
de sempre: a equipe com `catalog: 'all'` tem o catálogo inteiro; o resto, as extensões dos blocos
conquistados (`extensionsForBlocks`, vínculo bloco → extensão do `SERVER_BLOCK_CATALOG`). No Python,
as extensões vêm dos cursos Python (`freePythonCurriculum` do Members, `pythonCourseExtensionsForBlocks`).

### A trava no servidor, com a MESMA fonte

- **Estúdio:** a regra saiu do member-shell para `@sistemazero/studio/earned-extensions`
  (`packages/studio/src/core/earnedExtensions.ts`): `extensionsForBlocks`, `allCatalogExtensions` e
  `extensionsStillToEarn(extensõesDoProjeto, blocosConquistados, linguagem)`. O member-shell passou a
  importar dela (nenhum mapa duplicado; `extensionsForBlocks` continua exportado pelo
  `studio-unlocks.ts`).
- **Multiplayer:** a fonte da origem lê `installedExtensions[].id` da cópia que o servidor compilou
  (`projectExtensionIds`, no projeto salvo, no rascunho da aula e na publicação) e a abertura manda
  a lista ao Members (`extensions` no pedido `host` da `hosting-decision`). Nunca vem do pedido do
  navegador.
- **Members:** `MultiplayerHostingService.decide` recusa com `extension_locked` quando
  `extensionsStillToEarn` acha alguma extensão do projeto que o autor ainda vai ganhar, com os
  blocos conquistados que o `executeWithWindow` (a decisão do editor) já leu: nenhuma leitura a mais.
  A recusa vem antes das chaves dos pais e do limite do dia.
- **Código e frase:** o Multiplayer devolve `EXTENSION_LOCKED` (403). Frase da criança (a mesma do
  editor): "Este jogo usa ferramentas que você ainda vai ganhar nas aventuras. Ele continua guardado e
  vai abrir quando você ganhar essas ferramentas." Na aba "Jogar junto" (`playTogetherCopy.ts`) e no
  painel da sala online (`panelCopy.ts`, pt-BR e en).

### Testes

- `packages/members/tests/unit/multiplayer-hosting.test.ts`, "extensão que a criança ainda vai
  ganhar": recusa a criança sem o Multiplayer conquistado (e não lê chaves dos pais); aceita quem
  conquistou um bloco do Multiplayer; projeto só com o Jogo 2D, lista vazia e pedido sem lista
  (projetos antigos e o Multiplayer anterior a esta regra) seguem iguais; a reconferência do prazo não
  muda; no Python a extensão vem dos cursos Python; a prévia da equipe abre.
- `packages/multiplayer/tests/unit/members-hosting-policy.test.ts`: a abertura manda as extensões e
  `extension_locked` vira `EXTENSION_LOCKED`, com a frase da criança.
- `packages/multiplayer/tests/unit/saved-project-origin.test.ts`: a origem do projeto salvo traz
  `['game-2d', 'multiplayer']` da cópia conferida.
- Rodados aqui (um arquivo por vez): os três acima, `members/tests/integration/multiplayer-s2s-contract.test.ts`,
  `member-shell/tests/studio-unlocks.test.ts`, `core/src/multiplayer/limits.test.ts`,
  `studio/.../simulator/panelCopy.test.ts` e `multiplayer/tests/unit/fixed-rate-ticker.test.ts`: todos verdes.

## Core, gerados, migrations e variáveis

- **Core:** `core/src/multiplayer/hosting-decision.ts` (`extensions` opcional no pedido `host`; motivo
  `extension_locked`) e `core/src/multiplayer/errors.ts` (código `EXTENSION_LOCKED`; o teste de
  contagem passou de 25 para 26 códigos).
- **Gerados:** os cinco bootstraps do Multiplayer (`gen:multiplayer-bootstrap`, levam o
  `MULTIPLAYER_ERRORS`) e o SDK do navegador do lançamento `1.0.0`
  (`multiplayer-sim/releases/1.0.0.json`, `release-artifacts.ts --gravar` com o CPython 3.14.2; o
  `transport.ts` do cliente usa o `MULTIPLAYER_ERRORS`). O 1.0.0 ainda não foi publicado (o mesmo
  caminho de `01e24dc1e7`). `check:pro-engine-copies` e `check:validation-profile` conferidos.
- **Migrations:** nenhuma. **Variáveis:** nenhuma.
- **Ordem de publicação:** o campo é opcional nos dois lados. Members antes ou depois do Multiplayer
  funciona: Members novo sem a lista não trava (como antes); Multiplayer novo com Members antigo
  manda um campo que o esquema estrito antigo recusa (400 → `SERVICE_UNAVAILABLE` na abertura) até o
  Members novo subir. Na onda da staging os dois sobem juntos; na produção, **Members primeiro**.

## CI

- Código final (`37b0afdc33`, ref `qa/multiplayer-ritmo-20261225-e`): CI completo
  [51817540575](https://github.com/informach/sistema-zero/actions/runs/51817540575) **verde** em
  todos os jobs (só `deploy-staging` pulado, como em toda ref fora da staging), inclusive
  `ci-multiplayer` (as duas provas do ritmo), `ci-demais` (os gerados), os quatro `typecheck`, os
  três `multiplayer-pacote-local-*` (o SDK do navegador do 1.0.0 conferido) e os e2e do Estúdio.
- Numa versão intermediária (`d719681d5f`, run 51798276103) o `ci-multiplayer` reprovou também em
  "MP-56: interleavings das salas contra o banco" com `canceling statement due to lock timeout`
  (Postgres). Não se repetiu nas runs seguintes do mesmo job (`d0e124e74a`, `2823a43289`,
  `37b0afdc33`) nem toca o que mudou aqui; fica registrado como instável.
- O recibo entrou depois, num commit só de documento, juntado à origin/staging; o CI desse SHA está
  no relatório da entrega.

## Decisões tomadas pela recomendação

1. **A prévia da equipe (`privileged`) abre sala com qualquer extensão.** Pedido: "Equipe/admin na
   prévia continua podendo". No editor, a conta da equipe tem o catálogo inteiro (`blocks: null`);
   o perfil Kids de uma conta da equipe, no editor, segue os blocos conquistados. No servidor a prévia
   da equipe inteira (a conta e os perfis da própria conta, o que a borda reconhece como prévia) fica
   de fora da trava, para a equipe seguir provando o Multiplayer ainda em construção.
2. **A trava vale na abertura, não na reconferência.** A reconferência do prazo (sem borda) não manda
   a lista: uma sala já aberta não fecha por esta regra nova. Blocos conquistados não são retirados,
   então a abertura basta.
3. **Python pela regra do Python.** No projeto Python, a extensão é a dos cursos Python (como o editor
   Python decide); o bloco do Multiplayer dos cursos JavaScript não libera o Multiplayer no Python.
4. **A Escola fica como está.** O aluno da escola abre sala pela `SchoolHostingPolicy` (o rascunho da
   aula com o Multiplayer que o Estúdio da aula põe); essa regra não passa pelo Members e não mudou.
5. **Frase igual à do editor**, para a criança ler a mesma coisa nos dois lugares.
