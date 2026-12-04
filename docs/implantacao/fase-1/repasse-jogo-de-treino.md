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

  Só números e booleanos atravessam. O envio usa o canal da prévia (`preview/inputBridge.ts`).
  Isso é telemetria de execução do projeto autoral, não uma prova de aprendizagem nem de acesso.
- Seis exemplos na galeria: Grupos iguais, Dá dez, Trem dos padrões, Caixas que decidem, Caminho do
  robô e Conto ou não conto?

## O que falta ligar (dono indicado)

### 1. Player de atividades (P1-11/Root)

Arquivo: `packages/member-shell/src/components/activity-library/activity-studio-workspace.tsx`.

- Passar ao `StudioLesson`, por variante, `level`, `allowBlocks` e `allowExtensions` (com
  `jogo-de-treino`) vindos do vínculo de oficina (item 3). Sem isso o player abre o Estúdio sem a
  paleta da atividade.
- Ouvir `window.addEventListener('message', ...)` com `type === 'sz:round-played'`, conferindo que
  `event.source` é a janela da prévia do Estúdio e que o aviso pertence à execução atual. Validar
  inteiros finitos, `1 <= round <= total`, limite de rodadas do vínculo e booleanos estritos;
  deduplicar avisos e descartar os de execuções anteriores. A origem da prévia isolada pode ser
  opaca: conferir apenas `origin` não identifica a janela. Não conceder acesso ou certificado com
  esse aviso. `round === total` identifica a última rodada dessa execução; o player conserva seu
  próprio progresso e sua política de conclusão.
- A faixa do passo do Zappy ("monte a regra", "agora jogue") fica no player: a extensão não sabe em
  que passo a atividade está.

### 2. Conferência pela regra (F3)

Arquivo de contrato: `packages/core/src/activity-library/criteria.ts` (`ruleRef`).

- Resolver `ruleRef` no formato `studio-objective:<id>` como um objetivo do Estúdio, avaliado com
  `initialProject` da variante. O objetivo `usesBlock` já conta os blocos `sz_jt_*` dentro das
  áreas `sz_frame_jt_*` quando a regra não declara uma área do núcleo
  (`packages/core/src/learning/project-structure.ts`).
- A resolução deve usar a versão imutável da variante autorizada, com conferência no servidor.
  Um resultado ou identificador fornecido pelo projeto não substitui essa conferência.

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

Revisão de 04/12: travas e marcas do montador agora participam do desfazer/refazer nativo, incluindo
os descendentes afetados. O montador só escreve em campos elegíveis efetivamente marcados e em
workspace editável; os botões de ouvir continuam disponíveis na leitura.

A Ponte mostra o código em modo de leitura enquanto houver travas, lacunas ou campos de cartões:
as mudanças são feitas nos blocos/cartões, com explicação na interface. Assim a conversão não apaga
silenciosamente as marcas. Projetos comuns continuam editáveis na Ponte. Isso não é suporte à
edição bidirecional de metadados guiados; o menu de autoria continua exclusivo dos blocos JavaScript.

## Cobertura e continuidade conferidas

- Catálogo atual: **16 tipos de peças**, dez mecânicas e seis exemplos. A prancha prevê
  representações adicionais (calendário, régua/transferidor, sólidos/planificações, tabelas e outros
  gráficos, entre outras). Não anunciar cobertura integral da BNCC nem tratar cada família como
  implementação de todas as suas representações. Fora do domínio desenhável de uma peça, o motor
  mostra o valor numérico explicitamente; não arredonda o conceito para caber no desenho.
- Voltar do código preserva a ordem dos comandos. Apenas um `jt:game` final na inicialização pode
  ser separado em três áreas; jogos anteriores e comandos posteriores conservam sua posição.
- A arte pronta do Zappy usa os bytes oficiais de `community-kids/public/zappy/speaking.webp`,
  empacotados por `studio/scripts/gen-training-art.ts`; `--check` confere a origem. Não depende de
  upload ou consulta à rede para o jogo abrir. As demais artes são ilustrações vetoriais da extensão.
- Nenhuma licença nova, compra, curso, XP, ranking ou inferência clínica foi introduzida. O acesso
  continua dependendo das capacidades e das fontes canônicas do host. A paleta não é autorização.
- Evidências, correções e limites: `docs/qa/2026-12-04-jogo-de-treino.md`.

## Como conferir

- `packages/studio/src/official-extensions/training-game/__tests__/` (motor, codec e exemplos).
- `packages/member-shell/tests/kids-journey-access.test.ts` (a regra dos cursos para a extensão).
- Workflow `Jogo de Treino em navegador`: runtime compacto real em Chromium, Firefox e WebKit,
  viewports de 390 e 1024 px, seis exemplos, dez mecânicas, pausa, teclado e contraste. Viewport
  simulado não equivale a qualificação de aparelhos reais.
