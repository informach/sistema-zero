# Passo 3 do Multiplayer, lote C: física de campanha da MP-35 (25/12/2026)

Fecha o item de classe c da MP-35 no [aceite do passo 3](PASSO3-MOTORES-ACEITE-20261224.md):
"Física de campanha compilada para o kernel e `controller-parity`; estágios durante a partida"
(o [recibo da MP-35, §48](MP-35-integracao-20261202.md) dizia: "Falta ligar o mapeamento à
compilação dos blocos de campanha"). Branch `feat/multiplayer-passo3-fisica-20261225`, worktree
`D:/sz-mp-passo3c-20261225`, sem push na staging, sem PR, sem deploy. Fora do lote: online e
reconexão (lote B), Molda/água/terreno (lote D) e Python.

## 1. A aventura compilada para o kernel

`multiplayer/adapters/game2dAdvancedCampaign.ts` (`withCampaignStages`), chamado pelo compilador da
MP-08 quando o motor é o Jogo 2D Avançado e o projeto tem blocos de aventura. O compilador lê
`SZGameKit.defineCampaign`, `SZGameKit.defineCampaignStage` e `SZGameKit.startCampaign` como dados
(só literais JSON no nível principal, como `generators/js.ts` escreve), confere cada fase com a
mesma régua do motor (`normalizeCampaignStage`) e junta às regras da criança, como o mapa do Mundo
3D. O manifesto leva o hash das regras compiladas: mudar uma peça muda o `rulesHash`.

**O que vira regra que o kernel executa:**

| Na campanha | No kernel |
| --- | --- |
| Cada fase (`defineCampaignStage`), na ordem do projeto | Uma fase das regras (`aventura-fase-N`, até 16); as fases ficam lado a lado no mundo, a 600 tiles uma da outra (a fase mais larga e o vão da queda mais longa cabem), fundo no y = 0 |
| `startCampaign("id")` | `initialPhaseId` da fase pedida (sem argumento, a primeira da aventura) |
| Peças sólidas `#` e `B` | Caixas estáticas juntadas por linha e empilhadas, sem atrito, pelo `compileCollisionMap` do Core (16 por corpo) |
| Herói da fase | Um herói por vaga (`aventura-heroi`, plataforma), lado a lado a um tile do herói da fase; ação `aventura-andar(x, pulo)` |
| Gravidade, andar, pulo, teto de queda (`campaignPhysics.ts`) | Os parâmetros do herói (`campaignKernelPhysics`, abaixo) |
| Moeda e gema | Sensores com `pego`; quem encosta pega uma vez; `aventura-moedas`/`aventura-gemas` contam |
| Espinhos `^`, cair 2 tiles abaixo da fase, tempo da fase | O herói volta ao ponto de retorno dele |
| Ponto de retorno | Quem encosta passa a voltar ali (`retorno-x`, `retorno-y` do herói) |
| Plataforma móvel | Cinemática, vai e volta com o período e o curso da campanha (velocidade média do seno), carona por atrito |
| Saída (`nextStage`) | Um herói na saída leva todos à próxima fase, cada um na sua vaga; na última fase, fim da partida |
| Saída secreta e portal (`secretStage`) | Levam todos à fase secreta; sem fase secreta, nada (como na campanha) |
| Placa | Só desenho; não entra no kernel |

**O que é recusado** (antes de abrir as telas, com a fase, o lugar e o que fazer; a lista inteira de
uma vez): água `~`, escada `H`, plataforma de passar por baixo `=`, bloco de prêmio `?`, inimigos
(terrestre, voador, com espinhos, casco), guardião, poder, gatilhos da fase, saída que pede o
guardião, fase que leva a uma fase não definida, mais de 16 fases, começo sem espaço para quatro
heróis e o que passar dos limites do kernel (colisores, entidades, bytes). Também recusa, com o
lugar no código, trocar de fase por bloco (`goToStage`, `nextStage`, `warpToStage`, `loadCampaign`,
`restartAtCheckpoint`, `setCampaignCheckpoint`: na partida, quem troca a fase é a saída, igual em
todas as telas), fase definida dentro de outro bloco e fase com valores calculados. As regras da
criança não podem trazer o próprio herói dos jogadores, mais de uma fase nem nomes `aventura-`.
No laboratório a recusa tem frase própria: "A aventura ainda não cabe na partida com quatro
jogadores. {fase, lugar e o que trocar} Seu projeto foi preservado." (`isCampaignRefusal`,
`LabProblem('campaign')`).

**A física (`game2dAdvancedPhysics.ts`).** Medi no kernel qualificado que cada passo de 1/60 s do
Rapier 0.36.1 integra a gravidade em 4 subpassos (240 Hz): o ápice com impulso v é v²/2g − v·h/2,
h = 1/240 s. A campanha integra a 60 Hz e anda o impulso inteiro no passo do pulo. As duas parábolas
são a mesma em todo instante com o impulso J = v + g·(1/60 + 1/240)/2: o ápice medido no kernel é
2,633330 tiles, o da campanha 2,633333 (antes: 2,4985 com J = v, 1,1% abaixo). O teto de queda é o
do motor (900 px/s, conferido no texto do runtime). As diferenças que sobram estão em
`CAMPAIGN_KERNEL_DIFFERENCES` (coiote, buffer e corte do pulo; correr, água, escada; plataforma
triangular; carona por atrito; sem vidas nem forma; contato, abaixo).

## 2. `controller-parity`

`tests/multiplayer/controllerParity.ts`, no harness comum (`adapter-harness.ts`, checagem
`controller-parity` do Jogo 2D Avançado nos três modos; o teste do plano está em
`mp35-integration-review.test.ts`). A campanha individual roda no motor real (`playCampaign`, tecla
→ ação, relógio fixo de 60 Hz, dois passos por tick); o kernel roda a aventura compilada da MESMA
fase no kernel qualificado, com os frames como a sala local da MP-32 os monta (o tick de abertura e
a entrada de cada tick; a vez e a rodada de verdade; uma instância do WASM por trecho), com as
MESMAS entradas. Mede o
canto do herói em px da fase a cada tick. Tolerância: **1 px**, decidida antes da medida (abaixo de
um pixel a tela não mostra diferença). Sete trechos, cada um do zero:

| Trecho | Tipo | Máx. Δx (px) | Máx. Δy (px) |
| --- | --- | --- | --- |
| andar 60 ticks e parar | controle | 0,968 | 0,866 |
| pulo parado (subida, ápice, pouso) | controle | 0 | 0,866 |
| voo do pulo andando (até o tick antes do pouso) | controle | 0,967 | 0,866 |
| andar até a parede e empurrar | controle | 0,968 | 0,866 |
| pouso do pulo andando | contato | 2,68 | 0,87 |
| sair da borda e cair 5 tiles | contato | 3,44 | 18,74 |
| subir a quina do degrau | contato | 4,10 | 15,48 |

Os mesmos números nos três modos (cooperação, turnos e ação). **O controle passa em 1 px** (os 0,97
vêm de um empurrão da emenda de peças da campanha; os 0,87, da zona morta dela). **O contato não**,
e não alarguei a tolerância: ele é relatado na evidência e o teste confere que as duas pontas
terminam no mesmo chão. As causas, medidas na trajetória tick a tick:

1. **Zona morta da campanha.** O resolvedor de peças só vê a peça de baixo depois de 1 px
   (`y + h - 1`): parado, o herói afunda até 0,87 px e acumula até ~35 px/s de queda que ninguém
   vê. Ao sair da borda ele já cai com essa velocidade e pousa 2 a 3 ticks antes do kernel (os 18 px
   no meio da queda).
2. **Emenda de peças.** Com o herói afundado, o chão às vezes o empurra até 1 px para a frente
   (eixo de menor sobreposição).
3. **Quina.** A campanha sobe o herói pela quina quando falta menos de um passo para passar do
   topo; o kernel, só depois de passar (1 a 2 ticks de diferença).
4. **CCD do kernel.** Num pouso rápido o CCD para o corpo no toque e o resto do passo não anda (até
   ~1,4 px de andar a menos).

Nenhuma regra compilada muda isso: 1 a 3 são do motor individual (mexer muda os cursos gravados e
os projetos antigos) e 4 é do kernel (o CCD vale para todo corpo). Ver "O que faltou".

## 3. Fases durante a partida

No espírito do `nextLevel` do lote A, mas com a fase COMPARTILHADA (a física é do kernel, então o
chão de uma tela tem de ser o de todas):

- **Kernel:** a saída troca a fase das regras e leva os quatro heróis ao começo da fase nova, cada
  um na sua vaga e com o ponto de retorno novo, no mesmo tick.
- **Motor (só a variante Multiplayer; o individual conserva os bytes,
  `multiplayerHost.test.ts::conserva os mesmos bytes`):** a porta nativa ganha `campaign` (as fases
  na ordem do projeto, mostrar a fase da partida). Mostrada uma fase, a aventura local para (sem
  herói, inimigos, gatilhos nem tempo próprios, também depois de "jogar de novo") e a tela desenha
  o cenário da fase que o kernel decidiu.
- **Ponte:** a fase confirmada chega antes das réplicas (`campaignPhase`, chamado pela sessão de
  autoria); cada réplica vai para a fase dela em px da fase, o que é de outra fase some, o chão e os
  espinhos são cenário (não são desenhados como réplica) e a câmera segue o próprio herói pela fase.
- **Laboratório:** aparência com as cores da campanha; a moeda some quando é pega.

## Testes (um arquivo por vez, Bun 1.3.11, kernel qualificado `8d36713125…`)

| Arquivo | Resultado |
| --- | --- |
| `adapters/game2dAdvancedCampaign.test.ts` (compila, recusa com lugar; no kernel: moeda, espinhos, queda, ponto de retorno, saída → fase 2 com os quatro heróis, fim da partida, `startCampaign`, plataforma, tempo da fase) | 7/7 |
| `adapters/game2dAdvancedCampaignPresentation.test.ts` (quatro telas: a saída troca a fase em todas, réplicas da fase certa, cenário não desenhado, câmera) | 2/2 |
| `compiler/campaign.test.ts` (blocos de aventura no compilador, hash muda, recusas com lugar, sem aventura nada muda, o Jogo 2D não lê blocos do Avançado) | 6/6 |
| `tests/multiplayer/controller-parity.test.ts` (três modos) | 3/3 |
| `tests/multiplayer/mp35-integration-review.test.ts` (inclui o teste do plano) | 7/7 |
| `adapters/game2dAdvancedPhysics.test.ts` (ápice do kernel = ápice da campanha a menos de 1 px) | 3/3 |
| `game-2d-advanced/__tests__/multiplayerHost.test.ts` (porta da aventura; bytes do individual) | 16/16 |
| `core/src/multiplayer/collision-map.test.ts` | 4/4 |
| Regressões: `compiler.test.ts` 38, `world3d.test.ts` 7, `namespace-ownership.test.ts` 6, `document.test.ts` 4, `game2dAdvanced.test.ts` 12, `game2dAdvancedRuntimeBridge.test.ts` 15, `labInputs.test.ts` 8, `labCompile.test.ts` 7, `panelCopy.test.ts` 2, `runtimePayloadBudget.test.ts` 8 | todos passaram |

## Arquivos gerados

Todos com o Bun 1.3.11 (a versão do CI), depois do merge da origin/staging:

- `gen:multiplayer-bootstrap`: os cinco inícios oficiais mudam (o Core do mapa de colisão entra em
  todos; o do Jogo 2D Avançado também pela fase da aventura).
- `gen:pro-runtime-declarations`: o contrato da porta nativa ganhou a aventura (o CI apontou).
- `adapter-support.json`: as seis entradas do Jogo 2D (o tipo da aparência ganhou o cenário) e do
  Jogo 2D Avançado (a `controller-parity` e o módulo da aventura), pelo mesmo harness
  (`verifyAdapter`, alvo `browser`); os três motores 3D conferidos iguais; os Python como vieram.
- Manifesto da MP-53 (`release-artifacts.ts --python <CPython 3.14.2> --gravar`): o SDK do navegador
  mudou com o Core; o hash calculado aqui é o mesmo que o CI calculou. **Colide com o lote B**, que
  também regrava a mesma linha de `packages/multiplayer-sim/releases/1.0.0.json`: quem juntar depois
  regera.
- `check:pro-engine-copies` e `check:validation-profile`: sem diferença.

## Decisões tomadas pela recomendação

1. **Core:** `compileCollisionMap` aceita `friction` opcional (0 a 10). Sem o campo, nada muda: o
   mesmo 0,8 e o mesmo hash do mapa do Mundo 3D (`collision-map.test.ts`). A aventura compila o chão
   com atrito 0, porque o herói da campanha anda sem atrito de chão.
2. **Impulso do pulo compensado.** O mapeamento da campanha para o kernel muda de J = v para
   J = v + g·(1/60 + 1/240)/2: é a mesma parábola da campanha (medida), não um ajuste para passar.
   Vale também para a fixture de plataforma da MP-35; o teto de queda passa a ser o do motor.
3. **A fase é compartilhada.** Diferente do `nextLevel` do Jogo 3D Avançado (fase de cada tela), na
   aventura a fase é a das regras do kernel, porque o chão e a física são do kernel; os blocos de
   trocar de fase são recusados na partida, com o lugar e a frase.
4. **Sem vidas na partida.** Espinhos, queda e tempo devolvem o herói ao ponto de retorno dele; não
   há vidas, forma, pontuação de 100/1000 nem "fim de jogo" por vidas (listado nas diferenças).
5. **Contato fora do 1 px.** A `controller-parity` exige 1 px no controle (andar, pulo, parede, voo)
   e relata o contato com os números e as causas; o contato não foi escondido nem a tolerância
   alargada.
6. **Fases lado a lado a 600 tiles.** A tela acha a fase pelo x, sem dado a mais no estado.
7. **Sala online:** a recusa da aventura sai do servidor das regras como `RULES_INVALID` com a
   mensagem; a dica própria na sala online (como `world-budget`) não entrou porque passa pelo
   serviço de salas, pelo BFF e pelo painel online, que o lote B está mexendo agora.

## O que faltou e o motivo real

- **Contato (pouso andando, borda, quina) dentro de 1 px:** exige mudar o resolvedor de peças da
  campanha (zona morta, emenda, quina), o que muda os cursos gravados e os projetos antigos, ou
  tirar o CCD do herói no kernel (Rust, nova qualificação do WASM e toda evidência regerada). Decisão
  da dona.
- **Água, escada, plataforma de passar por baixo, bloco de prêmio, inimigos, guardião, poder e
  gatilhos na partida:** recusados; cada um pede regra nova (alguns, kernel novo).
- **Dica própria da aventura na sala online:** depois do lote B (ver decisão 7).
- **Ensaio no navegador** (prévia real com a porta nativa e a aventura nas quatro telas): a prova é
  no Bun com o motor real e o kernel; o e2e fica para quando a prévia do Avançado abrir projetos de
  aventura na equipe.

## CI

- `qa/multiplayer-passo3c-20261225-a` (`9531d6177e`, run `51838632819`, cancelado no fim e ref
  apagada): apontou as declarações do Pro (`check:pro-runtime-declarations`), o manifesto da MP-53, um
  tipo em `game2dAdvancedCampaign.ts` e no teste dele (typecheck e o build do Kids no e2e), a guarda
  de template do runtime (`mpCampaignDraw` fora da lista) e falta de memória no
  `mp35-integration-review.test.ts` (a paridade abria cinco instâncias do kernel por trecho; agora uma,
  e uma medida por modo). Duas falhas que não eram deste lote: `ci-multiplayer` (MP-56, interleavings
  das salas contra o Postgres, `pg_advisory_xact_lock`) e `ci-banco` (lembretes do curso, Postgres
  real, tempo esgotado); as duas passaram no run seguinte sem mudança nesses pacotes.
- `qa/multiplayer-passo3c-20261225-b` (`7b556aeecb`, depois do merge da origin/staging, run
  `51844831055`): **CI completo verde**, todos os jobs.
- Ref final: ver o relatório do lote (a ref `-c`, com este recibo).
