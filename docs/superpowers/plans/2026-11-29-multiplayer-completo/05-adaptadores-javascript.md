# Multiplayer: implementação dos cinco adaptadores JavaScript

> **Revisão vigente:** aplicar a [adequação Família/Kids/Escola de 03/12/2026](11-adequacao-familia-kids-escola.md). Os critérios novos prevalecem sobre pressupostos anteriores; evidências históricas não qualificam automaticamente a composição remota nova.

> **Para execução por agentes:** aplicar `executing-plans`; cada motor exige sua evidência, inclusive competição de ação e exportação aplicável.

**Objetivo:** integrar os cinco motores JavaScript à mesma semântica multiplayer.

**Arquitetura:** adapters traduzem entrada e apresentação; kernel decide movimento compartilhado, colisões, turnos e resultados.

**Tecnologias:** TypeScript, motores Canvas/Three existentes, WASM e harness MP-33.

**Especificação:** [contratos](00-contratos-e-decisoes.md), [editor](04-editor-publicacao-e-mural.md) e [plano principal](../2026-11-29-multiplayer-completo.md).

## Restrições globais

Aplicam-se todas as restrições do plano principal. Os blocos visíveis são comuns; referências de objeto e descarte são próprios de cada motor. Não sincronizar DOM, canvas, instância Three, asset binário ou função. Física local de objeto compartilhado não compete com o kernel. Projetos individuais existentes mantêm seu comportamento até uma adaptação explícita.

Cada tarefa abaixo depende de MP-08, MP-18, MP-21, MP-31 e MP-33. A tarefa produz um `Adapter` do contrato §7 registrado por EngineDescriptor e três evidências por alvo aplicável. O runner **novo** é `bun run --cwd packages/studio test:multiplayer-adapters -- --engine=<id> --all-modes --target=browser`; adiciona-se Pro/web-export nos MP-44/50.

## MP-34 · Jogo 2D

**Estado:** ponte e adaptador locais incorporados com a MP-33 em 02/12/2026 e corrigidos na [revisão da integração](../../../qa/multiplayer/MP-33-integracao-20261202.md). A ponte usa a API pública do runtime, sem alterar `game-2d/runtime*`. Três modalidades e híbrido conferidos localmente no Bun e nos três navegadores, com paridade de hashes. O pulso de input entre ticks foi corrigido. Não concluída: registro no produto, prévia/SDK (MP-21/22), servidor (MP-18), fase/respawn, diagnóstico de movimento local em sprite compartilhado, controles completos e homologação assinada.

Complemento de 04/12/2026: a [capacidade nativa privada](../../../qa/multiplayer/MP-34-vinculo-nativo-20261204.md), integrada em `94b41e1b9`, protege a pose de sprites reais e oferece escrita somente à porta do executor. Quinze provas focadas, 2.082 regressões do Jogo 2D, tipos completos e seis casos nos três navegadores passaram. A variante individual conserva os bytes históricos. Esse foi o aceite da porta isolada; os complementos abaixo registram a ligação posterior. Os itens globais da MP-34 continuam abertos.


Complemento de 05/12/2026: SDK, vínculos nativos e fábrica real da PreviewIframe foram ligados e [qualificados no escopo local](../../../qa/multiplayer/MP-32-supervisao-independente-20261205.md). Os 36 casos dos três navegadores incluem fonte preservada, ações e teclado/toque, privado, protótipos, troca de projeto, cem recomeços e encerramento de um WASM realmente travado. Tipos completos, 2.521 regressões e geradores passaram. A variante individual mantém seus bytes históricos. Registro no produto conectado, servidor, publicação, demais alvos e homologação assinada permanecem pendentes.

**Arquivos:** criar `packages/studio/src/official-extensions/multiplayer/adapters/game2d.ts`, `game2d.test.ts`; modificar `official-extensions/game-2d/{runtime,runtimeContract,classicContracts,classicIR,actionIR}.ts` e registro do adapter.

**Interface:** `createGame2dAdapter(runtime:Game2dRuntimeBridge):Adapter`; bridge expõe IDs opacos, lifecycle e transformações em unidades canônicas. Extrair uma interface tipada do runtime existente, sem dependência do texto concatenado de runtime no servidor.

- [ ] Criar regressão para moeda concorrente e câmera local:

```ts
test('game-2d confirma a moeda uma vez nos três modos', async () => {
  for (const mode of ['cooperative', 'turn-based', 'competitive-action'] as const) {
    expect((await verifyAdapter('game-2d', mode, 'browser')).passed).toBe(true)
  }
})
```

- [ ] Rodar o teste pelo runner Studio e observar falha por adapter ausente. Implementar mapa sprite↔entityId/generation, dono, unidades/eixos, colisores simples e aplicação de estado confirmado/predito. Animação e câmera ficam locais; cena compartilhada tem estado inicial hashado.
- [ ] Integrar criação/destruição, stop/restart, mudança de fase e respawn. Criar diagnóstico quando bloco local tenta mover sprite compartilhado fora das ações permitidas. Não mudar física de sprite individual sem Multiplayer.
- [ ] Rodar runner do motor, suite Studio e checks de runtime gerado pertinentes. Exigir coleta concorrente única, colisão equivalente ao kernel, reset sem sprite duplicado e memória estável após cem ciclos. Registrar MP-34 e comitar.

## MP-35 · Jogo 2D Avançado

**Estado:** sete commits externos incorporados em 02/12/2026, com [revisão local](../../../qa/multiplayer/MP-35-integracao-20261202.md). Ponte e adaptador do runtime real, base de conciliação compartilhada com o Jogo 2D, runner comum nos três modos e híbrido, física mapeada da campanha e cenários de plataforma/respawn. A revisão corrigiu entrada contínua, toque curto/pulo, assinaturas, encerramento concorrente e retenção de réplicas no overlay do motor. As cópias e o perfil do runtime foram regenerados oficialmente. Aceite global da tarefa permanece aberto: compilação dos blocos de campanha, origem deslocada, MP-18/21/22, publicação, Pro/export e homologação assinada. Resultados finais de verificação estão no relatório.

**Arquivos:** criar `multiplayer/adapters/game2dAdvanced.ts`, `game2dAdvanced.test.ts`; modificar `official-extensions/game-2d-advanced/{runtime,runtimeContract,campaignPhysics}.ts` e módulos relevantes em `runtime/` identificados por export público; atualizar inventário de fontes portáteis pelo gerador.

**Interface:** `createGame2dAdvancedAdapter(runtime:Game2dAdvancedRuntimeBridge):Adapter`. Constantes compartilhadas de campanha têm uma fonte canônica, a mesma já usada pelo motor, explicitamente mapeada para os parâmetros do kernel na compilação.

- [ ] Criar teste de plataforma móvel, salto e item coletado simultaneamente:

```ts
test('o adapter avançado conserva o resultado do replay canônico', async () => {
  const evidence = await verifyAdapter('game-2d-advanced', 'competitive-action', 'browser')
  expect(evidence.passed).toBe(true)
  expect(evidence.checks.find(c => c.name === 'controller-parity')?.passed).toBe(true)
})
```

- [ ] Rodar o teste e implementar binding de entidades avançadas, controlador de plataforma no kernel e parâmetros coerentes com `campaignPhysics.ts`. No modo online, o motor apresenta movimento previsto e confirmado; não roda uma segunda autoridade física.
- [ ] Tratar transitions, respawn, hazards e efeitos de câmera sem duplicar evento de placar. A alteração das regras/física entra no manifesto e impede reutilizar hash antigo. Adaptar explicitamente blocos de movimento e contratos de campaign.
- [ ] Rodar `--engine=game-2d-advanced --all-modes --target=browser`, replay de colisão e suite de campanhas individuais. Gerar e conferir pro-engine-copies quando tocar fontes copiadas. Registrar MP-35 e comitar.

## MP-36 · Jogo 3D

**Estado:** ponte e APIs oficiais incorporadas em 02/12/2026, com dez defeitos corrigidos na [revisão da integração](../../../qa/multiplayer/MP-36-integracao-20261202.md). O adaptador fino `createGame3dAdapter` reutiliza `createReplicaAdapter` e está registrado no runner comum nos três modos, incluindo híbrido, privado e replay. O harness observa XYZ e quaternion nativos; as fixtures negativas de Z e giro são recusadas. A página local usa o adaptador real, com teclado, pausa, câmera própria, cápsulas e GLB atrasado. O relatório registra os gates globais e os três navegadores. A geração do cenário foi corrigida na fonte, sem depender do barril HTTP. Não concluída: prévia/SDK (MP-21/22), servidor (MP-18), reconexão real e fim do direito, publicação, Pro/export, catálogo e homologação assinada. Os [relatórios da ponte](../../../qa/multiplayer/MP-36.md) e das [APIs oficiais](../../../qa/multiplayer/MP-36-runtime-oficial.md) preservam os recebimentos externos.

**Arquivos:** criar `multiplayer/adapters/game3d.ts`, `game3d.test.ts`; modificar `official-extensions/game-3d/{runtime,runtimePlatform,runtimeScene,runtimeModelAssets}.ts`; atualizar bootstrap/contrato de cena e geradores correspondentes.

**Interface:** `createGame3dAdapter(runtime:Game3dRuntimeBridge):Adapter`; mesh local aponta para entidade estável; collider é artefato de regras, não resultado arbitrário de carregamento GLB no cliente.

- [ ] Criar teste de dois clientes com recursos carregando em tempos diferentes:

```ts
test('o carregamento visual não altera a autoridade física', async () => {
  const evidence = await verifyAdapter('game-3d', 'cooperative', 'browser')
  expect(evidence.checks.find(c => c.name === 'asset-delay-same-state')?.passed).toBe(true)
})
```

- [ ] Rodar teste; implementar transformação/quaternion/escala, unidades, ownership, orientação e input. Câmera individual acompanha só o jogador local. Modelo ausente pode mostrar placeholder aprovado sem mudar collider nem conceder vantagem.
- [ ] Integrar previsão de controlador 3D, colisão e reconciliação sem sobrescrever animações locais irrelevantes. Descartar geometry/material/texture de réplicas com ownership claro; não destruir recurso compartilhado ainda usado por outro objeto.
- [ ] Rodar os três modos, reconnect com entidade removida, GLB atrasado e fim do direito. Rodar `gen:scene3d-runtime`/`check:scene3d-runtime` e regressões de cena; verificar ausência de vazamento WebGL. Registrar MP-36 e comitar.

## MP-37 · Jogo 3D Avançado

**Estado:** integração local revisada em 03/12/2026 na branch `feat/multiplayer-completo-20261129`, correções em `1c1877194`, sem push, merge ou deploy; [relatório integrado](../../../qa/multiplayer/MP-37-integracao-20261203.md). Os dez commits externos foram incorporados, o adaptador fino foi registrado no runner comum e os quatro motores passaram nos três modos. Ciclo de vida terminal, pausa, gerações e capacidade foram corrigidos com regressões; tipos, geração, orçamento e acervo do Estúdio foram conferidos. Nove casos de navegador passaram, incluindo cem ciclos em Chromium, Firefox e WebKit. O comportamento individual de reiniciar foi preservado. A MP-37 inteira continua aberta para MP-18/21/22, reconexão, fim do direito, Pro/export, publicação e homologação online.

**Arquivos:** criar `multiplayer/adapters/game3dAdvanced.ts`, `game3dAdvanced.test.ts`; modificar `official-extensions/game-3d-advanced/{runtimePhysics,runtimeGameplay,runtimeScene,runtimeProject,runtimeCamera}.ts` e contratos de FSM/moldes usados pelo motor.

**Interface:** `createGame3dAdvancedAdapter(runtime:Game3dAdvancedRuntimeBridge):Adapter`; eventos de FSM autoritativa são dados de regras; callbacks audiovisuais permanecem locais.

- [ ] Criar teste de destruir e recriar personagem com mesmo nome local:

```ts
test('handle de uma geração encerrada não controla a entidade nova', async () => {
  const evidence = await verifyAdapter('game-3d-advanced', 'competitive-action', 'browser')
  expect(evidence.checks.find(c => c.name === 'stale-handle-rejected')?.passed).toBe(true)
})
```

- [ ] Rodar teste; implementar registro de handles por geração, colisores e controlador no kernel, integração de FSM, molde e instância. `runtimePhysics` deve oferecer caminho online explícito; não corrigir divergência aplicando posições no fim do frame enquanto o motor decide outra colisão.
- [ ] Tratar projétil, hit/respawn, efeito único, troca de cena e câmera. Rewind de acerto usa histórico limitado do servidor e identidade do projétil/dono, sem aceitar posição final do cliente. Não conceder prêmio de plataforma por resultado autoral.
- [ ] Rodar três modos e replay competitivo 3D sob atraso/perda, checks de cena/projetos e cem ciclos de pool/respawn. Exigir estado final igual ao kernel e estabilidade de recursos. Registrar MP-37 e comitar.

## MP-38 · Mundo 3D

**Estado:** revisão e integração local aprovadas em 03/12/2026, correções em `25e049cca`, sem push, merge, deploy ou banco compartilhado; [relatório integrado](../../../qa/multiplayer/MP-38-integracao-20261203.md). Os 22 commits externos novos de `21e93a098` foram incorporados sem duplicar duas correções já presentes; o [relatório externo](../../../qa/multiplayer/MP-38.md) permanece histórico. O Mundo 3D usa o adaptador fino no runner/harness comum e o mapa passa pelo compilador antes do hash e do recibo. A revisão corrigiu captura antiga, alterações locais do mapa durante a participação, estado sem terreno, identidade/pose de entidades e orçamento de seleção. Os cinco motores JavaScript passaram nos três modos e no híbrido; tipos globais, oito conferências de geração, 13.515 testes consolidados e nove casos de navegador aprovaram, incluindo cem ciclos em Chromium, Firefox e WebKit. A declaração de contexto gerenciado e o reinício individual leve foram preservados. A MP-38 inteira permanece aberta: MP-18/21/22/31, ambiente aprovado de captura e publicação, APIs somente para quem hospeda, reconexão real, fim do direito, água/cenário do Molda no kernel, precisão do terreno, Pro/export, catálogo e homologação online.

**Arquivos:** criar `multiplayer/adapters/world3d.ts`, `world3d.test.ts`; modificar `official-extensions/world-3d/{runtime,runtimeScene,worldIR,worldCodec}.ts` e compilação canônica de mapa.

**Interface:** `createWorld3dAdapter(runtime:World3dRuntimeBridge):Adapter`. Mundo publicado imutável e modificações temporárias da partida são modelos separados; nenhuma ação do visitante edita o projeto do autor.

Achado do MP-02: o reinício individual do Mundo 3D é leve e seu bootstrap ainda não instala o contexto gerenciado exigido pelo complemento. Antes de homologar o adaptador, implementar o contexto real e comprovar descarte de recursos no runtime. Não habilitar suporte apenas mudando `managedProjectRun` no descritor. Preservar o comportamento individual e testar os ciclos de sala, parada, nova carga e reinício do jogo com sua semântica explícita.

- [ ] Criar teste de reset de sessão:

```ts
test('a próxima sala começa no mundo publicado, sem mutação da anterior', async () => {
  const evidence = await verifyAdapter('world-3d', 'cooperative', 'browser')
  expect(evidence.checks.find(c => c.name === 'immutable-world-reset')?.passed).toBe(true)
})
```

- [ ] Rodar teste; compilar mapa/chunks e colliders dentro dos limites, fixar hash de terreno e ações de alteração permitida. Alteração persistente no editor só pelo fluxo de autoria; partida compartilha entidades/objetivos e deltas limitados, sem retransmitir o mundo inteiro.
- [ ] Integrar colisão de avatar, ferramentas, objetivos coletivos, ordem de turno e competição com chegada/resultado autoritativos. Separar seleção/ferramenta/câmera pessoal de estado comum. Recusar mundo fora do orçamento antes de publicar, com localização e sugestão de simplificação.
- [ ] Rodar três modos, troca de revisão com sala antiga, chunk atrasado, reconnect e limite de colliders. Rodar verificações de exemplos world-3d e código gerado. Registrar MP-38 e comitar.
