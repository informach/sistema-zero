# Etapa 3.3: Jogo 3D Avançado com vínculo nativo nas quatro telas (07/12/2026)

## A decisão

Em 06/12/2026, a dona escolheu **"Vínculo já em todos"**: em cada motor JavaScript, o objeto que a
criança cria vira o jogador, como no Jogo 2D. Este lote faz isso no Jogo 3D Avançado
(`game-3d-advanced`, `window.SZGameKit3D`), no molde do lote 3.2
([recibo](ETAPA-3-2-jogo-3d-20261207.md)). No Jogo 3D Avançado, o "objeto que a criança cria" é o
personagem que nasce de um molde por "Nascer" (`spawn`, e `spawnFrom`/`spawnRing`, que passam por
ele).

- **Branch:** `feat/multiplayer-etapa3-motores-js-20261206`
- **Base:** `867fb61ba6` (staging local com o lote 3.2)
- **Integração:** nenhuma ainda. Sem push na staging, sem PR.

## Commits

| Commit | Conteúdo |
| --- | --- |
| `851300ce67` | Porta nativa privada no motor: marcadores de linha inteira em `runtime.ts`, `runtimeHost.ts` e `runtimeProject.ts`; ganchos e porta em `game-3d-advanced/multiplayerHost.ts`; variante em `multiplayerRuntime.ts`; contrato em `runtimeContract.ts`. Os marcadores viram um auxiliar comum (`official-extensions/nativeHostHooks.ts`), agora usado também pelo Jogo 3D. |
| `dd4392193e` | Sessão comum dos motores 3D (`adapters/nativeReplicaSession.ts`) e início comum dos motores em módulo (`preview/moduleEngineBootstrap.ts`), com o Jogo 3D passando a usar os dois; sessão, início e prelúdio do 3D Avançado; a ponte de réplicas da MP-37 ganha parar, retomar, recomeçar e réplicas antes da primeira cena; uma linha na tabela da prévia, no gerador e no laboratório. |
| `e48029c7a0` | e2e do laboratório: o passo dos motores 3D vira comum; 3D Avançado com WebGL (`@webgl`) e sem WebGL. |
| `e33e65d1f2` | Correções da revisão (seção "Revisão"). |
| `629b44034c` | O teste da sessão lê as definições pelo tipo das regras (achado do typecheck no CI). |

## O motor (só na variante Multiplayer)

O motor individual conserva os bytes **em todas as variantes**. Os sha256 do runtime composto são
iguais antes (`867fb61ba6`) e depois:

| Variante | sha256 |
| --- | --- |
| completo (`gameKit3DRuntime`, com o cenário do Molda) | `a04d82bb…c15efd` |
| `sem-cenario-molda` | `4b419fea…3579dc` |
| `investigar` | `35687006…e38d87` |
| `sem-cenario-molda+investigar` | `3ac69137…12cf98` |

A prova durável fica em `game-3d-advanced/__tests__/multiplayerHost.test.ts`: a variante menos os
onze ganchos compactados é exatamente o individual, e o individual não tem marcador nem gancho. Os
hashes do Jogo 3D também não mudaram com o auxiliar comum (`799ad00d…`, `72a26d51…`,
`08a0d1b9…`, os mesmos do recibo 3.2).

Os ganchos:

- nascimento em `spawn`, antes dos ganchos de estado da criança ("parado"): o modelo do pool e as
  peças `position`, `quaternion`, `rotation` e `scale` dessa vida, e o centro da caixa declarada do
  molde;
- `recycle` e `releaseAll` ("Recolher todos" e a partida nova);
- fase do quadro, antes dos sistemas e dos blocos "a cada quadro";
- partida nova (`transitionGameState`, antes de recolher as entidades);
- descarte geral;
- em volta da criação do desenho (`initWorld`): sem WebGL, o motor avisa a partida e segue com o
  aviso de sempre ao projeto;
- câmera de quem hospeda (`hostCameraFrame`): o personagem vinculado não é objeto da camada, então a
  câmera que o acompanha confere o vínculo no lugar da camada.

A porta (`registerGameKit3D`) oferece:

- **`bind`:** a identidade vem do WeakMap de nascimento da entidade (o objeto que `spawn` devolveu,
  novo a cada nascimento), nesta geração e ainda viva. O modelo e as peças têm de ser os do
  nascimento (um modelo trocado ou um campo que virou acessor da criança é recusado), e nada é lido
  por um getter da criança. O modelo vem do pool do molde e pode ter servido a outras vidas: a pose
  fica presa no modelo enquanto o vínculo vale, e o campo `mesh` da entidade fica fixo. Enquanto
  vale, a física, os comportamentos (seguir, patrulhar, mirar), os blocos de movimento e as
  escritas da criança são ignorados, com um aviso só. O tamanho continua o do molde.
- **Pose:** o centro da caixa declarada do molde (na escala do modelo) vai ao centro da forma das
  regras, girado pelo quaternion confirmado. O giro em graus sai do mesmo quaternion. Parado, o
  motor congela a matriz do modelo; a pose nova religa a atualização da matriz.
- **`follow`:** a câmera de quem hospeda acompanha o personagem, com registro próprio; vale também
  durante os ganchos da partida nova, quando a cena de quem hospeda ainda não voltou.
- **Recolher, "Recolher todos", partida nova e descarte:** encerram o vínculo; recolher esconde, e
  o modelo reaproveitado do pool liga só na vida nova.
- **`dispose`:** libera tudo.

## A sessão, a prévia e o laboratório

- **Sem duplicar o Jogo 3D:** a composição da sessão (`nativeReplicaSession.ts`) e o início dos
  motores em módulo (`moduleEngineBootstrap.ts`) saíram do Jogo 3D e servem aos dois motores. Cada
  motor entra com a ponte de réplicas, o adaptador, o registrador, o global e as chaves de quem
  hospeda.
- **Recomeço que avisa depois:** o Jogo 3D Avançado só avisa a partida nova (`restart`) depois de a
  criança rodar "quando o jogo entrar no estado jogando", onde ela liga o personagem. O aviso
  retirava esse vínculo novo. Nos dois motores 3D, a porta já solta os vínculos no começo do
  recomeço; o aviso agora só faz a reconciliação reivindicar de novo o vínculo da execução nova
  (`restartEndsNativeBindings`). O mesmo valia para o recomeço do Jogo 3D com `runProject`.
- **Réplicas antes da cena:** a partida confirma o estado inicial antes de a criança montar o mundo;
  a ponte guarda a réplica e a cria na primeira cena com o mesmo handle.
- **Página com código** e **cenário do Molda:** recusados com frase própria, como no Jogo 3D.
- **Sem WebGL:** a mesma parada do laboratório e a mesma frase em português do Jogo 3D.
- **Laboratório:** abre Jogo 2D, Jogo 2D Avançado, Jogo 3D e Jogo 3D Avançado; o Mundo 3D continua
  recusado antes de preparar a sala.

## Bootstrap

| Bootstrap | Antes (3.2) | Agora |
| --- | --- | --- |
| Jogo 2D | 267.680 | 267.680 |
| Jogo 2D Avançado | 268.198 | 268.274 |
| Jogo 3D | 270.050 | 270.535 |
| Jogo 3D Avançado | — | 271.664 |

O teto de 450 mil caracteres não mudou.

## Revisão

Revisão por agente (`code-review`, nível alto) sobre `867fb61ba6..e48029c7a0`:

| Achado | Severidade | Destino |
| --- | --- | --- |
| O recomeço pedido pela partida reiniciava a porta antes de o motor aceitar; durante o carregamento o motor recusa, e o personagem ficava solto. | importante | Corrigido em `e33e65d1f2`: nos motores 3D, quem solta é o motor, e só se recomeçar; com teste. |
| A câmera do personagem e a da ponte dividiam o mesmo registro. | importante | Corrigido em `e33e65d1f2`: registro próprio; a ponte que muda o alvo fica com a câmera, e ao soltar ela volta ao personagem; com teste. |
| Uma receita nova com o mundo pronto desfazia a câmera sem aviso. | importante | Corrigido em `e33e65d1f2`: a câmera volta no quadro seguinte enquanto o vínculo vale; com teste. |
| A retirada de uma vida anterior do modelo mostrava o personagem que a criança escondeu. | nit | Corrigido em `e33e65d1f2`, com teste. |

## Provas

Locais, um arquivo por processo:

| Arquivo de teste | Testes |
| --- | --- |
| `game-3d-advanced/__tests__/multiplayerHost.test.ts` | 23 |
| `game-3d-advanced/__tests__/templateGuard.test.ts` | 5 |
| `game-3d/__tests__/multiplayerHost.test.ts` | 15 |
| `adapters/nativeAuthoringPresentation.test.ts` | 9 |
| `adapters/game3dAdvancedAuthoringSession.test.ts` (com a sala local e o kernel qualificado) | 2 |
| `adapters/game3dAuthoringSession.test.ts` | 4 |
| `adapters/game3dAdvancedRuntimeBridge.test.ts` | 23 |
| `adapters/game3dRuntimeBridge.test.ts` | 30 |
| `runtime/javascript/multiplayerDocument.test.ts` | 6 |
| `editorHost/labInputs.test.ts` | 6 |
| `editorHost/labCompile.test.ts` | 6 |
| `editorHost/labSession.test.ts` | 16 |

O teste da sessão com a sala real falha sem `restartEndsNativeBindings` (o personagem ligado em
"jogando" voltava a ser réplica) e passa com ele. `gen-multiplayer-bootstrap --check` verde; Biome
sem achados.

## CI completo

Variante de QA, a mesma do lote 3.2: o passo dos pacotes com `continue-on-error` e
`TYPECHECK_RESULT: success`, para a suíte do Estúdio não ser pulada pela falha de outra frente. Os
commits de orquestração ficam só nas refs `qa/`.

| Run | SHA da branch | Resultado |
| --- | --- | --- |
| `47811309956` (ref `-a`) | `e48029c7a0` | Cancelada por mim ao abrir a `-b`, depois dos e2e: os quatro casos do laboratório 3D (Jogo 3D e 3D Avançado, com e sem WebGL) de primeira nos três navegadores. |
| `47817286593` (ref `-b`) | `e33e65d1f2` | Tudo verde menos `typecheck-0`: o tipo de um teste deste lote (corrigido em `629b44034c`). Todas as suítes de pacotes com 0 falhas. |
| `47838254848` (ref `-c`) | `629b44034c` | **Verde, todos os jobs**: os quatro grupos de tipos, os cinco jobs de e2e do Estúdio, Molda Cenários, Kids, kernel, Python, armazenamento e o `ci`. Nenhuma nova tentativa nos e2e do Estúdio. Os casos do laboratório 3D de primeira no Chromium, no Firefox (os `@webgl` no passo com janela, 7,9 s o 3D Avançado) e no WebKit. Todas as suítes de pacotes com 0 falhas; lint `Checked 23978 files … No fixes applied`. |

Na `-a`, o Firefox teve uma nova tentativa em `pro-light-runtime.spec.ts`, que este lote não toca;
na `-c`, nenhuma.

## Limites deste lote

- **Página com código** e **cenário do Molda:** os mesmos do Jogo 3D.
- **Toque:** o Jogo 3D Avançado individual não tem controles de toque; o laboratório usa o teclado.
- **Física 3D compilada, água/Molda no kernel, servidor:** fora deste lote.
- **Origem:** a extensão continua oculta e só para admin.

## O que o Mundo 3D reaproveita

1. **Motor:** `nativeHostHooks.ts` com os marcadores de linha inteira, a prova de bytes por
   variante, o aviso de cena sem WebGL e, se a câmera de quem hospeda só aceitar objetos da camada,
   o mesmo gancho de conferência do vínculo.
2. **Sessão:** `prepareNativeReplicaSession` com a ponte de réplicas do Mundo 3D (MP-38) e
   `restartEndsNativeBindings` se o motor soltar os vínculos no próprio recomeço.
3. **Prévia:** `installModuleEngineBootstrap` com o registrador, o global e as chaves de quem
   hospeda; uma linha em `LOADERS`, `MULTIPLAYER_PREVIEW_LOADING` e no gerador.
4. **Laboratório:** uma linha em `LAB_UNITS` e um caso no passo comum `nativeLab` do e2e.
