# Multiplayer: implementação dos cinco adaptadores Python

> **Revisão vigente:** aplicar a [adequação Família/Kids/Escola de 03/12/2026](11-adequacao-familia-kids-escola.md). Os critérios novos prevalecem sobre pressupostos anteriores; evidências históricas não qualificam automaticamente a composição remota nova.

> **Para execução por agentes:** aplicar `executing-plans`; testar interpretador browser e exportação nativa, sem presumir equivalência entre ambos.

**Objetivo:** entregar os mesmos blocos e regras nos cinco motores Python.

**Arquitetura:** módulo fornecido limita ações, host JS transporta dados no browser e adapter integra apresentação; o "Baixar fonte" usa o pacote local do MP-49.

**Tecnologias:** Python, Pyodide/runtime existente, módulos Turtle/Pgzero/Pygame/Raylib e WASM.

**Especificação:** [contratos](00-contratos-e-decisoes.md), [ponte Python](03-servidor-borda-e-recuperacao.md) e [plano principal](../2026-11-29-multiplayer-completo.md).

## Restrições globais

Aplicam-se todas as restrições do plano principal. Cada motor depende de MP-08, MP-22, MP-30, MP-31 e MP-33. Referências nativas de renderização não vão para a rede. Threads de rede nunca chamam GUI; filas de eventos são consumidas no ciclo principal. Código Python arbitrário não vira código de servidor. Regenerar fontes embutidas pelo script dono.

Todos produzem Adapter do contrato comum mais um bridge tipado com seu módulo fornecido. `verifyAdapter` é o harness do MP-33, não um teste substituído por import bem-sucedido. O alvo browser é concluído aqui; os mesmos cenários nativos são obrigatórios no MP-49 para os cinco motores.

**Passo 3 (25/12/2026):** os cinco adaptadores Python passam no harness comum (`verifyAdapter` nos três modos, alvo `browser`, com a ponte e a camada reais) e estão no `adapter-support.json`; os ensaios de navegador entraram no CI (job `multiplayer-python-browser`). Falta a reconexão online: o ensaio de queda da borda achou um defeito no Turtle. Recibo: [PASSO3-PYTHON-20261224](../../../qa/multiplayer/PASSO3-PYTHON-20261224.md).

## MP-39 · Turtle

**Estado:** componente local incorporado na frente principal em `46fb84d3f`, após a [revisão de integração de 04/12/2026](../../../qa/multiplayer/MP-39-revisao-integracao-20261204.md). Além das sete correções da entrega, a revisão corrigiu reentrada no descarte, tuplas de pontos mutáveis na inspeção e sobreposição dos nomes. A rodada isolada passou 180 testes em 19 arquivos (104 do Turtle/canal/ciclos, 76 do simulador), tipos completos do Estúdio e do cliente, seis conferências de geração e quatro casos do Chromium com Pyodide real, incluindo cem ciclos. O limite de 32 pontos pertence à fixture de regras. **A MP-39 continua aberta:** faltam MP-22, registro no runner comum, SDK, servidor, prévias reais, Firefox/WebKit, gate permanente, nova distribuição do runtime e aceite integrado; execução nativa na MP-49.

**Arquivos:** criar `packages/studio/src/official-extensions/multiplayer/adapters/pythonTurtle.ts`, `pythonTurtle.test.ts`; modificar `runtime/python/turtle/{_sz_turtle_backend.py,graphicsProtocol.ts,moduleSources.ts,contract.ts}` e módulo multiplayer fornecido.

**Interface:** `createPythonTurtleAdapter(bridge:PythonTurtleBridge):Adapter`; tartaruga registrada recebe entityId, dono e geração; comandos de desenho são eventos limitados derivados de estado confirmado, não stream irrestrito de pixels.

- [ ] Criar teste de reconstrução do desenho ao reconectar:

```ts
test('Turtle reconecta sem desenhar o mesmo segmento duas vezes', async () => {
  const evidence = await verifyAdapter('python-turtle', 'cooperative', 'browser')
  expect(evidence.checks.find(c => c.name === 'unique-drawing-effects')?.passed).toBe(true)
})
```

- [ ] Rodar runner Studio; implementar posição/ângulo/cor permitidos, limites de trajetória e ownership de tartarugas. Desenho persistente da sessão usa log compacto limitado ou camada reconstruível por checkpoint, sem crescer para sempre. Câmera e controles da UI são locais.
- [ ] Implementar turnos de desenho e competição por objetivo/tempo confirmado, além de cooperação. `forward`/`goto` de tartaruga compartilhada vira ação limitada ou diagnóstico; velocidade de animação do cliente não altera resultado. Tratar clear/reset, fechamento e erro do interpretador.
- [ ] Rodar `test:multiplayer-adapters -- --engine=python-turtle --all-modes --target=browser`, paridade e lint Python; gerar/conferir textos embutidos. Exigir reconexão sem duplicação, orçamento de desenho e limpeza do canvas. Registrar MP-39 e comitar.

## MP-40 · Pygame Zero

**Estado em 04/12/2026:** parte local recebida em `58e9ee246`, revisada e integrada pela frente principal. A revisão corrigiu o valor privado, os tipos de duas fixtures e a amostra de pixels. CI congelado aprovado: 172 testes Bun, tipos completos do Estúdio, seis conferências oficiais e quatro casos Chromium/Pyodide com cem ciclos. Não concluída: faltam módulo fornecido e prévia reais (MP-22), runner permanente, runtime publicado, Firefox/WebKit e aceite online. Ver [revisão da integração](../../../qa/multiplayer/MP-40-integracao-20261204.md).

**Arquivos:** criar `multiplayer/adapters/pythonPgzero.ts`, `pythonPgzero.test.ts`; modificar módulos em `runtime/python/pgzero/py/`, `protocol.ts`, `pacing.ts`, `inputQueue.ts`, `moduleSources.ts` e bridge do módulo multiplayer.

**Interface:** `createPythonPgzeroAdapter(bridge:PythonPgzeroBridge):Adapter`; Actor vinculado tem handle estável e collider explícito, independente do tamanho da imagem carregada.

- [ ] Criar teste sob FPS local diferente:

```ts
test('o FPS do update Python não concede velocidade adicional', async () => {
  const evidence = await verifyAdapter('python-pgzero', 'competitive-action', 'browser')
  expect(evidence.checks.find(c => c.name === 'frame-rate-independent-state')?.passed).toBe(true)
})
```

- [ ] Rodar teste; separar update/draw local de tick autoritativo. Enviar intenção de teclado/toque a 30/s no máximo; Actor remoto aplica snapshot/interpolação. Mudança direta de posição de Actor compartilhado é bloqueada por contrato/diagnóstico, sem interceptar todos os objetos Python indiscriminadamente.
- [ ] Tratar colisão, animação, recursos atrasados, respawn e callbacks de evento por efeito único. Fila de inputs tem tamanho/tick e é limpa no stop; callback da sessão antiga não afeta a nova.
- [ ] Rodar os três modos, teste de pacing e `check:pgzero-games`/`check:python-text-sources`. Preservar jogos Pgzero individuais e seus hooks. Registrar MP-40 e comitar.

## MP-41 · Pygame-ce

**Estado (23/12/2026):** laboratório, sala online, execução protegida do Sprite, release por motor e
a correção do kernel (contato medido e regra de tick recusada) na branch
`feat/multiplayer-pygame-ce-20261223`, com a marca do Core `python-multiplayer-pygame-v1` aprovada;
abre na partida com a próxima release Python. Registro:
[MP-41-PYGAME-CE-20261223](../../../qa/multiplayer/MP-41-PYGAME-CE-20261223.md).

**Arquivos:** criar `multiplayer/adapters/pythonPygame.ts`, `pythonPygame.test.ts`; modificar `runtime/python/pygame/_szpygame/`, `sdlScreen.ts`, `moduleSources.ts`; regenerar `desktopSources.generated.ts` pelo gerador de fontes Python.

**Interface:** `createPythonPygameAdapter(bridge:PythonPygameBridge):Adapter`; superfícies são locais, entidades registradas apontam para regras e renderização explícitas. `pygame.Rect` arbitrário não é objeto distribuído automático.

- [ ] Criar teste de parar loop e reiniciar sessão:

```ts
test('quit e reinício não deixam envio antigo nem personagem duplicado', async () => {
  const evidence = await verifyAdapter('python-pygame', 'cooperative', 'browser')
  expect(evidence.checks.find(c => c.name === 'dispose-restart')?.passed).toBe(true)
})
```

- [ ] Rodar teste; integrar fila de eventos de input, loop cooperativo, clock local e estado confirmado. `tick` do Pygame limita renderização, não avança tempo autoritativo à vontade. Implementar buffers limitados de eventos entre Python e host e erro tipado em overflow.
- [ ] Integrar score, turnos e competição com colliders declarados no kernel. Não sincronizar surface/font/sound nem passar objetos Python pelo canal. `pygame.quit`, traceback e reset devem encerrar participação e soltar recursos, mantendo arquivo do autor.
- [ ] Rodar três modos, paridade e `check:pygame-games`, geração/check de fontes nativas. Testar teclado e toque em browser e registro de mudanças de foco. Registrar MP-41 e comitar.

## MP-42 · Raylib 2D

**Estado (23/12/2026):** laboratório, simulador de quatro telas, sala online, execução protegida do
`Vector2`/`Rectangle` da criança, release por motor e a camada da partida por cima do WebGL do
Raylib na branch `feat/multiplayer-raylib-20261223`, com a marca do Core
`python-multiplayer-raylib2d-v1` aprovada; abre na partida com a próxima release Python. Registro:
[MP-42-RAYLIB-2D-20261223](../../../qa/multiplayer/MP-42-RAYLIB-2D-20261223.md).

**Arquivos:** criar `multiplayer/adapters/pythonRaylib2d.ts`, `pythonRaylib2d.test.ts`; modificar `runtime/python/raylib/_szraylib/`, `protocol.ts`, `moduleSources.ts`, `contract.ts`, diferenciando operações 2D e 3D pelo descritor.

**Interface:** `createPythonRaylib2dAdapter(bridge:PythonRaylib2dBridge):Adapter`; posição/collider pertencem à entidade do kernel, draw calls locais consomem transformação e assets aprovados.

- [ ] Criar teste com duas resoluções de tela:

```ts
test('resolução e câmera locais não alteram colisão compartilhada', async () => {
  const evidence = await verifyAdapter('python-raylib-2d', 'competitive-action', 'browser')
  expect(evidence.checks.find(c => c.name === 'viewport-independent-state')?.passed).toBe(true)
})
```

- [ ] Rodar teste; implementar binding 2D, coordenadas, mouse/toque normalizado e leitura compartilhada. Câmera/zoom não afetam alcance de ação calculado no servidor. IDs de texture/sound nunca são IDs de rede.
- [ ] Integrar lifecycle begin/end drawing, pausa local, controle de jogador e reconciliação. Comandos usados em cooperação e turnos têm a mesma semântica/operationId do contrato; competição usa controlador do kernel, sem copiar física em Python.
- [ ] Rodar três modos, resize, fullscreen e reconnect; `check:raylib-games` e checks de fontes. Validar que projeto Raylib 2D não ganha acesso a objetos 3D por confusão de handle. Registrar MP-42 e comitar.

## MP-43 · Raylib 3D

**Estado (23/12/2026):** a mesma corrente da MP-42 com o `Vector3` da criança, a camada projetada
pela câmera 3D do jogo e a vista "seguir" na câmera do jogo, na branch
`feat/multiplayer-raylib-20261223`, com a marca do Core `python-multiplayer-raylib3d-v1` aprovada;
abre na partida com a próxima release Python. Execução nativa na MP-49. Registro:
[MP-43-RAYLIB-3D-20261223](../../../qa/multiplayer/MP-43-RAYLIB-3D-20261223.md).

**Arquivos:** criar `multiplayer/adapters/pythonRaylib3d.ts`, `pythonRaylib3d.test.ts`; modificar bridge e módulos fornecidos de Raylib em `runtime/python/raylib/`, mantendo operações específicas 3D em unidades canônicas.

**Interface:** `createPythonRaylib3dAdapter(bridge:PythonRaylib3dBridge):Adapter`; câmera, modelo e material locais são separados de quaternion/collider/dono compartilhados.

- [ ] Criar teste de colisão em rampa e orientação:

```ts
test('Raylib 3D apresenta a mesma chegada confirmada pelo kernel', async () => {
  const evidence = await verifyAdapter('python-raylib-3d', 'competitive-action', 'browser')
  expect(evidence.passed).toBe(true)
  expect(evidence.checks.find(c => c.name === 'controller-parity')?.passed).toBe(true)
})
```

- [ ] Rodar teste; implementar eixos/unidades/orientação, binding de modelo para entidade e controlador 3D. Carregar modelo tarde não recalcula collider de forma divergente. Todas as decisões de hit, objetivo e turno vêm das regras e da geometria hashada.
- [ ] Integrar cooperação, turnos com informação privada, ação, respawn, dispose e restore da sessão. Não executar chamadas gráficas em thread de rede no alvo nativo, nem substituir kernel por matemática de Raylib para prever entidades compartilhadas.
- [ ] Rodar três modos, replay 3D, WebGL/context loss no browser e `check:raylib-games`. Registrar MP-43 e comitar; a matriz nativa ainda será exercitada no MP-49, sem anunciar compatibilidade antes disso.
