# R3 — Regressões do Estúdio para quem NÃO usa Multiplayer

Candidato `bbf6e238ef` contra a staging local `f0d4117b66`. Revisão só pelos objetos do Git
(`git show` e `git diff`). Não rodei teste, typecheck, build nem navegador. As linhas citadas são as de
`bbf6e238ef`.

## Ordenado por severidade

### 1. BLOQUEIA INTEGRAÇÃO (CI): `regionPlayer.generated.ts` do Pinta está desatualizado
- **Arquivo:** `packages/pinta/src/export/phaser/regionPlayer.generated.ts:3` (uma linha só). A
  conferência dele está em `.github/workflows/ci.yml:445` (`bun run check:region-phaser`).
- **O que acontece:** o pacote gerado embute `core/src/studio/python-runtime-features.ts`. O literal
  gerado ainda é
  `STUDIO_PYTHON_RUNTIME_FEATURES=["turtle-compound-shapes",…,PYTHON_BACKGROUND_FOCUS_FEATURE,PYTHON_MOLDA_REGIONS_FEATURE,PYTHON_MOLDA_RELEVO_FEATURE]`,
  sem o `PYTHON_MULTIPLAYER_TURTLE_FEATURE` que `python-runtime-features.ts:33-42` passou a ter. O
  `generate-region-phaser.ts --check` compara byte a byte, então a conferência reprova.
- **Origem:** o arquivo já estava desatualizado na ponta da branch do Multiplayer (`6fc4670108`,
  mp=0). O merge herdou o problema. Os outros pacotes que trazem a lista foram regenerados:
  `scene3dRuntime.generated.ts`, `scene3dProRuntime.generated.ts`, `scene3d-pro.generated.mjs` e
  `python-playtest.generated.mjs`.
- **Efeito para o usuário:** só futuro. O z.enum embutido no adaptador regional recusaria uma
  distribuição que declare a feature nova.
- **Correção:** `bun packages/pinta/scripts/generate-region-phaser.ts` no Bun 1.3.11.
- **Confiança:** alta.

### 2. IMPORTANTE: na loja Python, o motivo do bloqueio passa a citar o Multiplayer (oculto) e some a orientação "remova X"
- **Arquivo:** `packages/studio/src/python/extensions/operations.ts:114-120`, antes de `:121-132`.
- **Cenário:** um projeto Turtle (ou qualquer outra das cinco bibliotecas) abre "Extensões". Em cada
  card de Pygame Zero, Pygame-ce, Raylib 2D e Raylib 3D, o `PythonExtensionsPanel.tsx:184-222` mostra
  o texto de `pythonExtensionInstallIssue`. Agora a checagem `inspectExtensionRoles` vem antes da
  checagem de tela. Com duas bibliotecas principais ela devolve "O projeto pode ter apenas uma
  extensão principal. Multiplayer é o único complemento permitido.". Antes a criança lia "Turtle e
  Pygame Zero usam a mesma tela: remova Turtle antes de instalar Pygame Zero.". O ramo `canvasRival`
  ficou inalcançável para as cinco bibliotecas, porque todas são "primárias".
  `changePythonExtension` lança essa mesma mensagem.
- **Efeito:** toda criança com Python vê o nome de um recurso escondido e perde a instrução do que
  fazer. A troca Raylib 2D ↔ 3D continua funcionando (o `swapped` é excluído).
- **Correção sugerida:** testar o `canvasRival` antes da composição, ou deixar a composição só para
  quando `multiplayer` estiver envolvido.
- **Confiança:** alta, verificado no código.

### 3. IMPORTANTE (conferir antes de publicar): o Mundo 3D passa a ter `managedProjectRun`, o que muda o código gerado e o runtime de todo projeto Mundo 3D individual
- **Arquivos:** `packages/studio/src/extensions/lifecycle.ts:65-81` (`WORLD_3D_LIFECYCLE` com
  `managedProjectRun: true`, `pauseMethod` e `resumeMethod`), `generators/js.ts:481-603` e
  `world-3d/runtime.ts:8641-8650` e `:10071-10078`.
- **O que muda para quem joga sozinho:**
  1. Todo projeto Mundo 3D gerado pelos blocos ganha
     `const __szProjectRunContext = window.__SZProjectLifecycle.begin(() => SZWorld3D.restart());`.
     Timers, quadros e callbacks gerados passam a usar `ctx.setTimeout`, `ctx.requestFrame` e
     `ctx.run(() => …)`. O código que a Ponte mostra muda. Projeto reaberto e salvo de novo muda o
     `script.js` e, com ele, a impressão digital em relação à versão já publicada no Mural.
  2. O runtime injeta o gerenciador de execução depois da compactação, trocando a linha
     `import * as THREE from 'three';\n`. O `disposeAll` agora chama
     `__SZProjectLifecycle.dispose()`. Se a troca falhasse num caminho (variante sem cenário,
     Investigar, export), `window.__SZProjectLifecycle.begin` daria TypeError e o jogo não abriria.
     Existem `world-3d/__tests__/managedRun.test.ts` e `projectRun.test.ts`, mas não os rodei.
  3. O "Reiniciar" continua leve. O `restart` agora fica na fila enquanto `_hostPaused` estiver
     ligado, e isso só acontece com o anfitrião. O `guard()` bloqueia escrita só com `_hostPlayer`.
- **Risco:** médio. A mudança é intencional e tem teste, mas mexe no caminho de todo projeto Mundo 3D
  (cursos e exemplos). Pede e2e de Mundo 3D: abrir, Rodar, reiniciar, Investigar, exportar e
  reabrir um projeto antigo.
- **Confiança:** alta sobre a mudança, média sobre haver regressão.

### 4. MENOR: Jogo 3D, `runProject` passa a chamar `rules.reset()` antes da 1ª execução
- **Arquivo:** `game-3d/runtime.ts:4562-4573`.
- **Cenário:** código escrito à mão (modo Código ou Pro clássico) que registra regras
  (`onKey`, `onClickObject`, telas, regiões) antes de chamar `SZGame3D.runProject(...)` perde esses
  registros, porque o `reset()` sem `keep` zera `handlers` e `screens`. O código gerado pelos blocos
  registra tudo dentro da fábrica e não é afetado.
- **Também mudou:** o `disposeAll` agora marca `_disposedAll`, e um `_restartNow` depois dele não
  faz nada. Só o gerador e o `pagehide` chamam esses métodos, então não há regressão observável.
- **Confiança:** média, caso de borda.

### 5. MENOR: `sanitizeImportedExtensions` passa a lançar erro em vez de descartar, e o código do erro mudou
- **Arquivo:** `state/projectValidation.ts:520-580`.
- **Aceitação igual à de antes:** o descarte antigo já era recusado depois por
  `assertProjectContentPreserved`, que compara `installedExtensions`. Nenhum documento v1, v2 ou v3
  que abria passa a ser recusado.
- **O que mudou:** extensão desconhecida ou não autorizada agora sai como `migration-pending`
  ("precisa estar disponível… preservado"), não como `invalid-document`. Isso muda a mensagem e
  como a importação e a migração local classificam o arquivo. O
  `loadSanitizedProjectBlocksStateById` (`projectStore.ts:519`) também lança em vez de tolerar o
  meta, só em JS. O meta já passou pela mesma validação na abertura.
- **Confiança:** alta.

### 6. MENOR: o Zappy "abrir categoria" ficou mais restrito
- **Arquivo:** `components/blocks/tutorCategory.ts:74-110`.
- **O que mudou:** quando o tipo do bloco não está na paleta, a subcategoria não é mais procurada na
  paleta inteira, só dentro da categoria. Nome ambíguo agora não abre nada.
- **Cenário:** uma dica do Zappy que antes abria uma subcategoria de nome único passa a não abrir se
  a categoria de topo não bater exatamente uma vez.
- **Confiança:** média sobre o impacto.

### 7. MENOR / operacional
- `.railway/services/community-kids.json` e `community.json`: os `watchPatterns` não incluem
  `/packages/multiplayer-client/**` nem `/packages/multiplayer-sim/**`. O Estúdio passa a importar
  os dois (`runtime/python/session.ts` importa `@sistemazero/multiplayer-client/bridge`
  estaticamente). Uma mudança só nesses pacotes não reimplanta os apps.
- `studio-runtime` mudou `scene3d-pro.generated.mjs`, `python-playtest.generated.mjs` e
  `validation-profile.json`. Ele não sai pelo Railway: precisa de `deploy:staging` à mão. O
  inventário Pro manteve os hashes antigos, então não há recusa até lá.
- O Jogo 2D Avançado ganhou hashes novos no inventário Pro (`pro-engine-copies.generated.ts:117-132`).
  Projetos Pro de 2D Avançado podem passar a ver a oferta de atualização do motor. Não é regressão.

### 8. PENDÊNCIA FUTURA: mudanças no Frame/Worker Python ainda inertes
- `frame.ts`, `worker.ts`, `workerSupervisor.ts`, `interpreter.ts/.py`, `turtle.py`,
  `_sz_turtle_backend.py` e os renderers Turtle e Pygame Zero (desenho do polígono, tecla depois do
  `bye`, camada do anfitrião) entram na distribuição imutável (`scripts/build-python-runtime.ts:91-104`).
  O catálogo não mudou neste candidato, então hoje nada disso roda para ninguém.
- Quando uma distribuição nova for publicada, elas valem para todo projeto Python. Vai pedir
  regressão Turtle e Pygame Zero completa nessa hora: teclado, `bye`, polígono, cursos gravados.
- **Do lado do host (vale já):** `session.ts` registra as portas de apresentação Turtle e Pygame Zero
  em toda sessão desses motores, mas sem tráfego se ninguém usar. Também aceita as mensagens novas
  `turtle-presentation-key` e `pgzero-presentation-input`. Nada novo é enviado ao frame sem
  `options.multiplayer`. Sem regressão.

## Conferido e sem regressão
- **Impressão digital** (`core/creations/content-fingerprint.ts:149-150`): a chave `multiplayer` só
  entra quando existe, então o hash é idêntico para projetos sem ela.
- **Documento:** `multiplayer` é opcional no `common` do v3 (`project-document.ts:162-163`).
  `projectFormatVersion` só recusa v1 e v2 que tragam a chave `multiplayer`, que nenhum documento
  antigo tem. `assertProjectMultiplayerFormat` devolve null sem registro. A chave entrou em
  `preservedContentKeys` e é inerte quando ausente.
- **Composição** (`core/multiplayer/composition.ts:60-103` e `project-capabilities.ts:179-196`):
  reconhece todos os ids hoje existentes (5 motores JS, `jogo-de-treino` corrigido no `12b14836be`,
  5 Python). Os catálogos de autoria do members só contêm as 5 ids Python. Dois motores juntos já
  eram recusados (`conflictsWith` e telas exclusivas do Python).
- **`lifecycleContractForExtensions`:** a IR só traz ids dos prefixos e do `seen` do `buildIR`
  (motores, Treino, mp). Sem string de alvo desconhecida. `lifecycleContractForTarget` não tem
  chamador com string.
- **Publicação no Mural:** `studioPublicationOwnerMaterial` (`core/multiplayer/publication-binding.ts:28-30`)
  serializa igual ao antigo, então os donos e os `playId` são os mesmos. Recibos v1 continuam
  aceitos por `matches()` (`studio-publication-ownership.ts:44-49`). Na conta adulta,
  `accountId = sess.id = authorId`, então o recibo sai coerente.
- **Jogo 2D:** `composeGameTwoDEngineSource('')`, `composeGameTwoDSpritesRuntime(false)` e as demais
  variantes reproduzem o texto anterior. Os ganchos nativos só entram com `nativeHost`.
- **Jogo 2D Avançado:** `characters` só alimenta o overlay de hitbox, e zerá-lo no reset é correção.
- **Jogo 3D Avançado:** guardas `_hostPaused`, `disposed` e `stepEntity(e._hosted)` inertes sem
  anfitrião.
- **Parser e Ponte** (`parsers/project.ts:126-232` e `:295-346`): sem envelope de companion, o
  `prefixLength` é igual ao anterior. O marcador de fronteira é um comentário que o parser não vira
  bloco e é filtrado do `rawJS`. As chamadas `mp.*` só viram blocos quando `mp` é global livre
  (`namespaceScopes`).
- **Blockly:** blocos `multiplayer_*` só no catálogo e na paleta da extensão oculta. O colar não
  instala Multiplayer (`blockClipboard.ts:70-72`). A diagnose de composição só atua com
  `multiplayer` na IR. A paleta Python refatorada (`paletteToolbox.ts`) é equivalente sem `section`.
- **Casca clássica** (`core/studio/classic-shell.ts`): sem `multiplayer`, `mount` igual. O relay
  genérico nunca transferia portas antes. O `ready` com campo extra é lido por `hasType`, que é
  tolerante.
- **Bundle:** o editor não importa o índice `@sistemazero/core/multiplayer`. `core/multiplayerProject`
  é só `await import`. O índice só aparece em adaptadores do MP e no servidor
  (`member-shell/src/server/studio-publication.ts:6`). Na abertura entram `composition`,
  `project-multiplayer-format` e `manifest-schema`, que são leves. Os tetos de
  `initialBundleBudget.test.ts` não mudaram. Não medi: depende do CI.
- **`withoutProjectSession`** devolve o mesmo objeto quando não há chaves de sala, então a linhagem
  local é preservada.
