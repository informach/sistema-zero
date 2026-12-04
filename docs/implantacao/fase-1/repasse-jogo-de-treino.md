# Repasse: Jogo de Treino nas bibliotecas de atividades

Frente: extensão **Jogo de Treino** do Estúdio (`packages/studio/src/official-extensions/training-game/`),
aprovada pela direção em 04/12/2026. A extensão já funciona sozinha no Estúdio Completo e no bloco de
Estúdio da aula. Este documento lista o que **outras frentes** precisam ligar para que ela funcione
também nas atividades das bibliotecas. Esta frente não editou o player, o `ruleRef` nem o vínculo de
oficina: são da P1-11/Root e da P1-10.

## O que a extensão já entrega

- Extensão normal do catálogo (`jogo-de-treino`, blocos `sz_jt_*`), instalável pelo "Mais blocos".
  Aparece para a criança quando um curso liberou algum bloco `sz_jt_*` em `studioUnlockBlocks`;
  a equipe vê sempre. Members e Gateway não mudaram.
- Três áreas próprias no projeto: "🎨 Aparência do jogo", "🧩 A regra do desafio" e "🏁 Rodadas"
  (tipos `sz_frame_jt_look`, `sz_frame_jt_rule` e `sz_frame_jt_rounds`). Elas viram um único
  `SZTreino.jogo({ visual, regra, rodadas })` no código.
- Motor `window.SZTreino`, que **começa sozinho** (sem tela de "Começar"). A conferência por execução
  (`prepareClassicCheckDocument` e o Worker do `studio-runtime`) funciona sem mudança.
- A cada rodada jogada, a prévia avisa quem hospeda o Estúdio com uma mensagem `postMessage`:

  ```ts
  { type: 'sz:round-played', round: number, total: number, correct: boolean, firstTry: boolean }
  ```

  Só números e booleanos atravessam. O envio usa a mesma origem conferida dos outros avisos da prévia
  (`preview/inputBridge.ts`).
- Seis exemplos na galeria: Grupos iguais, Dá dez, Trem dos padrões, Caixas que decidem, Caminho do
  robô e Conto ou não conto?

## O que falta ligar (dono indicado)

### 1. Player de atividades (P1-11/Root)

Arquivo: `packages/member-shell/src/components/activity-library/activity-studio-workspace.tsx`.

- Passar ao `StudioLesson`, por variante, `level`, `allowBlocks` e `allowExtensions` (com
  `jogo-de-treino`) vindos do vínculo de oficina (item 3). Sem isso o player abre o Estúdio sem a
  paleta da atividade.
- Ouvir `window.addEventListener('message', ...)` com `type === 'sz:round-played'`, conferindo que
  `event.source` é a janela da prévia do Estúdio. Cada aviso conta como "jogou" sem a criança
  declarar. Quando `round === total`, a partida terminou.
- A faixa do passo do Zappy ("monte a regra", "agora jogue") fica no player: a extensão não sabe em
  que passo a atividade está.

### 2. Conferência pela regra (F3)

Arquivo de contrato: `packages/core/src/activity-library/criteria.ts` (`ruleRef`).

- Resolver `ruleRef` no formato `studio-objective:<id>` como um objetivo do Estúdio, avaliado com
  `initialProject` da variante. O objetivo `usesBlock` já conta os blocos `sz_jt_*` dentro das
  áreas `sz_frame_jt_*` quando a regra não declara uma área do núcleo
  (`packages/core/src/learning/project-structure.ts`).

### 3. Vínculo de oficina (P1-10)

- Guardar por variante: `level`, `allowBlocks`, `allowExtensions` e `initialProject` (o projeto com as
  três áreas montadas, do jeito que a autora deixou). O admin monta esse projeto no próprio Estúdio.

## Recursos gerais da atividade guiada (já no Estúdio)

Travas de bloco com cadeado, lacuna (`sz_gap`), menu de autoria e montador por cartões são recursos
gerais do Estúdio (valem para aula e biblioteca), ligados por duas props de `StudioEditor` e
`StudioLesson`:

- `authoring?: boolean | { onOfferInPalette?, onCreateObjective? }`: menu do bloco com Travar,
  Virar lacuna, Mostrar no montador e, com os callbacks, Oferecer na paleta e Criar objetivo. Só
  para a equipe (editor de aula e de variante no admin), nunca para a criança.
- `assembler?: boolean`: painel de cartões ao lado da paleta, que muda os campos marcados dos
  blocos travados. O player liga quando a variante pedir.

O editor de aula do admin ainda não passa `authoring`: fica para a frente de melhoria do admin (worktree
próprio), que liga a prop no Estúdio do editor de aula e de variante.

Limites conhecidos: a trava, a marca do montador e a lacuna não viajam pela Ponte (editar o código
apaga a atividade guiada) e não entram no desfazer; o menu de autoria vale só no editor de blocos
JavaScript.

## Como conferir

- `packages/studio/src/official-extensions/training-game/__tests__/` (motor, codec e exemplos).
- `packages/member-shell/tests/kids-journey-access.test.ts` (a regra dos cursos para a extensão).
