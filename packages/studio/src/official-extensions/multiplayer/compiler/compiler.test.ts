import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import {
  canonicalRulesBytes,
  type EngineDescriptor,
  MULTIPLAYER_ENGINE_LANGUAGES,
  MULTIPLAYER_OPERATIONS,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { createSimulation } from '../../../../../multiplayer-sim/src/session'
import fixture from '../../../../../multiplayer-sim/tests/fixtures/2d-race.json'
import hybrid from '../../../../../multiplayer-sim/tests/fixtures/3d-hybrid.json'
import { load2dFixture } from '../../../../../multiplayer-sim/tests/fixtures/replay-2d'
import cards from '../../../../../multiplayer-sim/tests/fixtures/rules/cards.json'
import voxel from '../../../../../multiplayer-sim/tests/fixtures/voxel-coop.json'
import { multiplayerPythonExecutable } from '../../../../tests/pythonToolchain'
import {
  PRO_MULTIPLAYER_ENGINE_IDS,
  resolveProMultiplayerDescriptor,
} from '../../../modes/pro/multiplayerDescriptor'
import { currentProMultiplayerCopies } from '../../../modes/pro/proEngineCopies'
import { createServerPythonParser } from '../../../python/language/server'
import { isWorld3dMapDefinition } from '../../world-3d/multiplayerMap'
import { flatWorld3dMap } from '../__tests__/world3dMap'
import { compilationMatchesProject, compileMultiplayerProject } from './index'
import { lowerJavaScript } from './lower-js'
import { lowerPython } from './lower-python'
import { compilerProjectHash } from './project-hash'

const pythonExecutable = multiplayerPythonExecutable()
const pythonParser = createServerPythonParser({ executable: pythonExecutable })
function project(language: 'javascript' | 'python', source: string) {
  const common = {
    formatVersion: 3,
    id: 'multiplayer-compiler',
    name: 'Coleta em equipe',
    createdAt: 1,
    updatedAt: 2,
    assets: [],
    ir: null,
    blocksState: null,
    installedExtensions: [
      { id: language === 'python' ? 'python-pygame' : 'game-2d', version: '1.0.0', installedAt: 1 },
      { id: 'multiplayer', version: '1.0.0', installedAt: 1 },
    ],
    programmingLanguage: language,
    kind: 'classic',
    mode: 'bridge',
    runtime: {
      profileId: language === 'python' ? 'python-browser' : 'javascript-web',
      releaseId: 'compiler-test-1',
      manifestSha256: 'a'.repeat(64),
    },
  }
  return language === 'javascript'
    ? {
        ...common,
        files: { 'index.html': '<canvas></canvas>', 'style.css': '', 'script.js': source },
      }
    : {
        ...common,
        files: { 'main.py': source },
        python: {
          entrypoint: 'main.py',
          dependencyLock: {
            lockVersion: 1,
            target: 'browser',
            pythonVersion: '3.14.2',
            runtimeManifestSha256: 'a'.repeat(64),
            requirementsSha256: 'a'.repeat(64),
            packages: [],
          },
        },
      }
}
function descriptor(language: 'javascript' | 'python'): EngineDescriptor {
  return {
    engineId: language === 'python' ? 'python-pygame' : 'game-2d',
    language,
    engineVersion: '1.0.0',
    adapterVersion: '1.0.0',
    engineHash: 'b'.repeat(64),
    protocolVersion: 1,
  }
}
function source(language: 'javascript' | 'python', input: unknown = fixture) {
  const checked = validateRules(input)
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  const { actions, ...configuration } = checked.value
  const calls =
    language === 'javascript'
      ? [
          `mp.rules.configure(${JSON.stringify(configuration)});`,
          ...actions.map(
            ({ condition, ...action }) =>
              `mp.rules.action(${JSON.stringify({ ...action, when: condition })});`,
          ),
        ]
      : [
          `sz.rules.configure(${pythonLiteral(configuration)})`,
          ...actions.map(
            ({ condition, ...action }) =>
              `sz.rules.action(${Object.entries({ ...action, when: condition })
                .map(([k, v]) => `${k}=${pythonLiteral(v)}`)
                .join(', ')})`,
          ),
        ]
  return calls.join('\n')
}
function pythonLiteral(value: unknown): string {
  if (value === null) return 'None'
  if (value === true) return 'True'
  if (value === false) return 'False'
  if (Array.isArray(value)) return `[${value.map(pythonLiteral).join(',')}]`
  if (typeof value === 'object')
    return `{${Object.entries(value!)
      .map(([k, v]) => `${JSON.stringify(k)}:${pythonLiteral(v)}`)
      .join(',')}}`
  return JSON.stringify(value)
}
async function compile(language: 'javascript' | 'python', text = source(language)) {
  return compileMultiplayerProject(
    {
      project: project(language, text),
      descriptor: descriptor(language),
      kernelHash: 'c'.repeat(64),
      minimumPlayers: 2,
    },
    { pythonParser },
  )
}
test('regras reais de coleta produzem bytes idênticos em JS e Python sem executar fontes', async () => {
  const js = await compile('javascript'),
    py = await compile('python')
  if (!js.ok || !py.ok) throw new Error(JSON.stringify({ js, py }))
  expect(js.ok).toBe(true)
  expect(py.ok).toBe(true)
  expect(canonicalRulesBytes(js.rules)).toEqual(canonicalRulesBytes(py.rules))
  expect<unknown>(js.rules).toEqual(fixture)
  expect(js.manifest.rulesHash).toBe(py.manifest.rulesHash)
  expect(js.evidence.projectHash).not.toBe(py.evidence.projectHash)
  expect(js.sourceMap.every((m) => m.end > m.start)).toBe(true)
})
// Each case owns the default test budget. Do not aggregate many independent
// CPython processes under the same five-second test deadline.
test.each([
  [
    'callback executável',
    `${source('javascript')}\nmp.rules.action({ id:'evil', when: () => true, effects: [] });`,
  ],
  ['namespace substituído', `const mp = {rules:{configure(){}}};\n${source('javascript')}`],
  ['JSON executado', `${source('javascript')}\nmp.rules.action(JSON.parse('{}'));`],
  ['acesso por índice', `${source('javascript')}\nmp.rules['action']({});`],
  ['alias das regras', `const rules = mp.rules;\n${source('javascript')}\nrules.action({});`],
  [
    'alias da declaração',
    `const declare = mp.rules.action;\n${source('javascript')}\ndeclare({});`,
  ],
  ['globalThis', `${source('javascript')}\nglobalThis.mp.rules.action({});`],
  [
    'regra dentro de função',
    `${source('javascript')}\nfunction neverCalled() { mp.rules.action({id:'hidden', when:{kind:'literal',value:true}, effects:[],trigger:'tick',allowedRoles:[],phaseIds:[],arguments:[]}); }`,
  ],
] as const)('JavaScript recusa autoridade por %s', async (_name, text) => {
  expect((await compile('javascript', text)).ok).toBe(false)
})

test.each([
  ['lambda', `${source('python')}\nsz.rules.action(id='evil', when=lambda: True, effects=[])`],
  ['namespace substituído', `def sz():\n    pass\n${source('python')}`],
  ['alias das regras', `rules = sz.rules\n${source('python')}\nrules.action({})`],
] as const)('Python recusa autoridade por %s', async (_name, text) => {
  expect((await compile('python', text)).ok).toBe(false)
})

test.each([
  'import sz as x',
  'import sz.rules',
  'import sz.rules as regras',
  'from sz import rules',
  'from sz import rules as regras',
  'from sz.rules import action',
])('Python recusa importar ou dar apelido ao namespace: %s', async (header) => {
  const result = await compile('python', `${header}\n${source('python')}`)
  expect(result.ok, header).toBe(false)
  if (!result.ok)
    expect(JSON.stringify(result.diagnostics), header).toContain('sem importar nem dar outro nome')
})

test('Python conserva o módulo do aluno cujo nome só começa com sz', async () => {
  expect((await compile('python', `import szinho\n${source('python')}`)).ok).toBe(true)
})

test('alteração de apresentação invalida o recibo, preservando o hash das regras', async () => {
  const original = project('javascript', source('javascript'))
  const a = await compile('javascript')
  if (!a.ok) throw new Error(JSON.stringify(a))
  expect(
    await compilationMatchesProject(a, original, descriptor('javascript'), 'c'.repeat(64), 2),
  ).toBe(true)
  const edited = project('javascript', `${source('javascript')}\nconsole.log('nova apresentação')`)
  const b = await compile('javascript', `${source('javascript')}\nconsole.log('nova apresentação')`)
  if (!b.ok) throw new Error(JSON.stringify(b))
  expect(b.manifest.rulesHash).toBe(a.manifest.rulesHash)
  expect(b.evidence.projectHash).not.toBe(a.evidence.projectHash)
  expect(
    await compilationMatchesProject(a, edited, descriptor('javascript'), 'c'.repeat(64), 2),
  ).toBe(false)
  expect(
    await compilationMatchesProject(
      a,
      original,
      { ...descriptor('javascript'), adapterVersion: '1.0.1' },
      'c'.repeat(64),
      2,
    ),
  ).toBe(false)
  expect(
    await compilationMatchesProject(a, original, descriptor('javascript'), 'd'.repeat(64), 2),
  ).toBe(false)
  expect(
    await compilationMatchesProject(a, original, descriptor('javascript'), 'c'.repeat(64), 3),
  ).toBe(false)
})
test('o catálogo comum conserva os 31 IDs aprovados', () => {
  expect(Object.keys(MULTIPLAYER_OPERATIONS)).toHaveLength(31)
})

test('os 31 blocos têm lowering nas duas linguagens, separando regra e apresentação', async () => {
  const actor = { kind: 'player', source: 'actor', iteratorId: null }
  const literal = { kind: 'literal', value: 1 }
  const target = { kind: 'actor', definitionId: 'hero' }
  const builders: Record<string, unknown> = {
    my_player: {},
    player_count: {},
    is_connected: { player: actor },
    for_each_player: { iteratorId: 'p', body: [] },
    bind_player: { player: actor, target, ownerPolicy: 'reset' },
    spawn_shared: {
      definitionId: 'spark',
      owner: actor,
      position: [literal, literal, literal],
      fields: [],
      bindPlayer: false,
    },
    set_shared: { fieldId: 'counter', value: literal },
    shared_value: { fieldId: 'counter' },
    set_team: { teamId: 'family', player: actor },
    team_score: { teamId: 'family' },
    set_team_score: { teamId: 'family', value: literal },
    start_round: {},
    current_player: {},
    is_my_turn: {},
    pass_turn: { player: actor },
    end_round: {},
    use_player_controls: {
      target,
      axes: [literal, literal, literal],
      jump: { kind: 'literal', value: false },
    },
    confirm_point: { teamId: 'family', value: literal },
    declare_winner: { winner: actor },
  }
  const jsBuilders = Object.entries(builders).map(
    ([name, arg]) => `mp.rules.${name}(${JSON.stringify(arg)})`,
  )
  const pyBuilders = Object.entries(builders).map(
    ([name, arg]) => `sz.rules.${name}(${pythonLiteral(arg)})`,
  )
  const commonAction = {
    id: 'coverage',
    trigger: 'input',
    allowedRoles: ['player'],
    phaseIds: [],
    arguments: [],
    when: { kind: 'literal', value: true },
  }
  const js: string[] = []
  js.push(
    `mp.rules.define_action_rule(${JSON.stringify(commonAction).slice(0, -1)},"effects":[${jsBuilders.join(',')}]});`,
  )
  const py = [
    `sz.rules.define_action_rule(${Object.entries(commonAction)
      .map(([k, v]) => `${k}=${pythonLiteral(v)}`)
      .join(',')}, effects=[${pyBuilders.join(',')}])`,
  ]
  for (const name of ['define_shared', 'define_objective']) {
    js.push(`mp.rules.${name}({id:'declaration'});`)
    py.push(`sz.rules.${name}(id='declaration')`)
  }
  const local = Object.entries(MULTIPLAYER_OPERATIONS)
    .filter(([, kind]) => ['presentation-event', 'presentation', 'request'].includes(kind))
    .map(([name]) => name)
  for (const name of local) {
    js.push(`mp.${name}();`)
    py.push(`sz.${name}()`)
  }
  const jsText = js.join('\n'),
    pyText = py.join('\n')
  const j = lowerJavaScript(jsText, 'script.js')
  const p = lowerPython(await pythonParser.parse(pyText, 'main.py'), 'main.py', pyText.length)
  expect(j.calls.map((c) => c.value)).toEqual(p.calls.map((c) => c.value))
  const expected = Object.keys(MULTIPLAYER_OPERATIONS)
    .map((name) => `multiplayer_${name}`)
    .sort()
  expect<unknown>(
    j.sourceMap
      .filter((s) => s.blockId !== null)
      .map((s) => s.blockId)
      .sort(),
  ).toEqual(
    expected.filter(
      (id) =>
        ![
          'multiplayer_define_action_rule',
          'multiplayer_define_shared',
          'multiplayer_define_objective',
        ].includes(id),
    ),
  )
  expect(
    p.sourceMap
      .filter((s) => s.blockId !== null)
      .map((s) => s.blockId)
      .sort(),
  ).toEqual(j.sourceMap.map((s) => s.blockId).sort())
  expect(j.calls.map((c) => c.method)).toEqual([
    'define_action_rule',
    'define_shared',
    'define_objective',
  ])
})

test('fontes e manifesto capturados não aceitam recibo serializado nem getters', async () => {
  const result = await compile('javascript')
  expect(
    await compilationMatchesProject(
      structuredClone(result),
      project('javascript', source('javascript')),
      descriptor('javascript'),
      'c'.repeat(64),
      2,
    ),
  ).toBe(false)
  let evaluated = false
  const raw = project('javascript', source('javascript'))
  Object.defineProperty(raw, 'ir', {
    enumerable: true,
    get() {
      evaluated = true
      return null
    },
  })
  const invalid = await compileMultiplayerProject(
    {
      project: raw,
      descriptor: descriptor('javascript'),
      kernelHash: 'c'.repeat(64),
      minimumPlayers: 2,
    },
    { pythonParser },
  )
  expect(invalid.ok).toBe(false)
  expect(evaluated).toBe(false)
})

test('expansão de constantes tem orçamento e não constrói um grafo exponencial', async () => {
  const text = [
    'const a0 = [true];',
    ...Array.from({ length: 25 }, (_, i) => `const a${i + 1} = [a${i},a${i}];`),
    source('javascript'),
    'mp.rules.action(a25);',
  ].join('\n')
  expect((await compile('javascript', text)).ok).toBe(false)
})

test('cooperação, cartas privadas e fases híbridas conservam o mesmo IR entre linguagens', async () => {
  for (const rules of [fixture, cards, hybrid, voxel]) {
    const results = []
    for (const language of ['javascript', 'python'] as const) {
      const engine: EngineDescriptor = {
        ...descriptor(language),
        engineId:
          rules.dimension === '3d'
            ? language === 'javascript'
              ? 'game-3d'
              : 'python-raylib-3d'
            : descriptor(language).engineId,
      }
      const raw = project(language, source(language, rules))
      raw.installedExtensions[0]!.id = engine.engineId
      const result = await compileMultiplayerProject(
        { project: raw, descriptor: engine, kernelHash: 'c'.repeat(64), minimumPlayers: 2 },
        { pythonParser },
      )
      if (!result.ok) throw new Error(JSON.stringify(result))
      results.push(result)
      expect<unknown>(result.rules).toEqual(rules)
    }
    expect(canonicalRulesBytes(results[0]!.rules)).toEqual(canonicalRulesBytes(results[1]!.rules))
  }
})

test('a entrada Pro e os dez descritores usam o compilador comum sem confiar no cache visual', async () => {
  for (const [id, language] of Object.entries(MULTIPLAYER_ENGINE_LANGUAGES)) {
    const is3d = ['game-3d', 'game-3d-advanced', 'world-3d', 'python-raylib-3d'].includes(id)
    const engine = { ...descriptor(language), engineId: id } as EngineDescriptor
    const text = source(language, is3d ? hybrid : fixture)
    const base = project(language, text)
    base.installedExtensions[0]!.id = id
    const proEngine = PRO_MULTIPLAYER_ENGINE_IDS.find((engineId) => engineId === id)
    const raw =
      language === 'python' && 'python' in base
        ? (() => {
            const { files: _files, ...rest } = base
            return {
              ...rest,
              kind: 'pro',
              mode: 'code',
              tree: { 'main.py': { kind: 'file', content: text } },
              proMeta: { templateId: 'python-blank' },
            }
          })()
        : {
            ...base,
            kind: 'pro',
            mode: 'code',
            // MP-44: o motor do Pro JavaScript são as cópias conferidas na árvore.
            tree: {
              'src/main.ts': { kind: 'file', content: text },
              ...(proEngine ? await currentProMultiplayerCopies(proEngine) : {}),
            },
            proMeta: { templateId: 'vite', devScript: 'dev' },
          }
    const pro =
      language === 'javascript' && 'tree' in raw
        ? resolveProMultiplayerDescriptor(raw.tree, raw)
        : null
    if (pro && !pro.ok) throw new Error(`${id}: ${JSON.stringify(pro.diagnostics)}`)
    const result = await compileMultiplayerProject(
      {
        project: raw,
        descriptor: pro?.ok ? pro.value : engine,
        kernelHash: 'c'.repeat(64),
        minimumPlayers: 2,
      },
      {
        pythonParser,
        ...(id === 'world-3d' ? { captureWorld3dCollisionMap: async () => flatWorld3dMap() } : {}),
      },
    )
    if (!result.ok) throw new Error(`${id}: ${JSON.stringify(result)}`)
    expect(result.manifest.engine.engineId).toBe(id as EngineDescriptor['engineId'])
    const authored =
      id === 'world-3d'
        ? {
            ...result.rules,
            entities: result.rules.entities.filter((entity) => !isWorld3dMapDefinition(entity.id)),
            assets: result.rules.assets.filter((asset) => !isWorld3dMapDefinition(asset.id)),
            initialState: {
              ...result.rules.initialState,
              entities: result.rules.initialState.entities.filter(
                (entity) => !isWorld3dMapDefinition(entity.definitionId),
              ),
            },
          }
        : result.rules
    if (id === 'world-3d') expect(result.world3dMap).toBeDefined()
    expect<unknown>(authored).toEqual(is3d ? hybrid : fixture)
    // The SDK checks author declarations before engine-owned map augmentation. It must not
    // infer author data by stripping names from the final authoritative artifact.
    expect<unknown>(result.declarationRules).toEqual(is3d ? hybrid : fixture)
  }
})

test('alterar as declarações preparadas do SDK invalida a compilação retida', async () => {
  const original = project('javascript', source('javascript'))
  const result = await compile('javascript')
  if (!result.ok) throw new Error(JSON.stringify(result))
  expect(
    await compilationMatchesProject(result, original, descriptor('javascript'), 'c'.repeat(64), 2),
  ).toBe(true)
  Reflect.set(result, 'declarationRules', { ...result.rules, compilerVersion: 'alterado' })
  expect(
    await compilationMatchesProject(result, original, descriptor('javascript'), 'c'.repeat(64), 2),
  ).toBe(false)
})

test('a entrada de servidor carrega num processo sem DOM', async () => {
  const run = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      '-e',
      'const m=await import("@sistemazero/studio/multiplayer-compiler");console.log(JSON.stringify({compile:typeof m.compileMultiplayerProject,dom:typeof globalThis.document}))',
    ],
    { stdout: 'pipe', stderr: 'pipe' },
  )
  expect(await run.exited).toBe(0)
  expect(JSON.parse(await new Response(run.stdout).text())).toEqual({
    compile: 'function',
    dom: 'undefined',
  })
})

test('versão desconhecida, dimensão incompatível e efeito local não publicam como autoridade', async () => {
  const raw = project('javascript', source('javascript'))
  raw.installedExtensions[1]!.version = '99.0.0'
  expect(
    (
      await compileMultiplayerProject(
        {
          project: raw,
          descriptor: descriptor('javascript'),
          kernelHash: 'c'.repeat(64),
          minimumPlayers: 2,
        },
        { pythonParser },
      )
    ).ok,
  ).toBe(false)
  expect((await compile('javascript', source('javascript', hybrid))).ok).toBe(false)
  expect(
    (
      await compile(
        'javascript',
        `${source('javascript')}\nmp.setShared({fieldId:'score',value:100});`,
      )
    ).ok,
  ).toBe(false)
})

test('constantes de regras são imutáveis e a animação local continua disponível', async () => {
  const js = await compile(
    'javascript',
    `const visual = { x:0 }; visual.x += 1;\n${source('javascript')}`,
  )
  const py = await compile('python', `visual = 0\nvisual = 1\nvisual += 1\n${source('python')}`)
  expect(js.ok).toBe(true)
  expect(py.ok).toBe(true)
  for (const text of [
    `const condition = {kind:'literal',value:true}; condition.value=false;\n${source('javascript')}\nmp.rules.action({id:'x',trigger:'tick',allowedRoles:[],phaseIds:[],arguments:[],when:condition,effects:[]});`,
    `const condition = {kind:'literal',value:true}; const alias = condition; alias.value=false;\n${source('javascript')}\nmp.rules.action({id:'x',trigger:'tick',allowedRoles:[],phaseIds:[],arguments:[],when:condition,effects:[]});`,
  ])
    expect((await compile('javascript', text)).ok).toBe(false)
  expect(
    (
      await compile(
        'python',
        `condition={'kind':'literal','value':True}\ncondition['value']=False\n${source('python')}\nsz.rules.action(id='x', trigger='tick',allowedRoles=[],phaseIds=[],arguments=[],when=condition,effects=[])`,
      )
    ).ok,
  ).toBe(false)
})

test('builders tipados podem compor constantes estáticas nas duas linguagens', async () => {
  const js = await compile(
    'javascript',
    `const condition = mp.rules.is_connected({player:mp.rules.my_player()});\n${source('javascript')}\nmp.rules.action({id:'check-connection',trigger:'input',allowedRoles:['player'],phaseIds:[],arguments:[],when:condition,effects:[]});`,
  )
  const py = await compile(
    'python',
    `condition = sz.rules.is_connected(player=sz.rules.my_player())\n${source('python')}\nsz.rules.action(id='check-connection',trigger='input',allowedRoles=['player'],phaseIds=[],arguments=[],when=condition,effects=[])`,
  )
  if (!js.ok || !py.ok) throw new Error(JSON.stringify({ js: js.ok, py: py.ok }))
  expect(canonicalRulesBytes(js.rules)).toEqual(canonicalRulesBytes(py.rules))
})

test('definir o placar duas vezes mantém o valor no kernel real', async () => {
  const action = `mp.rules.action({id:'set-score',trigger:'started',allowedRoles:[],phaseIds:[],arguments:[],when:{kind:'literal',value:true},effects:[mp.rules.set_team_score({teamId:'family',value:{kind:'literal',value:10}}),mp.rules.set_team_score({teamId:'family',value:{kind:'literal',value:10}})]});`
  const compiled = await compile('javascript', `${source('javascript')}\n${action}`)
  if (!compiled.ok) throw new Error(JSON.stringify(compiled))
  const config = await load2dFixture()
  const simulation = await createSimulation({ ...config, rules: compiled.rules })
  try {
    simulation.step([], [])
    expect(simulation.state.teams.find((t) => t.teamId === 'family')?.score).toBe(10)
  } finally {
    simulation.dispose()
  }
})

test('código local é analisado como dados e mudanças na geometria alteram as regras', async () => {
  expect(
    (await compile('javascript', `throw new Error('não executar');\n${source('javascript')}`)).ok,
  ).toBe(true)
  expect(
    (await compile('python', `raise RuntimeError('não executar')\n${source('python')}`)).ok,
  ).toBe(true)
  const original = await compile('javascript')
  const checked = validateRules(fixture)
  if (!checked.ok || !original.ok) throw new Error('fixture inválida')
  const changed = {
    ...checked.value,
    assets: checked.value.assets.map((a) =>
      a.kind === 'sphere' ? { ...a, radius: a.radius + 0.1 } : a,
    ),
  }
  const other = await compile('javascript', source('javascript', changed))
  if (!other.ok) throw new Error(JSON.stringify(other))
  expect(other.manifest.rulesHash).not.toBe(original.manifest.rulesHash)
})

test('o vínculo preserva caches visuais profundos sem recursão nem perda de conteúdo', async () => {
  const sample = {
    z: [1, { b: false, a: '🧩' }],
    a: { value: -0, omitted: undefined },
    indexes: { '10': 1, '2': 2, '01': 3, '0': 4 },
  }
  expect(compilerProjectHash(sample)).toBe(
    createHash('sha256').update(canonicalJson(sample)).digest('hex'),
  )
  let cache: unknown = null
  for (let i = 0; i < 4000; i++) cache = { next: cache }
  const raw = { ...project('javascript', source('javascript')), blocksState: cache }
  const result = await compileMultiplayerProject(
    {
      project: raw,
      descriptor: descriptor('javascript'),
      kernelHash: 'c'.repeat(64),
      minimumPlayers: 2,
    },
    { pythonParser },
  )
  if (!result.ok) throw new Error(JSON.stringify(result))
  expect(
    await compilationMatchesProject(result, raw, descriptor('javascript'), 'c'.repeat(64), 2),
  ).toBe(true)
  expect(
    await compilationMatchesProject(
      result,
      { ...raw, blocksState: { next: cache } },
      descriptor('javascript'),
      'c'.repeat(64),
      2,
    ),
  ).toBe(false)
})

test('diagnósticos e mapas preservam os offsets UTF-16 e o cancelamento da análise', async () => {
  for (const language of ['javascript', 'python'] as const) {
    const prefix = language === 'javascript' ? `const legenda='🧩';\n` : `legenda='🧩'\n`
    const text = prefix + source(language)
    const valid = await compile(language, text)
    if (!valid.ok) throw new Error(JSON.stringify(valid))
    expect(valid.sourceMap.find((m) => m.rulePath === '$')?.start).toBe(prefix.length)
    const invalid = await compile(
      language,
      text + (language === 'javascript' ? '\nconst broken = ;' : '\nif :'),
    )
    if (invalid.ok) throw new Error('sintaxe inválida aceita')
    expect(invalid.diagnostics[0]?.location?.start).toBeGreaterThanOrEqual(text.length)
  }
  const controller = new AbortController()
  controller.abort()
  await expect(pythonParser.parse('pass', 'main.py', controller.signal)).rejects.toThrow()
})

test('um construtor inválido aninhado conserva a localização UTF-16 da chamada nas duas linguagens', async () => {
  for (const language of ['javascript', 'python'] as const) {
    const invalidBuilder =
      language === 'javascript'
        ? 'mp.rules.my_player({extra:true})'
        : 'sz.rules.my_player(extra=True)'
    const action =
      language === 'javascript'
        ? `mp.rules.action({id:'invalid-nested',trigger:'tick',allowedRoles:[],phaseIds:[],arguments:[],when:mp.rules.is_connected({player:${invalidBuilder}}),effects:[]});`
        : `sz.rules.action(id='invalid-nested',trigger='tick',allowedRoles=[],phaseIds=[],arguments=[],when=sz.rules.is_connected(player=${invalidBuilder}),effects=[])`
    const prefix = language === 'javascript' ? "const legenda='🧩';\n" : "legenda='🧩'\n"
    const text = `${prefix}${source(language)}\n${action}`
    const result = await compile(language, text)
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('Construtor inválido aceito')
    expect(result.diagnostics[0]?.message).toBe(
      'Use parâmetros estruturados nos blocos Multiplayer.',
    )
    expect(result.diagnostics[0]?.location).toEqual({
      path: language === 'javascript' ? 'script.js' : 'main.py',
      start: text.indexOf(invalidBuilder),
      end: text.indexOf(invalidBuilder) + invalidBuilder.length,
    })
  }
})

test('uma edição durante a análise Python não mistura fontes ou descritores de revisões diferentes', async () => {
  const raw = project('python', source('python'))
  const original = structuredClone(raw),
    engine = descriptor('python'),
    originalEngine = { ...engine }
  let captured = false
  const result = await compileMultiplayerProject(
    { project: raw, descriptor: engine, kernelHash: 'c'.repeat(64), minimumPlayers: 2 },
    {
      pythonParser: {
        async parse(text, path, signal) {
          if (!captured) {
            captured = true
            raw.files['main.py'] = 'pass'
            engine.engineHash = 'd'.repeat(64)
          }
          return pythonParser.parse(text, path, signal)
        },
      },
    },
  )
  if (!result.ok) throw new Error(JSON.stringify(result))
  expect(await compilationMatchesProject(result, original, originalEngine, 'c'.repeat(64), 2)).toBe(
    true,
  )
  expect(await compilationMatchesProject(result, raw, engine, 'c'.repeat(64), 2)).toBe(false)
})

test('propriedades locais chamadas mp não são confundidas com substituição do namespace', async () => {
  const local = `const labels = {mp:'🧩'}; const methods = {mp(){return labels.mp}}; class Visual {mp=1; #mp=2; render(){return this.mp + this.#mp}}; methods.mp();`
  expect((await compile('javascript', `${local}\n${source('javascript')}`)).ok).toBe(true)
})
