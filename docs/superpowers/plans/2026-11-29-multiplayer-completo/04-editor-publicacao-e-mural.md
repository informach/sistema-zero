# Multiplayer: implementação do editor, publicações e Mural

> **Revisão vigente:** aplicar a [adequação Família/Kids/Escola de 03/12/2026](11-adequacao-familia-kids-escola.md). Os critérios novos prevalecem sobre pressupostos anteriores; evidências históricas não qualificam automaticamente a composição remota nova.

> **Para execução por agentes:** aplicar `executing-plans`; testar todos os caminhos de execução hospedada, não somente o cartão principal do Mural.

**Objetivo:** oferecer autoria coerente e proteger a execução em todos os players, preservando projetos e URLs.

**Arquitetura:** política comum em Members, manifesto por revisão, runtime autorizado e compilação canônica em Studio.

**Tecnologias:** TypeScript, React, Blockly, parsers/IR existentes, Python codecs e Cloudflare runtime.

**Especificação:** [contratos](00-contratos-e-decisoes.md) e [plano principal](../2026-11-29-multiplayer-completo.md).

## Restrições globais

Aplicam-se as restrições do plano principal. Não contornar hibernação com URL antiga, revisão retida, cache, export hospedado ou fallback do player. Adormecimento não apaga fonte e não invalida o endereço. Arquivos gerados são alterados pelo gerador dono.

## MP-26 · Autorização comum em todos os players hospedados

**Estado (24/12/2026):** implementada na branch `feat/multiplayer-mp26-28-20261224`, com o CI completo verde no SHA do recibo. A regra comum (T + 12 meses) pergunta ao Members antes de todo player hospedado: `/jogar` com e sem histórico, Python, Pro, remix, ambiente Python público e a URL direta dos arquivos Pro. Ela decide só na staging (`hostedPlayRuleMode`); fora dela é observada. As MP-10/11 foram requalificadas pela Etapa 5: o dono vem do post do Hub e do registro dos perfis, e as fontes são as do Members de hoje. [Recibo](../../../qa/multiplayer/MP-26-autorizacao-comum-20261224.md).

**Depende de:** MP-10, MP-11, MP-21, MP-25. **Produz:** `authorizeHostedPlay(input):Promise<HostedPlayDecision>`, com `{allowed,binding,execution,artifactAccess,displayState}`; `artifactAccess` é capacidade curta, interna ao host.

**Arquivos:** criar `packages/member-shell/src/server/studio-hosted-play.ts`, `tests/studio-hosted-play.test.ts`; modificar `packages/member-shell/src/routes/studio.ts`, `studio-public-runtime.ts`, `server/studio-public-python.ts`, `studio-publication.ts`, `server/clients.ts`, `components/creator/{public-player,public-stage}.tsx`, `packages/community-kids/src/app/jogar/[id]/page.tsx`, `components/kids/public-player.tsx`, `packages/familia/src/app/jogar/[id]/page.tsx`; ampliar integração da autorização em Members.

- [x] Testar indisponibilidade financeira em fallback e link direto:

```ts
test('falha de versões não executa snapshot sem direito', async () => {
  const response = await publicPlayFixture({ expired: true, versionsUnavailable: true })
    .request('/jogar/play-1')
  expect(response.body).not.toContain('executable-game-source')
  expect(response.body).toContain('guardado')
})
```

Fixture usa os handlers reais e um snapshot sintético com marcador único. Conferir também ausência de bootstrap executável e chamada runtime autorizada.
- [x] Rodar testes novos em member-shell; inserir política antes de qualquer artefato executável ou fallback classic/Python/Pro. Resolver revisão, visibilidade e dono uma vez pelo contrato confiável; contar visita/jogada apenas após autorização correspondente. Não exigir assinatura do visitante para jogo de autor autorizado.
- [x] Integrar estado guardado, retorno de acesso e ações do responsável. Artefato protegido não usa cache público que sobreviva ao direito; shell/capa podem ter cache sem executar código. Tokens de execução curtos e revalidação controlam players já abertos, inclusive individuais no fim de T+12 meses.
- [x] Rodar testes de publicação, Python público e public-player Kids/adulto, cobrindo link antigo, URL direta, preview de capa e visitante. Verificar fontes acessíveis ao autor conforme sua política de guarda, sem confundir isso com hospedagem ilimitada. Registrar MP-26 e comitar.

## MP-27 · Revisão retida e autorização de artefatos no Worker

**Estado (24/12/2026):** código implementado com o CI completo verde: contexto tipado no Worker, pin por sala com capacidades assinadas, coletor que respeita os pins, origem `publication` no serviço de salas com o lease durável e a sala da publicação no BFF. O deploy do studio-runtime fica para quem faz os deploys dele. Ordem: BFFs antes do Worker. [Recibo](../../../qa/multiplayer/MP-27-revisao-retida-20261224.md).

**Depende de:** MP-18, MP-23, MP-26. **Produz:** `authorizeArtifact({playId,revision,roomId,generation,rightsEpoch,capability}):Promise<ArtifactDecision>`; decisão só permite a revisão precisa autorizada.

**Arquivos:** modificar `packages/studio-runtime/src/{index,worker,publications,classic-shell,python-distributions}.ts`, `packages/member-shell/src/server/studio-publication-snapshot.ts`, `studio-publication-cleanup.ts`; criar `packages/studio-runtime/tests/retained-room-revision.test.ts` e referências duráveis de revisão em Multiplayer.

- [x] Testar publicação de r2 enquanto sala continua em r1:

```ts
test('somente a sala válida conserva acesso à revisão antiga', async () => {
  const f = await retainedRevisionFixture({ active: 'r2', roomRevision: 'r1' })
  expect((await f.fetchAsAdmittedRoom('r1')).status).toBe(200)
  expect((await f.fetchWithoutRoomCapability('r1')).status).toBe(403)
  await f.closeRoom()
  expect((await f.fetchAsAdmittedRoom('r1')).status).toBe(403)
})
```

Matcher de status é helper de teste definido no rig, comparando `Response.status`; não propriedade de fetch nativo.
- [x] Rodar testes Worker; substituir autorização booleana limitada a activeRevision por contexto tipado e validação S2S em endpoint fixo sem redirects/cookies. Revisão retida precisa de referência de sala válida e direitos atuais; não liberar histórico inteiro.
- [x] Persistir pin de artefato por sala e remover idempotentemente no encerramento. GC só apaga revisão sem sala, export/rollback retido ou publicação ativa; recibo e fontes seguem sua política própria. R2/worker não expõem bucket executável público como caminho alternativo.
- [x] Rodar `publications`, `classic-publications`, `python-publications` e novo teste; invalidar cache após direito/visibilidade e validar corrida close/GC/restore. Gerar e conferir `validation-profile` se formato admitido mudou. Registrar MP-27 e comitar.

## MP-28 · Regra de hospedagem sem transição (sem clientes reais)

**Estado (24/12/2026):** a prévia somente leitura (`scripts/multiplayer/preview-hosting-rule.ts`) e a ligação da regra na staging (`hostedPlayRuleMode`, sem variável nova) estão prontas, com o CI verde. Falta rodar a prévia com as leituras da staging e mostrá-la à dona antes de levar o código à staging. [Recibo](../../../qa/multiplayer/MP-28-regra-de-hospedagem-20261224.md).

**Decisão da dona (23/12/2026):** a plataforma não tem pagantes reais. Só existem contas de teste (a dona e o marido), e as crianças são testadoras convidadas que não pagaram nada. Não há legado a migrar, ninguém a avisar e nenhuma decisão comercial ou comunicação a preparar. O Multiplayer nunca foi para produção. Esta MP trata só dos jogos INDIVIDUAIS já publicados no Mural diante da regra de hospedagem (T + 12 meses).

**Depende de:** MP-10 a MP-13, MP-26, MP-27. **Produz:** prévia (dry-run) do que a regra muda nas contas existentes e a ligação direta da regra na staging.

**Arquivos:** criar `scripts/multiplayer/preview-hosting-rule.ts` e `docs/qa/multiplayer/MP-28-*.md`; consumir o inventário da MP-10, sem reescrever contratos anteriores.

- [x] Prévia somente leitura: listar, por conta e por publicação, o que ficaria no ar, o que adormeceria e por quê (fonte e T). Caso ambíguo (sem fonte, sem dono comprovado) aparece como ambíguo, sem prazo fabricado.
- [x] Nada é apagado: publicação adormecida guarda fonte, capa e endereço e volta igual ao renovar (mesmo hash e URL).
- [ ] Mostrar a prévia da staging à dona antes de ligar a regra lá; produção só quando ela pedir.
- [x] Registrar MP-28 e comitar.

## MP-29 · Paleta, blocos e ida/volta JavaScript

**Estado:** aceito na integração local em 01/12/2026, incluindo a revisão de escopos e fronteiras em `9aa81f884`. A conferência de todos os grupos do Estúdio, dos tipos completos de Core/Studio e os ensaios corrigidos do ambiente estão nas [evidências MP-29](../../../qa/multiplayer/MP-29.md). Não publicado.

**Depende de:** MP-02, MP-03, MP-08. **Produz:** as cinco subcategorias e os 31 IDs do contrato §5.1; geração e parsing reverso sem perda, com modalidades combináveis.

**Arquivos:** criar `packages/studio/src/official-extensions/multiplayer/{manifest,blocks,blockContracts,classicIR,classicCodec,toolbox}.ts`, `blocks.test.ts`; modificar `blockly/blocks/index.ts`, `blockly/types.ts`, `buildIR.ts`, `blockCatalog.ts`, `blockContracts.ts`, `toolbox.ts`, `paletteEntries.ts`, `ir/schema.ts`, `runtimeDependencies.ts`, `generators/{js,expr,project}.ts`, `parsers/{js,project}.ts`.

- [x] Criar teste de roundtrip sem mudar regras:

```ts
test('bloco, código e bloco preservam entidade e ação compartilhada', () => {
  const project = multiplayerBlocksFixture('cooperative')
  const source = generateProject(project)
  const parsed = parseGeneratedProject(source)
  expect(canonicalRulesBytes(compileSuccess(parsed).rules))
    .toEqual(canonicalRulesBytes(compileSuccess(project).rules))
})
```

Helpers chamam geradores/parsers reais e recusam diagnóstico inesperado; não normalizam perda de blocos.
- [x] Rodar runner Studio; registrar cada bloco no catálogo canônico, tipos de conexão e contratos de linguagem. Separar declarar regra compartilhada de callback local de efeito. Blocos de turno/ação aparecem por subcategoria e ajuda progressiva sem quebrar documentos que já os usam.
- [x] Implementar gerador, parsing reverso, IR e dependências; assinaturas correspondem à API do contrato §5. Número de jogador é 1..4. Edição em Ponte/Código incompatível com bloco mostra diagnóstico e preserva fonte; não transforma função arbitrária em regra de servidor.
- [x] Rodar suite Studio, check de catálogo/contratos e fixtures nos três modos. Testar instalar/remover extensão, undo/redo e abertura de arquivo em computador sem consentimento. Registrar MP-29 e comitar.

## MP-30 · Catálogo e codecs Python completos

**Estado:** catálogo, codecs, ida e volta, mapa de fonte e superfície da paleta incorporados e revisados na frente principal. Mesmas cinco subcategorias, seções, ordem e tons do JavaScript; 31 operações e 45 blocos visíveis (as dez formas na regra e as quatro peças de valor ficam ao lado do conceito). Tipos completos, suíte completa do Estúdio e conferência da toolbox em Chromium, Firefox e WebKit aprovados em 02/12/2026. Não concluída: faltam a MP-22 (aprovação dos blocos, ponte e release que declara o complemento) e o aceite da autoria infantil integrada. A chamada é `sz.request_action(...)`; `sz.multiplayer.send_action` e o alias de import são recusados pelo compilador e ficam como código. Ver [revisão da integração](../../../qa/multiplayer/integracao-editor-20261202.md) e [evidências MP-30](../../../qa/multiplayer/MP-30.md). Em 05/12/2026, o namespace e o backend comum foram qualificados, seguidos pela [fundação do dono do interpretador](../../../qa/multiplayer/MP-30-runtime-fundacao-20261205.md) e pelas [referências nativas Turtle](../../../qa/multiplayer/MP-30-turtle-referencias-20261205.md). O componente de [adoção real Turtle](../../../qa/multiplayer/MP-30-turtle-adocao-20261205.md) foi qualificado e incorporado em 05/12, com tipos completos, 12 casos de navegador e preservação das missões no Pyodide. O bootstrap real Frame/Worker, o controlador e controles/câmera Turtle foram depois compostos em `51777f1abf`, com [uma execução Pyodide real qualificada](../../../qa/multiplayer/MP-30-turtle-bootstrap-pyodide-20261205.md). Faltam a entrada real do editor por revisão salva, quatro Frames, os demais aceites completos e as portas dos outros motores; o componente não encerra a MP-30. A implementação parou a pedido da dona, com [repasse documentado](../../../qa/multiplayer/REPASSE-MP30-MP38-20261205.md).

Complemento de 05/12/2026: o [namespace Python e o backend do SDK comum](../../../qa/multiplayer/MP-30-sdk-python-20261205.md) foram implementados, revisados e qualificados com CPython real, kernel/porta reais, tipos completos e 223 regressões. A composição JavaScript foi preservada nos três navegadores. A instalação no interpretador protegido, as referências dos cinco motores Python, a distribuição aprovada e a prova Pyodide continuam pendentes; esta tarefa permanece aberta.

**Progresso de 05/12:** SDK comum, donos de porta/Frame/Worker, controlador Turtle real e sua entrada privada no interpretador foram incorporados com revisão e qualificações específicas. A composição do interpretador corrigiu dois achados que as provas separadas não capturavam. [Recibo e limites](../../../qa/multiplayer/MP-30-turtle-instalacao-interpretador-20261205.md). O bootstrap real do editor ainda não fornece essa capacidade; a MP-30 continua aberta até a composição Multiplayer com Pyodide, demais motores e release aprovada.

**Composição do Frame em 05/12:** sessão protegida montável incorporada em `797c3bd3e`, com confirmação real, portas internas de retirada única e ciclo de vida da origem. [Qualificação e limites](../../../qa/multiplayer/MP-30-turtle-sessao-frame-20261205.md). Falta conectar os chamadores reais do editor/supervisor/Worker e provar a composição Multiplayer em Pyodide. A MP-30 permanece aberta.

**Supervisor e Worker em 05/12:** contrato de capacidades e concessão serializada de callbacks incorporado em `02e650164a`, com tipos, portas e kernel reais e preservação individual em Pyodide. [Provas e limites](../../../qa/multiplayer/MP-30-turtle-worker-ciclo-20261205.md). A inicialização real do Frame e a entrada do editor ainda precisam fornecê-lo. A MP-30 permanece aberta.

**Depende de:** MP-08, MP-22, MP-29. **Produz:** PythonBlockCodec e módulo autoral de multiplayer com equivalência de IR.

**Arquivos:** criar `packages/studio/src/python/blocks/multiplayerCodec.ts`, `multiplayerCodec.test.ts`; modificar `python/blocks/{contract,catalog,apiCallCodec,codecIndex,structuralCodec,syntaxCatalog}.ts`, `python/language/types.ts`, `python/extensions/{catalog,operations}.ts`, `runtime/python/canvasExtensionContract.ts`.

- [x] Testar que codec genérico não absorve chamada multiplayer:

```ts
test('a chamada fornecida retorna ao bloco específico', () => {
  const result = parsePythonFixture('sz.request_action("collect", [7])')
  expect(result.blocks[0].type).toBe('sz_py_multiplayer_request_action')
  expect(result.diagnostics).toEqual([])
})
```

Helper usa o provider/parser real da linguagem e o namespace fornecido pelo host. Testar como negativas as formas de importação e aliases que o compilador recusa, preservando o código original.
- [x] Rodar runner Studio; adicionar ownership de blocos para o complemento, ordem de codecs antes dos genéricos e catálogo de assinaturas/tipos. Não inventar um `python/blocks/generator.ts` que não faz parte desta arquitetura.
- [ ] Implementar as mesmas primitivas de regra e apresentação das categorias JS, source maps e mensagens Python. Instalação exige um dos cinco motores compatíveis e respeita composição única; importação sem adapter não perde nós.
- [x] Rodar catálogo/roundtrip/compilador e lint Python; comparar artefatos semânticos entre linguagens. Gerar fontes Python pelo gerador dono, conferir diff e checks. Registrar MP-30 e comitar.

**Conferência da MP-30 na integração:** a superfície foi incorporada como `46e97eb76`, `7c21eca32` e `6a52e4447`, sem ocultar blocos. A integração corrigiu as duas asserções de tipos e o tutor, que podia abrir outro ramo ou fechar a seção atual. A suíte completa passou com 13.094 testes e zero falhas. Teste de mapa de fonte e rótulo do valor de regra entregues em `5afe68b21` e `3a9930071`. SDK/release da MP-22 continuam sendo dependências reais. Ver [QA da MP-30](../../../qa/multiplayer/MP-30.md).

## MP-31 · Formato do projeto e publicação imutável

**Estado:** parte local incorporada e revisada na frente principal: registro no documento v3, conferência, cópias sem dados de sala e conversão para o formato 3 com cópia do original. A integração corrigiu o vazamento de `roomId` e duas corridas com a abertura do editor. Suíte completa, tipos dos consumidores e geração do runtime aprovados; nenhum deploy. Não concluída: faltam a publicação no servidor, a MP-27, a MP-22, os parâmetros pedagógicos (sem contrato), as telas e os aceites integrados. Ver [revisão da integração](../../../qa/multiplayer/integracao-editor-20261202.md) e [evidências MP-31](../../../qa/multiplayer/MP-31.md).

**Depende de:** MP-02, MP-08, MP-27, MP-29, MP-30. **Produz:** migração de formato que guarda MultiplayerManifest/configuração sem segredos e pipeline publish que revalida compilação.

**Arquivos:** modificar `packages/studio/src/core/{project,projectDocument,projectPublication}.ts`, `projects/importSnapshot.ts`, `state/projectValidation.ts`, `state/pythonProjectValidation.ts`, `project-migrations/index.ts`; criar `project-migrations/multiplayer.ts`, `core/multiplayer-project.test.ts`; modificar snapshots e publicação em member-shell/runtime.

- [x] Testar export/import sem credenciais:

```ts
test('documento guardado não transfere sessão de rede', () => {
  const saved = serializeProject(activeMultiplayerProjectFixture())
  expect(saved).not.toMatch(/upgradeTicket|reconnectionToken|inviteToken|refreshToken/)
  expect(readProject(saved).multiplayer?.rulesHash).toBe(expectedRulesHash)
})
```

Se serialização existente usa outro nome público, adaptar helper local para esse nome, sem criar serializador paralelo de produção.
- [ ] Rodar runner Studio; versionar esquema por migration canônica, manter backup antes da migração e rejeitar formato futuro preservando bytes originais. Configuração contém modo, descritor, regras e parâmetros pedagógicos permitidos; nunca pode aumentar limites globais.
- [ ] Vincular revisão publicada a hashes de engine, adapter, kernel, regras, colisão e artefatos. Servidor recompila e valida antes de emitir recibo. Troca de motor exige migração explícita das referências; publicar r2 não altera salas r1. Migrar IDs de entidade de forma estável e detectável.
  Em 26/12/2026: a troca de motor com migração explícita e estável dos ids, recusa do que não tem par e desfazer sem perda está feita ([recibo](../../../qa/multiplayer/MP-31-TROCA-DE-MOTOR-20261226.md)); o servidor já recompila antes do recibo e r2 não altera r1 ([Passo 3](../../../qa/multiplayer/PASSO3-MOTORES-ACEITE-20261224.md)). Falta guardar os hashes na publicação, que vem com o lançamento (dona).
- [ ] Rodar fixtures classic/Python/Pro atuais e novas, publicação com corrida de revisão e hash adulterado. Verificar salvar/nuvem/duplicar/download/upload e que cópia do arquivo não herda autoria. Registrar MP-31 e comitar.

## MP-32 · Simulador local de quatro jogadores

**Estado:** núcleo e painel locais incorporados à frente principal e revisados em 02/12/2026. Entregues: `createLocalRoom` com o kernel WASM real (assíncrono), rede simulada determinística, isolamento por participação, pausa/reset/descarte, Worker supervisionado e painel Kids com teclado e toque. A paridade é com o kernel direto: cooperação, turnos, ação e híbrido, em 2D e 3D. Suíte completa: 13.159 passaram, sete pulados; navegador: 26 passaram, um pulado; tipos globais aprovados. O CI ganhou preparo e qualificação do artefato. Não concluída: faltam ligação às prévias e à ponte reais (MP-21/22), telas/troca dos motores (MP-33), comparação com servidor real (MP-18) e execução do CI remoto. Ver [revisão da integração](../../../qa/multiplayer/MP-32-integracao-20261202.md) e [entrega externa](../../../qa/multiplayer/MP-32.md).

Complemento de 05/12/2026: a [fábrica nativa Game2D e a supervisão ABI](../../../qa/multiplayer/MP-32-supervisao-independente-20261205.md) foram qualificadas com 36 casos nos três navegadores, cem recomeços em cada um, 2.521 regressões e tipos completos. A autoridade e quatro previsões conservam cinco instâncias WASM em um calculador possuído por outro Worker supervisor. O prazo de 100 ms mede cada chamada ABI; validação/projeção e transporte têm guardas próprias. Python, outros motores na autoria real, servidor e aceite do produto completo continuam pendentes. A conferência posterior do CI também qualificou nos três navegadores os dez encerramentos da fixture antiga e a leitura do canvas já presente, mantendo memória e filas sob os mesmos limites.

**Depende de:** MP-07, MP-21, MP-22, MP-31. **Produz:** `createLocalRoom(config):Promise<LocalRoomController>`, com `join(slot)`, `injectNetwork(profile)`, `step`, `reset`, `dispose`; utiliza mesmo kernel e regras. A assinatura assíncrona acompanha a instanciação real do WASM.

**Arquivos:** criar `packages/studio/src/official-extensions/multiplayer/simulator/{controller,transport,panel}.tsx` separando arquivos TS puros de UI, `simulator.test.ts`; integrar no preview e controles do Estúdio; criar `packages/studio/e2e/multiplayer-simulator.spec.ts`.

- [ ] Testar corrida local com o mesmo replay do servidor:

```ts
test('simulação local e servidor produzem o mesmo resultado', async () => {
  const local = await runLocalFixture('four-player-race')
  const remote = await runServerFixture('four-player-race')
  expect(local.confirmedResult).toEqual(remote.confirmedResult)
  expect(local.stateHash).toBe(remote.stateHash)
})
```

Fixtures alimentam entradas fixas, não uma implementação alternativa das regras.
- [ ] Rodar teste; implementar quatro instâncias de jogador/viewport ou foco alternável com teclas e toque mapeados, identificação acessível e perfis de RTT/perda. Cooperação, turno oculto e ação são simuláveis; cartas privadas não aparecem na janela de outro jogador.
- [x] Integrar pausa/reset e reload ao lifecycle; simulação local não consome slot nem requer pagamento ou internet, mas não envia ações a sala remota. Mostrar claramente que é teste local e que publicar/jogar online exige autorização. Em 25/12/2026: [Passo 3 Python](../../../qa/multiplayer/PASSO3-PYTHON-20261224.md).
- [x] Rodar E2E novo, teclado/toque e comparação de replay; testar consumo de memória em cem resets e troca de motor. Registrar MP-32 e comitar. Em 25/12/2026: [Passo 3 Python](../../../qa/multiplayer/PASSO3-PYTHON-20261224.md).

## MP-33 · Harness comum de homologação de adaptadores

**Estado:** escopo local incorporado à frente principal e revisado em 02/12/2026: contrato de apresentação, `verifyAdapter`, runner, quatro fixtures negativas e o runtime real do Jogo 2D com o kernel qualificado. Correções adicionais de input, preparação, encerramento e replay; 114 hashes coincidem entre Bun, Chromium, Firefox e WebKit. Tipos globais aprovados; suíte completa com 13.198 aprovados, sete pulados e zero falhas. Não concluída: servidor, ponte/SDK/prévias reais (MP-18/21/22), demais motores/alvos, `adapter-support.json` assinado e liberação no catálogo. Ver [revisão corrente](../../../qa/multiplayer/MP-33-integracao-20261202.md) e [entrega externa](../../../qa/multiplayer/MP-33.md).

**Depende de:** MP-05 a MP-08, MP-18, MP-21, MP-22, MP-32. **Produz:** `verifyAdapter(engineId,mode,target):Promise<AdapterEvidence>` e runner `test:multiplayer-adapters` do Studio.

**Revisão de 04/12:** a base comum passou a usar cursores monotônicos, evitando reapresentar efeitos antigos em partidas com mais de 1.024 efeitos. Os cinco motores passaram novamente nos três modos: 15 combinações, 1.462 checagens e os mesmos hashes de estado/apresentação do recibo anterior. Tipos completos de cliente e Estúdio aprovados; [prova e limites](../../../qa/multiplayer/MP-33-efeitos-partida-longa-20261204.md). Homologação online e aceite global continuam pendentes.

**Arquivos:** criar `packages/studio/tests/multiplayer/{adapter-harness,fixtures,contract}.ts`, `adapter-harness.test.ts`, `scripts/test-multiplayer-adapters.ts`, `src/official-extensions/multiplayer/adapter-runtime-contract.ts`; modificar scripts do Studio. `target='browser'|'native-python'|'web-export'|'pro'` e `AdapterEvidence={engineId,mode,target,passed,stateHashes,checks,artifactHashes}`.

- [x] Criar adapter propositalmente defeituoso só em fixture para provar a capacidade da suíte de detectar erro:

```ts
test('o harness detecta prêmio duplicado e descarte incompleto', async () => {
  const evidence = await verifyFixtureAdapter('duplicates-effect-and-leaks')
  expect(evidence.passed).toBe(false)
  expect(evidence.checks.filter(c => !c.passed).map(c => c.name))
    .toEqual(expect.arrayContaining(['unique-effect', 'dispose']))
})
```

`verifyFixtureAdapter` injeta somente adapter local de teste; runner de release não aceita fixtures como adapter oficial.
- [x] Rodar teste; implementar cenários compartilhados: jogador/dono, coleta concorrente, vez inválida, estado privado, colisão, reconnect, spawn/despawn, sala encerrada, reset e dispose. Incluir cenário híbrido cooperação/turno/ação em cada motor, valores choice/entity-ref/player-ref e entrada por ponto seguro. Capturar estado do kernel e apresentação observável, não só screenshot nem só import do módulo. Em 25/12/2026: [Passo 3 Python](../../../qa/multiplayer/PASSO3-PYTHON-20261224.md).
- [x] Gerar `adapter-support.json` a partir de resultados assinados por SHA/hash. Catálogo só expõe combinação homologada; manifesto desconhecido falha fechado sem destruir arquivo. Três modos por motor são obrigatórios no gate final, e Pro/native só nos alvos aplicáveis. Em 25/12/2026: [Passo 3 Python](../../../qa/multiplayer/PASSO3-PYTHON-20261224.md).
- [x] Rodar harness negativo e pelo menos um adapter real inicial; registrar contrato da saída JSON e CI exit nonzero em qualquer check reprovada. As tarefas MP-34 a MP-43 completam o catálogo. Registrar MP-33 e comitar. Em 25/12/2026: [Passo 3 Python](../../../qa/multiplayer/PASSO3-PYTHON-20261224.md).
