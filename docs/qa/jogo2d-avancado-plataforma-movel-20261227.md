# Jogo 2D Avançado: a plataforma móvel da campanha segura o herói (27/12/2026)

Defeito visto pelos lotes de física do Multiplayer ([lote C2](multiplayer/PASSO3-KERNEL-CONTATO-TURNOS-C2-20261226.md),
"Decisões" 5 e "O que faltou"): na campanha individual (`SZGameKit`, aventura em fases) o herói
pousava na plataforma móvel, o pé afundava a cada passo e ele caía através dela cerca de 1 s depois do
pouso. A dona do produto decidiu: corrigir. Branch `fix/jogo2d-avancado-plataforma-movel-20261227`,
worktree `D:/sz-plataforma-movel-20261227`, sem push na staging, sem PR, sem deploy.

## Causa

`proStepCampaignEntity` (`packages/studio/src/official-extensions/game-2d-advanced/runtime/campaign.ts`)
reconhece quem está em cima da plataforma (velocidade vertical ≥ 0, pé a até 4 px do topo, por cima
dela) e então só **zerava `vy`, marcava "no chão" e levava o deslocamento da tábua**. A posição nunca
era resolvida: o pé ficava onde a gravidade do passo o tinha posto. Em todo passo seguinte a
gravidade (520 px/s², passo de 1/60 s) anda g·dt² ≈ 0,144 px para baixo antes da plataforma, e esse
afundamento se acumula. Quando o pé passa de 4 px abaixo do topo, a plataforma deixa de reconhecer o
herói e ele cai.

Medido no motor real (`playCampaign`, plataforma de fábrica do catálogo, `speed` 1 e `range` 64, sobre
o vazio, herói com o pé 1 px acima do topo):

| Passo | Pé (topo em 96 px) | No chão |
| --- | --- | --- |
| 10 | 96,444 | sim |
| 20 | 97,889 | sim |
| 30 | 99,333 | sim |
| 35 | 100,056 | **não: caiu, 0,57 s depois do pouso** |

Quem pousa com o pé até 4 px acima do topo (o caso do pulo, medido no lote C2: de 76,3 a 83,2 px com
o topo em 80) leva cerca de 1 s.

## Correção

No contato, a plataforma põe o pé no topo (`y = topo − altura do herói`) além de levar o deslocamento
horizontal, como as peças sólidas resolvem o contato (`collideTilemap`). É a metade que faltava do
contato, não um empurrão a mais: a faixa de 4 px, a condição de pouso, a ordem (herói primeiro,
cenário depois), o seno da tábua e o pulo continuam iguais. Diferença no motor: uma linha
(`heroOnPlatform.y += entity.y - entity.prevY` → `heroOnPlatform.y = entity.y - heroOnPlatform.h`,
com o comentário da causa).

O que muda para quem joga: em cima da tábua o herói fica com o pé no topo pelo tempo que quiser, anda
e pula dela. Quem pousava com o pé um pouco acima do topo (até 4 px) agora encosta nele no passo do
pouso, em vez de flutuar e afundar.

## O kernel do Multiplayer não muda

O herói da aventura no kernel (`tile-platformer`, `multiplayer-sim/native/src/tiles2d.rs`) já resolvia
a plataforma como caixa sólida e a levava junto: o pé fica no topo e o herói anda com a tábua. Era a
campanha que divergia. Com a correção, a campanha passa a fazer o mesmo que o kernel na carona, e a
`controller-parity` prova isso com um trecho novo. **Kernel continua `ede89f6d…`** (sem WASM, lock,
`committedKernel.ts`, manifesto 1.0.0 nem pacote local Python novos).

O caminho da plataforma continua diferente nas duas pontas, como já declarado em
`CAMPAIGN_KERNEL_DIFFERENCES` (seno na campanha; vai e volta em velocidade constante, com o mesmo
período e curso, no kernel: as regras do kernel não têm seno). Por isso o trecho novo mede o herói
**em relação à plataforma** (o pé no topo e o lugar em que ele está na tábua), que é a carona.

## `controller-parity` (kernel `ede89f6d…`, três modos)

Trecho novo `plataforma-movel` (tipo `carona`): tábua na coluna 31, linha 6, `speed` 1, `range` 48,
sobre o vão do chão de baixo; o herói nasce com o pé no topo; 5 ticks parado, 5 andando para a
direita, 5 voltando e 60 parado (75 ticks, 2,5 s). A plataforma leva o herói 44,8 px na fase.

| Trecho | Antes (campanha da staging) Δx × Δy | Depois Δx × Δy |
| --- | --- | --- |
| `plataforma-movel` (carona) | **27,1 × 80,4 px, reprovou** (a campanha caiu no chão de baixo; o kernel ficou em cima) | **1,1·10⁻¹³ × 0** |
| os sete trechos do lote C2 | ≤ 5,7·10⁻¹⁴ | iguais (≤ 5,7·10⁻¹⁴) |

Iguais nos três modos (cooperação, turnos e ação).

## Testes (um arquivo por processo, Bun 1.3.11)

| Arquivo | Antes da correção | Depois |
| --- | --- | --- |
| `game-2d-advanced/__tests__/campaignMovingPlatform.test.ts` (novo: o pé no topo, o herói no lugar e no chão em todo passo de 4 s com a tábua andando; depois de 2 s em cima o pulo sai com o impulso da campanha) | 0/2 (o pé a 95,29 px no 1º passo com o topo em 96; aos 2 s já fora do chão) | 2/2 |
| `tests/multiplayer/controller-parity.test.ts` (oito trechos) | reprovou o `plataforma-movel` nos três modos | 3/3 |
| `reinoZeroProPlaythrough.test.ts` (inclui as três fases de poço largo atravessadas pelo piloto nas móveis) | — | 18/18 |
| `proCampaign`, `playthrough`, `runtimeArchitecture`, `bundle`, `runtimePayload`, `reinoZeroProExample`, `reinoZeroProGeometry`, `multiplayerHost`, `recipeReplay` | — | 15, 89, 5, 1, 2, 8, 23, 16, 1 (todos verdes) |
| `multiplayer/adapters/game2dAdvancedPhysics`, `game2dAdvancedCampaign`, `game2dAdvancedCampaignPresentation`, `game2dAdvanced` | — | 3, 7, 2, 12 (todos verdes) |

## Cursos gravados e projetos antigos

- Nenhum curso ou aula gravada usa o Jogo 2D Avançado: os manifestos de `docs/aulas-interativas` usam só
  `game-2d`, `game-3d` e `cena-viva`; `scripts/cursos` e `docs/aulas-interativas-tecnico` também não citam
  `game-2d-advanced`, `movingPlatform` nem "plataforma móvel". Cadê, Chave do Farol, Ilha do Farol e o
  Faísca não passam por este motor. **Nenhum vídeo muda.**
- A plataforma da campanha aparece no exemplo Reino Zero Pro (galeria): o herói agora fica em cima das
  móveis dos poços largos; o piloto automático continua atravessando as três fases.
- `saltoNaFlorestaExample` e os moldes usam o `movingPlatform`/`rideOn` do molde
  (`runtime/platformer.ts`), outro código, sem mudança.
- Projetos salvos abrem e rodam como antes; só a queda através da tábua deixa de acontecer. Os
  projetos Pro guardam a cópia do motor: o inventário (`pro-engine-copies.generated.ts`) ganhou as três
  cópias novas e mantém as antigas.

## Arquivos gerados (Bun 1.3.11, CPython 3.14.2)

- `core/src/studio/pro-engine-copies.generated.ts` e `studio/src/modes/pro/multiplayerCopies.generated.json`
  (`gen:pro-engine-copies`: 3 cópias acrescentadas). Mudança no Core só nesse inventário gerado.
- `studio-runtime/runtime/validation-profile.json` (`gen:validation-profile`, porque `core/src/studio`
  mudou). A imagem do Worker só muda no próximo deploy dele.
- `adapter-support.json` (`gen:adapter-support`: a cópia nova do motor e o detalhe da
  `controller-parity` com o oitavo trecho).
- Sem diferença: `check:multiplayer-bootstrap`, `check:scene3d-runtime`, `check:pinta-region-runtime` e o
  manifesto da MP-53 (`release-artifacts.ts --python <CPython 3.14.2>`: `conferido: true`, kernel `ede89f6d…`).

## CI

`qa/jogo2d-plataforma-movel-20261227` em `8be9670f19` (a correção `26852ae79f` com a origin/staging
`85a3262748` juntada por merge, sem conflito; os gerados conferem de novo depois da junção). O CI
focado foi cancelado e o completo rodou: run `52154712006`.

- 1ª tentativa: 40 jobs verdes, entre eles `ci-estudio` (o teste novo, a `controller-parity` com os
  oito trechos, o Reino Zero Pro e o `adapter-support.json`), `multiplayer-kernel`,
  `multiplayer-online-*`, `multiplayer-python-browser` e os e2e do Estúdio. Reprovaram, sem relação
  com a mudança: `desktop-windows` ("Browser worker requires Node.js 22 or newer" no runner),
  `ci-pacotes` (dois testes do community-kids; na staging `2357aa8c4a`, run `52154917463`, o mesmo job
  reprovou no community-kids), `ci-multiplayer` (dois testes de drenagem e réplicas da MP-24) e
  `studio-e2e-chromium-1` (o servidor do e2e não subiu: HTTP 503 ao baixar o Pyodide; o mesmo job da
  staging no run `52154917463` reprovou igual, HTTP 403 no `pyodide.mjs`). No mesmo job o caso do
  Cadê Todo Mundo (Jogo 2D) passou na repetição (flaky).
- Rerun dos que falharam: **os quatro verdes; run concluído com sucesso (45 verdes, 1 pulado)**.
