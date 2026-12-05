# Multiplayer: implementação do Core e da simulação

> **Revisão vigente:** aplicar a [adequação Família/Kids/Escola de 03/12/2026](11-adequacao-familia-kids-escola.md). Os critérios novos prevalecem sobre pressupostos anteriores; evidências históricas não qualificam automaticamente a composição remota nova.

> **Para execução por agentes:** aplicar `executing-plans`; executar os ciclos de teste, código e evidência antes de marcar cada tarefa.

**Objetivo:** estabelecer composição, protocolo e semântica compartilhada para todos os motores.

**Arquitetura:** Core puro, compilador limitado e kernel WASM único, sem dependência de DOM ou código livre no servidor.

**Tecnologias:** TypeScript, Zod, Bun, Rust, Rapier 2D/3D, WebAssembly e Wasmtime.

**Especificação:** [plano principal](../2026-11-29-multiplayer-completo.md) e [contratos](00-contratos-e-decisoes.md).

## Restrições globais

Aplicam-se as restrições do plano principal e os limites versionados do contrato. Arquivos em `packages/multiplayer*` são novos. Não gerar diferenças de runtime com outra versão do Bun. Nenhum teste deste plano precisa de dados ou credenciais de produção.

## MP-01 · Qualificar versões, fixtures e cadeia de construção

**Depende de:** nenhuma. **Produz:** manifesto de compatibilidade e infraestrutura de verificação usada nas demais tarefas.

**Arquivos:** criar `packages/multiplayer/package.json`, `tsconfig.json`, `packages/multiplayer-sim/package.json`, `rust-toolchain.toml`, `native/Cargo.toml`, `packages/multiplayer-client/package.json`, `scripts/multiplayer/qualify.ts`, `test-env.ts`, `verify-plan-contracts.ts` e `packages/multiplayer/tests/qualification.test.ts`; modificar `bun.lock` e configurações de workspace somente quando a instalação real ocorrer.

**Interfaces:** `qualifyRuntime():Promise<QualificationReport>`, com `{bun,rust,wasmHash,sdk,transport,success,checks:{name,passed,details}[]}`; `assertDisposableEnvironment(env):VerifiedTestEnvironment`, que recusa URL ausente, host de serviço real, banco sem prefixo de teste e Redis sem namespace exclusivo. Relatório deve registrar versões exatas, engines/peers, licenças e hashes. Fixtures de publicação e ator são JSON sintético versionado em `packages/multiplayer/tests/fixtures/`.

- [x] Criar teste de handshake Bun/SDK/schema, ping, reserva, reconexão e shutdown usando o conjunto de versões do contrato; adicionar teste do guard contra URL de produção. Exemplo em `qualification.test.ts`:

```ts
test('a combinação fixada passa por uma conexão real', async () => {
  const report = await qualifyRuntime()
  expect(report.success).toBe(true)
  expect(report.checks.find(c => c.name === 'seat-reconnect-close')?.passed).toBe(true)
})
```

- [x] Rodar `bun test packages/multiplayer/tests/qualification.test.ts`; resultado inicial esperado: implementação ausente ou qualificação reprovada, nunca um skip verde. Implementar runner com timeout de 60 s, portas efêmeras e limpeza em `finally`. Produzir scripts `test`, `typecheck`, `db:generate`, `db:migrate` e `qualify` no pacote novo.
- [x] Construir kernel mínimo com ABI 1, comparar hash de builds limpos e gravar `compatibility.lock.json`, Cargo.lock e dependências exatas. Não encerrar a tarefa com hipótese de compatibilidade: se o conjunto falhar, selecionar versões públicas compatíveis e repetir os testes.
- [x] Repetir teste e `bun run --cwd packages/multiplayer qualify`; exigir todas as checks aprovadas, typecheck dos três pacotes e licença permitida. Guardar relatório MP-01 e comitar somente arquivos da tarefa.

## MP-02 · Composição única, preservação de importação e ciclo complementar

**Depende de:** MP-01. **Consome:** `CompositionInput`; **produz:** `validateComposition(input):CompositionResult` e lifecycle composto.

**Arquivos:** criar `packages/core/src/multiplayer/composition.ts`, `composition.test.ts`; modificar `packages/studio/src/extensions/types.ts`, `compatibility.ts`, `lifecycle.ts`, `packages/studio/src/state/projectValidation.ts`, `python/extensions/operations.ts`; criar `packages/studio/src/extensions/multiplayer-composition.test.ts`.

- [x] Registrar testes de duas principais, dois complementos, Multiplayer sem motor, versão desconhecida, motor desinstalado com blocos usados e importação com permissão ainda não concedida:

```ts
test('recusa duas principais sem alterar o documento', () => {
  const input = compositionFixture(['game-2d', 'game-3d', 'multiplayer'])
  const before = structuredClone(input)
  expect(validateComposition(input)).toMatchObject({ ok: false })
  expect(input).toEqual(before)
})
```

`compositionFixture(ids:string[]):CompositionInput` é helper local que preenche catálogo pinado, versões e linguagem; não contém regra de validação.
- [x] Rodar `bun test packages/core/src/multiplayer/composition.test.ts`; observar falha por função ausente. Implementar validação bilateral, papel `primary|companion`, diagnósticos e serialização preservada. Separar declaração guardada, instalação disponível e consentimento de execução: `sanitizeImportedExtensions` não pode descartar Multiplayer por ausência momentânea de permissão.
- [x] Implementar lifecycle onde principal controla palco e complemento registra recursos/dispose; testar stop, restart, reload e importação sem consentimento. O usuário mantém o arquivo e recebe erro acionável; remover extensão exige resolver suas referências.
- [x] Rodar testes Core, `bun run --cwd packages/studio test` e typechecks Core/Studio. Conferir exportação individual e bibliotecas auxiliares sem falsa contagem de extensão. Registrar MP-02 e comitar.

## MP-03 · Protocolo, limites, erros e schemas de fronteira

**Depende de:** MP-02. **Consome:** contratos §3/4/7; **produz:** `parseMultiplayerManifest`, `parsePlayerInput`, `parseRuleCommand`, `MultiplayerErrorCode` e `MULTIPLAYER_LIMITS_V1`.

**Arquivos:** criar `packages/core/src/multiplayer/{types,schemas,limits,errors,index}.ts`, `schemas.test.ts`, `limits.test.ts`; modificar exports de `packages/core/package.json`.

- [x] Cobrir NaN/infinito, negativos, overflow de seq/tick, campo extra, envelope acima de 4 KiB, IDs de entidade alheia e protocolo futuro:

```ts
test('não aceita vetor com valor não finito', () => {
  expect(parsePlayerInput({ seq: 1, tick: 1, action: 'move', values: [Infinity] }))
    .toMatchObject({ ok: false })
})
```

- [x] Rodar `bun test packages/core/src/multiplayer/schemas.test.ts`; implementar schemas Zod estritos e inteiros limitados. Autenticação e propriedade semântica de entidade serão verificadas também em aplicação/kernel; validação estrutural não substitui essas verificações.
- [x] Definir mapa HTTP e catálogo de mensagens para criança/responsável/operador. Código público não revela motivo privado; logs usam correlationId e erro tipado. Implementar limites no mesmo módulo importado por cliente, publicação e servidor, sem cópia por motor.
- [x] Repetir testes e typecheck Core; gerar fixtures positivas/negativas usadas pelo fuzz MP-56. Exigir que cada erro tenha mensagem e status e que nenhuma versão desconhecida seja aceita por fallback. Registrar MP-03 e comitar.

## MP-04 · Regras declarativas, tipagem e cálculo de orçamento

**Depende de:** MP-03. **Produz:** `validateRules(input):ParseResult<RulesArtifact>`, `canonicalRulesBytes(rules):Uint8Array`, `estimateRuleCost(rules):RuleBudget`; `RuleBudget={maxOpsPerTick,maxEffectsPerCommand,maxEntities,maxColliders,collisionGeometryBytes}`.

**Arquivos:** criar `packages/core/src/multiplayer/rules.ts`, `rule-budget.ts`, `rules.test.ts`; criar `packages/multiplayer-sim/schema/{abi,rules}.json` e `scripts/gen-bindings.ts`.

- [x] Testar AST com recursão, referências inexistentes, escrita em campo privado de outro jogador, coleção sem teto e hash sensível à versão:

```ts
test('recusa uma ação que pode ultrapassar o orçamento', () => {
  const rules = rulesFixture({ operationsPerTick: 10_001 })
  expect(validateRules(rules)).toMatchObject({ ok: false,
    diagnostics: [expect.objectContaining({ code: 'RULES_BUDGET_EXCEEDED' })] })
})
```

`rulesFixture({operationsPerTick:number}):RulesArtifact` cria um conjunto linear de ações reais com esse custo no teste; não altera um campo de orçamento para simular aceitação.
- [x] Rodar `bun test packages/core/src/multiplayer/rules.test.ts`; implementar análise tipada de condições/efeitos, SharedValue com escolhas/referências, custo máximo por coleção, fases/modalidades combináveis e canonicalização estável. Validar condições de transição e impedir ciclos instantâneos sem teto. Não validar por regex de fonte nem permitir `eval`, import dinâmico ou plugins de servidor fornecidos pelo aluno.
- [x] Gerar enums, structs e validadores Rust/TS/Python a partir do schema dono. Gravar número de versão e hash; `gen-bindings.ts --check` falha se geração divergir. Campo `server` não pode aparecer no schema público de estado.
- [x] Repetir testes, `bun run --cwd packages/multiplayer-sim gen:bindings --check` **novo** e typecheck. Vetores incluem desenho Turtle, objetivo cooperativo, baralho privado e corrida 3D. Registrar MP-04 e comitar.

## MP-05 · Kernel 2D e ABI determinística

**Estado:** concluído e revisado. Código `131660594`; builds limpos iguais e replay idêntico nos cinco hosts. Ver [evidências MP-05](../../../qa/multiplayer/MP-05.md).

**Depende de:** MP-01, MP-04. **Consome:** RulesArtifact e ABI 1; **produz:** `createSimulation({rules,kernelHash,seed}):SimulationSession`, com `step(inputs,commands):StepResult`, `checkpoint():Uint8Array`, `restore(bytes):void`, `dispose():void`.

**Arquivos:** criar `packages/multiplayer-sim/native/src/{lib,abi,world2d,rules,canonical,rng,budget}.rs`, `src/{abi,bindings,session}.ts`, `tests/kernel-2d.test.ts`, `tests/fixtures/2d-race.json`, `scripts/build.ts`, `scripts/replay.py`.

- [x] Escrever replay com colisão, coleta concorrente, spawn/despawn e seed; comparar duas instâncias a cada tick:

```ts
test('duas execuções geram o mesmo estado e efeitos', async () => {
  const a = await createSimulation(await load2dFixture())
  const b = await createSimulation(await load2dFixture())
  try {
    for (const frame of replay2dInputs) {
      expect(a.step(frame.inputs, frame.commands)).toEqual(b.step(frame.inputs, frame.commands))
    }
  } finally { a.dispose(); b.dispose() }
})
```

`load2dFixture()` e `replay2dInputs` são dados locais dos arquivos indicados, com ao menos dez mil ticks e IDs fixos. Não usar relógio ou random do host.
- [x] Rodar `bun test packages/multiplayer-sim/tests/kernel-2d.test.ts`; implementar ABI com ponteiros verificados, memória fixa, limites, Rapier determinístico, controladores, regras e RNG separado. Pré-alocar pools para entidades/colliders/eventos, tratar exaustão com erro. Não executar o runtime Canvas no servidor.
- [x] Implementar checkpoint completo com solver, regras, RNG e cursor; restaurar no meio de colisão e comparar todo o resto do replay. Testar 32 MiB, NaN, buffer truncado, hash errado, fuel excedido, dupla chamada dispose e IDs de entidade reutilizados com geração.
- [x] Executar `bun run --cwd packages/multiplayer-sim test:parity -- --dimension=2d` **novo** em Bun, Chromium/Firefox/WebKit e CPython/Wasmtime certificados. Exigir igualdade de estado canônico por tick, build reproduzível e zero import proibido. Registrar MP-05 e comitar.

## MP-06 · Kernel 3D, formas e controladores

**Estado:** concluído e revisado. Código `77753259b`; builds reproduzíveis e três cenários idênticos nos cinco hosts. Ver [evidências MP-06](../../../qa/multiplayer/MP-06.md).

**Depende de:** MP-05. **Consome/produz:** mesma `SimulationSession`, com `dimension:'3d'`; nenhuma segunda API de multiplayer para motor 3D.

**Arquivos:** criar `native/src/{world3d,controllers3d,collision_assets}.rs`, `tests/kernel-3d.test.ts`, `tests/fixtures/3d-race.json`, `tests/fixtures/voxel-coop.json`; modificar schema de formas e gerador de bindings pela fonte canônica.

- [x] Criar replay 3D com rampa, gravidade, salto, colisão entre jogadores, plataforma móvel, projétil e objetivo único:

```ts
test('restaurar o solver não muda o vencedor', async () => {
  const { original, restored, remaining } = await checkpoint3dFixture()
  for (const frame of remaining) {
    expect(restored.step(frame.inputs, frame.commands))
      .toEqual(original.step(frame.inputs, frame.commands))
  }
})
```

`checkpoint3dFixture` pertence ao teste e constrói duas SimulationSessions reais, restaurando uma no tick 900 de colisão ativa.
- [x] Rodar `bun test packages/multiplayer-sim/tests/kernel-3d.test.ts`; implementar Rapier3D, controladores e formatos box/sphere/capsule/convex/heightfield com limites, escalas e orientação canônicas. Compilar colliders do mapa em etapa limitada e hashada; meshes GLB permanecem apresentação.
- [x] Provar identidade de controlador e transformação entre motor, servidor e Python; ponto flutuante trigonométrico deve usar matemática qualificada, sem funções nativas divergentes do host. Testar limite de 512 colliders, chunks de mundo, destruição de entidade e câmera exclusivamente local.
- [x] Rodar `test:parity -- --dimension=3d` no mesmo conjunto de plataformas do MP-05; comparar hashes por tick inclusive após restore. Medir memória e orçamento de tick, sem elevar limites para esconder vazamento. Registrar MP-06 e comitar.

## MP-07 · Previsão, conciliação, turnos privados e ação competitiva

**Estado:** concluído e revisado. Código `17bbbaa82`; build reproduzível e quatro cenários idênticos nos cinco hosts, incluindo previsão em 2D/3D. Ver [evidências MP-07](../../../qa/multiplayer/MP-07.md).

**Depende de:** MP-05, MP-06. **Produz:** `createPredictionSession(config):PredictionSession`, `acceptConfirmed(snapshot):void`, `queueInput(input):void`, `sampleRender(alpha):Uint8Array`; API interna não expõe estado privado.

**Arquivos:** criar `packages/multiplayer-client/src/prediction/{session,history,reconcile,interpolate}.ts`, `tests/prediction.test.ts`, `packages/multiplayer-sim/native/src/{turns,rewind,visibility}.rs`, `tests/private-state.test.ts`.

- [x] Testar pacote atrasado, duplicado e fora de ordem, desconexão, reprocessamento e colisão competitiva:

```ts
test('conciliar não aplica o prêmio novamente', async () => {
  const run = await playDelayedRace({ delayMs: 180, duplicateEvery: 7 })
  expect(run.confirmedScores).toEqual({ p1: 1, p2: 0 })
  expect(run.confirmedEffectIds.size).toBe(run.confirmedEffectCount)
})
```

`playDelayedRace` é fixture do teste, com duas sessões reais e transporte virtual determinístico, sem mock de pontuação.
- [x] Rodar `bun test packages/multiplayer-client/tests/prediction.test.ts`; implementar buffer limitado, sequência, replay, interpolação e descontinuidade explícita em teleporte/respawn. Estados autoritativos vencem previsão. Histórico velho causa ressincronização, não crescimento ilimitado.
- [x] Implementar turnos com `expectedRevision`/operationId, timeout externo convertido em evento e envio por destinatário. Provar transição cooperação/turno/ação na mesma sala, com placar preservado, mudança de dono/vez e segredo não vazando na nova fase. Rewind competitivo de até 200 ms consulta história imutável autorizada e não altera pontuação retroativamente duas vezes. Não aceitar tick futuro inventado para aumentar velocidade ou alcance.
- [x] Rodar testes de privacidade, previsão e paridade; capturar payload de outro jogador e comprovar ausência de cartas/seed privados. Verificar reconciliação sob RTT 50/150/300 ms e jitter/perda emulado, distinguindo latência de rede e processamento. Registrar MP-07 e comitar.

## MP-08 · Compilação comum a blocos, JavaScript, Python e Pro

**Estado:** concluído e revisado. Código `3071318e6`; ASTs reais, 31 IDs, gate vinculado à fonte, build reproduzível e quatro replays idênticos nos cinco hosts. Ver [evidências MP-08](../../../qa/multiplayer/MP-08.md).

**Depende de:** MP-04 a MP-07. **Produz:** `compileMultiplayerProject(input,services):Promise<CompileResult>`, com sucesso `{rules,manifest,sourceMap,evidence,diagnostics:[]}` ou diagnóstico; entrada com documento v3 conferido novamente, descritor aprovado, kernel e mínimo de jogadores. A porta confiável de análise Python é assíncrona. O gate de fonte entregue aqui será chamado pelo fluxo de publicação imutável em MP-31.

**Arquivos:** criar `packages/studio/src/official-extensions/multiplayer/compiler/{index,lower-js,lower-python,lower-ir,source-map}.ts`, `compiler.test.ts`; criar `packages/core/src/multiplayer/compiler-contract.ts`; modificar exports de servidor do Studio para entrada dedicada ao compilador, sem importar UI.

- [x] Criar fixtures semanticamente equivalentes nas duas linguagens e teste de rejeição de código arbitrário em regra:

```ts
test('a regra cooperativa produz o mesmo artefato em JS e Python', async () => {
  const js = await compileMultiplayerProject(compilerFixture('javascript', 'collect-once'), services)
  const py = await compileMultiplayerProject(compilerFixture('python', 'collect-once'), services)
  expect(successRulesBytes(js)).toEqual(successRulesBytes(py))
})
```

Os helpers pertencem ao arquivo de teste; `successRulesBytes` exige união de sucesso e retorna `canonicalRulesBytes`, não remove diferenças semânticas para passar.
- [x] Rodar o teste pelo runner Studio; implementar lowering de operações estruturadas reconhecidas para um único IR, localização de erro e distinção apresentação/regra. Cobrir os 31 IDs do catálogo do contrato, tipos compartilhados e fases combinadas. Reutilizar ASTs e contratos existentes; não analisar texto com busca de palavras.
- [x] Fornecer compilação de servidor e gate obrigatório de comparação com o input validado para a publicação de MP-31. Alteração em regras, kernel, adapter ou fonte de colisão muda hash. Setter compartilhado local recebe erro e instrução, preservando fontes; os geradores em callbacks emitem pedido de ação. O diagnóstico das APIs nativas de autoridade será integrado em cada adaptador, sem declarar os motores homologados por este gate comum.
- [x] Rodar `bun run --cwd packages/studio test`, typecheck e teste de importação server-only sem DOM. Comprovar que projeto modificado depois da compilação não reutiliza manifesto antigo. Registrar MP-08 e comitar.
