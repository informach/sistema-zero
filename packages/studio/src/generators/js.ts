import {
  lifecycleContractForTarget,
  type ProjectLifecycleTarget,
  type RuntimeLifecycleContract,
} from '#extensions'
import type { BehaviorIR, JSExpr, JSStatement } from '#ir'
import { BEHAVIOR_SECTION_MARKERS, screenTextToExpr, valueToExpr } from '#ir'
import { CANVAS_IMAGE_PRELOAD_MARKERS } from '../canvasImagePreloadCodec'
import {
  isProgrammingStatementIR,
  programmingStatementIRToCode,
} from '../codecs/programming/irToCode'
import { canvasStatementToCode, isCanvasStatement } from '../codecs/web/canvasStatementToCode'
import { programmingChildBodyEntries } from '../ir/programmingExecution'
import { cenaChildStatements, cenaStatementToCode } from '../official-extensions/cena-viva/codec'
import { isCenaStatement } from '../official-extensions/cena-viva/ir'
import {
  collectGameTwoDActionIdentifiers,
  gameTwoDActionToCode,
} from '../official-extensions/game-2d/actionCodec'
import { classicGameTwoDStatementToCode } from '../official-extensions/game-2d/classicCodec'
import {
  collectTextSpriteIdentifiers,
  textSpriteStatementToCode,
} from '../official-extensions/game-2d/textCodec'
import {
  collectGameKitDrawingIdentifiers,
  gameKitDrawingStatementToCode,
} from '../official-extensions/game-2d-advanced/drawingCodec'
import {
  collectGameKit3DGameplayExpressionIdentifiers,
  collectGameKit3DGameplayIdentifiers,
  gameKit3DGameplayStatementToCode,
} from '../official-extensions/game-3d-advanced/gameplayCodec'
import {
  collectGameKit3DModelIdentifiers,
  gameKit3DModelStatementToCode,
} from '../official-extensions/game-3d-advanced/modelCodec'
import {
  collectSceneGameKit3DIdentifiers,
  sceneGameKit3DStatementToCode,
} from '../official-extensions/game-3d-advanced/sceneCodec'
import {
  collectGameRulesExpressionIdentifiers,
  collectGameRulesIdentifiers,
  gameRulesStatementToCode,
} from '../official-extensions/game3dRules/codec'
import { isGameRulesStatement } from '../official-extensions/game3dRules/ir'
import {
  collectMultiplayerExpressionIdentifiers,
  collectMultiplayerIdentifiers,
  isHoistedMultiplayerStatement,
  multiplayerStatementToCode,
} from '../official-extensions/multiplayer/classicCodec'
import { isMultiplayerStatement } from '../official-extensions/multiplayer/classicIR'
import { sceneToCode } from '../official-extensions/scene-2d/codec'
import { isSceneExpression, isSceneStatement } from '../official-extensions/scene-2d/ir'
import { trainingStatementToCode } from '../official-extensions/training-game/codec'
import { isTrainingExpression, isTrainingStatement } from '../official-extensions/training-game/ir'
import {
  collectWorld3DNewIdentifiers,
  world3DNewStatementToCode,
} from '../official-extensions/world-3d/worldCodec'
import { canvas3DAddonImport } from '../three/canvas3dAddons'
import { CANVAS3D_SEMANTIC_STATEMENT_TYPES } from '../three/canvas3dContract'
import { wrapCanvas3DMacro, wrapCanvas3DRuntime } from '../three/canvas3dMacroCodec'
import { physicsLiteRuntimeSource } from '../three/physicsLiteRuntime'
import {
  _setExprStatementCompiler,
  compileExpr,
  createIdentifierScope,
  type ExprMapContext,
  GeneratorError,
  type IdentifierResolver,
  type IdentifierScope,
  normalizeIdentifier,
} from './expr'
import { countLines, SourceMapBuilder } from './sourceMap'

type RoutedExtensionStatement = Extract<
  JSStatement,
  { type: `g2d:${string}` | `g3d:${string}` | `gk:${string}` | `g3k:${string}` | `w3d:${string}` }
>

function isRoutedExtensionStatement(stmt: JSStatement): stmt is RoutedExtensionStatement {
  return /^(?:g2d|g3d|gk|g3k|w3d):/.test(stmt.type)
}

// Injeta o compilador de statements no `expr.ts` (camada de baixo) — o `newPromise`
// é um VALOR com corpo de statements e o expr.ts, sozinho, não compila statements.
// `compileStatements` é function declaration (hoisted), então isto roda no load.
_setExprStatementCompiler((stmts, indent, identifiers: IdentifierResolver) =>
  // Na geração real, `identifiers` é SEMPRE um IdentifierScope (compileStatements
  // repassa o seu ao compileExpr, que o repassa aqui) — cast seguro.
  compileStatements(stmts as JSStatement[], indent, identifiers as IdentifierScope),
)

/**
 * Profundidade máxima de aninhamento que os geradores aceitam antes de abortar
 * de forma controlada. Os PARSERS já degradam quando o aninhamento estoura a
 * pilha (RangeError), mas os GERADORES não tinham guarda — uma IR
 * patologicamente aninhada (ex.: `if` dentro de `if` dentro de `if`… milhares de
 * níveis, ou elementos/`@media` igualmente fundos) estourava a pilha do motor
 * de JS no meio da compilação, e dois chamadores na thread principal
 * (`regenerateFromBlocks` na BlocklyPanel, ExtensionsPanel) não envolvem a
 * geração em try/catch → tela branca. Com um teto bem ABAIXO do limite do motor
 * (~10–15k frames), lançamos um erro TIPADO e CAPTURÁVEL antes do crash, então
 * o chamador pode tratá-lo (ou ao menos não derrubar a aba). 200 é folgado para
 * qualquer projeto real e ainda longe do limite de pilha.
 */
export const MAX_GENERATOR_DEPTH = 200

/**
 * Erro lançado quando a IR excede {@link MAX_GENERATOR_DEPTH} níveis de
 * aninhamento. Tipado para que os chamadores possam distingui-lo de um bug do
 * gerador (`error instanceof GeneratorDepthError`) e degradar com elegância.
 */
export class GeneratorDepthError extends Error {
  constructor(message = 'IR aninhada além do limite suportado pelo gerador') {
    super(message)
    this.name = 'GeneratorDepthError'
  }
}

/** Lança {@link GeneratorDepthError} quando `depth` ultrapassa o teto. */
export function assertGeneratorDepth(depth: number): void {
  if (depth > MAX_GENERATOR_DEPTH) throw new GeneratorDepthError()
}

/** Sub-listas de statements (corpos) de um statement — `[]` para folhas. */
function jsChildBodies(stmt: JSStatement): JSStatement[][] {
  return programmingChildBodyEntries(stmt).map((entry) => entry.body)
}

/**
 * Imports de `three/addons/…` que cada MACRO de efeito precisa. Injetados no topo
 * (deduped por módulo) quando a IR contém aquele nó — a criança arrasta 1 bloco e
 * os imports vêm sozinhos. Caminhos espelham `FieldAddonPicker.ADDON_MODULES` (cópia
 * local para o gerador NÃO depender do blockly).
 */
const MACRO_ADDON_IMPORTS: Partial<
  Record<JSStatement['type'], ReadonlyArray<{ name: string; module: string }>>
> = {
  bloomSetup: [
    canvas3DAddonImport('EffectComposer'),
    canvas3DAddonImport('RenderPass'),
    canvas3DAddonImport('UnrealBloomPass'),
    canvas3DAddonImport('OutputPass'),
  ],
  waterSetup: [canvas3DAddonImport('Water')],
  environmentLoad: [canvas3DAddonImport('RGBELoader')],
}

/** Nós cuja expansão deve voltar ao mesmo bloco semântico após editar a Ponte. */
const CANVAS3D_SEMANTIC_STATEMENTS: ReadonlySet<JSStatement['type']> = new Set(
  CANVAS3D_SEMANTIC_STATEMENT_TYPES,
)

/**
 * Shaders GLSL do macro Grama (`grassSetup`) — o vento vive AQUI, escondido da
 * criança (decisão de design: efeito pronto, GLSL invisível). O vertex balança cada
 * folha pelo topo (uv.y) com fase por instância; o fragment escurece a base.
 */
const GRASS_VERTEX_SHADER = [
  'uniform float time;',
  'varying float vHeight;',
  'void main() {',
  '  vHeight = uv.y;',
  '  vec3 transformed = position;',
  '  float phase = instanceMatrix[3][0] + instanceMatrix[3][2];',
  '  transformed.x += sin(time * 2.0 + phase) * 0.25 * uv.y;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(transformed, 1.0);',
  '}',
].join('\n')
const GRASS_FRAGMENT_SHADER = [
  'uniform vec3 grassColor;',
  'varying float vHeight;',
  'void main() {',
  '  gl_FragColor = vec4(mix(grassColor * 0.4, grassColor, vHeight), 1.0);',
  '}',
].join('\n')

/**
 * Todos os tipos de statement da árvore (corpos aninhados inclusos), numa varredura só.
 *
 * Antes cada pergunta ("tem `bloomSetup`?", "tem `physicsLiteSetup`?") andava a árvore inteira
 * de novo, e a geração fazia dezenas delas por edição: no perfil de 17/11/2026 isso era 79% do
 * tempo de gerar um projeto de 5 mil blocos. Com pilha explícita: árvore funda não estoura.
 */
function statementTypesIn(statements: JSStatement[]): ReadonlySet<JSStatement['type']> {
  const types = new Set<JSStatement['type']>()
  const pending: JSStatement[][] = [statements]
  while (pending.length > 0) {
    const list = pending.pop()
    if (!list) continue
    for (const statement of list) {
      types.add(statement.type)
      for (const body of jsChildBodies(statement)) pending.push(body)
    }
  }
  return types
}

/** Fontes de imagem usadas por blocos Canvas, em ordem e sem duplicatas. */
function collectCanvasImageSources(statements: JSStatement[]): string[] {
  const sources = new Set<string>()
  // Pilha em ordem inversa para visitar o programa da esquerda para a direita.
  // A ordem não muda o Promise.all, mas mantém o código gerado previsível.
  const pending = [...statements].reverse()
  while (pending.length > 0) {
    const statement = pending.pop()
    if (!statement) continue
    if (statement.type === 'canvasDrawImage') sources.add(statement.src)
    const children = jsChildBodies(statement).flat()
    for (let index = children.length - 1; index >= 0; index -= 1) {
      const child = children[index]
      if (child) pending.push(child)
    }
  }
  return [...sources]
}

function canvasImagePreloadOpen(
  sources: string[],
  identifiers: ReturnType<IdentifierScope['prepareCanvasImageIdentifiers']>,
): string {
  const names = JSON.stringify(sources)
  return [
    CANVAS_IMAGE_PRELOAD_MARKERS.start,
    `const ${identifiers.images} = new Map();`,
    `const ${identifiers.ready} = Promise.all(${names}.map((nomeDaImagem) => new Promise((pronta) => {`,
    '  const imagem = new Image();',
    "  imagem.addEventListener('load', () => {",
    `    ${identifiers.images}.set(nomeDaImagem, imagem);`,
    '    pronta();',
    '  }, { once: true });',
    "  imagem.addEventListener('error', () => {",
    "    console.warn('Não foi possível carregar a imagem:', nomeDaImagem);",
    '    pronta();',
    '  }, { once: true });',
    '  imagem.src = window.__SZGAME_ASSETS?.[nomeDaImagem] ?? nomeDaImagem;',
    '})));',
    `${identifiers.ready}.then(() => {`,
    CANVAS_IMAGE_PRELOAD_MARKERS.body,
  ].join('\n')
}

function canvasImagePreloadClose(): string {
  return `${CANVAS_IMAGE_PRELOAD_MARKERS.end}\n});`
}

/**
 * Guarda de profundidade ITERATIVA (pilha explícita, sem recursão). Roda ANTES
 * de `hoistAnimationLoops`/`createPreparedIdentifierScope`/compilação — todas
 * recursões sem guarda própria que estourariam a pilha numa IR patológica antes
 * de chegar ao `compileStatementCode`. Como é iterativa, ela mesma não estoura.
 */
function assertJSDepth(statements: JSStatement[]): void {
  const stack: Array<{ list: JSStatement[]; depth: number }> = [{ list: statements, depth: 0 }]
  while (stack.length > 0) {
    const { list, depth } = stack.pop() as { list: JSStatement[]; depth: number }
    assertGeneratorDepth(depth)
    for (const stmt of list) {
      for (const body of jsChildBodies(stmt)) {
        stack.push({ list: body, depth: depth + 1 })
      }
    }
  }
}

export type GenerateJSOptions = {
  /** Header injected at top (e.g., comment header). */
  header?: string
  /** Adaptador interno que cria o escopo de uma execução e liga o boot automático. */
  lifecycle?: ProjectLifecycleTarget | RuntimeLifecycleContract
} & ({ statements: JSStatement[]; behavior?: never } | { statements?: never; behavior: BehaviorIR })

export interface GenerateJSWithMapResult {
  code: string
  map: SourceMapBuilder
}

interface CompileMapContext {
  map: SourceMapBuilder
  startLine: number
}

function treeUsesThreeNamespace(value: unknown): boolean {
  const pending: unknown[] = [value]
  while (pending.length > 0) {
    const current = pending.pop()
    if (Array.isArray(current)) {
      pending.push(...current)
      continue
    }
    if (!current || typeof current !== 'object') continue
    const record = current as Record<string, unknown>
    if (record.namespace === 'THREE') return true
    pending.push(...Object.values(record))
  }
  return false
}

/** Imports que os facilitadores Canvas 3D exigem, deduplicados contra os explícitos. */
function injectedCanvas3DImports(
  statements: JSStatement[],
  types: ReadonlySet<JSStatement['type']> = statementTypesIn(statements),
): JSStatement[] {
  const existingNamedModules = new Set(
    statements.filter((statement) => statement.type === 'importNamed').map((s) => s.module),
  )
  const injected: JSStatement[] = []
  const needsCore =
    treeUsesThreeNamespace(statements) ||
    CANVAS3D_SEMANTIC_STATEMENT_TYPES.some((type) => types.has(type as JSStatement['type']))
  const hasCore = statements.some(
    (statement) =>
      statement.type === 'importStar' && statement.module === 'three' && statement.name === 'THREE',
  )
  if (needsCore && !hasCore) {
    injected.push({ type: 'importStar', name: 'THREE', module: 'three' })
  }

  const seenModules = new Set<string>()
  for (const [macroType, needed] of Object.entries(MACRO_ADDON_IMPORTS)) {
    if (!needed || !types.has(macroType as JSStatement['type'])) continue
    for (const entry of needed) {
      if (existingNamedModules.has(entry.module) || seenModules.has(entry.module)) continue
      seenModules.add(entry.module)
      injected.push({ type: 'importNamed', names: [entry.name], module: entry.module })
    }
  }
  return injected
}

const isImportStatement = (statement: JSStatement): boolean =>
  statement.type === 'importStar' ||
  statement.type === 'importNamed' ||
  isHoistedMultiplayerStatement(statement)

/** The compiler and private objective bindings use exactly the same allocation input. */
function prepareLegacyStatements(source: JSStatement[]): JSStatement[] {
  assertJSDepth(source)
  // O loop de animação ("A cada frame fazer") sempre vai para o nível global,
  // fora de qualquer bloco: `function frame(){…} frame();`. A chamada precisa do
  // mesmo escopo da função, então ambos sobem juntos.
  const hoistedLoops = hoistAnimationLoops(source)
  // `import * as X` / `import { X }` precisam estar no TOPO do módulo (regra do
  // JS). Os blocos de import são top-level (na área Ao iniciar); movê-los à
  // frente garante o código válido mesmo se a criança os arrastar para baixo.
  const isImport = isImportStatement
  const injectedImports = injectedCanvas3DImports(hoistedLoops)
  const imports = [...hoistedLoops.filter(isImport), ...injectedImports]
  const statements = imports.length
    ? [...imports, ...hoistedLoops.filter((s) => !isImport(s))]
    : hoistedLoops
  return statements
}

function prepareBehaviorStatements(behavior: BehaviorIR) {
  const molds = behavior.molds ?? []
  const ordered = [...molds, ...behavior.start, ...behavior.events, ...behavior.loops]
  assertJSDepth(ordered)
  const injectedImports = injectedCanvas3DImports(ordered)
  const imports = [...ordered.filter(isImportStatement), ...injectedImports]
  return {
    molds,
    ordered,
    imports,
    identifierStatements: [
      ...imports,
      ...ordered.filter((statement) => !isImportStatement(statement)),
    ],
  }
}

/** No code is evaluated or generated. Unknown labels remain unknown, not new allocations. */
export function generatedJavaScriptIdentifierLookup(
  input: { behavior: BehaviorIR } | { statements: JSStatement[] },
): (name: string) => string | undefined {
  const statements =
    'behavior' in input
      ? prepareBehaviorStatements(input.behavior).identifierStatements
      : prepareLegacyStatements(input.statements)
  const identifiers = createPreparedIdentifierScope(statements)
  return (name) => identifiers.lookup(name)
}

export function generateJS(opts: GenerateJSOptions): string {
  return generateJSWithMap(opts).code
}

/**
 * Versão que emite código + popula um SourceMapBuilder com a faixa de linhas
 * de cada statement top-level que tem `__id`. Mapeamento de statements
 * aninhados é um refinamento futuro — por ora basta o top-level (selecionar
 * "Quando clicar..." → linha do `addEventListener`).
 */
export function generateJSWithMap(opts: GenerateJSOptions): GenerateJSWithMapResult {
  if (opts.behavior) return generateBehaviorJSWithMap(opts.behavior, opts.header, opts.lifecycle)
  const map = new SourceMapBuilder()
  // Aborta cedo (erro tipado e capturável) numa IR aninhada demais — antes que
  // as recursões abaixo (hoist/escopo/compilação) estourem a pilha do motor.
  const statements = prepareLegacyStatements(opts.statements)
  const identifiers = createPreparedIdentifierScope(statements)
  const canvasImageSources = collectCanvasImageSources(statements)
  const canvasImages =
    canvasImageSources.length > 0 ? identifiers.prepareCanvasImageIdentifiers() : undefined
  const headerText = opts.header ? `${opts.header.trim()}\n\n` : ''
  // Statements começam após o header (1-indexed).
  let currentLine = headerText ? countLines(headerText) + 1 : 1
  const pieces: string[] = []
  const needsPhysicsLite = statementTypesIn(statements).has('physicsLiteSetup')
  let physicsLiteInserted = false
  let canvasImagesOpened = false
  for (const stmt of statements) {
    if (needsPhysicsLite && !physicsLiteInserted && !isImportStatement(stmt)) {
      const runtime = wrapCanvas3DRuntime(physicsLiteRuntimeSource)
      pieces.push(runtime)
      currentLine += countLines(runtime)
      physicsLiteInserted = true
    }
    if (canvasImages && !canvasImagesOpened && !isImportStatement(stmt)) {
      const open = canvasImagePreloadOpen(canvasImageSources, canvasImages)
      pieces.push(open)
      currentLine += countLines(open)
      canvasImagesOpened = true
    }
    const piece = compileStatement(stmt, canvasImagesOpened ? 1 : 0, identifiers, {
      map,
      startLine: currentLine,
    })
    const lines = countLines(piece)
    pieces.push(piece)
    // Pieces são unidos por '\n' (separador, não linha adicional). Próximo
    // piece começa exatamente em currentLine + lines.
    currentLine += lines
  }
  if (needsPhysicsLite && !physicsLiteInserted) {
    pieces.push(wrapCanvas3DRuntime(physicsLiteRuntimeSource))
  }
  if (canvasImagesOpened) pieces.push(canvasImagePreloadClose())
  const body = pieces.join('\n')
  const code = headerText + (body ? `${body}\n` : '')
  return { code, map }
}

function generateBehaviorJSWithMap(
  behavior: BehaviorIR,
  header: string | undefined,
  lifecycle: ProjectLifecycleTarget | RuntimeLifecycleContract | undefined,
): GenerateJSWithMapResult {
  const map = new SourceMapBuilder()
  const { molds, ordered, imports, identifierStatements } = prepareBehaviorStatements(behavior)
  const isImport = isImportStatement
  // 🧩 Meus moldes vem PRIMEIRO e, como as demais, DENTRO do envelope de
  // partida: fora dele os moldes registrados no runtime morreriam no restart e
  // nada aqui enxergaria as variáveis criadas no Ao iniciar. Como o corpo de um
  // molde só roda quando alguém usa a receita, gerar antes não cria dependência
  // sobre o que ainda não existe.
  const moldStatements = molds.filter((statement) => !isImport(statement))
  const sections: Array<{ marker: string; statements: JSStatement[] }> = [
    // ⚠️ A seção só aparece quando TEM molde. As outras três emitem o marcador
    // mesmo vazias (comportamento histórico), mas repetir isso aqui somaria uma
    // linha ao código de todo projeto que já existe — inclusive os que nunca
    // vão usar a área. Sem molde, a saída fica byte-idêntica à de antes.
    ...(moldStatements.length > 0
      ? [{ marker: BEHAVIOR_SECTION_MARKERS.molds, statements: moldStatements }]
      : []),
    {
      marker: BEHAVIOR_SECTION_MARKERS.start,
      statements: behavior.start.filter((statement) => !isImport(statement)),
    },
    { marker: BEHAVIOR_SECTION_MARKERS.events, statements: behavior.events },
    { marker: BEHAVIOR_SECTION_MARKERS.loops, statements: behavior.loops },
  ]
  const identifiers = createPreparedIdentifierScope(identifierStatements)
  const canvasImageSources = collectCanvasImageSources(ordered)
  const canvasImages =
    canvasImageSources.length > 0 ? identifiers.prepareCanvasImageIdentifiers() : undefined
  const headerText = header ? `${header.trim()}\n\n` : ''
  let currentLine = headerText ? countLines(headerText) + 1 : 1
  const pieces: string[] = []

  for (const statement of imports) {
    const piece = compileStatement(statement, 0, identifiers, { map, startLine: currentLine })
    pieces.push(piece)
    currentLine += countLines(piece)
  }

  const needsPhysicsLite = statementTypesIn(ordered).has('physicsLiteSetup')
  if (needsPhysicsLite) {
    const runtime = wrapCanvas3DRuntime(physicsLiteRuntimeSource)
    pieces.push(runtime)
    currentLine += countLines(runtime)
  }

  if (canvasImages) {
    const open = canvasImagePreloadOpen(canvasImageSources, canvasImages)
    pieces.push(open)
    currentLine += countLines(open)
  }

  const lifecycleContract = lifecycle
    ? typeof lifecycle === 'string'
      ? lifecycleContractForTarget(lifecycle)
      : lifecycle
    : undefined
  const projectRunContext = lifecycleContract?.managedProjectRun
    ? identifiers.prepareProjectRunContextIdentifier()
    : undefined
  const envelope = lifecycleContract
    ? lifecycleEnvelope(lifecycleContract, projectRunContext)
    : undefined
  const canvasIndent = canvasImages ? 1 : 0
  const indent = canvasIndent + (envelope ? 1 : 0)
  const markerIndent = '  '.repeat(indent)
  if (envelope) {
    const canvasPad = '  '.repeat(canvasIndent)
    const open = envelope.open
      .split('\n')
      .map((line) => `${canvasPad}${line}`)
      .join('\n')
    pieces.push(open)
    currentLine += countLines(open)
  }

  for (const section of sections) {
    pieces.push(`${markerIndent}${section.marker}`)
    currentLine += 1
    // Comentário didático do passo fixo: emitido DETERMINISTICAMENTE em função da
    // IR (há raiz de loop do Jogo 2D?), como peça própria (não desloca o source
    // map dos corpos). O parser descarta comentários, então gerar→parsear→gerar
    // continua fixpoint: o comentário some no parse e volta aqui na regeração.
    if (
      section.marker === BEHAVIOR_SECTION_MARKERS.loops &&
      section.statements.some((statement) => GAME2D_LOOP_ROOT_TYPES.has(statement.type))
    ) {
      pieces.push(
        `${markerIndent}// O jogo roda 60 passos por segundo: cada volta desenha um "quadro" do filme.`,
      )
      currentLine += 1
    }
    for (const statement of section.statements) {
      const context = { map, startLine: currentLine }
      const piece =
        section.marker === BEHAVIOR_SECTION_MARKERS.loops
          ? compileBehaviorLoopRoot(statement, indent, identifiers, context)
          : compileStatement(statement, indent, identifiers, context)
      pieces.push(piece)
      currentLine += countLines(piece)
    }
  }
  if (envelope) {
    pieces.push(`${'  '.repeat(canvasIndent)}${envelope.close}`)
    if (envelope.boot) pieces.push(`${'  '.repeat(canvasIndent)}${envelope.boot}`)
  }
  if (canvasImages) pieces.push(canvasImagePreloadClose())

  const body = pieces.join('\n')
  return { code: headerText + (body ? `${body}\n` : ''), map }
}

/** Raízes de loop do Jogo 2D que ganham o comentário didático do passo fixo. */
const GAME2D_LOOP_ROOT_TYPES = new Set([
  'g2d:updateEachFrame',
  'g2d:everyFrames',
  'g2d:everySeconds',
  'g2d:afterSeconds',
])

/**
 * “A cada N” é uma raiz de loop independente no projeto. O nó interno continua
 * representando somente a cadência; este adaptador o liga ao tick do motor sem
 * obrigar a criança a encaixá-lo dentro de “A cada quadro”.
 */
function compileBehaviorLoopRoot(
  statement: JSStatement,
  indent: number,
  identifiers: IdentifierScope,
  mapContext: CompileMapContext,
): string {
  const pad = '  '.repeat(indent)
  const childContext = childMapContext(mapContext, mapContext.startLine + 1)
  if (
    statement.type === 'g2d:everyFrames' ||
    statement.type === 'g2d:everySeconds' ||
    statement.type === 'g2d:afterSeconds'
  ) {
    const body = compileStatement(statement, indent + 1, identifiers, childContext)
    return `${pad}SZGame2D.gameLoop(function __szPeriodicLoop() {\n${body}\n${pad}});`
  }
  if (statement.type === 'gk:everySeconds') {
    const body = compileStatement(statement, indent + 1, identifiers, childContext)
    return `${pad}SZGameKit.onUpdate(function __szPeriodicLoop(dt) {\n${body}\n${pad}});`
  }
  return compileStatement(statement, indent, identifiers, mapContext)
}

interface LifecycleEnvelope {
  open: string
  close: string
  boot?: string
}

function lifecycleEnvelope(
  contract: RuntimeLifecycleContract,
  projectRunContext?: string,
): LifecycleEnvelope {
  if (!contract.globalName || !contract.runMethod) {
    return { open: '(function __szProjectRun() {', close: '})();' }
  }
  const call = `${contract.globalName}.${contract.runMethod}`
  const close = contract.runId ? `}, ${JSON.stringify(contract.runId)});` : '});'
  const restart =
    projectRunContext && contract.restartMethod
      ? `() => ${contract.globalName}.${contract.restartMethod}()`
      : undefined
  const beginRun = projectRunContext
    ? `\n  const ${projectRunContext} = window.__SZProjectLifecycle.begin(${restart ?? ''});`
    : ''
  if (contract.companions?.length && !projectRunContext) {
    throw new Error('O complemento precisa de um contexto descartável da execução.')
  }
  const attachCompanions = (contract.companions ?? [])
    .map(
      (companion) => `\n  ${companion.globalName}.${companion.attachMethod}(${projectRunContext});`,
    )
    .join('')
  return {
    open: `${call}(function __szProjectRun() {${beginRun}${attachCompanions}`,
    close,
    ...(contract.bootMethod ? { boot: `${contract.globalName}.${contract.bootMethod}();` } : {}),
  }
}

/**
 * Eleva (hoist) os loops de animação aninhados para o nível global. O bloco
 * "A cada frame fazer" sempre gera `function frame(){…} frame();` fora de tudo —
 * a chamada `frame()` precisa do mesmo escopo da função, então os dois sobem
 * juntos. Loops já no topo permanecem no lugar; os aninhados vão para o fim da
 * lista top-level (na ordem em que aparecem).
 */
function hoistAnimationLoops(statements: JSStatement[]): JSStatement[] {
  // Atalho do caso comum: se NENHUM loop de animação está ANINHADO dentro do
  // corpo de outro statement, não há o que elevar — devolve a lista original SEM
  // clonar a árvore. Antes, o `map` + spreads recursivos de `stripNested…`
  // alocavam uma cópia de CADA statement-container a cada geração (a cada tecla),
  // mesmo em projetos sem `animationLoop` algum.
  const needsHoist = statements.some((stmt) =>
    jsChildBodies(stmt).some((body) => containsAnimationLoop(body)),
  )
  if (!needsHoist) return statements
  const hoisted: JSStatement[] = []
  const top = statements.map((s) => stripNestedAnimationLoops(s, hoisted))
  return [...top, ...hoisted]
}

/** Há algum `animationLoop` em qualquer ponto desta lista (recursivo)? */
function containsAnimationLoop(list: JSStatement[]): boolean {
  for (const stmt of list) {
    if (stmt.type === 'animationLoop') return true
    for (const body of jsChildBodies(stmt)) {
      if (containsAnimationLoop(body)) return true
    }
  }
  return false
}

/** Remove loops de animação dos corpos aninhados de `stmt`, jogando-os em `hoisted`. */
function stripNestedAnimationLoops(stmt: JSStatement, hoisted: JSStatement[]): JSStatement {
  switch (stmt.type) {
    case 'if':
      return {
        ...stmt,
        then: extractAnimationLoops(stmt.then, hoisted),
        elseif: stmt.elseif?.map((c) => ({
          ...c,
          then: extractAnimationLoops(c.then, hoisted),
        })),
        else: stmt.else ? extractAnimationLoops(stmt.else, hoisted) : undefined,
      }
    case 'repeat':
      return { ...stmt, body: extractAnimationLoops(stmt.body, hoisted) }
    case 'while':
    case 'doWhile':
    case 'forOf':
    case 'forRange':
      return { ...stmt, body: extractAnimationLoops(stmt.body, hoisted) }
    case 'tryCatch':
      return {
        ...stmt,
        body: extractAnimationLoops(stmt.body, hoisted),
        handler: extractAnimationLoops(stmt.handler, hoisted),
        finalizer: stmt.finalizer ? extractAnimationLoops(stmt.finalizer, hoisted) : undefined,
      }
    case 'fetchJson':
      return {
        ...stmt,
        body: extractAnimationLoops(stmt.body, hoisted),
        catchBody: stmt.catchBody ? extractAnimationLoops(stmt.catchBody, hoisted) : undefined,
      }
    case 'event':
      // O handler de `load` é OPACO: um loop de animação lá dentro fica lá
      // dentro. Elevar p/ o top-level quebrava o jogo clássico "tudo dentro do
      // window.addEventListener('load', …)": o loop referencia consts do load
      // (ctx/canvas/jogo) — no topo viram ReferenceError — e passaria a rodar
      // ANTES do load. Function declaration aninhada é JS válido e o re-parse
      // re-funde o loop em qualquer profundidade (fixpoint estável). Os demais
      // eventos (click etc.) mantêm o hoisting histórico (teste travado).
      if (stmt.event === 'load') return stmt
      return { ...stmt, body: extractAnimationLoops(stmt.body, hoisted) }
    case 'g3d:forEachHit':
    case 'g3d:forEachInGroup':
    case 'g3d:pruneOffscreen':
    case 'g3d:everySeconds':
    case 'forEach':
    case 'imageOnLoad':
    case 'setTimeout':
    case 'setInterval':
    case 'setTimeoutSeconds':
    case 'setIntervalSeconds':
      return { ...stmt, body: extractAnimationLoops(stmt.body, hoisted) }
    case 'animationLoop':
      return { ...stmt, body: extractAnimationLoops(stmt.body, hoisted) }
    case 'g3d:onStage':
      return { ...stmt, body: extractAnimationLoops(stmt.body, hoisted) }
    default:
      return stmt
  }
}

/** Em uma lista de statements, separa os `animationLoop` (para `hoisted`) dos demais. */
function extractAnimationLoops(list: JSStatement[], hoisted: JSStatement[]): JSStatement[] {
  const out: JSStatement[] = []
  for (const s of list) {
    if (s.type === 'animationLoop') {
      hoisted.push({ ...s, body: extractAnimationLoops(s.body, hoisted) })
    } else {
      out.push(stripNestedAnimationLoops(s, hoisted))
    }
  }
  return out
}

export function compileStatements(
  stmts: JSStatement[],
  indent: number,
  identifiers: IdentifierScope = createPreparedIdentifierScope(stmts),
  mapContext?: CompileMapContext,
): string {
  let currentLine = mapContext?.startLine ?? 1
  return stmts
    .map((s) => {
      const code = compileStatement(
        s,
        indent,
        identifiers,
        mapContext ? { map: mapContext.map, startLine: currentLine } : undefined,
      )
      currentLine += countLines(code)
      return code
    })
    .join('\n')
}

/**
 * Expressão que referencia o elemento alvo de um statement: ou a variável que o
 * guarda (`targetKind === 'var'`) ou uma busca por id (`document.getElementById`).
 */
function elementExpr(
  target: string,
  targetKind: 'id' | 'var' | 'this' | undefined,
  identifiers: IdentifierScope,
): string {
  if (targetKind === 'this') return 'this'
  return targetKind === 'var'
    ? identifiers.get(target)
    : `document.getElementById(${JSON.stringify(target)})`
}

function lifecycleResourceFunction(
  identifiers: IdentifierScope,
  globalName: 'requestAnimationFrame' | 'setInterval' | 'setTimeout',
): string {
  const projectRunContext = identifiers.getProjectRunContextIdentifier()
  if (!projectRunContext) return globalName
  const method = globalName === 'requestAnimationFrame' ? 'requestFrame' : globalName
  return `${projectRunContext}.${method}`
}

/**
 * Mantém todo callback adiado dentro da fronteira terminal da partida. Se o
 * próprio callback reiniciar o projeto, nenhuma instrução posterior do callback
 * antigo continua executando.
 */
function lifecycleCallback(
  identifiers: IdentifierScope,
  parameters: string,
  body: string,
  closingIndent: string,
): string {
  const projectRunContext = identifiers.getProjectRunContextIdentifier()
  if (!projectRunContext) return `(${parameters}) => {\n${body}\n${closingIndent}}`
  return `(${parameters}) => ${projectRunContext}.run(() => {\n${body}\n${closingIndent}})`
}

function compileStatement(
  stmt: JSStatement,
  indent: number,
  identifiers: IdentifierScope,
  mapContext?: CompileMapContext,
): string {
  const expanded = compileStatementCode(stmt, indent, identifiers, mapContext)
  const semantic = CANVAS3D_SEMANTIC_STATEMENTS.has(stmt.type)
  if (semantic && mapContext && expanded) {
    mapContext.map.shiftEntriesInRange(
      'script.js',
      mapContext.startLine,
      mapContext.startLine + countLines(expanded) - 1,
      1,
    )
  }
  const code = semantic ? wrapCanvas3DMacro(stmt, expanded) : expanded
  if (mapContext && stmt.__id) {
    const endLine = mapContext.startLine + countLines(code) - 1
    mapContext.map.record(
      stmt.__id,
      'script.js',
      mapContext.startLine,
      endLine,
      indent * 2 + 1,
      lastLineEndColumn(code),
    )
  }
  return code
}

function compileStatementCode(
  stmt: JSStatement,
  indent: number,
  identifiers: IdentifierScope,
  mapContext?: CompileMapContext,
): string {
  // `indent` cresce em 1 a cada corpo aninhado (compileStatements(body, indent+1)),
  // então É a profundidade de aninhamento — guardamos aqui, o único ponto de
  // recursão de statements, antes de estourar a pilha do motor.
  assertGeneratorDepth(indent)
  const pad = '  '.repeat(indent)
  // Linha-base (1ª linha) deste statement. Expressões em soquetes de valor são
  // single-line; `recAt(line)` registra cada uma na linha onde foi emitida.
  const base = mapContext?.startLine ?? 1
  const recAt = (line: number): ExprMapContext | undefined =>
    mapContext ? { map: mapContext.map, line, indent } : undefined
  if (isSceneStatement(stmt))
    return `${pad}${sceneToCode(
      stmt,
      (arg) => compileExpr(arg, 0, identifiers, recAt(base)),
      (body) =>
        compileStatements(body, indent + 1, identifiers, childMapContext(mapContext, base + 1)),
      pad,
    )};`
  if (isCanvasStatement(stmt)) {
    const canvasCode = canvasStatementToCode(stmt, indent, identifiers, {
      mapContext,
      recAt,
      compileExpression: compileExpr,
      compileStatements,
      childMapContext,
      lifecycleResourceFunction,
    })
    if (canvasCode !== undefined) return canvasCode
    throw new GeneratorError(`Statement Canvas sem codec: ${stmt.type}`)
  }
  if (isProgrammingStatementIR(stmt)) {
    return programmingStatementIRToCode(stmt, indent, identifiers, mapContext, {
      base,
      childMapContext,
      classKey,
      compileExpression: compileExpr,
      compileStatements,
      datasetAccess,
      elementExpr,
      lastLineEndColumn,
      lifecycleCallback,
      lifecycleResourceFunction,
      pad,
      recAt,
      styleAccess,
    })
  }
  if (isCenaStatement(stmt))
    return cenaStatementToCode(stmt, {
      pad,
      body: (body, extra, line = 1) =>
        compileStatements(
          body,
          indent + extra,
          identifiers,
          childMapContext(mapContext, base + line),
        ),
    })
  if (isTrainingStatement(stmt))
    return trainingStatementToCode(stmt, {
      pad,
      expression: (value) => compileExpr(value, 0, identifiers, recAt(base)),
      body: (body, extra) =>
        compileStatements(body, indent + extra, identifiers, childMapContext(mapContext, base + 1)),
    })
  if (isGameRulesStatement(stmt)) {
    return gameRulesStatementToCode(stmt, {
      pad,
      id: (name) => identifiers.get(name),
      expression: (value) => compileExpr(value, 0, identifiers, recAt(base)),
      body: (body) =>
        compileStatements(body, indent + 1, identifiers, childMapContext(mapContext, base + 1)),
    })
  }
  if (isMultiplayerStatement(stmt)) {
    return multiplayerStatementToCode(stmt, {
      pad,
      id: (name) => identifiers.get(name),
      expression: (value) => compileExpr(value, 0, identifiers, recAt(base)),
      body: (body) =>
        compileStatements(body, indent + 1, identifiers, childMapContext(mapContext, base + 1)),
    }) as string
  }
  if (isRoutedExtensionStatement(stmt)) {
    if (stmt.type.startsWith('g2d:')) return gameTwoDStatementToCode()
    if (stmt.type.startsWith('g3d:')) return gameThreeDStatementToCode()
    if (stmt.type.startsWith('gk:')) return gameKitStatementToCode()
    if (stmt.type.startsWith('g3k:')) return gameKitThreeDStatementToCode()
    if (stmt.type.startsWith('w3d:')) return worldThreeDStatementToCode()
    throw new GeneratorError(`Statement de extensão sem gerador: ${stmt.type}`)
  }

  switch (stmt.type) {
    // ----- 🔊 Som do núcleo (window.__szAudio, ver preview/audioBridge) -----
    case 'somLoad':
      return `${pad}__szAudio.carregar(${JSON.stringify(stmt.name)}, ${JSON.stringify(stmt.asset)});`
    case 'somPlay':
      return `${pad}__szAudio.tocar(${JSON.stringify(stmt.name)});`
    case 'somStop':
      return `${pad}__szAudio.parar(${JSON.stringify(stmt.name)});`
    case 'somPlayMusic':
      return `${pad}__szAudio.tocarSemParar(${JSON.stringify(stmt.name)});`
    case 'somStopMusic':
      return `${pad}__szAudio.pararMusica();`
    case 'somVolume':
      return `${pad}__szAudio.volume(${compileExpr(stmt.level, 0, identifiers, recAt(base))});`
    case 'somTone':
      return `${pad}__szAudio.tom(${JSON.stringify(stmt.wave)}, ${compileExpr(stmt.frequency, 0, identifiers, recAt(base))}, ${compileExpr(stmt.duration, 0, identifiers, recAt(base))}, ${compileExpr(stmt.level, 0, identifiers, recAt(base))});`
    case 'somNoise':
      return `${pad}__szAudio.ruido(${compileExpr(stmt.duration, 0, identifiers, recAt(base))}, ${compileExpr(stmt.level, 0, identifiers, recAt(base))});`

    case 'importStar':
      // Aspas simples (padrão do gerador). O nome entra pelo escopo para casar
      // com os usos (`THREE.Scene`, `new THREE.X`) que resolvem o mesmo THREE.
      return `${pad}import * as ${identifiers.get(stmt.name)} from '${stmt.module}';`
    case 'importNamed':
      // `import { GLTFLoader, RGBELoader } from 'three/addons/…';`. Os nomes são
      // identificadores de escopo (reservados em collectStatementIdentifiers).
      return `${pad}import { ${stmt.names.map((n) => identifiers.get(n)).join(', ')} } from '${stmt.module}';`

    case 'setText':
      // `el.textContent = <value>` fica na 3ª linha (base+2) do bloco `{ … }`.
      return `${pad}{\n${pad}  const el = document.getElementById(${JSON.stringify(stmt.targetId)});\n${pad}  if (el) el.textContent = ${compileExpr(stmt.value, 0, identifiers, recAt(base + 2))};\n${pad}}`

    // Statement que só avalia um valor e descarta (round-trip fiel de um no-op).

    // `requestAnimationFrame(nome)` — a função é uma REFERÊNCIA (nome), não uma chamada.
    case 'mountRenderer':
      return `${pad}document.body.appendChild(${identifiers.get(stmt.renderer)}.domElement);`

    case 'threeSceneLoad': {
      const context = identifiers.getProjectRunContextIdentifier()
      const controller = identifiers.reserveInternal(`${stmt.param}Cancelamento`)
      const prefix = context ? [] : [`${pad}const ${controller} = new AbortController();`]
      const signal = context ? `${context}.signal` : `${controller}.signal`
      const body = compileStatements(
        stmt.body,
        indent + 1,
        identifiers,
        childMapContext(mapContext, base + prefix.length + 1),
      )
      const errorBody = compileStatements(
        stmt.errorBody ?? [],
        indent + 1,
        identifiers,
        childMapContext(mapContext, base + prefix.length + Math.max(1, countLines(body)) + 2),
      )
      const errorParam = identifiers.get(stmt.errorParam ?? 'erro')
      const good = lifecycleCallback(identifiers, identifiers.get(stmt.param), body, pad)
      const bad = lifecycleCallback(
        identifiers,
        errorParam,
        errorBody || `${'  '.repeat(indent + 1)}console.log(${errorParam});`,
        pad,
      )
      const load = `window.SZScene3D.instalar(${JSON.stringify(stmt.asset)}, ${identifiers.get(stmt.scene)}, ${signal}, { maxTextura: ${identifiers.get(stmt.renderer)}.capabilities.maxTextureSize })`
      const missing =
        'Promise.reject(new Error("Traga um cenário do Molda para este projeto antes de carregar."))'
      return [
        ...prefix,
        `${pad}(window.SZScene3D ? ${load} : ${missing}).then(${good}, ${bad});`,
      ].join('\n')
    }
    case 'threeSceneUpdate': {
      const handle = identifiers.reserveInternal('cenarioAtual'),
        focus = identifiers.get(stmt.focus)
      return `${pad}const ${handle} = window.SZScene3D?.instalado(${identifiers.get(stmt.scene)});\n${pad}if (${handle}) {\n${pad}  ${handle}.atualizar(${compileExpr(stmt.dt, 0, identifiers, recAt(base + 2))});\n${pad}  ${handle}.quadro(${identifiers.get(stmt.camera)}, ${focus}.getWorldPosition(${focus}.position.clone()));\n${pad}}`
    }
    case 'physicsLiteScene': {
      const handle = identifiers.reserveInternal('cenarioFisico')
      return `${pad}const ${handle} = window.SZScene3D?.instalado(${identifiers.get(stmt.scene)});\n${pad}if (!${handle}) throw new Error("Ligue a física depois que o cenário carregar.");\n${pad}${identifiers.get(stmt.world)}.setScene(${JSON.stringify(stmt.id)}, ${handle}.fisica);`
    }
    case 'loaderLoad': {
      const body = compileStatements(
        stmt.body,
        indent + 1,
        identifiers,
        childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
      )
      const errorBody = compileStatements(
        stmt.errorBody ?? [],
        indent + 1,
        identifiers,
        childMapContext(mapContext, (mapContext?.startLine ?? 1) + countLines(body) + 3),
      )
      const url = compileExpr(stmt.url, 0, identifiers, recAt(base))
      const errorParam = identifiers.get(stmt.errorParam ?? 'erro')
      const onError = errorBody || `${'  '.repeat(indent + 1)}console.log(${errorParam});`
      const onLoadCallback = lifecycleCallback(identifiers, identifiers.get(stmt.param), body, pad)
      const onErrorCallback = lifecycleCallback(identifiers, errorParam, onError, pad)
      return `${pad}${identifiers.get(stmt.loaderVar)}.load(${url}, ${onLoadCallback}, undefined, ${onErrorCallback});`
    }
    case 'traverseEach': {
      const body = compileStatements(
        stmt.body,
        indent + 1,
        identifiers,
        childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
      )
      const obj = compileExpr(stmt.object, 0, identifiers, recAt(base))
      return `${pad}${obj}.traverse((${identifiers.get(stmt.param)}) => {\n${body}\n${pad}});`
    }
    case 'threeSceneSetup':
      return `${pad}const ${identifiers.get(stmt.scene)} = new THREE.Scene();`
    case 'threeRendererSetup': {
      const renderer = identifiers.get(stmt.renderer)
      const canvas = identifiers.reserveInternal(`${stmt.renderer}Canvas`)
      const canvasId = JSON.stringify(stmt.canvas)
      const message = JSON.stringify(
        `Canvas "${stmt.canvas}" não encontrado. Crie essa tela primeiro na categoria Canvas.`,
      )
      const lines = [
        `const ${canvas} = document.getElementById(${canvasId});`,
        `if (!(${canvas} instanceof HTMLCanvasElement)) throw new Error(${message});`,
        `const ${renderer} = new THREE.WebGLRenderer({ canvas: ${canvas}, antialias: true });`,
        `${renderer}.setSize(Math.max(1, ${canvas}.clientWidth || ${canvas}.width), Math.max(1, ${canvas}.clientHeight || ${canvas}.height), false);`,
      ]
      return lines.map((line) => `${pad}${line}`).join('\n')
    }
    case 'threeCameraSetup': {
      const camera = identifiers.get(stmt.camera)
      const canvas = identifiers.reserveInternal(`${stmt.camera}Canvas`)
      const width = identifiers.reserveInternal(`${stmt.camera}Largura`)
      const height = identifiers.reserveInternal(`${stmt.camera}Altura`)
      const canvasId = JSON.stringify(stmt.canvas)
      const message = JSON.stringify(
        `Canvas "${stmt.canvas}" não encontrado. Crie essa tela primeiro na categoria Canvas.`,
      )
      const fov = compileExpr(stmt.fov, 0, identifiers, recAt(base))
      const near = compileExpr(stmt.near, 0, identifiers, recAt(base))
      const far = compileExpr(stmt.far, 0, identifiers, recAt(base))
      const lines = [
        `const ${canvas} = document.getElementById(${canvasId});`,
        `if (!(${canvas} instanceof HTMLCanvasElement)) throw new Error(${message});`,
        `const ${width} = Math.max(1, ${canvas}.clientWidth || ${canvas}.width);`,
        `const ${height} = Math.max(1, ${canvas}.clientHeight || ${canvas}.height);`,
        `const ${camera} = new THREE.PerspectiveCamera(${fov}, ${width} / ${height}, ${near}, ${far});`,
      ]
      return lines.map((line) => `${pad}${line}`).join('\n')
    }
    case 'threeLightSetup': {
      const light = identifiers.get(stmt.light)
      const scene = identifiers.get(stmt.scene)
      const color = compileExpr(stmt.color, 0, identifiers, recAt(base))
      const intensity = compileExpr(stmt.intensity, 0, identifiers, recAt(base))
      const className = stmt.kind === 'directional' ? 'DirectionalLight' : 'AmbientLight'
      return `${pad}const ${light} = new THREE.${className}(${color}, ${intensity});\n${pad}${scene}.add(${light});`
    }
    case 'rendererConfig': {
      // Modernização (forward-only): cada escolha ≠ 'off' vira uma linha com a
      // grafia ATUAL do three.js. 'off' = a linha não é emitida.
      const r = identifiers.get(stmt.renderer)
      const lines: string[] = []
      if (stmt.pixels === 'device') {
        lines.push(`${r}.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));`)
      }
      if (stmt.shadows !== 'off') {
        lines.push(`${r}.shadowMap.enabled = true;`)
        lines.push(
          `${r}.shadowMap.type = THREE.${stmt.shadows === 'soft' ? 'PCFSoftShadowMap' : 'BasicShadowMap'};`,
        )
      }
      if (stmt.colorSpace === 'srgb') lines.push(`${r}.outputColorSpace = THREE.SRGBColorSpace;`)
      if (stmt.toneMapping === 'aces') lines.push(`${r}.toneMapping = THREE.ACESFilmicToneMapping;`)
      // Nada selecionado → statement vazio (raro; a criança removeria o bloco).
      return lines.map((l) => `${pad}${l}`).join('\n')
    }
    case 'rendererResponsive': {
      const renderer = identifiers.get(stmt.renderer)
      const camera = identifiers.get(stmt.camera)
      const cleanup = identifiers.get(stmt.cleanup)
      const resize = identifiers.reserveInternal(`${stmt.renderer}Redimensionar`)
      const observer = identifiers.reserveInternal(`${stmt.renderer}Observador`)
      const composer = stmt.composer ? identifiers.get(stmt.composer) : null
      const lines = [
        `const ${cleanup} = (() => {`,
        `  const ${resize} = () => {`,
        `    const host = ${renderer}.domElement.parentElement;`,
        `    const width = Math.max(1, host?.clientWidth || window.innerWidth);`,
        `    const height = Math.max(1, host?.clientHeight || window.innerHeight);`,
        `    ${renderer}.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));`,
        `    ${renderer}.setSize(width, height, false);`,
        `    ${camera}.aspect = width / height;`,
        `    ${camera}.updateProjectionMatrix();`,
        ...(composer ? [`    ${composer}.setSize(width, height);`] : []),
        `  };`,
        `  ${resize}();`,
        `  const host = ${renderer}.domElement.parentElement;`,
        `  if (host && typeof ResizeObserver !== "undefined") {`,
        `    const ${observer} = new ResizeObserver(${resize});`,
        `    ${observer}.observe(host);`,
        `    return () => ${observer}.disconnect();`,
        `  }`,
        `  window.addEventListener("resize", ${resize});`,
        `  return () => window.removeEventListener("resize", ${resize});`,
        `})();`,
      ]
      return lines.map((line) => `${pad}${line}`).join('\n')
    }
    case 'environmentLoad': {
      const scene = identifiers.get(stmt.scene)
      const texture = identifiers.get(stmt.texture)
      const loader = identifiers.reserveInternal(`${stmt.texture}Carregador`)
      const loaded = identifiers.reserveInternal(`${stmt.texture}Pronto`)
      const error = identifiers.reserveInternal(`${stmt.texture}Erro`)
      const lines = [
        `let ${texture};`,
        `const ${loader} = new RGBELoader();`,
        `${loader}.load(${JSON.stringify(stmt.url)}, (${loaded}) => {`,
        `  ${loaded}.mapping = THREE.EquirectangularReflectionMapping;`,
        `  ${texture} = ${loaded};`,
        `  ${scene}.environment = ${loaded};`,
        ...(stmt.background ? [`  ${scene}.background = ${loaded};`] : []),
        `}, undefined, (${error}) => {`,
        `  console.error("Falha ao carregar céu HDR", ${error});`,
        `});`,
      ]
      return lines.map((line) => `${pad}${line}`).join('\n')
    }
    case 'disposeObject': {
      const object = identifiers.get(stmt.object)
      const lines = [
        `${object}.parent?.remove(${object});`,
        `${object}.traverse((parte) => {`,
        `  parte.geometry?.dispose?.();`,
        `  const materiais = Array.isArray(parte.material) ? parte.material : parte.material ? [parte.material] : [];`,
        `  for (const material of materiais) {`,
        `    for (const valor of Object.values(material)) {`,
        `      if (valor?.isTexture) valor.dispose();`,
        `    }`,
        `    material.dispose?.();`,
        `  }`,
        `});`,
      ]
      return lines.map((line) => `${pad}${line}`).join('\n')
    }
    case 'lerpPosition': {
      const target = compileExpr(stmt.target, 0, identifiers, recAt(base))
      const alpha = compileExpr(stmt.alpha, 0, identifiers, recAt(base))
      const dt = compileExpr(stmt.dt, 0, identifiers, recAt(base))
      const smoothing = `1 - Math.pow(1 - Math.max(0, Math.min(1, Number(${alpha}) || 0)), Math.max(0, Math.min(0.1, Number(${dt}) || 0)) * 60)`
      return `${pad}${identifiers.get(stmt.object)}.position.lerp(${target}, ${smoothing});`
    }
    case 'bloomSetup': {
      // Macro Brilho: expande a esteira de pós-processamento (grafia atual 0.180).
      // Os imports de three/addons/postprocessing entram sozinhos (hoist no topo).
      const c = identifiers.get(stmt.composer)
      const r = identifiers.get(stmt.renderer)
      const sc = identifiers.get(stmt.scene)
      const cam = identifiers.get(stmt.camera)
      const strength = compileExpr(stmt.strength, 0, identifiers, recAt(base))
      const radius = compileExpr(stmt.radius, 0, identifiers, recAt(base))
      const threshold = compileExpr(stmt.threshold, 0, identifiers, recAt(base))
      const res = 'new THREE.Vector2(window.innerWidth, window.innerHeight)'
      const lines = [
        `const ${c} = new EffectComposer(${r});`,
        `${c}.addPass(new RenderPass(${sc}, ${cam}));`,
        `${c}.addPass(new UnrealBloomPass(${res}, ${strength}, ${radius}, ${threshold}));`,
        `${c}.addPass(new OutputPass());`,
      ]
      return lines.map((l) => `${pad}${l}`).join('\n')
    }
    case 'particlesSetup': {
      // Macro Partículas: expande um sistema de Points com posições aleatórias
      // (grafia atual: BufferGeometry + Float32BufferAttribute + PointsMaterial).
      const p = identifiers.get(stmt.particles)
      const sc = identifiers.get(stmt.scene)
      const countExpr = compileExpr(stmt.count, 0, identifiers, recAt(base))
      const sizeExpr = compileExpr(stmt.size, 0, identifiers, recAt(base))
      const spreadExpr = compileExpr(stmt.spread, 0, identifiers, recAt(base))
      const color = compileExpr(stmt.color, 0, identifiers, recAt(base))
      const count = identifiers.reserveInternal(`${stmt.particles}Quantidade`)
      const size = identifiers.reserveInternal(`${stmt.particles}Tamanho`)
      const spread = identifiers.reserveInternal(`${stmt.particles}Area`)
      const geo = identifiers.reserveInternal(`${stmt.particles}Geometria`)
      const pos = identifiers.reserveInternal(`${stmt.particles}Posicoes`)
      const index = identifiers.reserveInternal(`${stmt.particles}Indice`)
      const lines = [
        `const ${count} = Math.max(0, Math.min(20000, Math.round(Number(${countExpr}) || 0)));`,
        `const ${size} = Math.max(0.001, Math.min(100, Number(${sizeExpr}) || 0.1));`,
        `const ${spread} = Math.max(0, Math.min(10000, Number(${spreadExpr}) || 0));`,
        `const ${pos} = [];`,
        `for (let ${index} = 0; ${index} < ${count}; ${index}++) {`,
        `  ${pos}.push((Math.random() - 0.5) * ${spread});`,
        `  ${pos}.push((Math.random() - 0.5) * ${spread});`,
        `  ${pos}.push((Math.random() - 0.5) * ${spread});`,
        `}`,
        `const ${geo} = new THREE.BufferGeometry();`,
        `${geo}.setAttribute("position", new THREE.Float32BufferAttribute(${pos}, 3));`,
        `const ${p} = new THREE.Points(${geo}, new THREE.PointsMaterial({ color: ${color}, size: ${size}, sizeAttenuation: true }));`,
        `${sc}.add(${p});`,
      ]
      return lines.map((l) => `${pad}${l}`).join('\n')
    }
    case 'waterSetup': {
      // Macro Água: normal map PROCEDURAL (DataTexture 16×16, sem arquivo externo) +
      // o addon Water (grafia atual). O import de Water entra sozinho (hoist).
      const w = identifiers.get(stmt.water)
      const sc = identifiers.get(stmt.scene)
      const sizeExpr = compileExpr(stmt.size, 0, identifiers, recAt(base))
      const color = compileExpr(stmt.color, 0, identifiers, recAt(base))
      const size = identifiers.reserveInternal(`${stmt.water}Tamanho`)
      const data = identifiers.reserveInternal(`${stmt.water}Dados`)
      const nrm = identifiers.reserveInternal(`${stmt.water}Normais`)
      const index = identifiers.reserveInternal(`${stmt.water}Indice`)
      const lines = [
        `const ${size} = Math.max(0.01, Math.min(10000, Number(${sizeExpr}) || 1));`,
        `const ${data} = new Uint8Array(1024);`,
        `for (let ${index} = 0; ${index} < 256; ${index}++) {`,
        `  ${data}[${index} * 4] = 128 + Math.sin(${index} * 0.7) * 40;`,
        `  ${data}[${index} * 4 + 1] = 128 + Math.cos(${index} * 1.3) * 40;`,
        `  ${data}[${index} * 4 + 2] = 255;`,
        `  ${data}[${index} * 4 + 3] = 255;`,
        `}`,
        `const ${nrm} = new THREE.DataTexture(${data}, 16, 16);`,
        `${nrm}.wrapS = THREE.RepeatWrapping;`,
        `${nrm}.wrapT = THREE.RepeatWrapping;`,
        `${nrm}.needsUpdate = true;`,
        `const ${w} = new Water(new THREE.PlaneGeometry(${size}, ${size}), { textureWidth: 512, textureHeight: 512, waterNormals: ${nrm}, sunDirection: new THREE.Vector3(0.7, 0.7, 0), sunColor: 16777215, waterColor: ${color}, distortionScale: 3.7 });`,
        `${w}.rotation.x = -Math.PI / 2;`,
        `${sc}.add(${w});`,
      ]
      return lines.map((l) => `${pad}${l}`).join('\n')
    }
    case 'waterTime': {
      const dt = compileExpr(stmt.dt ?? { type: 'num', value: 1 / 60 }, 0, identifiers, recAt(base))
      return `${pad}${identifiers.get(stmt.water)}.material.uniforms.time.value += Math.max(0, Math.min(0.1, Number(${dt}) || 0));`
    }
    case 'grassSetup': {
      // Macro Grama: folhas INSTANCIADAS (1 draw call) + ShaderMaterial com o vento
      // (GLSL nas constantes acima). Posições/giro/escala aleatórios por folha.
      const g = identifiers.get(stmt.grass)
      const sc = identifiers.get(stmt.scene)
      const countExpr = compileExpr(stmt.count, 0, identifiers, recAt(base))
      const sizeExpr = compileExpr(stmt.size, 0, identifiers, recAt(base))
      const spreadExpr = compileExpr(stmt.spread, 0, identifiers, recAt(base))
      const color = compileExpr(stmt.color, 0, identifiers, recAt(base))
      const count = identifiers.reserveInternal(`${stmt.grass}Quantidade`)
      const size = identifiers.reserveInternal(`${stmt.grass}Tamanho`)
      const spread = identifiers.reserveInternal(`${stmt.grass}Area`)
      const blade = identifiers.reserveInternal(`${stmt.grass}Folha`)
      const mat = identifiers.reserveInternal(`${stmt.grass}Material`)
      const dummy = identifiers.reserveInternal(`${stmt.grass}Matriz`)
      const index = identifiers.reserveInternal(`${stmt.grass}Indice`)
      const bt = '`'
      const lines = [
        `const ${count} = Math.max(0, Math.min(50000, Math.round(Number(${countExpr}) || 0)));`,
        `const ${size} = Math.max(0.01, Math.min(100, Number(${sizeExpr}) || 1));`,
        `const ${spread} = Math.max(0, Math.min(10000, Number(${spreadExpr}) || 0));`,
        `const ${blade} = new THREE.PlaneGeometry(0.08, ${size}, 1, 4);`,
        `${blade}.translate(0, ${size} / 2, 0);`,
        `const ${mat} = new THREE.ShaderMaterial({`,
        `  uniforms: { time: { value: 0 }, grassColor: { value: new THREE.Color(${color}) } },`,
        `  side: THREE.DoubleSide,`,
        `  vertexShader: ${bt}\n${GRASS_VERTEX_SHADER}\n${bt},`,
        `  fragmentShader: ${bt}\n${GRASS_FRAGMENT_SHADER}\n${bt},`,
        `});`,
        `const ${g} = new THREE.InstancedMesh(${blade}, ${mat}, ${count});`,
        `const ${dummy} = new THREE.Object3D();`,
        `for (let ${index} = 0; ${index} < ${count}; ${index}++) {`,
        `  ${dummy}.position.set((Math.random() - 0.5) * ${spread}, 0, (Math.random() - 0.5) * ${spread});`,
        `  ${dummy}.rotation.y = Math.random() * 3.141592653589793;`,
        `  ${dummy}.scale.setScalar(0.7 + Math.random() * 0.6);`,
        `  ${dummy}.updateMatrix();`,
        `  ${g}.setMatrixAt(${index}, ${dummy}.matrix);`,
        `}`,
        `${g}.instanceMatrix.needsUpdate = true;`,
        `${sc}.add(${g});`,
      ]
      return lines.map((l) => `${pad}${l}`).join('\n')
    }
    case 'grassTime': {
      const dt = compileExpr(stmt.dt ?? { type: 'num', value: 1 / 60 }, 0, identifiers, recAt(base))
      return `${pad}${identifiers.get(stmt.grass)}.material.uniforms.time.value += Math.max(0, Math.min(0.1, Number(${dt}) || 0));`
    }
    case 'signSetup': {
      // Macro Letreiro 3D: o jeito FOLIO de texto no mundo — desenha num canvas
      // oculto, vira CanvasTexture num plano transparente (só as letras têm alfa,
      // o canvas não pinta fundo). Toda linha expandida round-trippa 0-raw
      // (createElement é nó dedicado; fillText/font em contexto não-registrado
      // ficam memberCall/memberSet genéricos).
      const s = identifiers.get(stmt.sign)
      const sc = identifiers.get(stmt.scene)
      const sizeExpr = compileExpr(stmt.size, 0, identifiers, recAt(base))
      const color = compileExpr(stmt.color, 0, identifiers, recAt(base))
      const size = identifiers.reserveInternal(`${stmt.sign}Tamanho`)
      const tela = identifiers.reserveInternal(`${stmt.sign}Tela`)
      const tinta = identifiers.reserveInternal(`${stmt.sign}Tinta`)
      const tex = identifiers.reserveInternal(`${stmt.sign}Textura`)
      const lines = [
        `const ${size} = Math.max(0.01, Math.min(1000, Number(${sizeExpr}) || 1));`,
        `const ${tela} = document.createElement("canvas");`,
        `${tela}.width = 512;`,
        `${tela}.height = 256;`,
        `const ${tinta} = ${tela}.getContext("2d");`,
        `${tinta}.fillStyle = ${color};`,
        `${tinta}.font = "bold 120px sans-serif";`,
        `${tinta}.textAlign = "center";`,
        `${tinta}.textBaseline = "middle";`,
        `${tinta}.fillText(${JSON.stringify(stmt.text)}, 256, 128);`,
        `const ${tex} = new THREE.CanvasTexture(${tela});`,
        `const ${s} = new THREE.Mesh(new THREE.PlaneGeometry(${size}, ${size} * 0.5), new THREE.MeshBasicMaterial({ map: ${tex}, transparent: true }));`,
        `${sc}.add(${s});`,
      ]
      return lines.map((l) => `${pad}${l}`).join('\n')
    }
    case 'primitiveSetup': {
      const mesh = identifiers.get(stmt.mesh)
      const scene = identifiers.get(stmt.scene)
      const widthExpr = compileExpr(stmt.width, 0, identifiers, recAt(base))
      const heightExpr = compileExpr(stmt.height, 0, identifiers, recAt(base))
      const depthExpr = compileExpr(stmt.depth, 0, identifiers, recAt(base))
      const color = compileExpr(stmt.color, 0, identifiers, recAt(base))
      const width = identifiers.reserveInternal(`${stmt.mesh}Largura`)
      const height = identifiers.reserveInternal(`${stmt.mesh}Altura`)
      const depth = identifiers.reserveInternal(`${stmt.mesh}Profundidade`)
      const geometry = identifiers.reserveInternal(`${stmt.mesh}Geometria`)
      const material = identifiers.reserveInternal(`${stmt.mesh}Material`)
      const geometryCode =
        stmt.shape === 'sphere'
          ? 'new THREE.SphereGeometry(0.5, 20, 14)'
          : stmt.shape === 'cylinder'
            ? 'new THREE.CylinderGeometry(0.5, 0.5, 1, 16)'
            : stmt.shape === 'cone'
              ? 'new THREE.ConeGeometry(0.5, 1, 16)'
              : 'new THREE.BoxGeometry(1, 1, 1)'
      const lines: string[] = [
        `const ${width} = Math.max(0.01, Math.min(10000, Number(${widthExpr}) || 1));`,
        `const ${height} = Math.max(0.01, Math.min(10000, Number(${heightExpr}) || 1));`,
        `const ${depth} = Math.max(0.01, Math.min(10000, Number(${depthExpr}) || 1));`,
      ]
      if (stmt.shape === 'capsule') {
        const radius = identifiers.reserveInternal(`${stmt.mesh}Raio`)
        const middle = identifiers.reserveInternal(`${stmt.mesh}Meio`)
        const cylinder = identifiers.reserveInternal(`${stmt.mesh}Cilindro`)
        const top = identifiers.reserveInternal(`${stmt.mesh}Topo`)
        const bottom = identifiers.reserveInternal(`${stmt.mesh}Base`)
        lines.push(
          `const ${radius} = Math.min(${width}, ${depth}, ${height}) / 2;`,
          `const ${middle} = Math.max(0, ${height} - ${radius} * 2);`,
          `const ${material} = new THREE.MeshStandardMaterial({ color: ${color} });`,
          `const ${mesh} = new THREE.Group();`,
          `const ${cylinder} = new THREE.Mesh(new THREE.CylinderGeometry(${radius}, ${radius}, ${middle}, 16), ${material});`,
          `const ${geometry} = new THREE.SphereGeometry(${radius}, 20, 14);`,
          `const ${top} = new THREE.Mesh(${geometry}, ${material});`,
          `const ${bottom} = new THREE.Mesh(${geometry}, ${material});`,
          `${top}.position.y = ${middle} / 2;`,
          `${bottom}.position.y = -${middle} / 2;`,
          `${mesh}.add(${cylinder}, ${top}, ${bottom});`,
        )
      } else {
        lines.push(
          `const ${geometry} = ${geometryCode};`,
          `const ${material} = new THREE.MeshStandardMaterial({ color: ${color} });`,
          `const ${mesh} = new THREE.Mesh(${geometry}, ${material});`,
          `${mesh}.scale.set(${width}, ${height}, ${depth});`,
        )
      }
      lines.push(
        `${mesh}.traverse((parte) => { parte.castShadow = true; parte.receiveShadow = true; });`,
        `${mesh}.userData.szCollider = { shape: "box", width: ${width}, height: ${height}, depth: ${depth} };`,
        `${scene}.add(${mesh});`,
      )
      return lines.map((line) => `${pad}${line}`).join('\n')
    }
    case 'terrainSetup': {
      const terrain = identifiers.get(stmt.terrain)
      const scene = identifiers.get(stmt.scene)
      const heightFunction = identifiers.get(stmt.heightFunction)
      const sizeExpr = compileExpr(stmt.size, 0, identifiers, recAt(base))
      const segmentsExpr = compileExpr(stmt.segments, 0, identifiers, recAt(base))
      const hillsExpr = compileExpr(stmt.hills, 0, identifiers, recAt(base))
      const smoothExpr = compileExpr(stmt.smooth, 0, identifiers, recAt(base))
      const color = compileExpr(stmt.color, 0, identifiers, recAt(base))
      const size = identifiers.reserveInternal(`${stmt.terrain}Tamanho`)
      const segments = identifiers.reserveInternal(`${stmt.terrain}Divisoes`)
      const hills = identifiers.reserveInternal(`${stmt.terrain}Morros`)
      const smooth = identifiers.reserveInternal(`${stmt.terrain}Suavidade`)
      const geometry = identifiers.reserveInternal(`${stmt.terrain}Geometria`)
      const positions = identifiers.reserveInternal(`${stmt.terrain}Posicoes`)
      const index = identifiers.reserveInternal(`${stmt.terrain}Indice`)
      const lines = [
        `const ${size} = Math.max(1, Math.min(10000, Number(${sizeExpr}) || 1));`,
        `const ${segments} = Math.max(1, Math.min(256, Math.round(Number(${segmentsExpr}) || 1)));`,
        `const ${hills} = Math.max(-1000, Math.min(1000, Number(${hillsExpr}) || 0));`,
        `const ${smooth} = Math.max(0.01, Math.min(10000, Number(${smoothExpr}) || 1));`,
        `function ${heightFunction}(x, z) {`,
        `  return (Math.sin(x / ${smooth}) * 0.58 + Math.cos(z / (${smooth} * 0.83)) * 0.42) * ${hills};`,
        `}`,
        `const ${geometry} = new THREE.PlaneGeometry(${size}, ${size}, ${segments}, ${segments});`,
        `${geometry}.rotateX(-Math.PI / 2);`,
        `const ${positions} = ${geometry}.attributes.position;`,
        `for (let ${index} = 0; ${index} < ${positions}.count; ${index}++) {`,
        `  ${positions}.setY(${index}, ${heightFunction}(${positions}.getX(${index}), ${positions}.getZ(${index})));`,
        `}`,
        `${positions}.needsUpdate = true;`,
        `${geometry}.computeVertexNormals();`,
        `const ${terrain} = new THREE.Mesh(${geometry}, new THREE.MeshStandardMaterial({ color: ${color}, roughness: 0.92 }));`,
        `${terrain}.receiveShadow = true;`,
        `${scene}.add(${terrain});`,
      ]
      return lines.map((line) => `${pad}${line}`).join('\n')
    }
    case 'roadSetup': {
      const road = identifiers.get(stmt.road)
      const scene = identifiers.get(stmt.scene)
      const x1Expr = compileExpr(stmt.x1, 0, identifiers, recAt(base))
      const z1Expr = compileExpr(stmt.z1, 0, identifiers, recAt(base))
      const x2Expr = compileExpr(stmt.x2, 0, identifiers, recAt(base))
      const z2Expr = compileExpr(stmt.z2, 0, identifiers, recAt(base))
      const widthExpr = compileExpr(stmt.width, 0, identifiers, recAt(base))
      const segmentsExpr = compileExpr(
        stmt.segments ?? { type: 'num', value: 24 },
        0,
        identifiers,
        recAt(base),
      )
      const color = compileExpr(stmt.color, 0, identifiers, recAt(base))
      const heightFunction = stmt.heightFunction
        ? identifiers.get(stmt.heightFunction)
        : identifiers.reserveInternal(`${stmt.road}AlturaPlana`)
      const x1 = identifiers.reserveInternal(`${stmt.road}XInicial`)
      const z1 = identifiers.reserveInternal(`${stmt.road}ZInicial`)
      const x2 = identifiers.reserveInternal(`${stmt.road}XFinal`)
      const z2 = identifiers.reserveInternal(`${stmt.road}ZFinal`)
      const width = identifiers.reserveInternal(`${stmt.road}Largura`)
      const segments = identifiers.reserveInternal(`${stmt.road}Divisoes`)
      const dx = identifiers.reserveInternal(`${stmt.road}Dx`)
      const dz = identifiers.reserveInternal(`${stmt.road}Dz`)
      const length = identifiers.reserveInternal(`${stmt.road}Comprimento`)
      const makeRibbon = identifiers.reserveInternal(`${stmt.road}CriarFaixa`)
      const positions = identifiers.reserveInternal(`${stmt.road}Posicoes`)
      const indices = identifiers.reserveInternal(`${stmt.road}Indices`)
      const index = identifiers.reserveInternal(`${stmt.road}Indice`)
      const side = identifiers.reserveInternal(`${stmt.road}Lado`)
      const t = identifiers.reserveInternal(`${stmt.road}Progresso`)
      const centerX = identifiers.reserveInternal(`${stmt.road}CentroX`)
      const centerZ = identifiers.reserveInternal(`${stmt.road}CentroZ`)
      const px = identifiers.reserveInternal(`${stmt.road}PontoX`)
      const pz = identifiers.reserveInternal(`${stmt.road}PontoZ`)
      const geometry = identifiers.reserveInternal(`${stmt.road}Geometria`)
      const asphalt = identifiers.reserveInternal(`${stmt.road}Asfalto`)
      const stripe = identifiers.reserveInternal(`${stmt.road}Faixa`)
      const lines = [
        `const ${x1} = Math.max(-10000, Math.min(10000, Number(${x1Expr}) || 0));`,
        `const ${z1} = Math.max(-10000, Math.min(10000, Number(${z1Expr}) || 0));`,
        `const ${x2} = Math.max(-10000, Math.min(10000, Number(${x2Expr}) || 0));`,
        `const ${z2} = Math.max(-10000, Math.min(10000, Number(${z2Expr}) || 0));`,
        `const ${width} = Math.max(0.05, Math.min(1000, Number(${widthExpr}) || 1));`,
        `const ${segments} = Math.max(1, Math.min(256, Math.round(Number(${segmentsExpr}) || 1)));`,
        ...(stmt.heightFunction ? [] : [`function ${heightFunction}() { return 0; }`]),
        `const ${dx} = ${x2} - ${x1};`,
        `const ${dz} = ${z2} - ${z1};`,
        `const ${length} = Math.hypot(${dx}, ${dz});`,
        `function ${makeRibbon}(largura, alturaExtra) {`,
        `  const ${positions} = [];`,
        `  const ${indices} = [];`,
        `  for (let ${index} = 0; ${index} <= ${segments}; ${index}++) {`,
        `    const ${t} = ${index} / ${segments};`,
        `    const ${centerX} = ${x1} + ${dx} * ${t};`,
        `    const ${centerZ} = ${z1} + ${dz} * ${t};`,
        `    for (let ${side} = -1; ${side} <= 1; ${side} += 2) {`,
        `      const ${px} = ${centerX} - (${dz} / Math.max(${length}, 0.0001)) * largura * 0.5 * ${side};`,
        `      const ${pz} = ${centerZ} + (${dx} / Math.max(${length}, 0.0001)) * largura * 0.5 * ${side};`,
        `      ${positions}.push(${px}, ${heightFunction}(${px}, ${pz}) + alturaExtra, ${pz});`,
        `    }`,
        `    if (${index} < ${segments}) {`,
        `      const a = ${index} * 2;`,
        `      ${indices}.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);`,
        `    }`,
        `  }`,
        `  const ${geometry} = new THREE.BufferGeometry();`,
        `  ${geometry}.setAttribute("position", new THREE.Float32BufferAttribute(${positions}, 3));`,
        `  ${geometry}.setIndex(${indices});`,
        `  ${geometry}.computeVertexNormals();`,
        `  return ${geometry};`,
        `}`,
        `const ${road} = new THREE.Group();`,
        `const ${asphalt} = new THREE.Mesh(${makeRibbon}(${width}, 0.05), new THREE.MeshStandardMaterial({ color: ${color}, roughness: 0.95 }));`,
        `const ${stripe} = new THREE.Mesh(${makeRibbon}(Math.min(0.12, ${width} * 0.08), 0.075), new THREE.MeshBasicMaterial({ color: 16771942 }));`,
        `${road}.add(${asphalt});`,
        `${road}.add(${stripe});`,
        `${road}.traverse((part) => { part.receiveShadow = true; });`,
        `${scene}.add(${road});`,
      ]
      return lines.map((line) => `${pad}${line}`).join('\n')
    }
    case 'buildingSetup': {
      const building = identifiers.get(stmt.building)
      const scene = identifiers.get(stmt.scene)
      const xExpr = compileExpr(stmt.x, 0, identifiers, recAt(base))
      const zExpr = compileExpr(stmt.z, 0, identifiers, recAt(base))
      const widthExpr = compileExpr(stmt.width, 0, identifiers, recAt(base))
      const heightExpr = compileExpr(stmt.height, 0, identifiers, recAt(base))
      const depthExpr = compileExpr(stmt.depth, 0, identifiers, recAt(base))
      const color = compileExpr(stmt.color, 0, identifiers, recAt(base))
      const roofColor = compileExpr(stmt.roofColor, 0, identifiers, recAt(base))
      const heightFunction = stmt.heightFunction
        ? identifiers.get(stmt.heightFunction)
        : identifiers.reserveInternal(`${stmt.building}AlturaPlana`)
      const x = identifiers.reserveInternal(`${stmt.building}X`)
      const z = identifiers.reserveInternal(`${stmt.building}Z`)
      const width = identifiers.reserveInternal(`${stmt.building}Largura`)
      const height = identifiers.reserveInternal(`${stmt.building}Altura`)
      const depth = identifiers.reserveInternal(`${stmt.building}Profundidade`)
      const body = identifiers.reserveInternal(`${stmt.building}Corpo`)
      const roof = identifiers.reserveInternal(`${stmt.building}Telhado`)
      const door = identifiers.reserveInternal(`${stmt.building}Porta`)
      const windows = identifiers.reserveInternal(`${stmt.building}Janelas`)
      const windowDummy = identifiers.reserveInternal(`${stmt.building}MatrizJanela`)
      const index = identifiers.reserveInternal(`${stmt.building}IndiceJanela`)
      const lines = [
        `const ${x} = Math.max(-10000, Math.min(10000, Number(${xExpr}) || 0));`,
        `const ${z} = Math.max(-10000, Math.min(10000, Number(${zExpr}) || 0));`,
        `const ${width} = Math.max(0.1, Math.min(1000, Number(${widthExpr}) || 1));`,
        `const ${height} = Math.max(0.1, Math.min(1000, Number(${heightExpr}) || 1));`,
        `const ${depth} = Math.max(0.1, Math.min(1000, Number(${depthExpr}) || 1));`,
        ...(stmt.heightFunction ? [] : [`function ${heightFunction}() { return 0; }`]),
        `const ${building} = new THREE.Group();`,
        `const ${body} = new THREE.Mesh(new THREE.BoxGeometry(${width}, ${height}, ${depth}), new THREE.MeshStandardMaterial({ color: ${color}, roughness: 0.82 }));`,
        `${body}.position.y = ${height} / 2;`,
        `const ${roof} = new THREE.Mesh(new THREE.ConeGeometry(Math.max(${width}, ${depth}) * 0.72, Math.max(1, ${height} * 0.22), 4), new THREE.MeshStandardMaterial({ color: ${roofColor}, roughness: 0.9 }));`,
        `${roof}.position.y = ${height} + Math.max(1, ${height} * 0.11);`,
        `${roof}.rotation.y = Math.PI / 4;`,
        `const ${door} = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.9, ${width} * 0.16), Math.max(1.8, ${height} * 0.24), 0.12), new THREE.MeshStandardMaterial({ color: 5918790 }));`,
        `${door}.position.set(0, Math.max(0.9, ${height} * 0.12), ${depth} / 2 + 0.07);`,
        `const ${windows} = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.9, 0.08), new THREE.MeshBasicMaterial({ color: 11259375 }), 4);`,
        `const ${windowDummy} = new THREE.Object3D();`,
        `for (let ${index} = 0; ${index} < 4; ${index}++) {`,
        `  ${windowDummy}.position.set((${index} % 2 === 0 ? -1 : 1) * ${width} * 0.25, ${height} * (${index} < 2 ? 0.42 : 0.72), ${depth} / 2 + 0.08);`,
        `  ${windowDummy}.updateMatrix();`,
        `  ${windows}.setMatrixAt(${index}, ${windowDummy}.matrix);`,
        `}`,
        `${windows}.instanceMatrix.needsUpdate = true;`,
        `${building}.add(${body});`,
        `${building}.add(${roof});`,
        `${building}.add(${door});`,
        `${building}.add(${windows});`,
        `${building}.position.set(${x}, ${heightFunction}(${x}, ${z}), ${z});`,
        `${building}.userData.szCollider = { shape: "box", width: ${width}, height: ${height}, depth: ${depth}, offsetY: ${height} / 2 };`,
        `${building}.traverse((part) => { part.castShadow = true; part.receiveShadow = true; });`,
        `${scene}.add(${building});`,
      ]
      return lines.map((line) => `${pad}${line}`).join('\n')
    }
    case 'citySetup': {
      const city = identifiers.get(stmt.city)
      const scene = identifiers.get(stmt.scene)
      const heightFunction = identifiers.get(stmt.heightFunction)
      const blocksXExpr = compileExpr(stmt.blocksX, 0, identifiers, recAt(base))
      const blocksZExpr = compileExpr(stmt.blocksZ, 0, identifiers, recAt(base))
      const spacingExpr = compileExpr(stmt.spacing, 0, identifiers, recAt(base))
      const roadWidthExpr = compileExpr(stmt.roadWidth, 0, identifiers, recAt(base))
      const minHeightExpr = compileExpr(stmt.minHeight, 0, identifiers, recAt(base))
      const maxHeightExpr = compileExpr(stmt.maxHeight, 0, identifiers, recAt(base))
      const seedExpr = compileExpr(stmt.seed, 0, identifiers, recAt(base))
      const color = compileExpr(stmt.color, 0, identifiers, recAt(base))
      const roofColor = compileExpr(stmt.roofColor, 0, identifiers, recAt(base))
      const blocksX = identifiers.reserveInternal(`${stmt.city}QuarteiroesX`)
      const blocksZ = identifiers.reserveInternal(`${stmt.city}QuarteiroesZ`)
      const spacing = identifiers.reserveInternal(`${stmt.city}Espacamento`)
      const roadWidth = identifiers.reserveInternal(`${stmt.city}LarguraRua`)
      const minHeight = identifiers.reserveInternal(`${stmt.city}AlturaMinima`)
      const maxHeight = identifiers.reserveInternal(`${stmt.city}AlturaMaxima`)
      const seed = identifiers.reserveInternal(`${stmt.city}Semente`)
      const random = identifiers.reserveInternal(`${stmt.city}Aleatorio`)
      const count = identifiers.reserveInternal(`${stmt.city}Quantidade`)
      const buildings = identifiers.reserveInternal(`${stmt.city}Predios`)
      const roofs = identifiers.reserveInternal(`${stmt.city}Telhados`)
      const roads = identifiers.reserveInternal(`${stmt.city}Ruas`)
      const dummy = identifiers.reserveInternal(`${stmt.city}Matriz`)
      const colliders = identifiers.reserveInternal(`${stmt.city}Colisores`)
      const ix = identifiers.reserveInternal(`${stmt.city}IndiceX`)
      const iz = identifiers.reserveInternal(`${stmt.city}IndiceZ`)
      const index = identifiers.reserveInternal(`${stmt.city}Indice`)
      const x = identifiers.reserveInternal(`${stmt.city}X`)
      const z = identifiers.reserveInternal(`${stmt.city}Z`)
      const ground = identifiers.reserveInternal(`${stmt.city}Chao`)
      const height = identifiers.reserveInternal(`${stmt.city}AlturaPredio`)
      const footprint = identifiers.reserveInternal(`${stmt.city}BasePredio`)
      const roadIndex = identifiers.reserveInternal(`${stmt.city}IndiceRua`)
      const roadStart = identifiers.reserveInternal(`${stmt.city}InicioRua`)
      const roadEnd = identifiers.reserveInternal(`${stmt.city}FimRua`)
      const roadLength = identifiers.reserveInternal(`${stmt.city}ComprimentoRua`)
      const lines = [
        `const ${blocksX} = Math.max(1, Math.min(40, Math.round(Number(${blocksXExpr}) || 1)));`,
        `const ${blocksZ} = Math.max(1, Math.min(40, Math.round(Number(${blocksZExpr}) || 1)));`,
        `const ${spacing} = Math.max(2, Math.min(200, Number(${spacingExpr}) || 14));`,
        `const ${roadWidth} = Math.max(0.5, Math.min(${spacing} * 0.8, Number(${roadWidthExpr}) || 5));`,
        `const ${minHeight} = Math.max(1, Math.min(500, Number(${minHeightExpr}) || 5));`,
        `const ${maxHeight} = Math.max(${minHeight}, Math.min(500, Number(${maxHeightExpr}) || ${minHeight}));`,
        `let ${seed} = (Math.round(Number(${seedExpr}) || 1) >>> 0) || 1;`,
        `function ${random}() { ${seed} = (Math.imul(${seed}, 1664525) + 1013904223) >>> 0; return ${seed} / 4294967296; }`,
        `const ${count} = ${blocksX} * ${blocksZ};`,
        `const ${city} = new THREE.Group();`,
        `const ${buildings} = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: ${color}, roughness: 0.82 }), ${count});`,
        `const ${roofs} = new THREE.InstancedMesh(new THREE.ConeGeometry(0.72, 1, 4), new THREE.MeshStandardMaterial({ color: ${roofColor}, roughness: 0.9 }), ${count});`,
        `const ${roads} = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.06, 1), new THREE.MeshStandardMaterial({ color: 3359829, roughness: 0.96 }), (${blocksZ} + 1) * ${blocksX} + (${blocksX} + 1) * ${blocksZ});`,
        `const ${dummy} = new THREE.Object3D();`,
        `const ${colliders} = [];`,
        `let ${index} = 0;`,
        `for (let ${ix} = 0; ${ix} < ${blocksX}; ${ix}++) {`,
        `  for (let ${iz} = 0; ${iz} < ${blocksZ}; ${iz}++) {`,
        `    const ${x} = (${ix} - (${blocksX} - 1) / 2) * ${spacing};`,
        `    const ${z} = (${iz} - (${blocksZ} - 1) / 2) * ${spacing};`,
        `    const ${ground} = ${heightFunction}(${x}, ${z});`,
        `    const ${height} = ${minHeight} + (${maxHeight} - ${minHeight}) * ${random}();`,
        `    const ${footprint} = (${spacing} - ${roadWidth}) * (0.72 + ${random}() * 0.2);`,
        `    ${dummy}.position.set(${x}, ${ground} + ${height} / 2, ${z});`,
        `    ${dummy}.rotation.set(0, 0, 0);`,
        `    ${dummy}.scale.set(${footprint}, ${height}, ${footprint});`,
        `    ${dummy}.updateMatrix();`,
        `    ${buildings}.setMatrixAt(${index}, ${dummy}.matrix);`,
        `    const roofHeight = Math.max(1, ${height} * 0.08);`,
        `    ${dummy}.position.y = ${ground} + ${height} + roofHeight / 2;`,
        `    ${dummy}.rotation.y = Math.PI / 4;`,
        `    ${dummy}.scale.set(${footprint}, roofHeight, ${footprint});`,
        `    ${dummy}.updateMatrix();`,
        `    ${roofs}.setMatrixAt(${index}, ${dummy}.matrix);`,
        `    ${colliders}.push({ x: ${x}, y: ${ground} + ${height} / 2, z: ${z}, width: ${footprint}, height: ${height}, depth: ${footprint} });`,
        `    ${index} += 1;`,
        `  }`,
        `}`,
        `let ${roadIndex} = 0;`,
        `for (let ${iz} = 0; ${iz} <= ${blocksZ}; ${iz}++) {`,
        `  const ${z} = (${iz} - ${blocksZ} / 2) * ${spacing};`,
        `  for (let ${ix} = 0; ${ix} < ${blocksX}; ${ix}++) {`,
        `    const ${x} = (${ix} - (${blocksX} - 1) / 2) * ${spacing};`,
        `    const ${roadStart} = ${heightFunction}(${x} - ${spacing} / 2, ${z});`,
        `    const ${roadEnd} = ${heightFunction}(${x} + ${spacing} / 2, ${z});`,
        `    const ${roadLength} = Math.hypot(${spacing}, ${roadEnd} - ${roadStart});`,
        `    ${dummy}.position.set(${x}, (${roadStart} + ${roadEnd}) / 2 + 0.03, ${z});`,
        `    ${dummy}.rotation.set(0, 0, Math.atan2(${roadEnd} - ${roadStart}, ${spacing}));`,
        `    ${dummy}.scale.set(${roadLength} + ${roadWidth}, 1, ${roadWidth});`,
        `    ${dummy}.updateMatrix();`,
        `    ${roads}.setMatrixAt(${roadIndex}++, ${dummy}.matrix);`,
        `  }`,
        `}`,
        `for (let ${ix} = 0; ${ix} <= ${blocksX}; ${ix}++) {`,
        `  const ${x} = (${ix} - ${blocksX} / 2) * ${spacing};`,
        `  for (let ${iz} = 0; ${iz} < ${blocksZ}; ${iz}++) {`,
        `    const ${z} = (${iz} - (${blocksZ} - 1) / 2) * ${spacing};`,
        `    const ${roadStart} = ${heightFunction}(${x}, ${z} - ${spacing} / 2);`,
        `    const ${roadEnd} = ${heightFunction}(${x}, ${z} + ${spacing} / 2);`,
        `    const ${roadLength} = Math.hypot(${spacing}, ${roadEnd} - ${roadStart});`,
        `    ${dummy}.position.set(${x}, (${roadStart} + ${roadEnd}) / 2 + 0.03, ${z});`,
        `    ${dummy}.rotation.set(-Math.atan2(${roadEnd} - ${roadStart}, ${spacing}), 0, 0);`,
        `    ${dummy}.scale.set(${roadWidth}, 1, ${roadLength} + ${roadWidth});`,
        `    ${dummy}.updateMatrix();`,
        `    ${roads}.setMatrixAt(${roadIndex}++, ${dummy}.matrix);`,
        `  }`,
        `}`,
        `${buildings}.instanceMatrix.needsUpdate = true;`,
        `${roofs}.instanceMatrix.needsUpdate = true;`,
        `${roads}.instanceMatrix.needsUpdate = true;`,
        `${buildings}.castShadow = true; ${buildings}.receiveShadow = true;`,
        `${roofs}.castShadow = true; ${roofs}.receiveShadow = true;`,
        `${roads}.receiveShadow = true;`,
        `${city}.add(${roads}, ${buildings}, ${roofs});`,
        `${city}.userData.szCityColliders = ${colliders};`,
        `${scene}.add(${city});`,
      ]
      return lines.map((line) => `${pad}${line}`).join('\n')
    }
    case 'physicsLiteSetup': {
      const world = identifiers.get(stmt.world)
      const ground = stmt.heightFunction
        ? `groundHeight: ${identifiers.get(stmt.heightFunction)}, `
        : ''
      const gravity = compileExpr(stmt.gravity, 0, identifiers, recAt(base))
      const maxSubSteps = compileExpr(stmt.maxSubSteps, 0, identifiers, recAt(base))
      return `${pad}const ${world} = createSZPhysicsLite({ ${ground}gravity: ${gravity}, maxSubSteps: ${maxSubSteps} });`
    }
    case 'physicsLiteStaticBox': {
      const world = identifiers.get(stmt.world)
      const args = [stmt.x, stmt.y, stmt.z, stmt.width, stmt.height, stmt.depth]
        .map((value) => compileExpr(value, 0, identifiers, recAt(base)))
        .join(', ')
      return `${pad}${world}.addStaticBox(${JSON.stringify(stmt.id)}, ${args});`
    }
    case 'physicsLiteStaticSphere': {
      const world = identifiers.get(stmt.world)
      const args = [stmt.x, stmt.y, stmt.z, stmt.radius]
        .map((value) => compileExpr(value, 0, identifiers, recAt(base)))
        .join(', ')
      return `${pad}${world}.addStaticSphere(${JSON.stringify(stmt.id)}, ${args});`
    }
    case 'physicsLiteStaticObject':
      return `${pad}${identifiers.get(stmt.world)}.addStaticObject(${JSON.stringify(stmt.id)}, ${identifiers.get(stmt.object)});`
    case 'physicsLiteStaticCity':
      return `${pad}${identifiers.get(stmt.world)}.addStaticCity(${JSON.stringify(stmt.prefix)}, ${identifiers.get(stmt.city)});`
    case 'physicsLiteBody': {
      const world = identifiers.get(stmt.world)
      const object = identifiers.get(stmt.object)
      const width = compileExpr(stmt.width, 0, identifiers, recAt(base))
      const height = compileExpr(stmt.height, 0, identifiers, recAt(base))
      const depth = compileExpr(stmt.depth, 0, identifiers, recAt(base))
      const friction = compileExpr(stmt.friction, 0, identifiers, recAt(base))
      const bounce = compileExpr(stmt.bounce, 0, identifiers, recAt(base))
      return `${pad}${world}.addBody(${JSON.stringify(stmt.id)}, ${object}, { kind: ${JSON.stringify(stmt.kind)}, width: ${width}, height: ${height}, depth: ${depth}, friction: ${friction}, bounce: ${bounce} });`
    }
    case 'physicsLiteMove': {
      const world = identifiers.get(stmt.world)
      const x = compileExpr(stmt.x, 0, identifiers, recAt(base))
      const z = compileExpr(stmt.z, 0, identifiers, recAt(base))
      const speed = compileExpr(stmt.speed, 0, identifiers, recAt(base))
      return `${pad}${world}.moveCharacter(${JSON.stringify(stmt.id)}, ${x}, ${z}, ${speed});`
    }
    case 'physicsLiteJump': {
      const world = identifiers.get(stmt.world)
      const speed = compileExpr(stmt.speed, 0, identifiers, recAt(base))
      return `${pad}${world}.jump(${JSON.stringify(stmt.id)}, ${speed});`
    }
    case 'physicsLiteTrigger': {
      const world = identifiers.get(stmt.world)
      const args = [stmt.x, stmt.y, stmt.z, stmt.width, stmt.height, stmt.depth]
        .map((value) => compileExpr(value, 0, identifiers, recAt(base)))
        .join(', ')
      return `${pad}${world}.addTrigger(${JSON.stringify(stmt.id)}, ${args});`
    }
    case 'physicsLiteStep': {
      const world = identifiers.get(stmt.world)
      const dt = compileExpr(stmt.dt, 0, identifiers, recAt(base))
      return `${pad}${world}.step(${dt});`
    }
    case 'physicsLiteVelocity':
    case 'physicsLiteImpulse':
    case 'physicsLiteTeleport': {
      const method =
        stmt.type === 'physicsLiteVelocity'
          ? 'setVelocity'
          : stmt.type === 'physicsLiteImpulse'
            ? 'impulse'
            : 'teleport'
      const args = [stmt.x, stmt.y, stmt.z]
        .map((value) => compileExpr(value, 0, identifiers, recAt(base)))
        .join(', ')
      return `${pad}${identifiers.get(stmt.world)}.${method}(${JSON.stringify(stmt.id)}, ${args});`
    }
    case 'physicsLiteRemove':
      return `${pad}${identifiers.get(stmt.world)}.remove(${JSON.stringify(stmt.id)});`
    case 'physicsLiteClear':
      return `${pad}${identifiers.get(stmt.world)}.clear();`
    case 'physicsLiteCollisionEvent': {
      const body = compileStatements(
        stmt.body,
        indent + 1,
        identifiers,
        childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
      )
      const callback = lifecycleCallback(
        identifiers,
        `${identifiers.get(stmt.bodyParam)}, ${identifiers.get(stmt.colliderParam)}`,
        body,
        pad,
      )
      return `${pad}${identifiers.get(stmt.world)}.onCollision(${callback});`
    }
    case 'physicsLiteTriggerEvent': {
      const body = compileStatements(
        stmt.body,
        indent + 1,
        identifiers,
        childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
      )
      const callback = lifecycleCallback(
        identifiers,
        `${identifiers.get(stmt.bodyParam)}, ${identifiers.get(stmt.triggerParam)}, ${identifiers.get(stmt.enteringParam)}`,
        body,
        pad,
      )
      return `${pad}${identifiers.get(stmt.world)}.onTrigger(${callback});`
    }
    case 'physicsLiteRaycast': {
      const args = [stmt.ox, stmt.oy, stmt.oz, stmt.dx, stmt.dy, stmt.dz, stmt.maxDistance]
        .map((value) => compileExpr(value, 0, identifiers, recAt(base)))
        .join(', ')
      return `${pad}const ${identifiers.get(stmt.result)} = ${identifiers.get(stmt.world)}.raycast(${args});`
    }
    case 'physicsLiteBodyState':
      return `${pad}const ${identifiers.get(stmt.result)} = ${identifiers.get(stmt.world)}.body(${JSON.stringify(stmt.id)});`
    case 'physicsLiteStats':
      return `${pad}const ${identifiers.get(stmt.result)} = ${identifiers.get(stmt.world)}.stats();`

    case 'rawJS': {
      // Indenta APENAS a 1ª linha física (e só se ela não for vazia). As linhas
      // seguintes ficam verbatim — re-indentar todas inseria o pad DENTRO de
      // template/strings multilinha, corrompendo o conteúdo. No nível raiz (pad
      // vazio) o texto sai byte-a-byte idêntico ao original.
      if (!pad) return stmt.code
      const nl = stmt.code.indexOf('\n')
      const firstLine = nl === -1 ? stmt.code : stmt.code.slice(0, nl)
      if (!firstLine.length) return stmt.code
      return pad + stmt.code
    }
    default: {
      // Espelha o default de `compileExpr`: um statement fora do esquema (ex.:
      // IR de um JSON importado por um estranho) caía pela borda do `switch` e
      // `compileStatementCode` devolvia `undefined`, que vazava como a STRING
      // `"undefined"` no script gerado. A atribuição a `never` é o valor real:
      // uma variante nova de `JSStatement` sem `case` aqui passa a ser ERRO DE
      // COMPILAÇÃO. Em runtime, lança erro tipado e capturável.
      const _never: never = stmt
      throw new GeneratorError(
        `Statement de IR não suportado: ${JSON.stringify((_never as { type?: unknown }).type)}`,
      )
    }
  }

  function gameTwoDStatementToCode(): string {
    const tools: Parameters<typeof textSpriteStatementToCode>[1] = {
      pad,
      id: (name) => identifiers.get(name),
      expression: (value) => compileExpr(value, 0, identifiers, recAt(base)),
      body: (values) =>
        compileStatements(
          values,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        ),
      eventId: () => identifiers.reserveInternal('cliqueSprite'),
    }
    const extensionCode =
      gameTwoDActionToCode(stmt, tools) ?? textSpriteStatementToCode(stmt, tools)
    if (extensionCode !== undefined) return extensionCode
    const classicCode = classicGameTwoDStatementToCode(stmt, {
      pad,
      id: (name) => identifiers.get(name),
      expression: (value) => compileExpr(valueToExpr(value), 0, identifiers, recAt(base)),
      body: (statements) =>
        compileStatements(
          statements,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        ),
    })
    if (classicCode !== undefined) return classicCode
    switch (stmt.type) {
      // Tela cheia na PÁGINA inteira (document.documentElement). Só funciona a partir
      // de um gesto do aluno (clique/tecla) — daí ir dentro de um "Quando ...".

      // Canvas

      // ----- game-2d -----
      case 'g2d:onStart': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        const start = identifiers.reserveInternal('iniciarJogo')
        const id = stmt.__id ?? identifiers.reserveInternal('inicioDoJogo')
        return `${pad}SZGame2D.onStart(function ${start}() {\n${body}\n${pad}}, ${JSON.stringify(id)});`
      }
      case 'g2d:createSprite': {
        const v = identifiers.get(stmt.varName)
        return `${pad}const ${v} = SZGame2D.createSprite({ x: ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, y: ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, w: ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, h: ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))}, color: ${JSON.stringify(stmt.color)} });`
      }
      case 'g2d:drawSprite':
        return `${pad}SZGame2D.drawSprite(${identifiers.get(stmt.ctxVar)}, ${identifiers.get(stmt.spriteVar)});`
      case 'g2d:setPosition':
        return `${pad}SZGame2D.setPosition(${identifiers.get(stmt.spriteVar)}, ${compileExpr(stmt.x, 0, identifiers, recAt(base))}, ${compileExpr(stmt.y, 0, identifiers, recAt(base))});`
      case 'g2d:setVelocity':
        return `${pad}${identifiers.get(stmt.spriteVar)}.vx = ${compileExpr(stmt.vx, 0, identifiers, recAt(base))}; ${identifiers.get(stmt.spriteVar)}.vy = ${compileExpr(stmt.vy, 0, identifiers, recAt(base))};`

      case 'g2d:gameOver':
        return `${pad}SZGame2D.showGameOver(${identifiers.get(stmt.ctxVar)}, ${compileExpr(valueToExpr(stmt.text), 0, identifiers, recAt(base))});`
      case 'g2d:clear':
        return `${pad}SZGame2D.clear();`
      case 'g2d:setGravity':
        return `${pad}SZGame2D.setGravity(${compileExpr(valueToExpr(stmt.value), 0, identifiers, recAt(base))});`
      case 'g2d:applyVelocity':
        return `${pad}SZGame2D.applyVelocity(${identifiers.get(stmt.spriteVar)});`
      case 'g2d:applyGravity':
        return `${pad}SZGame2D.applyGravity(${identifiers.get(stmt.spriteVar)});`
      case 'g2d:bounceOnEdges':
        return `${pad}SZGame2D.bounceOnEdges(${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.ctxVar)});`

      case 'g2d:playSound':
        return `${pad}SZGame2D.playSound(${compileExpr(valueToExpr(stmt.freq), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.durationMs), 0, identifiers, recAt(base))});`
      case 'g2d:playFx':
        return `${pad}SZGame2D.playFx(${JSON.stringify(stmt.fx)});`
      case 'g2d:playMusic':
        return `${pad}SZGame2D.playMusic(${JSON.stringify(stmt.tune)});`

      case 'g2d:loadSound':
        return `${pad}SZGame2D.loadSound(${JSON.stringify(stmt.name)}, ${JSON.stringify(stmt.asset)});`
      case 'g2d:playClip':
        return `${pad}SZGame2D.playClip(${JSON.stringify(stmt.name)});`
      case 'g2d:stopClip':
        return `${pad}SZGame2D.stopClip(${JSON.stringify(stmt.name)});`
      case 'g2d:playTrack':
        return `${pad}SZGame2D.playTrack(${JSON.stringify(stmt.name)});`
      case 'g2d:stopTrack':
        return `${pad}SZGame2D.stopTrack(${stmt.scope ? JSON.stringify(stmt.scope) : ''});`
      case 'g2d:setVolume':
        return `${pad}SZGame2D.setSoundVolume(${compileExpr(valueToExpr(stmt.level), 0, identifiers, recAt(base))});`
      case 'g2d:playNote':
        return `${pad}SZGame2D.playNote(${JSON.stringify(stmt.note)}, ${compileExpr(valueToExpr(stmt.ms), 0, identifiers, recAt(base))});`
      case 'g2d:aimAt':
        return `${pad}SZGame2D.aimAt(${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.targetVar)});`
      case 'g2d:moveToward':
        return `${pad}SZGame2D.moveToward(${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.targetVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'g2d:setHealth':
        return `${pad}SZGame2D.setHealth(${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.amount), 0, identifiers, recAt(base))});`
      case 'g2d:changeHealth':
        return `${pad}SZGame2D.changeHealth(${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.delta), 0, identifiers, recAt(base))});`
      case 'g2d:damageSprite':
        return `${pad}SZGame2D.damageSprite(${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.amount), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.invincibilityFrames), 0, identifiers, recAt(base))});`
      case 'g2d:flipSprite':
        return `${pad}SZGame2D.flipSprite(${identifiers.get(stmt.spriteVar)}, ${JSON.stringify(stmt.dir)});`
      case 'g2d:setOpacity':
        return `${pad}SZGame2D.setOpacity(${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.percent), 0, identifiers, recAt(base))});`
      case 'g2d:setSize':
        return `${pad}SZGame2D.setSize(${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))});`
      case 'g2d:scaleSprite':
        return `${pad}SZGame2D.scaleSprite(${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.factor), 0, identifiers, recAt(base))});`
      case 'g2d:wrapEdges':
        return `${pad}SZGame2D.wrapEdges(${identifiers.get(stmt.spriteVar)});`
      case 'g2d:pruneOld':
        return `${pad}SZGame2D.pruneOld(${identifiers.get(stmt.groupVar)}, ${compileExpr(valueToExpr(stmt.seconds), 0, identifiers, recAt(base))});`
      case 'g2d:pauseGame':
        return `${pad}SZGame2D.pauseGame();`
      case 'g2d:resumeGame':
        return `${pad}SZGame2D.resumeGame();`

      case 'g2d:breakTile':
        return `${pad}SZGame2D.breakTileAtSprite(${identifiers.get(stmt.mapVar)}, ${identifiers.get(stmt.spriteVar)});`
      case 'g2d:setTile':
        return `${pad}SZGame2D.setTileAtSprite(${identifiers.get(stmt.mapVar)}, ${compileExpr(valueToExpr(stmt.index), 0, identifiers, recAt(base))}, ${identifiers.get(stmt.spriteVar)});`
      case 'g2d:bringToFront':
        return `${pad}SZGame2D.bringToFront(${identifiers.get(stmt.groupVar)}, ${identifiers.get(stmt.spriteVar)});`
      case 'g2d:sendToBack':
        return `${pad}SZGame2D.sendToBack(${identifiers.get(stmt.groupVar)}, ${identifiers.get(stmt.spriteVar)});`
      case 'g2d:drawHitbox':
        return `${pad}SZGame2D.drawHitbox(${identifiers.get(stmt.spriteVar)});`
      case 'g2d:showFps':
        return `${pad}SZGame2D.showFps(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))});`
      case 'g2d:onPointer': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        const id = stmt.__id ?? identifiers.reserveInternal('eventoDeClique')
        return `${pad}SZGame2D.onPointer((${identifiers.get(stmt.xName)}, ${identifiers.get(stmt.yName)}) => {\n${body}\n${pad}}, ${JSON.stringify(id)});`
      }
      case 'g2d:onKey': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        const id = stmt.__id ?? identifiers.reserveInternal('eventoDeTecla')
        return `${pad}SZGame2D.onKey(${JSON.stringify(stmt.key)}, () => {\n${body}\n${pad}}, ${JSON.stringify(id)});`
      }
      case 'g2d:onActionPressed': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        const id = stmt.__id ?? identifiers.reserveInternal('eventoDeAcao')
        return `${pad}SZGame2D.onActionPressed(${JSON.stringify(stmt.action)}, () => {\n${body}\n${pad}}, ${JSON.stringify(id)});`
      }
      case 'g2d:onOverlap': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        // Sprites passados como thunks (() => sprite) para resolver no DISPARO, não no
        // registro — assim a ordem dos blocos no topo não causa TDZ (const léxico).
        const id = stmt.__id ?? identifiers.reserveInternal('eventoDeContato')
        return `${pad}SZGame2D.onOverlap(() => ${identifiers.get(stmt.aVar)}, () => ${identifiers.get(stmt.bVar)}, () => {\n${body}\n${pad}}, ${JSON.stringify(id)});`
      }
      case 'g2d:onTouchGroup': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        // Sprite e grupo como thunks, pela mesma razão do onOverlap.
        const id = stmt.__id ?? identifiers.reserveInternal('eventoDeContato')
        return `${pad}SZGame2D.onTouchGroup(() => ${identifiers.get(stmt.spriteVar)}, () => ${identifiers.get(stmt.groupVar)}, (${identifiers.get(stmt.itemName)}) => {\n${body}\n${pad}}, ${JSON.stringify(id)});`
      }
      case 'g2d:onJump': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        // Thunk (() => sprite) pela MESMA razão do onOverlap: o sprite resolve no
        // DISPARO, então declarar o evento antes do sprite não dá TDZ.
        const id = stmt.__id ?? identifiers.reserveInternal('eventoDePulo')
        return `${pad}SZGame2D.onJump(() => ${identifiers.get(stmt.spriteVar)}, () => {
  ${body}
  ${pad}}, ${JSON.stringify(id)});`
      }
      case 'g2d:onAnyInput': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        const id = stmt.__id ?? identifiers.reserveInternal('eventoDeQualquerToque')
        return `${pad}SZGame2D.onAnyInput(() => {
  ${body}
  ${pad}}, ${JSON.stringify(id)});`
      }
      case 'g2d:onLevelEnter': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        const id = stmt.__id ?? identifiers.reserveInternal('eventoDeEntradaNaFase')
        return `${pad}SZGame2D.onLevelEnter(() => ${identifiers.get(stmt.levelVar)}, () => {\n${body}\n${pad}}, ${JSON.stringify(id)});`
      }
      case 'g2d:createImageSprite': {
        const v = identifiers.get(stmt.varName)
        return `${pad}const ${v} = SZGame2D.createSprite({ x: ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, y: ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, w: ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, h: ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))}, image: ${JSON.stringify(stmt.image)} });`
      }
      case 'g2d:setImage':
        return `${pad}SZGame2D.setImage(${identifiers.get(stmt.spriteVar)}, ${JSON.stringify(stmt.image)});`
      case 'g2d:defineShape': {
        // A figura é uma função que RECEBE o ctx (transladado para o canto do
        // sprite). Os blocos de desenho dentro dela usam esse 'ctx'.
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGame2D.defineShape(${JSON.stringify(stmt.shapeName)}, (${identifiers.get('ctx')}) => {\n${body}\n${pad}});`
      }
      case 'g2d:createShapeSprite': {
        const v = identifiers.get(stmt.varName)
        return `${pad}const ${v} = SZGame2D.createShapeSprite(${JSON.stringify(stmt.shapeName)}, { x: ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, y: ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, w: ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, h: ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))} });`
      }
      case 'g2d:setShape':
        return `${pad}SZGame2D.setShape(${identifiers.get(stmt.spriteVar)}, ${JSON.stringify(stmt.shapeName)});`
      case 'g2d:paintRect':
        return `${pad}SZGame2D.paintRect(${identifiers.get(stmt.ctxVar)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.color)});`
      case 'g2d:paintCircle':
        return `${pad}SZGame2D.paintCircle(${identifiers.get(stmt.ctxVar)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.r), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.color)});`
      case 'g2d:paintEllipse':
        return `${pad}SZGame2D.paintEllipse(${identifiers.get(stmt.ctxVar)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.color)});`
      case 'g2d:paintTriangle':
        return `${pad}SZGame2D.paintTriangle(${identifiers.get(stmt.ctxVar)}, ${compileExpr(valueToExpr(stmt.x1), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y1), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x2), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y2), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x3), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y3), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.color)});`
      case 'g2d:paintLine':
        return `${pad}SZGame2D.paintLine(${identifiers.get(stmt.ctxVar)}, ${compileExpr(valueToExpr(stmt.x1), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y1), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x2), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y2), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.color)}, ${compileExpr(valueToExpr(stmt.width), 0, identifiers, recAt(base))});`
      case 'g2d:loadSpritesheet': {
        const v = identifiers.get(stmt.varName)
        return `${pad}const ${v} = SZGame2D.loadSpriteSheet(${JSON.stringify(stmt.image)}, ${compileExpr(valueToExpr(stmt.frameW), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.frameH), 0, identifiers, recAt(base))});`
      }
      case 'g2d:animateSprite':
        return `${pad}SZGame2D.setAnimation(${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.sheetVar)}, ${compileExpr(valueToExpr(stmt.from), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.to), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.fps), 0, identifiers, recAt(base))});`
      case 'g2d:animateOnce':
        return `${pad}SZGame2D.playAnimationOnce(${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.sheetVar)}, ${compileExpr(valueToExpr(stmt.from), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.to), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.fps), 0, identifiers, recAt(base))});`
      case 'g2d:setStateAnim':
        return `${pad}SZGame2D.setStateAnimation(${identifiers.get(stmt.spriteVar)}, ${JSON.stringify(stmt.state)}, ${identifiers.get(stmt.sheetVar)}, ${compileExpr(valueToExpr(stmt.from), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.to), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.fps), 0, identifiers, recAt(base))});`
      case 'g2d:autoAnimate':
        return `${pad}SZGame2D.autoAnimate(${identifiers.get(stmt.spriteVar)});`
      case 'g2d:defineEnemyType':
        // `shape` só entra quando definido — saída byte-idêntica p/ projetos antigos.
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame2D.createEnemyType({ behavior: ${JSON.stringify(stmt.behavior)}, color: ${JSON.stringify(stmt.color)}, image: ${JSON.stringify(stmt.image)},${stmt.shape ? ` shape: ${JSON.stringify(stmt.shape)},` : ''} hp: ${compileExpr(valueToExpr(stmt.hp), 0, identifiers, recAt(base))}, speed: ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))}, dmg: ${compileExpr(valueToExpr(stmt.dmg), 0, identifiers, recAt(base))}, w: ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, h: ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))} });`
      case 'g2d:defineEnemySmart':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame2D.createSmartEnemyType({ smart: ${JSON.stringify(stmt.smart)}, color: ${JSON.stringify(stmt.color)}, image: ${JSON.stringify(stmt.image)},${stmt.shape ? ` shape: ${JSON.stringify(stmt.shape)},` : ''} hp: ${compileExpr(valueToExpr(stmt.hp), 0, identifiers, recAt(base))}, speed: ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))}, dmg: ${compileExpr(valueToExpr(stmt.dmg), 0, identifiers, recAt(base))}, w: ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, h: ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))} });`
      case 'g2d:enemyStateAnim':
        return `${pad}SZGame2D.setEnemyStateAnimation(${identifiers.get(stmt.typeVar)}, ${JSON.stringify(stmt.state)}, ${identifiers.get(stmt.sheetVar)}, ${compileExpr(valueToExpr(stmt.from), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.to), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.fps), 0, identifiers, recAt(base))});`
      case 'g2d:setEnemyTypeParam':
        return `${pad}SZGame2D.setEnemyTypeParam(${identifiers.get(stmt.typeVar)}, ${JSON.stringify(stmt.param)}, ${compileExpr(valueToExpr(stmt.value), 0, identifiers, recAt(base))});`
      case 'g2d:enemyAddBehavior':
        return `${pad}SZGame2D.addEnemyTypeBehavior(${identifiers.get(stmt.typeVar)}, ${JSON.stringify(stmt.behavior)});`
      case 'g2d:spawnEnemy': {
        // Sem nome, a saída é a de sempre (byte-idêntica p/ projeto antigo).
        const soltar = `SZGame2D.spawnEnemy(${identifiers.get(stmt.typeVar)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))});`
        return stmt.varName
          ? `${pad}const ${identifiers.get(stmt.varName)} = ${soltar}`
          : `${pad}${soltar}`
      }
      case 'g2d:updateEnemyType':
        return `${pad}SZGame2D.updateEnemyType(${identifiers.get(stmt.typeVar)}, ${identifiers.get(stmt.ctxVar)}, ${identifiers.get(stmt.targetVar)});`
      case 'g2d:drawEnemyType':
        return `${pad}SZGame2D.drawEnemyType(${identifiers.get(stmt.ctxVar)}, ${identifiers.get(stmt.typeVar)});`
      case 'g2d:onEnemyDefeated': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        const id = stmt.__id ?? identifiers.reserveInternal('eventoDeInimigoDerrotado')
        return `${pad}SZGame2D.onEnemyDefeated(${identifiers.get(stmt.typeVar)}, (${identifiers.get(stmt.itemName)}) => {\n${body}\n${pad}}, ${JSON.stringify(id)});`
      }
      case 'g2d:onEnemyHurt': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        const id = stmt.__id ?? identifiers.reserveInternal('eventoDeInimigoMachucado')
        return `${pad}SZGame2D.onEnemyHurt(${identifiers.get(stmt.typeVar)}, (${identifiers.get(stmt.itemName)}) => {
  ${body}
  ${pad}}, ${JSON.stringify(id)});`
      }
      case 'g2d:onEnemyBeamHit': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGame2D.overlapEnemyBeams(() => ${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.typeVar)}, (${identifiers.get(stmt.itemName)}) => {
  ${body}
  ${pad}});`
      }
      case 'g2d:onEnemyShotHit': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGame2D.overlapEnemyShots(() => ${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.typeVar)}, (${identifiers.get(stmt.itemName)}) => {\n${body}\n${pad}});`
      }
      case 'g2d:hurtByEnemy':
        return `${pad}SZGame2D.hurtByEnemy(${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.enemyVar)});`
      case 'g2d:stompEnemy':
        return `${pad}SZGame2D.stompEnemyType(${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.typeVar)}, ${compileExpr(valueToExpr(stmt.bounce), 0, identifiers, recAt(base))});`
      case 'g2d:drawFrame':
        return `${pad}SZGame2D.drawFrame(${identifiers.get(stmt.ctxVar)}, ${identifiers.get(stmt.sheetVar)}, ${compileExpr(valueToExpr(stmt.index), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))});`
      case 'g2d:platformer':
        return `${pad}SZGame2D.platformer(${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.ctxVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.jump), 0, identifiers, recAt(base))});`
      case 'g2d:platformerWithTerrain':
        return `${pad}SZGame2D.platformerWithTerrain(${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.jump), 0, identifiers, recAt(base))});`
      case 'g2d:jumpWithTerrain':
        return `${pad}SZGame2D.jumpWithTerrain(${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.jump), 0, identifiers, recAt(base))});`
      case 'g2d:topDown':
        return `${pad}SZGame2D.topDown(${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'g2d:flyFree':
        return `${pad}SZGame2D.flyFree(${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'g2d:flap':
        return `${pad}SZGame2D.flap(${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.ctxVar)}, ${compileExpr(valueToExpr(stmt.force), 0, identifiers, recAt(base))});`
      case 'g2d:swim':
        return `${pad}SZGame2D.swim(${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'g2d:followPointer':
        return `${pad}SZGame2D.followPointer(${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'g2d:clampToScreen':
        return `${pad}SZGame2D.clampToScreen(${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.ctxVar)});`
      case 'g2d:flash':
        return `${pad}SZGame2D.flash(${identifiers.get(stmt.ctxVar)}, ${JSON.stringify(stmt.color)});`
      case 'g2d:shake':
        return `${pad}SZGame2D.shake(${identifiers.get(stmt.ctxVar)}, ${compileExpr(valueToExpr(stmt.intensity), 0, identifiers, recAt(base))});`
      case 'g2d:emitParticles':
        return `${pad}SZGame2D.emitParticles(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.count), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.color)});`
      case 'g2d:drawParticles':
        return `${pad}SZGame2D.drawParticles(${identifiers.get(stmt.ctxVar)});`
      case 'g2d:createTileMap': {
        const v = identifiers.get(stmt.varName)
        // `platform` só é emitido quando presente (mapas sem plataforma ficam
        // byte-idênticos aos fixtures antigos).
        const platformPart = stmt.platform ? `, platform: ${JSON.stringify(stmt.platform)}` : ''
        return `${pad}const ${v} = SZGame2D.createTileMap({ image: ${JSON.stringify(stmt.image)}, tile: ${compileExpr(valueToExpr(stmt.tile), 0, identifiers, recAt(base))}, solid: ${JSON.stringify(stmt.solid)}${platformPart}, grid: ${JSON.stringify(stmt.grid)} });`
      }
      case 'g2d:createTileMapFromAsset':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame2D.createTileMapFromAsset(${JSON.stringify(stmt.image)});`
      case 'g2d:fitTileMapToStage':
        return `${pad}SZGame2D.fitTileMapToStage(${identifiers.get(stmt.ctxVar)}, ${identifiers.get(stmt.mapVar)});`
      case 'g2d:placeTileMap':
        return `${pad}SZGame2D.placeTileMap(${identifiers.get(stmt.mapVar)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.size), 0, identifiers, recAt(base))});`
      case 'g2d:drawPreparedTileMap':
        return `${pad}SZGame2D.drawTileMap(${identifiers.get(stmt.ctxVar)}, ${identifiers.get(stmt.mapVar)});`

      case 'g2d:tileMapCollide':
        return `${pad}SZGame2D.collideTileMap(${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.mapVar)});`
      case 'g2d:createWorld':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame2D.createWorld(${compileExpr(valueToExpr(stmt.width), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.height), 0, identifiers, recAt(base))});`
      case 'g2d:createWorldFromTileMap':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame2D.createWorldFromTileMap(${identifiers.get(stmt.mapVar)}, ${compileExpr(valueToExpr(stmt.size), 0, identifiers, recAt(base))});`
      case 'g2d:addTileMapToWorld':
        return `${pad}SZGame2D.addTileMapToWorld(${identifiers.get(stmt.worldVar)}, ${identifiers.get(stmt.mapVar)});`
      case 'g2d:addSolidGroupToWorld':
        return `${pad}SZGame2D.addSolidGroupToWorld(${identifiers.get(stmt.worldVar)}, ${identifiers.get(stmt.groupVar)});`
      case 'g2d:addPlatformGroupToWorld':
        return `${pad}SZGame2D.addPlatformGroupToWorld(${identifiers.get(stmt.worldVar)}, ${identifiers.get(stmt.groupVar)});`
      case 'g2d:addEnemyTypeToWorld':
        return `${pad}SZGame2D.addEnemyTypeToWorld(${identifiers.get(stmt.worldVar)}, ${identifiers.get(stmt.typeVar)});`
      case 'g2d:setWorldEdges':
        return `${pad}SZGame2D.setWorldEdges(${identifiers.get(stmt.worldVar)}, ${JSON.stringify(stmt.edges)});`
      case 'g2d:configureWorldCamera':
        return `${pad}SZGame2D.configureWorldCamera(${identifiers.get(stmt.worldVar)}, ${JSON.stringify(stmt.horizontal)}, ${JSON.stringify(stmt.vertical)}, ${compileExpr(valueToExpr(stmt.deadZoneX), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.deadZoneY), 0, identifiers, recAt(base))});`
      case 'g2d:collideWorld':
        return `${pad}SZGame2D.collideWorld(${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.worldVar)});`
      case 'g2d:followCameraInWorld':
        return `${pad}SZGame2D.followCameraInWorld(${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.worldVar)});`
      case 'g2d:drawWorld':
        return `${pad}SZGame2D.drawWorld(${identifiers.get(stmt.ctxVar)}, ${identifiers.get(stmt.worldVar)});`
      case 'g2d:createLevel':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame2D.createLevel(${identifiers.get(stmt.worldVar)}, ${compileExpr(valueToExpr(stmt.spawnX), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.spawnY), 0, identifiers, recAt(base))});`
      case 'g2d:enterLevel':
        return `${pad}SZGame2D.enterLevel(${identifiers.get(stmt.levelVar)}, ${identifiers.get(stmt.spriteVar)});`
      case 'g2d:resetGroupWithLevel':
        return `${pad}SZGame2D.resetGroupWithLevel(${identifiers.get(stmt.levelVar)}, ${identifiers.get(stmt.groupVar)});`
      case 'g2d:restartLevel':
        return `${pad}SZGame2D.restartLevel(${identifiers.get(stmt.levelVar)}, ${identifiers.get(stmt.spriteVar)});`
      case 'g2d:collideCurrentLevel':
        return `${pad}SZGame2D.collideCurrentLevel(${identifiers.get(stmt.spriteVar)});`
      case 'g2d:followCurrentLevelCamera':
        return `${pad}SZGame2D.followCurrentLevelCamera(${identifiers.get(stmt.spriteVar)});`
      case 'g2d:drawCurrentLevel':
        return `${pad}SZGame2D.drawCurrentLevel(${identifiers.get(stmt.ctxVar)});`
      case 'g2d:collideGroup':
        return `${pad}SZGame2D.collideGroup(${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.groupVar)});`
      case 'g2d:collideSprite':
        return `${pad}SZGame2D.collideSprite(${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.otherVar)});`
      case 'g2d:collidePlatform':
        return `${pad}SZGame2D.collidePlatform(${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.otherVar)});`
      case 'g2d:collidePlatformGroup':
        return `${pad}SZGame2D.collidePlatformGroup(${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.groupVar)});`
      case 'g2d:createGroup':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame2D.createGroup();`
      case 'g2d:allEnemiesGroup':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame2D.createAllEnemiesGroup();`
      // O `const …` só entra quando a criança NOMEOU o sprite (o helper `spawn`
      // já devolve ele) — sem nome, a saída é a mesma de sempre.
      case 'g2d:spawnInGroup':
        return `${pad}${stmt.varName ? `const ${identifiers.get(stmt.varName)} = ` : ''}SZGame2D.spawn(${identifiers.get(stmt.groupVar)}, { x: ${compileExpr(stmt.x, 0, identifiers, recAt(base))}, y: ${compileExpr(stmt.y, 0, identifiers, recAt(base))}, w: ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, h: ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))}, color: ${JSON.stringify(stmt.color)}, vx: ${compileExpr(stmt.vx, 0, identifiers, recAt(base))}, vy: ${compileExpr(stmt.vy, 0, identifiers, recAt(base))} });`
      case 'g2d:spawnImageInGroup':
        return `${pad}${stmt.varName ? `const ${identifiers.get(stmt.varName)} = ` : ''}SZGame2D.spawn(${identifiers.get(stmt.groupVar)}, { x: ${compileExpr(stmt.x, 0, identifiers, recAt(base))}, y: ${compileExpr(stmt.y, 0, identifiers, recAt(base))}, w: ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, h: ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))}, image: ${JSON.stringify(stmt.image)}, vx: ${compileExpr(stmt.vx, 0, identifiers, recAt(base))}, vy: ${compileExpr(stmt.vy, 0, identifiers, recAt(base))} });`
      case 'g2d:spawnBullet':
        return `${pad}SZGame2D.spawnBullet(${identifiers.get(stmt.groupVar)}, { x: ${compileExpr(stmt.x, 0, identifiers, recAt(base))}, y: ${compileExpr(stmt.y, 0, identifiers, recAt(base))}, radius: ${compileExpr(valueToExpr(stmt.radius), 0, identifiers, recAt(base))}, color: ${JSON.stringify(stmt.color)}, vx: ${compileExpr(stmt.vx, 0, identifiers, recAt(base))}, vy: ${compileExpr(stmt.vy, 0, identifiers, recAt(base))} });`
      case 'g2d:arrowsX':
        return `${pad}SZGame2D.arrowsX(${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'g2d:blinkSprite':
        return `${pad}SZGame2D.blink(${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.frames), 0, identifiers, recAt(base))});`
      case 'g2d:updateGroup':
        return `${pad}SZGame2D.updateGroup(${identifiers.get(stmt.groupVar)});`
      case 'g2d:applyGravityToGroup':
        return `${pad}SZGame2D.applyGravityToGroup(${identifiers.get(stmt.groupVar)});`
      case 'g2d:drawGroup':
        return `${pad}SZGame2D.drawGroup(${identifiers.get(stmt.ctxVar)}, ${identifiers.get(stmt.groupVar)});`
      case 'g2d:drawGroupByY':
        return `${pad}SZGame2D.drawGroupByY(${identifiers.get(stmt.ctxVar)}, ${identifiers.get(stmt.groupVar)});`
      case 'g2d:forEachInGroup': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGame2D.forEachInGroup(${identifiers.get(stmt.groupVar)}, (${identifiers.get(stmt.itemName)}) => {\n${body}\n${pad}});`
      }
      case 'g2d:clearGroup':
        return `${pad}SZGame2D.clearGroup(${identifiers.get(stmt.groupVar)});`
      case 'g2d:pruneOffscreen': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGame2D.pruneOffscreen(${identifiers.get(stmt.ctxVar)}, ${identifiers.get(stmt.groupVar)}, 40, (${identifiers.get(stmt.itemName)}) => {\n${body}\n${pad}});`
      }
      case 'g2d:onGroupOverlap': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGame2D.overlapGroups(${identifiers.get(stmt.aGroup)}, ${identifiers.get(stmt.bGroup)}, (${identifiers.get(stmt.aName)}, ${identifiers.get(stmt.bName)}) => {\n${body}\n${pad}});`
      }
      case 'g2d:addToGroup':
        return `${pad}SZGame2D.addToGroup(${identifiers.get(stmt.groupVar)}, ${identifiers.get(stmt.spriteVar)});`
      case 'g2d:removeFromGroup':
        return `${pad}SZGame2D.removeFromGroup(${identifiers.get(stmt.groupVar)}, ${identifiers.get(stmt.spriteVar)});`
      case 'g2d:everyFrames': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        const key = stmt.key ?? identifiers.reserveInternal('cada')
        return [
          `${pad}if (SZGame2D.everyFrames(${JSON.stringify(key)}, ${compileExpr(stmt.n, 0, identifiers, recAt(base))})) {`,
          body,
          `${pad}}`,
        ].join('\n')
      }
      case 'g2d:everySeconds': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        const key = stmt.key ?? identifiers.reserveInternal('cada')
        return [
          `${pad}if (SZGame2D.everySeconds(${JSON.stringify(key)}, ${compileExpr(valueToExpr(stmt.seconds), 0, identifiers, recAt(base))})) {`,
          body,
          `${pad}}`,
        ].join('\n')
      }
      case 'g2d:afterSeconds': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        const key = stmt.key ?? identifiers.reserveInternal('depois')
        return [
          `${pad}if (SZGame2D.afterSeconds(${JSON.stringify(key)}, ${compileExpr(valueToExpr(stmt.seconds), 0, identifiers, recAt(base))})) {`,
          body,
          `${pad}}`,
        ].join('\n')
      }
      case 'g2d:setHitboxScale':
        return `${pad}SZGame2D.setHitboxScale(${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.percent), 0, identifiers, recAt(base))});`
      case 'g2d:drawScore':
        return `${pad}SZGame2D.drawScore(${identifiers.get(stmt.ctxVar)}, ${JSON.stringify(stmt.label)}, ${compileExpr(stmt.value, 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.color)}, ${compileExpr(valueToExpr(stmt.size), 0, identifiers, recAt(base))});`
      case 'g2d:drawLabel':
        return `${pad}SZGame2D.drawLabel(${identifiers.get(stmt.ctxVar)}, ${compileExpr(valueToExpr(stmt.text), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.color)}, ${compileExpr(valueToExpr(stmt.size), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.align)});`

      case 'g2d:drawSpriteHealth':
        return `${pad}SZGame2D.drawSpriteHealth(${identifiers.get(stmt.ctxVar)}, ${identifiers.get(stmt.spriteVar)}, ${JSON.stringify(stmt.style)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.size), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.color)});`
      case 'g2d:drawBar':
        return `${pad}SZGame2D.drawBar(${identifiers.get(stmt.ctxVar)}, ${compileExpr(stmt.value, 0, identifiers, recAt(base))}, ${compileExpr(stmt.max, 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.color)});`
      case 'g2d:setStageDescription':
        return `${pad}SZGame2D.setStageDescription(${JSON.stringify(stmt.description)});`
      case 'g2d:setScene':
        return `${pad}SZGame2D.setScene(${JSON.stringify(stmt.name)});`
      case 'g2d:showScreen':
        return `${pad}SZGame2D.showScreen(${identifiers.get(stmt.ctxVar)}, ${compileExpr(screenTextToExpr(stmt.title), 0, identifiers, recAt(base))}, ${compileExpr(screenTextToExpr(stmt.subtitle), 0, identifiers, recAt(base))}, ${compileExpr(screenTextToExpr(stmt.hint), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.bg)});`
      case 'g2d:restart':
        return `${pad}SZGame2D.restart();`
      case 'g2d:starfield':
        return `${pad}SZGame2D.drawStarfield(${identifiers.get(stmt.ctxVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'g2d:dragX':
        return `${pad}SZGame2D.dragX(${identifiers.get(stmt.spriteVar)});`
      case 'g2d:fitScreen':
        return `${pad}SZGame2D.fitScreen(${compileExpr(valueToExpr(stmt.percent), 0, identifiers, recAt(base))});`
      case 'g2d:stageBorder':
        return `${pad}SZGame2D.showStageBorder(${JSON.stringify(stmt.color)}, ${compileExpr(valueToExpr(stmt.width), 0, identifiers, recAt(base))});`
      case 'g2d:setBackdrop':
        return `${pad}SZGame2D.setBackdrop(${JSON.stringify(stmt.image)});`
      case 'g2d:drawBackdrop':
        return `${pad}SZGame2D.drawBackdrop(${identifiers.get(stmt.ctxVar) ?? stmt.ctxVar}, ${JSON.stringify(stmt.image)});`
      case 'g2d:setupStage':
        return `${pad}SZGame2D.setupStage(${compileExpr(valueToExpr(stmt.width), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.height), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.bg)});`
      case 'g2d:setupFull':
        return `${pad}SZGame2D.setupStageFull(${JSON.stringify(stmt.bg)});`
      case 'g2d:createShip':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame2D.createShip({ x: ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, y: ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, w: ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, h: ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))}, body: ${JSON.stringify(stmt.bodyColor)}, wings: ${JSON.stringify(stmt.wingColor)} });`
      case 'g2d:spawnAsteroid':
        return `${pad}SZGame2D.spawnAsteroid(${identifiers.get(stmt.groupVar)}, { x: ${compileExpr(stmt.x, 0, identifiers, recAt(base))}, y: ${compileExpr(stmt.y, 0, identifiers, recAt(base))}, size: ${compileExpr(valueToExpr(stmt.size), 0, identifiers, recAt(base))}, color: ${JSON.stringify(stmt.color)}, vx: ${compileExpr(stmt.vx, 0, identifiers, recAt(base))}, vy: ${compileExpr(stmt.vy, 0, identifiers, recAt(base))} });`
      case 'g2d:explode':
        return `${pad}SZGame2D.explodeSprite(${identifiers.get(stmt.spriteVar)}, ${JSON.stringify(stmt.color)});`

      case 'g2d:onSpriteGroupOverlap': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGame2D.overlapSpriteGroup(() => ${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.groupVar)}, (${identifiers.get(stmt.itemName)}) => {\n${body}\n${pad}});`
      }
      case 'g2d:steerThrust':
        return `${pad}SZGame2D.steerThrust(${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.turn), 0, identifiers, recAt(base))});`
      case 'g2d:rotateSprite':
        return `${pad}SZGame2D.rotateSprite(${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.deg), 0, identifiers, recAt(base))});`
      case 'g2d:pointSprite':
        return `${pad}SZGame2D.pointSprite(${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.deg), 0, identifiers, recAt(base))});`
      case 'g2d:thrust':
        return `${pad}SZGame2D.thrust(${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.force), 0, identifiers, recAt(base))});`
      case 'g2d:applyFriction':
        return `${pad}SZGame2D.applyFriction(${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.factor), 0, identifiers, recAt(base))});`
      case 'g2d:shootFrom':
        return `${pad}SZGame2D.shootFrom(${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.groupVar)}, { speed: ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))}, color: ${JSON.stringify(stmt.color)} });`
      case 'g2d:spawnAsteroidEdge':
        return `${pad}SZGame2D.spawnAsteroidFromEdge(${identifiers.get(stmt.groupVar)}, { size: ${compileExpr(valueToExpr(stmt.size), 0, identifiers, recAt(base))}, color: ${JSON.stringify(stmt.color)}, speed: ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))} });`
      case 'g2d:jumpOnGround':
        return `${pad}SZGame2D.jumpOnGround(${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.ctxVar)}, ${compileExpr(valueToExpr(stmt.jump), 0, identifiers, recAt(base))});`
      case 'g2d:createDino':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame2D.createDino({ x: ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, y: ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, size: ${compileExpr(valueToExpr(stmt.size), 0, identifiers, recAt(base))}, color: ${JSON.stringify(stmt.color)} });`
      case 'g2d:createStickHero':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame2D.createStickHero({ w: ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, h: ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))}, color: ${JSON.stringify(stmt.color)} });`
      case 'g2d:createStickPath':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame2D.createStickPath(${identifiers.get(stmt.ctxVar)}, { platform: ${JSON.stringify(stmt.platformColor)}, stick: ${JSON.stringify(stmt.stickColor)} });`
      case 'g2d:stickPathScenery':
        return `${pad}SZGame2D.stickPathScenery(${identifiers.get(stmt.pathVar)});`
      case 'g2d:stickPathGrow':
        return `${pad}SZGame2D.stickPathGrow(${identifiers.get(stmt.pathVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'g2d:stickPathDrop':
        return `${pad}SZGame2D.stickPathDrop(${identifiers.get(stmt.pathVar)});`
      case 'g2d:stickPathWalk':
        return `${pad}SZGame2D.stickPathWalk(${identifiers.get(stmt.pathVar)}, ${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'g2d:stickPathDraw':
        return `${pad}SZGame2D.stickPathDraw(${identifiers.get(stmt.pathVar)});`
      case 'g2d:onStickPathCross': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        const id = stmt.__id ?? identifiers.reserveInternal('eventoDeAtravessar')
        return `${pad}SZGame2D.stickPathOnCross(${identifiers.get(stmt.pathVar)}, () => {\n${body}\n${pad}}, ${JSON.stringify(id)});`
      }
      case 'g2d:onStickPathPerfect': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        const id = stmt.__id ?? identifiers.reserveInternal('eventoDeAcertoPerfeito')
        return `${pad}SZGame2D.stickPathOnPerfect(${identifiers.get(stmt.pathVar)}, () => {\n${body}\n${pad}}, ${JSON.stringify(id)});`
      }
      case 'g2d:createBalloon':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame2D.createBalloon({ x: ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, y: ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, w: ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, h: ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))}, body: ${JSON.stringify(stmt.color)}, basket: ${JSON.stringify(stmt.basketColor)} });`
      case 'g2d:createBalloonPath':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame2D.createBalloonPath(${identifiers.get(stmt.ctxVar)});`
      case 'g2d:balloonPathScenery':
        return `${pad}SZGame2D.balloonPathScenery(${identifiers.get(stmt.pathVar)});`
      case 'g2d:balloonFire':
        return `${pad}SZGame2D.balloonFire(${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.force), 0, identifiers, recAt(base))});`
      case 'g2d:balloonFly':
        return `${pad}SZGame2D.balloonFly(${identifiers.get(stmt.spriteVar)});`
      case 'g2d:balloonPathScroll':
        return `${pad}SZGame2D.balloonPathScroll(${identifiers.get(stmt.pathVar)}, ${identifiers.get(stmt.spriteVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'g2d:onBalloonPathTreeHit': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        const id = stmt.__id ?? identifiers.reserveInternal('eventoDeBaterNaArvore')
        return `${pad}SZGame2D.balloonPathOnTreeHit(${identifiers.get(stmt.pathVar)}, () => {\n${body}\n${pad}}, ${JSON.stringify(id)});`
      }
      case 'g2d:controlDino':
        return `${pad}SZGame2D.controlDino(${identifiers.get(stmt.spriteVar)}, ${identifiers.get(stmt.ctxVar)}, ${compileExpr(valueToExpr(stmt.jump), 0, identifiers, recAt(base))});`
      case 'g2d:spawnObstacle':
        return `${pad}SZGame2D.spawnObstacle(${identifiers.get(stmt.groupVar)}, ${identifiers.get(stmt.ctxVar)}, { type: ${JSON.stringify(stmt.shape)}, x: ${compileExpr(stmt.x, 0, identifiers, recAt(base))}, size: ${compileExpr(valueToExpr(stmt.size), 0, identifiers, recAt(base))}, vx: ${compileExpr(stmt.vx, 0, identifiers, recAt(base))} });`
      case 'g2d:spawnEgg':
        return `${pad}SZGame2D.spawnEgg(${identifiers.get(stmt.groupVar)}, { x: ${compileExpr(stmt.x, 0, identifiers, recAt(base))}, y: ${compileExpr(stmt.y, 0, identifiers, recAt(base))}, vx: ${compileExpr(stmt.vx, 0, identifiers, recAt(base))} });`
      case 'g2d:forest':
        return `${pad}SZGame2D.drawForest(${identifiers.get(stmt.ctxVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`

      case 'g2d:createCity':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame2D.createCity();`
      case 'g2d:drawCity':
        return `${pad}SZGame2D.drawCity(${identifiers.get(stmt.ctxVar)}, ${identifiers.get(stmt.cityVar)});`
      case 'g2d:placeThrower':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame2D.placeThrower(${identifiers.get(stmt.cityVar)}, { side: ${JSON.stringify(stmt.side)}, color: ${JSON.stringify(stmt.color)} });`
      case 'g2d:newWind':
        return `${pad}SZGame2D.newWind(${identifiers.get(stmt.cityVar)});`
      case 'g2d:drawWind':
        return `${pad}SZGame2D.drawWind(${identifiers.get(stmt.ctxVar)}, ${identifiers.get(stmt.cityVar)});`
      case 'g2d:aimDrag':
        return `${pad}SZGame2D.aimDrag(${identifiers.get(stmt.ctxVar)}, ${identifiers.get(stmt.throwerVar)});`
      case 'g2d:throwBanana':
        return `${pad}SZGame2D.throwBanana(${identifiers.get(stmt.throwerVar)}, ${identifiers.get(stmt.cityVar)});`
      case 'g2d:updateBanana':
        return `${pad}SZGame2D.updateBanana(${identifiers.get(stmt.cityVar)});`
      case 'g2d:drawBanana':
        return `${pad}SZGame2D.drawBanana(${identifiers.get(stmt.ctxVar)}, ${identifiers.get(stmt.cityVar)});`

      case 'g2d:computerTurn':
        return `${pad}SZGame2D.computerTurn(${identifiers.get(stmt.throwerVar)}, ${identifiers.get(stmt.cityVar)}, ${identifiers.get(stmt.enemyVar)});`
      case 'g2d:drawAimReadout':
        return `${pad}SZGame2D.drawAimReadout(${identifiers.get(stmt.ctxVar)});`
      case 'g2d:updateEachFrame': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        const update = identifiers.reserveInternal('update')
        const id = stmt.__id ?? identifiers.reserveInternal('quadroDoJogo')
        return [
          `${pad}SZGame2D.gameLoop(function ${update}() {`,
          body,
          `${pad}}, ${JSON.stringify(id)});`,
        ].join('\n')
      }
      default:
        throw new GeneratorError(`Statement de extensão sem gerador: ${stmt.type}`)
    }
  }

  function gameThreeDStatementToCode(): string {
    switch (stmt.type) {
      case 'g3d:createScene':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame3D.createScene(${JSON.stringify(stmt.canvasId)});`
      case 'g3d:createFullscreenScene':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame3D.createFullscreenScene(${JSON.stringify(stmt.bg)}${stmt.kit ? `, ${JSON.stringify(stmt.kit)}` : ''});`
      case 'g3d:setBackground':
        return `${pad}SZGame3D.setBackground(${identifiers.get(stmt.worldVar)}, ${JSON.stringify(stmt.color)});`
      case 'g3d:setCameraPosition':
        return `${pad}SZGame3D.setCameraPosition(${identifiers.get(stmt.worldVar)}, ${compileExpr(stmt.x, 0, identifiers, recAt(base))}, ${compileExpr(stmt.y, 0, identifiers, recAt(base))}, ${compileExpr(stmt.z, 0, identifiers, recAt(base))});`
      case 'g3d:createBox':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame3D.createBox(${identifiers.get(stmt.worldVar)}, { size: ${compileExpr(valueToExpr(stmt.size), 0, identifiers, recAt(base))}, color: ${JSON.stringify(stmt.color)} });`
      case 'g3d:createSphere':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame3D.createSphere(${identifiers.get(stmt.worldVar)}, { radius: ${compileExpr(valueToExpr(stmt.radius), 0, identifiers, recAt(base))}, color: ${JSON.stringify(stmt.color)} });`
      case 'g3d:setPosition':
        return `${pad}SZGame3D.setPosition(${identifiers.get(stmt.objVar)}, ${compileExpr(stmt.x, 0, identifiers, recAt(base))}, ${compileExpr(stmt.y, 0, identifiers, recAt(base))}, ${compileExpr(stmt.z, 0, identifiers, recAt(base))});`
      case 'g3d:setRotation':
        return `${pad}SZGame3D.setRotation(${identifiers.get(stmt.objVar)}, ${compileExpr(stmt.x, 0, identifiers, recAt(base))}, ${compileExpr(stmt.y, 0, identifiers, recAt(base))}, ${compileExpr(stmt.z, 0, identifiers, recAt(base))});`
      case 'g3d:animate': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGame3D.animate(${identifiers.get(stmt.worldVar)}, () => {\n${body}\n${pad}});`
      }
      case 'g3d:createBlock':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame3D.createBlock(${identifiers.get(stmt.worldVar)}, { width: ${compileExpr(valueToExpr(stmt.width), 0, identifiers, recAt(base))}, height: ${compileExpr(valueToExpr(stmt.height), 0, identifiers, recAt(base))}, depth: ${compileExpr(valueToExpr(stmt.depth), 0, identifiers, recAt(base))}, color: ${JSON.stringify(stmt.color)} });`
      case 'g3d:setVelocity':
        return `${pad}SZGame3D.setVelocity(${identifiers.get(stmt.objVar)}, ${compileExpr(stmt.x, 0, identifiers, recAt(base))}, ${compileExpr(stmt.y, 0, identifiers, recAt(base))}, ${compileExpr(stmt.z, 0, identifiers, recAt(base))});`
      case 'g3d:jump':
        return `${pad}SZGame3D.jump(${identifiers.get(stmt.objVar)}, ${compileExpr(stmt.force, 0, identifiers, recAt(base))});`
      case 'g3d:applyGravity':
        return `${pad}SZGame3D.applyGravity(${identifiers.get(stmt.objVar)}, ${identifiers.get(stmt.groundVar)});`
      case 'g3d:topDown':
        return `${pad}SZGame3D.topDown(${identifiers.get(stmt.objVar)}, ${compileExpr(stmt.speed, 0, identifiers, recAt(base))});`
      case 'g3d:walkArea':
        return `${pad}SZGame3D.walkArea(${identifiers.get(stmt.objVar)}, ${compileExpr(stmt.minX, 0, identifiers, recAt(base))}, ${compileExpr(stmt.maxX, 0, identifiers, recAt(base))}, ${compileExpr(stmt.minZ, 0, identifiers, recAt(base))}, ${compileExpr(stmt.maxZ, 0, identifiers, recAt(base))});`
      case 'g3d:frameScene':
        return `${pad}SZGame3D.frameScene(${identifiers.get(stmt.worldVar)}, ${compileExpr(stmt.width, 0, identifiers, recAt(base))}, ${compileExpr(stmt.height, 0, identifiers, recAt(base))}, ${compileExpr(stmt.depth, 0, identifiers, recAt(base))});`
      case 'g3d:onTouch': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGame3D.onTouch(${identifiers.get(stmt.objVar)}, ${identifiers.get(stmt.otherVar)}, () => {\n${body}\n${pad}});`
      }
      case 'g3d:walkAnimations':
        return `${pad}SZGame3D.walkAnimations(${identifiers.get(stmt.objVar)}, ${JSON.stringify(stmt.idle)}, ${JSON.stringify(stmt.walking)});`
      case 'g3d:controlWithKeys':
        return `${pad}SZGame3D.controlWithKeys(${identifiers.get(stmt.objVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'g3d:setScale':
        return `${pad}SZGame3D.setScale(${identifiers.get(stmt.objVar)}, ${compileExpr(stmt.factor, 0, identifiers, recAt(base))});`
      case 'g3d:cameraMode':
        return `${pad}SZGame3D.cameraMode(${identifiers.get(stmt.worldVar)}, ${JSON.stringify(stmt.mode)}, ${stmt.objVar ? identifiers.get(stmt.objVar) : 'null'});`
      case 'g3d:cameraDistance':
        return `${pad}SZGame3D.cameraDistance(${identifiers.get(stmt.worldVar)}, ${compileExpr(valueToExpr(stmt.dist), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.height), 0, identifiers, recAt(base))});`
      case 'g3d:createGroup':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame3D.createGroup();`
      case 'g3d:spawnEnemy':
        return `${pad}SZGame3D.spawnEnemy(${identifiers.get(stmt.worldVar)}, ${identifiers.get(stmt.groupVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'g3d:updateGroup':
        return `${pad}SZGame3D.updateGroup(${identifiers.get(stmt.groupVar)}, ${identifiers.get(stmt.groundVar)});`
      case 'g3d:updateGroupNoGravity':
        return `${pad}SZGame3D.updateGroupNoGravity(${identifiers.get(stmt.groupVar)});`
      case 'g3d:removeFromGroup':
        return `${pad}SZGame3D.removeFromGroup(${identifiers.get(stmt.groupVar)}, ${identifiers.get(stmt.objVar)});`
      case 'g3d:clearGroup':
        return `${pad}SZGame3D.clearGroup(${identifiers.get(stmt.groupVar)});`
      case 'g3d:createCrossingScene':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame3D.createCrossingScene(${JSON.stringify(stmt.canvasId)});`
      case 'g3d:createCrosser':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame3D.createCrosser(${identifiers.get(stmt.worldVar)}, { color: ${JSON.stringify(stmt.color)} });`
      case 'g3d:crosserMove':
        return `${pad}SZGame3D.crosserMove(${identifiers.get(stmt.objVar)}, ${JSON.stringify(stmt.direction)});`
      case 'g3d:crosserStep':
        return `${pad}SZGame3D.crosserStep(${identifiers.get(stmt.objVar)}, ${identifiers.get(stmt.worldVar)});`
      case 'g3d:crosserReset':
        return `${pad}SZGame3D.crosserReset(${identifiers.get(stmt.objVar)}, ${identifiers.get(stmt.worldVar)});`
      case 'g3d:addRow':
        return `${pad}SZGame3D.addRow(${identifiers.get(stmt.worldVar)}, ${compileExpr(stmt.rowIndex, 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.kind)}, ${JSON.stringify(stmt.direction)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'g3d:generateRows':
        return `${pad}SZGame3D.generateRows(${identifiers.get(stmt.worldVar)}, ${compileExpr(valueToExpr(stmt.count), 0, identifiers, recAt(base))});`
      case 'g3d:moveTraffic':
        return `${pad}SZGame3D.moveTraffic(${identifiers.get(stmt.worldVar)});`
      case 'g3d:gridStep':
        return `${pad}SZGame3D.gridStep(${identifiers.get(stmt.objVar)});`
      case 'g3d:gridMove':
        return `${pad}SZGame3D.gridMove(${identifiers.get(stmt.objVar)}, ${JSON.stringify(stmt.direction)});`
      case 'g3d:moveAcross':
        return `${pad}SZGame3D.moveAcross(${identifiers.get(stmt.groupVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.min), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.max), 0, identifiers, recAt(base))});`
      case 'g3d:gridPosition':
        return `${pad}SZGame3D.gridPosition(${identifiers.get(stmt.objVar)}, ${compileExpr(stmt.row, 0, identifiers, recAt(base))}, ${compileExpr(stmt.col, 0, identifiers, recAt(base))});`
      case 'g3d:moveInCircle':
        return `${pad}SZGame3D.moveInCircle(${identifiers.get(stmt.objVar)}, ${compileExpr(valueToExpr(stmt.radius), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'g3d:createRaceScene':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame3D.createRaceScene(${JSON.stringify(stmt.canvasId)});`
      case 'g3d:createRaceTrack':
        return `${pad}SZGame3D.createRaceTrack(${identifiers.get(stmt.worldVar)});`
      case 'g3d:createRaceCar':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame3D.createRaceCar(${identifiers.get(stmt.worldVar)}, { color: ${JSON.stringify(stmt.color)} });`
      case 'g3d:raceStep':
        return `${pad}SZGame3D.raceStep(${identifiers.get(stmt.objVar)}, ${identifiers.get(stmt.worldVar)});`
      case 'g3d:raceControl':
        return `${pad}SZGame3D.raceControl(${identifiers.get(stmt.objVar)}, ${JSON.stringify(stmt.mode)});`
      case 'g3d:runRivals':
        return `${pad}SZGame3D.runRivals(${identifiers.get(stmt.worldVar)});`
      case 'g3d:raceReset':
        return `${pad}SZGame3D.raceReset(${identifiers.get(stmt.objVar)}, ${identifiers.get(stmt.worldVar)});`
      case 'g3d:fall':
        return `${pad}SZGame3D.fall(${identifiers.get(stmt.objVar)});`
      case 'g3d:slideBetween':
        return `${pad}SZGame3D.slideBetween(${identifiers.get(stmt.objVar)}, ${JSON.stringify(stmt.axis)}, ${compileExpr(valueToExpr(stmt.min), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.max), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'g3d:spin':
        return `${pad}SZGame3D.spin(${identifiers.get(stmt.objVar)}, ${JSON.stringify(stmt.axis)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'g3d:createStackScene':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame3D.createStackScene(${JSON.stringify(stmt.canvasId)});`
      case 'g3d:createStackTower':
        return `${pad}SZGame3D.createStackTower(${identifiers.get(stmt.worldVar)});`
      case 'g3d:stackDrop':
        return `${pad}SZGame3D.stackDrop(${identifiers.get(stmt.worldVar)});`
      case 'g3d:stackStep':
        return `${pad}SZGame3D.stackStep(${identifiers.get(stmt.worldVar)});`
      case 'g3d:stackReset':
        return `${pad}SZGame3D.stackReset(${identifiers.get(stmt.worldVar)});`
      case 'g3d:moveBy':
        return `${pad}SZGame3D.moveBy(${identifiers.get(stmt.objVar)}, ${compileExpr(stmt.x, 0, identifiers, recAt(base))}, ${compileExpr(stmt.y, 0, identifiers, recAt(base))}, ${compileExpr(stmt.z, 0, identifiers, recAt(base))});`
      case 'g3d:rotateBy':
        return `${pad}SZGame3D.rotateBy(${identifiers.get(stmt.objVar)}, ${JSON.stringify(stmt.axis)}, ${compileExpr(stmt.amount, 0, identifiers, recAt(base))});`
      case 'g3d:moveTowards':
        return `${pad}SZGame3D.moveTowards(${identifiers.get(stmt.objVar)}, ${compileExpr(stmt.x, 0, identifiers, recAt(base))}, ${compileExpr(stmt.y, 0, identifiers, recAt(base))}, ${compileExpr(stmt.z, 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.factor), 0, identifiers, recAt(base))});`
      case 'g3d:lookAtObject':
        return `${pad}SZGame3D.lookAtObject(${identifiers.get(stmt.aVar)}, ${identifiers.get(stmt.bVar)});`
      case 'g3d:lookAtPoint':
        return `${pad}SZGame3D.lookAtPoint(${identifiers.get(stmt.objVar)}, ${compileExpr(stmt.x, 0, identifiers, recAt(base))}, ${compileExpr(stmt.y, 0, identifiers, recAt(base))}, ${compileExpr(stmt.z, 0, identifiers, recAt(base))});`
      case 'g3d:moveForward':
        return `${pad}SZGame3D.moveForward(${identifiers.get(stmt.objVar)}, ${compileExpr(stmt.dist, 0, identifiers, recAt(base))});`
      case 'g3d:faceVelocity':
        return `${pad}SZGame3D.faceVelocity(${identifiers.get(stmt.objVar)});`
      case 'g3d:body':
        return `${pad}SZGame3D.body(${identifiers.get(stmt.objVar)}, ${compileExpr(valueToExpr(stmt.gravity), 0, identifiers, recAt(base))});`
      case 'g3d:stepBody':
        return `${pad}SZGame3D.stepBody(${identifiers.get(stmt.objVar)}, ${identifiers.get(stmt.worldVar)});`
      case 'g3d:setSolid':
        return `${pad}SZGame3D.setSolid(${identifiers.get(stmt.objVar)});`
      case 'g3d:platformerControls':
        return `${pad}SZGame3D.platformerControls(${identifiers.get(stmt.objVar)}, ${identifiers.get(stmt.worldVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.jump), 0, identifiers, recAt(base))});`
      case 'g3d:fpsControls':
        return `${pad}SZGame3D.fpsControls(${identifiers.get(stmt.objVar)}, ${identifiers.get(stmt.worldVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'g3d:resolveCollision':
        return `${pad}SZGame3D.resolveCollision(${identifiers.get(stmt.aVar)}, ${identifiers.get(stmt.bVar)});`
      case 'g3d:classicPlatformer':
        return `${pad}SZGame3D.classicPlatformer(${identifiers.get(stmt.objVar)}, ${identifiers.get(stmt.worldVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.jump), 0, identifiers, recAt(base))});`
      case 'g3d:forEachHit': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGame3D.forEachHit(${identifiers.get(stmt.objVar)}, ${JSON.stringify(stmt.side)}, (${identifiers.get(stmt.itemName)}) => {\n${body}\n${pad}});`
      }
      case 'g3d:objectFlag': {
        const alvo = identifiers.get(stmt.objVar)
        if (stmt.flag === 'carregar') return `${pad}SZGame3D.carryRiders(${alvo});`
        if (stmt.flag === 'atravessavel') return `${pad}SZGame3D.passUnder(${alvo});`
        if (stmt.flag === 'sem-sombra') return `${pad}SZGame3D.noShadow(${alvo});`
        return `${pad}SZGame3D.paintPattern(${alvo}, ${JSON.stringify(stmt.pattern ?? 'xadrez')}, ${JSON.stringify(stmt.colorA ?? '#c8c8c8')}, ${JSON.stringify(stmt.colorB ?? '#585858')});`
      }
      case 'g3d:setObjectValue':
        return `${pad}SZGame3D.setObjectValue(${identifiers.get(stmt.objVar)}, ${JSON.stringify(stmt.key)}, ${compileExpr(valueToExpr(stmt.value), 0, identifiers, recAt(base))});`
      case 'g3d:createPlatformScene':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame3D.createPlatformScene(${JSON.stringify(stmt.canvasId)});`
      case 'g3d:createHero':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame3D.createHero(${identifiers.get(stmt.worldVar)}, ${JSON.stringify(stmt.color)});`
      case 'g3d:stage': {
        const w = identifiers.get(stmt.worldVar)
        if (stmt.op === 'tema')
          return `${pad}SZGame3D.setStageTheme(${w}, ${JSON.stringify(stmt.text ?? 'dia')});`
        if (stmt.op === 'montar') {
          const mapa = compileExpr(valueToExpr(stmt.a ?? ''), 0, identifiers, recAt(base))
          return `${pad}SZGame3D.loadStage(${w}, ${mapa});`
        }
        if (stmt.op === 'limpar') return `${pad}SZGame3D.clearStage(${w});`
        if (stmt.op === 'recomecar') return `${pad}SZGame3D.stageReset(${w});`
        if (stmt.op === 'numero') {
          const a = compileExpr(valueToExpr(stmt.a ?? 1), 0, identifiers, recAt(base))
          const b = compileExpr(valueToExpr(stmt.b ?? 1), 0, identifiers, recAt(base))
          return `${pad}SZGame3D.setStageNumber(${w}, ${a}, ${b});`
        }
        throw new GeneratorError(`Operação de fase 3D desconhecida: ${String(stmt.op)}`)
      }
      case 'g3d:stageFrame': {
        const alvo = identifiers.get(stmt.objVar)
        const cena = identifiers.get(stmt.worldVar)
        if (stmt.op === 'passo') return `${pad}SZGame3D.stageStep(${cena}, ${alvo});`
        if (stmt.op === 'camera') return `${pad}SZGame3D.sideCamera(${cena}, ${alvo});`
        return `${pad}SZGame3D.shootFire(${cena}, ${alvo});`
      }
      case 'g3d:onStage': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGame3D.onStageEvent(${identifiers.get(stmt.worldVar)}, ${JSON.stringify(stmt.event)}, () => {
${body}
${pad}});`
      }
      case 'g3d:cameraLookAt':
        return `${pad}SZGame3D.cameraLookAt(${identifiers.get(stmt.worldVar)}, ${identifiers.get(stmt.objVar)});`
      case 'g3d:setFOV':
        return `${pad}SZGame3D.setFOV(${identifiers.get(stmt.worldVar)}, ${compileExpr(valueToExpr(stmt.deg), 0, identifiers, recAt(base))});`
      case 'g3d:createCylinder':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame3D.createCylinder(${identifiers.get(stmt.worldVar)}, { radius: ${compileExpr(valueToExpr(stmt.radius), 0, identifiers, recAt(base))}, height: ${compileExpr(valueToExpr(stmt.height), 0, identifiers, recAt(base))}, color: ${JSON.stringify(stmt.color)} });`
      case 'g3d:createCone':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame3D.createCone(${identifiers.get(stmt.worldVar)}, { radius: ${compileExpr(valueToExpr(stmt.radius), 0, identifiers, recAt(base))}, height: ${compileExpr(valueToExpr(stmt.height), 0, identifiers, recAt(base))}, color: ${JSON.stringify(stmt.color)} });`
      case 'g3d:createPlane':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame3D.createPlane(${identifiers.get(stmt.worldVar)}, { width: ${compileExpr(valueToExpr(stmt.width), 0, identifiers, recAt(base))}, depth: ${compileExpr(valueToExpr(stmt.depth), 0, identifiers, recAt(base))}, color: ${JSON.stringify(stmt.color)} });`
      case 'g3d:createTorus':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame3D.createTorus(${identifiers.get(stmt.worldVar)}, { radius: ${compileExpr(valueToExpr(stmt.radius), 0, identifiers, recAt(base))}, tube: ${compileExpr(valueToExpr(stmt.tube), 0, identifiers, recAt(base))}, color: ${JSON.stringify(stmt.color)} });`
      case 'g3d:createModel':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame3D.createModel(${identifiers.get(stmt.worldVar)});`
      case 'g3d:createModelFile':
        return `${pad}const ${identifiers.get(stmt.varName)} = SZGame3D.createModelFile(${identifiers.get(stmt.worldVar)}, ${JSON.stringify(stmt.asset)}, ${compileExpr(valueToExpr(stmt.size), 0, identifiers, recAt(base))});`
      case 'g3d:skyPhoto':
        return `${pad}SZGame3D.skyPhoto(${identifiers.get(stmt.worldVar)}, ${JSON.stringify(stmt.asset)});`
      case 'g3d:loadScene':
        return `${pad}SZGame3D.loadScene(${identifiers.get(stmt.worldVar)}, ${JSON.stringify(stmt.asset)});`
      case 'g3d:sceneStart':
        return `${pad}SZGame3D.sceneStart(${identifiers.get(stmt.objVar)});`
      case 'g3d:setColor':
        return `${pad}SZGame3D.setColor(${identifiers.get(stmt.objVar)}, ${JSON.stringify(stmt.color)});`
      case 'g3d:setOpacity':
        return `${pad}SZGame3D.setOpacity(${identifiers.get(stmt.objVar)}, ${compileExpr(valueToExpr(stmt.opacity), 0, identifiers, recAt(base))});`
      case 'g3d:setMaterial':
        return `${pad}SZGame3D.setMaterial(${identifiers.get(stmt.objVar)}, ${JSON.stringify(stmt.kind)});`
      case 'g3d:setTexture': {
        const times =
          stmt.repeat === undefined
            ? ''
            : `, ${compileExpr(valueToExpr(stmt.repeat), 0, identifiers, recAt(base))}`
        return `${pad}SZGame3D.setTexture(${identifiers.get(stmt.objVar)}, ${JSON.stringify(stmt.asset)}${times});`
      }
      case 'g3d:modelAnimation':
        return stmt.op === 'parar'
          ? `${pad}SZGame3D.stopAnimation(${identifiers.get(stmt.objVar)});`
          : `${pad}SZGame3D.playAnimation(${identifiers.get(stmt.objVar)}, ${JSON.stringify(stmt.clip ?? '')}, ${JSON.stringify(stmt.mode ?? 'repetir')});`
      case 'g3d:setVisible':
        return `${pad}SZGame3D.setVisible(${identifiers.get(stmt.objVar)}, ${JSON.stringify(stmt.mode)});`
      case 'g3d:removeObject':
        return `${pad}SZGame3D.remove(${identifiers.get(stmt.worldVar)}, ${identifiers.get(stmt.objVar)});`
      case 'g3d:addToModel':
        return `${pad}SZGame3D.addToModel(${identifiers.get(stmt.modelVar)}, ${identifiers.get(stmt.partVar)});`
      case 'g3d:addAmbientLight':
        return `${pad}SZGame3D.addAmbientLight(${identifiers.get(stmt.worldVar)}, ${JSON.stringify(stmt.color)}, ${compileExpr(valueToExpr(stmt.intensity), 0, identifiers, recAt(base))});`
      case 'g3d:addSunLight':
        return `${pad}SZGame3D.addSunLight(${identifiers.get(stmt.worldVar)}, ${JSON.stringify(stmt.color)}, ${compileExpr(valueToExpr(stmt.intensity), 0, identifiers, recAt(base))});`
      case 'g3d:addPointLight':
        return `${pad}SZGame3D.addPointLight(${identifiers.get(stmt.worldVar)}, ${JSON.stringify(stmt.color)}, ${compileExpr(valueToExpr(stmt.intensity), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}${stmt.shadow ? ', "com-sombra"' : ''});`
      case 'g3d:setFog':
        return `${pad}SZGame3D.setFog(${identifiers.get(stmt.worldVar)}, ${JSON.stringify(stmt.color)}, ${compileExpr(valueToExpr(stmt.near), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.far), 0, identifiers, recAt(base))});`
      case 'g3d:setSky':
        return `${pad}SZGame3D.setSky(${identifiers.get(stmt.worldVar)}, ${JSON.stringify(stmt.top)}, ${JSON.stringify(stmt.bottom)});`
      case 'g3d:setShadows':
        return `${pad}SZGame3D.setShadows(${identifiers.get(stmt.worldVar)}, ${JSON.stringify(stmt.mode)});`
      case 'g3d:spawnCopy':
        return `${pad}SZGame3D.spawnCopy(${identifiers.get(stmt.groupVar)}, ${identifiers.get(stmt.originalVar)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))});`
      case 'g3d:forEachInGroup': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGame3D.forEachInGroup(${identifiers.get(stmt.groupVar)}, (${identifiers.get(stmt.itemName)}) => {\n${body}\n${pad}});`
      }
      case 'g3d:pruneOffscreen': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGame3D.pruneOffscreen(${identifiers.get(stmt.worldVar)}, ${identifiers.get(stmt.groupVar)}, (${identifiers.get(stmt.itemName)}) => {\n${body}\n${pad}});`
      }
      case 'g3d:everySeconds': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGame3D.everySecondsLoop(${compileExpr(valueToExpr(stmt.secs), 0, identifiers, recAt(base))}, () => {\n${body}\n${pad}});`
      }
      case 'g3d:pruneArea':
        return `${pad}SZGame3D.pruneArea(${identifiers.get(stmt.groupVar)}, ${JSON.stringify(stmt.axis)}, ${compileExpr(valueToExpr(stmt.min), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.max), 0, identifiers, recAt(base))});`
      case 'g3d:playNote':
        return `${pad}SZGame3D.playNote(${compileExpr(valueToExpr(stmt.freq), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.ms), 0, identifiers, recAt(base))});`
      case 'g3d:playEffect':
        return `${pad}SZGame3D.playEffect(${JSON.stringify(stmt.kind)});`
      case 'g3d:loadSound':
        return `${pad}SZGame3D.loadSound(${JSON.stringify(stmt.name)}, ${JSON.stringify(stmt.asset)});`
      case 'g3d:playSound':
        return `${pad}SZGame3D.playSound(${JSON.stringify(stmt.name)});`
      case 'g3d:stopSound':
        return `${pad}SZGame3D.stopSound(${JSON.stringify(stmt.name)});`
      case 'g3d:playMusic':
        return `${pad}SZGame3D.playMusic(${JSON.stringify(stmt.name)});`
      case 'g3d:stopMusic':
        return `${pad}SZGame3D.stopMusic();`
      case 'g3d:setVolume':
        return `${pad}SZGame3D.setSoundVolume(${compileExpr(valueToExpr(stmt.level), 0, identifiers, recAt(base))});`
      default:
        throw new GeneratorError(`Statement de extensão sem gerador: ${stmt.type}`)
    }
  }

  function gameKitStatementToCode(): string {
    const drawing = gameKitDrawingStatementToCode(stmt, pad, (value) =>
      compileExpr(value, 0, identifiers, recAt(base)),
    )
    if (drawing !== undefined) return drawing
    switch (stmt.type) {
      // ----- game-2d-advanced (kit profissional) -----
      case 'gk:setup':
        return `${pad}SZGameKit.setup({ width: ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, height: ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))}, background: ${JSON.stringify(stmt.bg)}, accent: ${JSON.stringify(stmt.accent)} });`
      case 'gk:setupFull':
        return `${pad}SZGameKit.setupFull({ background: ${JSON.stringify(stmt.bg)}, accent: ${JSON.stringify(stmt.accent)} });`
      case 'gk:setStageDescription':
        return `${pad}SZGameKit.setStageDescription(${JSON.stringify(stmt.description)});`
      case 'gk:stageBorder':
        return `${pad}SZGameKit.showStageBorder(${JSON.stringify(stmt.color)}, ${compileExpr(valueToExpr(stmt.width), 0, identifiers, recAt(base))});`
      case 'gk:useFont':
        return `${pad}SZGameKit.useFont(${JSON.stringify(stmt.font)});`
      case 'gk:setBackdrop':
        return `${pad}SZGameKit.setBackdrop(${JSON.stringify(stmt.image)});`
      case 'gk:drawBackdrop':
        return `${pad}SZGameKit.drawBackdrop(${JSON.stringify(stmt.image)});`
      case 'gk:showHitboxes':
        return `${pad}SZGameKit.showHitboxes();`
      case 'gk:start':
        return `${pad}SZGameKit.start();`
      case 'gk:loadImage':
        return `${pad}SZGameKit.loadImage(${JSON.stringify(stmt.name)}, ${JSON.stringify(stmt.asset)});`
      case 'gk:setScreenText':
        return `${pad}SZGameKit.setScreenText(${JSON.stringify(stmt.screen)}, ${compileExpr(valueToExpr(stmt.title), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.text), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.button), 0, identifiers, recAt(base))});`
      case 'gk:createScreen':
        return `${pad}SZGameKit.createScreen(${JSON.stringify(stmt.name)}, ${compileExpr(valueToExpr(stmt.title), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.text), 0, identifiers, recAt(base))});`
      case 'gk:addButton': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.addButton(${JSON.stringify(stmt.screen)}, ${compileExpr(valueToExpr(stmt.label), 0, identifiers, recAt(base))}, () => {\n${body}\n${pad}});`
      }
      case 'gk:setScreenBg':
        return `${pad}SZGameKit.setScreenBg(${JSON.stringify(stmt.screen)}, ${JSON.stringify(stmt.color)}, ${JSON.stringify(stmt.image)});`
      case 'gk:showScreen':
        return `${pad}SZGameKit.showScreen(${JSON.stringify(stmt.name)});`
      case 'gk:hideScreens':
        return `${pad}SZGameKit.hideScreens();`
      case 'gk:setState':
        return `${pad}SZGameKit.setState(${JSON.stringify(stmt.name)});`
      case 'gk:restartGame':
        return `${pad}SZGameKit.restartGame();`
      case 'gk:onGameStart': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.onGameStart(() => {\n${body}\n${pad}});`
      }
      case 'gk:onEnterState': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.onEnterState(${JSON.stringify(stmt.name)}, () => {\n${body}\n${pad}});`
      }
      case 'gk:pause':
        return `${pad}SZGameKit.pause();`
      case 'gk:resume':
        return `${pad}SZGameKit.resume();`
      case 'gk:returnToMenu':
        return `${pad}SZGameKit.returnToMenu();`
      case 'gk:endGame':
        return `${pad}SZGameKit.endGame();`
      case 'gk:fixedSetup':
        return `${pad}SZGameKit.enableFixedSimulation({ hz: 60, seed: ${compileExpr(valueToExpr(stmt.seed), 0, identifiers, recAt(base))}, maxCatchUpSteps: 5 });`
      case 'gk:onFixedUpdate': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.onFixedUpdate((${identifiers.get(stmt.dtName)}, ${identifiers.get(stmt.tickName)}) => {\n${body}\n${pad}});`
      }
      case 'gk:onCampaignEvent': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.onCampaignEvent(${JSON.stringify(stmt.event)}, () => {\n${body}\n${pad}});`
      }
      case 'gk:defineCampaign':
        return `${pad}SZGameKit.defineCampaign({ id: ${JSON.stringify(stmt.id)}, version: ${compileExpr(valueToExpr(stmt.version), 0, identifiers, recAt(base))}, firstStage: ${JSON.stringify(stmt.firstStage)}, players: ${compileExpr(valueToExpr(stmt.players), 0, identifiers, recAt(base))}, seed: ${compileExpr(valueToExpr(stmt.seed), 0, identifiers, recAt(base))}, requiredGems: ${compileExpr(valueToExpr(stmt.requiredGems), 0, identifiers, recAt(base))} });`
      case 'gk:defineCampaignStage':
        return `${pad}SZGameKit.defineCampaignStage(${JSON.stringify(stmt.stage)});`
      case 'gk:startCampaign':
        return `${pad}SZGameKit.startCampaign(${JSON.stringify(stmt.stageId)});`
      case 'gk:goToStage':
        return `${pad}SZGameKit.goToStage(${JSON.stringify(stmt.stageId)});`
      case 'gk:saveCampaign':
        return `${pad}SZGameKit.saveCampaign(${stmt.slot});`
      case 'gk:loadCampaign':
        return `${pad}SZGameKit.loadCampaign(${stmt.slot});`
      case 'gk:deleteCampaignSave':
        return `${pad}SZGameKit.deleteCampaignSave(${stmt.slot});`
      case 'gk:startReplayRecording':
        return `${pad}SZGameKit.startReplayRecording();`
      case 'gk:stopReplayRecording':
        return `${pad}SZGameKit.stopReplayRecording();`
      case 'gk:playLastReplay':
        return `${pad}SZGameKit.playLastReplay();`
      case 'gk:onUpdate': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.onUpdate((${identifiers.get(stmt.dtName)}) => {\n${body}\n${pad}});`
      }
      case 'gk:onDraw': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.onDraw((${identifiers.get(stmt.ctxName)}) => {\n${body}\n${pad}});`
      }
      case 'gk:onDrawHud': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.onDrawHud((${identifiers.get(stmt.ctxName)}) => {\n${body}\n${pad}});`
      }
      case 'gk:onGameClick': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.onGameClick((${identifiers.get(stmt.xName)}, ${identifiers.get(stmt.yName)}) => {\n${body}\n${pad}});`
      }
      case 'gk:setSheet':
        return `${pad}SZGameKit.setSheet(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.image)}, ${compileExpr(valueToExpr(stmt.fw), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.fh), 0, identifiers, recAt(base))});`
      case 'gk:playAnim':
        return `${pad}SZGameKit.playAnim(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.from), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.to), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.fps), 0, identifiers, recAt(base))});`
      case 'gk:cameraFollow':
        return `${pad}SZGameKit.cameraFollow(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))});`
      case 'gk:cameraFollowMap':
        return `${pad}SZGameKit.cameraFollowMap(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.map)});`
      case 'gk:cameraStop':
        return `${pad}SZGameKit.cameraStop();`
      case 'gk:launchTowards':
        return `${pad}SZGameKit.launchTowards(${identifiers.get(stmt.charVar)}, ${identifiers.get(stmt.targetVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'gk:moveByVelocity':
        return `${pad}SZGameKit.moveByVelocity(${identifiers.get(stmt.charVar)}, ${identifiers.get(stmt.dtVar)});`
      case 'gk:setAngle':
        return `${pad}SZGameKit.setAngle(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.degrees), 0, identifiers, recAt(base))});`
      case 'gk:drawBar':
        return `${pad}SZGameKit.drawBar(${compileExpr(valueToExpr(stmt.current), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.max), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.color)});`
      case 'gk:drawCounter':
        return `${pad}SZGameKit.drawCounter(${[stmt.label, stmt.value, stmt.x, stmt.y].map((value) => compileExpr(value, 0, identifiers, recAt(base))).join(', ')});`
      case 'gk:setHealth':
        return `${pad}SZGameKit.setHealth(${identifiers.get(stmt.charVar)}, ${compileExpr(stmt.lives, 0, identifiers, recAt(base))});`
      case 'gk:rpgMoveGrid':
        return `${pad}SZGameKit.rpgMoveGrid(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.cell), 0, identifiers, recAt(base))}, ${identifiers.get(stmt.dtVar)});`
      case 'gk:rpgBlockCell':
        return `${pad}SZGameKit.rpgBlockCell(${compileExpr(valueToExpr(stmt.cx), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.cy), 0, identifiers, recAt(base))});`
      case 'gk:rpgCreateNpc':
        return `${pad}SZGameKit.rpgCreateNpc(${JSON.stringify(stmt.name)}, ${compileExpr(valueToExpr(stmt.cx), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.cy), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.image)}, ${JSON.stringify(stmt.look)});`
      case 'gk:rpgDrawNpcs':
        return `${pad}SZGameKit.rpgDrawNpcs();`
      case 'gk:rpgOnTalk': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.rpgOnTalk(${JSON.stringify(stmt.npc)}, () => {\n${body}\n${pad}});`
      }
      case 'gk:rpgSay':
        return `${pad}SZGameKit.rpgSay(${compileExpr(valueToExpr(stmt.text), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.speaker), 0, identifiers, recAt(base))});`
      case 'gk:rpgAddFlag':
        return `${pad}SZGameKit.rpgAddFlag(${JSON.stringify(stmt.flag)});`
      case 'gk:rpgGiveItem':
        return `${pad}SZGameKit.rpgGiveItem(${JSON.stringify(stmt.item)}, ${JSON.stringify(stmt.image)});`
      case 'gk:rpgRemoveItem':
        return `${pad}SZGameKit.rpgRemoveItem(${JSON.stringify(stmt.item)});`
      case 'gk:rpgDrawInventory':
        return `${pad}SZGameKit.rpgDrawInventory(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))});`
      case 'gk:rpgGoMap':
        return `${pad}SZGameKit.rpgGoMap(${JSON.stringify(stmt.map)});`
      case 'gk:rpgSetStartMap':
        return `${pad}SZGameKit.rpgSetStartMap(${JSON.stringify(stmt.map)});`
      case 'gk:rpgCreateMap': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.rpgCreateMap(${JSON.stringify(stmt.map)}, ${compileExpr(valueToExpr(stmt.cols), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.rows), 0, identifiers, recAt(base))}, (${identifiers.get(stmt.ctxName)}) => {\n${body}\n${pad}}, ${stmt.body.length > 0 ? 'true' : 'false'}${stmt.bounds ? `, ${JSON.stringify(stmt.bounds)}` : ''});`
      }
      case 'gk:rpgOnEnterMap': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.rpgOnEnterMap(${JSON.stringify(stmt.map)}, () => {\n${body}\n${pad}});`
      }
      case 'gk:rpgCreateDoor':
        return `${pad}SZGameKit.rpgCreateDoor(${compileExpr(valueToExpr(stmt.cx), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.cy), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.map)});`
      // 🌍 Mundo aberto: bordas ligadas; o tamanho pertence ao mapa criado.
      case 'gk:rpgConnectEdge':
        return `${pad}SZGameKit.rpgConnectEdge(${JSON.stringify(stmt.side)}, ${JSON.stringify(stmt.map)});`
      case 'gk:rpgBattleStats':
        return `${pad}SZGameKit.rpgBattleStats(${compileExpr(valueToExpr(stmt.hp), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.str), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.def), 0, identifiers, recAt(base))});`
      case 'gk:rpgBattleStart':
        return `${pad}SZGameKit.rpgBattleStart(${JSON.stringify(stmt.name)}, ${compileExpr(valueToExpr(stmt.hp), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.str), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.def), 0, identifiers, recAt(base))}${stmt.image ? `, ${JSON.stringify(stmt.image)}` : ''});`
      case 'gk:rpgSetSpecial':
        return `${pad}SZGameKit.rpgSetSpecial(${JSON.stringify(stmt.name)}, ${compileExpr(valueToExpr(stmt.dmg), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.cost), 0, identifiers, recAt(base))});`
      case 'gk:rpgGivePotion':
        return `${pad}SZGameKit.rpgGivePotion(${JSON.stringify(stmt.name)}, ${compileExpr(valueToExpr(stmt.heal), 0, identifiers, recAt(base))});`
      case 'gk:rpgHealHero':
        return `${pad}SZGameKit.rpgHealHero();`
      case 'gk:rpgBattleReward':
        return `${pad}SZGameKit.rpgBattleReward(${compileExpr(valueToExpr(stmt.xp), 0, identifiers, recAt(base))});`
      case 'gk:rpgInflict':
        return `${pad}SZGameKit.rpgInflict(${JSON.stringify(stmt.who)}, ${JSON.stringify(stmt.status)}, ${compileExpr(valueToExpr(stmt.turns), 0, identifiers, recAt(base))});`
      case 'gk:rpgAddAlly':
        return `${pad}SZGameKit.rpgAddAlly(${JSON.stringify(stmt.name)}, ${compileExpr(valueToExpr(stmt.hp), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.str), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.def), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.color)}${stmt.image ? `, ${JSON.stringify(stmt.image)}` : ''});`
      case 'gk:rpgAddFoe':
        return `${pad}SZGameKit.rpgAddFoe(${JSON.stringify(stmt.name)}, ${compileExpr(valueToExpr(stmt.hp), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.str), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.def), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.color)}${stmt.image ? `, ${JSON.stringify(stmt.image)}` : ''});`
      case 'gk:rpgTeachMove':
        return `${pad}SZGameKit.rpgTeachMove(${JSON.stringify(stmt.who)}, ${JSON.stringify(stmt.move)}, ${compileExpr(valueToExpr(stmt.dmg), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.cost), 0, identifiers, recAt(base))});`
      case 'gk:rpgTeachHeal':
        return `${pad}SZGameKit.rpgTeachHeal(${JSON.stringify(stmt.who)}, ${JSON.stringify(stmt.move)}, ${compileExpr(valueToExpr(stmt.amount), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.cost), 0, identifiers, recAt(base))});`
      case 'gk:rpgAddBoss':
        return `${pad}SZGameKit.rpgAddBoss(${JSON.stringify(stmt.name)}, ${compileExpr(valueToExpr(stmt.hp), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.str), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.def), 0, identifiers, recAt(base))}${stmt.image ? `, ${JSON.stringify(stmt.image)}` : ''});`
      case 'gk:rpgDefineBattler':
        return `${pad}SZGameKit.rpgDefineBattler(${JSON.stringify(stmt.name)}, ${compileExpr(valueToExpr(stmt.hp), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.str), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.def), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.image)}, ${JSON.stringify(stmt.color)}, ${stmt.boss});`
      case 'gk:rpgBattleNamed':
        return `${pad}SZGameKit.rpgBattleNamed(${JSON.stringify(stmt.name)});`
      case 'gk:rpgAddFoeNamed':
        return `${pad}SZGameKit.rpgAddFoeNamed(${JSON.stringify(stmt.name)});`
      case 'gk:rpgFoeUse':
        return `${pad}SZGameKit.rpgFoeUse(${JSON.stringify(stmt.name)}, ${JSON.stringify(stmt.move)});`
      case 'gk:rpgFoeHitAll':
        return `${pad}SZGameKit.rpgFoeHitAll(${JSON.stringify(stmt.name)}, ${compileExpr(valueToExpr(stmt.dmg), 0, identifiers, recAt(base))});`
      case 'gk:rpgOnFoeTurn': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.rpgOnFoeTurn(${JSON.stringify(stmt.name)}, () => {\n${body}\n${pad}});`
      }
      case 'gk:rpgOnBattleEnd': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.rpgOnBattleEnd(() => {\n${body}\n${pad}});`
      }
      case 'gk:setWalkSheet':
        return `${pad}SZGameKit.setWalkSheet(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.image)}, ${compileExpr(valueToExpr(stmt.fw), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.fh), 0, identifiers, recAt(base))});`
      case 'gk:rpgCutscene': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.rpgCutscene(() => {\n${body}\n${pad}});`
      }
      case 'gk:rpgWait':
        return `${pad}SZGameKit.rpgWait(${compileExpr(valueToExpr(stmt.seconds), 0, identifiers, recAt(base))});`
      case 'gk:rpgFace':
        return `${pad}SZGameKit.rpgFace(${JSON.stringify(stmt.npc)}, ${JSON.stringify(stmt.dir)});`
      case 'gk:rpgNpcWalkTo':
        return `${pad}SZGameKit.rpgNpcWalkTo(${JSON.stringify(stmt.npc)}, ${compileExpr(valueToExpr(stmt.cx), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.cy), 0, identifiers, recAt(base))});`
      case 'gk:rpgNpcWander':
        return `${pad}SZGameKit.rpgNpcWander(${JSON.stringify(stmt.npc)});`
      case 'gk:rpgOnStep': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.rpgOnStep(${compileExpr(valueToExpr(stmt.cx), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.cy), 0, identifiers, recAt(base))}, () => {\n${body}\n${pad}});`
      }
      case 'gk:rpgMenu': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.rpgMenu(${compileExpr(valueToExpr(stmt.title), 0, identifiers, recAt(base))}, () => {\n${body}\n${pad}});`
      }
      case 'gk:rpgOption': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.rpgOption(${compileExpr(valueToExpr(stmt.label), 0, identifiers, recAt(base))}, () => {\n${body}\n${pad}});`
      }
      case 'gk:rpgSave':
        return `${pad}SZGameKit.rpgSave();`
      case 'gk:rpgLoad':
        return `${pad}SZGameKit.rpgLoad();`
      case 'gk:loadTilemap':
        return `${pad}SZGameKit.loadTilemap(${JSON.stringify(stmt.name)}, ${JSON.stringify(stmt.asset)});`
      case 'gk:drawTilemap':
        return `${pad}SZGameKit.drawTilemap(${JSON.stringify(stmt.name)}, ${JSON.stringify(stmt.layer)});`
      case 'gk:tilemapSolid':
        return `${pad}SZGameKit.tilemapSolid(${JSON.stringify(stmt.name)});`
      case 'gk:drawShadow':
        return `${pad}SZGameKit.drawShadow(${identifiers.get(stmt.charVar)});`
      case 'gk:drawByDepth':
        return `${pad}SZGameKit.drawByDepth(${identifiers.get(stmt.charVar)});`
      case 'gk:cameraShake':
        return `${pad}SZGameKit.cameraShake(${compileExpr(valueToExpr(stmt.intensity), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.seconds), 0, identifiers, recAt(base))});`
      case 'gk:applyGravity':
        return `${pad}SZGameKit.applyGravity(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.g), 0, identifiers, recAt(base))}, ${identifiers.get(stmt.dtVar)});`
      case 'gk:jump':
        return `${pad}SZGameKit.jump(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.force), 0, identifiers, recAt(base))});`
      case 'gk:setVelocity':
        return `${pad}SZGameKit.setVelocity(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.vx), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.vy), 0, identifiers, recAt(base))});`
      case 'gk:setTerminalVelocity':
        return `${pad}SZGameKit.setTerminalVelocity(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.max), 0, identifiers, recAt(base))});`
      case 'gk:bounceOnEdges':
        return `${pad}SZGameKit.bounceOnEdges(${identifiers.get(stmt.charVar)});`
      case 'gk:paddleBounce':
        return `${pad}SZGameKit.paddleBounce(${identifiers.get(stmt.ballVar)}, ${identifiers.get(stmt.paddleVar)});`
      case 'gk:boardCreate':
        return `${pad}SZGameKit.boardCreate(${JSON.stringify(stmt.name)}, ${compileExpr(valueToExpr(stmt.cols), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.rows), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.empty), 0, identifiers, recAt(base))});`
      case 'gk:boardSet':
        return `${pad}SZGameKit.boardSet(${JSON.stringify(stmt.name)}, ${compileExpr(valueToExpr(stmt.value), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.col), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.row), 0, identifiers, recAt(base))});`
      case 'gk:playersSetup':
        return `${pad}SZGameKit.playersSetup(${compileExpr(valueToExpr(stmt.n), 0, identifiers, recAt(base))});`
      case 'gk:nextPlayer':
        return `${pad}SZGameKit.nextPlayer();`
      case 'gk:onTurnChange': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.onTurnChange(() => {\n${body}\n${pad}});`
      }
      case 'gk:moveAlongTrack':
        return `${pad}SZGameKit.moveAlongTrack(${identifiers.get(stmt.who)}, ${compileExpr(valueToExpr(stmt.spaces), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.path)});`
      case 'gk:onLandSpace': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.onLandSpace(() => {\n${body}\n${pad}});`
      }
      case 'gk:pileMoveTop':
        return `${pad}SZGameKit.pileMoveTop(${identifiers.get(stmt.fromVar)}, ${identifiers.get(stmt.toVar)});`
      case 'gk:pileShuffleFrom':
        return `${pad}SZGameKit.pileShuffleFrom(${identifiers.get(stmt.deckVar)}, ${identifiers.get(stmt.discardVar)});`
      case 'gk:cardFlip':
        return `${pad}SZGameKit.cardFlip(${compileExpr(valueToExpr(stmt.card), 0, identifiers, recAt(base))});`
      case 'gk:handDraw':
        return `${pad}SZGameKit.handDraw(${identifiers.get(stmt.pileVar)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${stmt.fan});`
      case 'gk:cardsStart':
        return `${pad}SZGameKit.cardsStart(${compileExpr(valueToExpr(stmt.heroHp), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.enemyHp), 0, identifiers, recAt(base))});`
      case 'gk:cardsEnergyPerTurn':
        return `${pad}SZGameKit.cardsEnergyPerTurn(${compileExpr(valueToExpr(stmt.n), 0, identifiers, recAt(base))});`
      case 'gk:cardsSpend':
        return `${pad}SZGameKit.cardsSpend(${compileExpr(valueToExpr(stmt.n), 0, identifiers, recAt(base))});`
      case 'gk:cardsOnTurn': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.cardsOnTurn(() => {\n${body}\n${pad}});`
      }
      case 'gk:cardsEndTurn':
        return `${pad}SZGameKit.cardsEndTurn();`
      case 'gk:cardsDrawHud':
        return `${pad}SZGameKit.cardsDrawHud();`
      case 'gk:cardsHurtEnemy':
        return `${pad}SZGameKit.cardsHurtEnemy(${compileExpr(valueToExpr(stmt.n), 0, identifiers, recAt(base))});`
      case 'gk:cardsHurtMe':
        return `${pad}SZGameKit.cardsHurtMe(${compileExpr(valueToExpr(stmt.n), 0, identifiers, recAt(base))});`
      case 'gk:cardsGainBlock':
        return `${pad}SZGameKit.cardsGainBlock(${compileExpr(valueToExpr(stmt.n), 0, identifiers, recAt(base))});`
      case 'gk:cardsEnemyIntent':
        return `${pad}SZGameKit.cardsEnemyIntent(${JSON.stringify(stmt.action)}, ${compileExpr(valueToExpr(stmt.value), 0, identifiers, recAt(base))});`
      case 'gk:cardsOnEnemyTurn': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.cardsOnEnemyTurn(() => {\n${body}\n${pad}});`
      }
      case 'gk:wrapEdges':
        return `${pad}SZGameKit.wrapEdges(${identifiers.get(stmt.charVar)});`
      case 'gk:collideTilemap':
        return `${pad}SZGameKit.collideTilemap(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.map)});`
      case 'gk:collideGroup':
        return `${pad}SZGameKit.collideGroup(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.mold)});`
      case 'gk:overlapGroups': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.overlapGroups(${JSON.stringify(stmt.moldA)}, ${JSON.stringify(stmt.moldB)}, (${identifiers.get(stmt.aName)}, ${identifiers.get(stmt.bName)}) => {\n${body}\n${pad}});`
      }
      case 'gk:everySeconds': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        // Chave estável criada pelo gerador (o parser descarta e o gerar recria) —
        // mesmo padrão do "a cada N segundos" do Jogo 2D.
        const key = identifiers.reserveInternal('cada')
        return [
          `${pad}if (SZGameKit.everySeconds(${JSON.stringify(key)}, ${compileExpr(valueToExpr(stmt.seconds), 0, identifiers, recAt(base))})) {`,
          body,
          `${pad}}`,
        ].join('\n')
      }
      case 'gk:setTileSize':
        return `${pad}SZGameKit.setTileSize(${compileExpr(valueToExpr(stmt.px), 0, identifiers, recAt(base))});`
      case 'gk:setTileAt':
        return `${pad}SZGameKit.setTileAt(${JSON.stringify(stmt.map)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.index), 0, identifiers, recAt(base))});`
      case 'gk:breakTileAt':
        return `${pad}SZGameKit.breakTileAt(${JSON.stringify(stmt.map)}, ${identifiers.get(stmt.charVar)});`
      case 'gk:setProperty':
        return `${pad}SZGameKit.setProperty(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.prop)}, ${compileExpr(valueToExpr(stmt.value), 0, identifiers, recAt(base))});`
      case 'gk:setFacingDir':
        return `${pad}SZGameKit.setFacingDir(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.dir)});`
      case 'gk:tweenTo':
        return `${pad}SZGameKit.tweenTo(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.seconds), 0, identifiers, recAt(base))});`
      // 🏃 Kit Plataforma
      case 'gk:platformerHero':
        return `${pad}SZGameKit.platformerHero(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.force), 0, identifiers, recAt(base))}, ${identifiers.get(stmt.dtVar)});`
      case 'gk:setJumpFeel':
        return `${pad}SZGameKit.setJumpFeel(${compileExpr(valueToExpr(stmt.coyote), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.buffer), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.hold), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.gravity), 0, identifiers, recAt(base))});`
      case 'gk:doubleJump':
        return `${pad}SZGameKit.doubleJump(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.force), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.times), 0, identifiers, recAt(base))});`
      case 'gk:wallSlide':
        return `${pad}SZGameKit.wallSlide(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'gk:wallJump':
        return `${pad}SZGameKit.wallJump(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.forceX), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.forceY), 0, identifiers, recAt(base))});`
      case 'gk:climbLadder':
        return `${pad}SZGameKit.climbLadder(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.map)}, ${compileExpr(valueToExpr(stmt.tile), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'gk:oneWayPlatform':
        return `${pad}SZGameKit.oneWayPlatform(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.mold)}, ${identifiers.get(stmt.dtVar)});`
      case 'gk:dropThrough':
        return `${pad}SZGameKit.dropThrough(${identifiers.get(stmt.charVar)});`
      case 'gk:movingPlatform':
        return `${pad}SZGameKit.movingPlatform(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.x1), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y1), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x2), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y2), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.seconds), 0, identifiers, recAt(base))}, ${identifiers.get(stmt.dtVar)});`
      case 'gk:rideOn':
        return `${pad}SZGameKit.rideOn(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.mold)});`
      case 'gk:stompKill':
        return `${pad}SZGameKit.stompKill(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.mold)}, ${compileExpr(valueToExpr(stmt.bounce), 0, identifiers, recAt(base))});`
      case 'gk:patrolTurnAtWall':
        return `${pad}SZGameKit.patrolTurnAtWall(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'gk:setCheckpoint':
        return `${pad}SZGameKit.setCheckpoint(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))});`
      case 'gk:respawn':
        return `${pad}SZGameKit.respawn(${identifiers.get(stmt.charVar)});`
      case 'gk:platStateFrames':
        return `${pad}SZGameKit.platStateFrames(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.state)}, ${compileExpr(valueToExpr(stmt.from), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.to), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.fps), 0, identifiers, recAt(base))});`
      case 'gk:platformerAnim':
        return `${pad}SZGameKit.platformerAnim(${identifiers.get(stmt.charVar)});`
      // 👾 R16 — Kit Monstrinhos
      case 'gk:pkmCreature':
        return `${pad}SZGameKit.pkmCreature(${JSON.stringify(stmt.name)}, ${JSON.stringify(stmt.creatureType)}, ${compileExpr(valueToExpr(stmt.hp), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.str), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.def), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.spd), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.image)}, ${JSON.stringify(stmt.look)});`
      case 'gk:pkmMove':
        return `${pad}SZGameKit.pkmMove(${JSON.stringify(stmt.move)}, ${JSON.stringify(stmt.creature)}, ${JSON.stringify(stmt.moveType)}, ${compileExpr(valueToExpr(stmt.dmg), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.acc), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.fx)}, ${JSON.stringify(stmt.color)});`
      case 'gk:pkmTypeChart':
        return `${pad}SZGameKit.pkmTypeChart(${JSON.stringify(stmt.atk)}, ${JSON.stringify(stmt.def)}, ${compileExpr(valueToExpr(stmt.mult), 0, identifiers, recAt(base))});`
      case 'gk:pkmEvolve':
        return `${pad}SZGameKit.pkmEvolve(${JSON.stringify(stmt.from)}, ${JSON.stringify(stmt.to)}, ${compileExpr(valueToExpr(stmt.level), 0, identifiers, recAt(base))});`
      case 'gk:pkmCatchDifficulty':
        return `${pad}SZGameKit.pkmCatchDifficulty(${JSON.stringify(stmt.creature)}, ${JSON.stringify(stmt.level)});`
      case 'gk:pkmGive':
        return `${pad}SZGameKit.pkmGive(${JSON.stringify(stmt.creature)}, ${compileExpr(valueToExpr(stmt.level), 0, identifiers, recAt(base))});`
      case 'gk:pkmGiveBall':
        return `${pad}SZGameKit.pkmGiveBall(${compileExpr(valueToExpr(stmt.count), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.power), 0, identifiers, recAt(base))});`
      case 'gk:pkmHealTeam':
        return `${pad}SZGameKit.pkmHealTeam();`
      case 'gk:pkmDrawTeam':
        return `${pad}SZGameKit.pkmDrawTeam(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))});`
      case 'gk:pkmGrassCells':
        return `${pad}SZGameKit.pkmGrassCells(${compileExpr(valueToExpr(stmt.x1), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y1), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x2), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y2), 0, identifiers, recAt(base))});`
      case 'gk:pkmGrassTiles':
        return `${pad}SZGameKit.pkmGrassTiles(${compileExpr(valueToExpr(stmt.index), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.map)});`
      case 'gk:pkmWild':
        return `${pad}SZGameKit.pkmWild(${JSON.stringify(stmt.creature)}, ${compileExpr(valueToExpr(stmt.min), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.max), 0, identifiers, recAt(base))});`
      case 'gk:pkmEncounterRate':
        return `${pad}SZGameKit.pkmEncounterRate(${compileExpr(valueToExpr(stmt.percent), 0, identifiers, recAt(base))});`
      case 'gk:pkmBattleWild':
        return `${pad}SZGameKit.pkmBattleWild(${JSON.stringify(stmt.creature)}, ${compileExpr(valueToExpr(stmt.level), 0, identifiers, recAt(base))});`
      case 'gk:pkmBattleTrainer': {
        // Mesmo padrão do rpgMenu: o corpo COLETA as criaturas do treinador.
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.pkmBattleTrainer(${JSON.stringify(stmt.name)}, () => {\n${body}\n${pad}});`
      }
      case 'gk:pkmTrainerCreature':
        return `${pad}SZGameKit.pkmTrainerCreature(${JSON.stringify(stmt.creature)}, ${compileExpr(valueToExpr(stmt.level), 0, identifiers, recAt(base))});`
      // 🧭 R15 — primitivos gerais
      case 'gk:defineRegion':
        return `${pad}SZGameKit.defineRegion(${JSON.stringify(stmt.name)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))});`
      case 'gk:launchToPoint':
        return `${pad}SZGameKit.launchToPoint(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'gk:setVelocityAngle':
        return `${pad}SZGameKit.setVelocityAngle(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.degrees), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.force), 0, identifiers, recAt(base))});`
      // R21 — primitivos gerais
      case 'gk:floatText':
        return `${pad}SZGameKit.floatText(${compileExpr(valueToExpr(stmt.text), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.color)}, ${compileExpr(valueToExpr(stmt.size), 0, identifiers, recAt(base))});`
      case 'gk:trailOn':
        return `${pad}SZGameKit.trailOn(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.color)}, ${compileExpr(valueToExpr(stmt.size), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.rate), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.life), 0, identifiers, recAt(base))});`
      case 'gk:trailOff':
        return `${pad}SZGameKit.trailOff(${identifiers.get(stmt.charVar)});`
      case 'gk:shockwave':
        return `${pad}SZGameKit.shockwave(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.radius), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.seconds), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.color)});`
      case 'gk:scrollImage':
        return `${pad}SZGameKit.scrollImage(${JSON.stringify(stmt.image)}, ${compileExpr(valueToExpr(stmt.vx), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.vy), 0, identifiers, recAt(base))});`
      case 'gk:leanOnMove':
        return `${pad}SZGameKit.leanOnMove(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.degrees), 0, identifiers, recAt(base))});`
      case 'gk:fanShot':
        return `${pad}SZGameKit.fanShot(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.mold)}, ${compileExpr(valueToExpr(stmt.count), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.arc), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.degrees), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      // 🚀 R22 — Kit Nave
      case 'gk:naveShip':
        return `${pad}SZGameKit.naveShip(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.lean), 0, identifiers, recAt(base))}, ${identifiers.get(stmt.dtVar)});`
      case 'gk:navePowerup':
        return `${pad}SZGameKit.navePowerup(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.power)}, ${compileExpr(valueToExpr(stmt.seconds), 0, identifiers, recAt(base))});`
      case 'gk:naveWave':
        return `${pad}SZGameKit.naveWave(${JSON.stringify(stmt.mold)}, ${compileExpr(valueToExpr(stmt.cols), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.rows), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.gap), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.drop), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.accel), 0, identifiers, recAt(base))});`
      case 'gk:naveWaveShooter':
        return `${pad}SZGameKit.naveWaveShooter(${JSON.stringify(stmt.mold)}, ${compileExpr(valueToExpr(stmt.seconds), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.bullet)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'gk:naveInvasionLine':
        return `${pad}SZGameKit.naveInvasionLine(${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))});`
      case 'gk:naveStarfield':
        return `${pad}SZGameKit.naveStarfield(${compileExpr(valueToExpr(stmt.count), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'gk:naveBomb':
        return `${pad}SZGameKit.naveBomb(${JSON.stringify(stmt.mold)}, ${compileExpr(valueToExpr(stmt.radius), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.target)});`
      // 🛤️ R25 — caminhos + paralaxe + explosão por folha
      case 'gk:definePath': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.definePath(${JSON.stringify(stmt.name)}, () => {\n${body}\n${pad}});`
      }
      case 'gk:pathPoint':
        return `${pad}SZGameKit.pathPoint(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))});`
      case 'gk:followPath':
        return `${pad}SZGameKit.followPath(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.path)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))}, ${identifiers.get(stmt.dtVar)});`
      case 'gk:parallaxLayer':
        return `${pad}SZGameKit.parallaxLayer(${JSON.stringify(stmt.image)}, ${compileExpr(valueToExpr(stmt.fx), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.fy), 0, identifiers, recAt(base))});`
      case 'gk:sheetBurst':
        return `${pad}SZGameKit.sheetBurst(${JSON.stringify(stmt.image)}, ${compileExpr(valueToExpr(stmt.frames), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.fps), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.size), 0, identifiers, recAt(base))});`
      // 🏰 R26 — Kit Defesa de Torre
      case 'gk:tdWave':
        return `${pad}SZGameKit.tdWave(${JSON.stringify(stmt.path)}, ${compileExpr(valueToExpr(stmt.count), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.mold)}, ${compileExpr(valueToExpr(stmt.gap), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'gk:tdSlot':
        return `${pad}SZGameKit.tdSlot(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.size), 0, identifiers, recAt(base))});`
      case 'gk:tdDrawSlots':
        return `${pad}SZGameKit.tdDrawSlots();`
      case 'gk:tdOnBuy': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.tdOnBuy(${compileExpr(valueToExpr(stmt.cost), 0, identifiers, recAt(base))}, (${identifiers.get(stmt.xName)}, ${identifiers.get(stmt.yName)}) => {\n${body}\n${pad}});`
      }
      case 'gk:tdFreeSlot':
        return `${pad}SZGameKit.tdFreeSlot(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))});`
      case 'gk:tdDrawRange':
        return `${pad}SZGameKit.tdDrawRange(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.radius), 0, identifiers, recAt(base))});`
      case 'gk:tdSetCoins':
        return `${pad}SZGameKit.tdSetCoins(${compileExpr(valueToExpr(stmt.n), 0, identifiers, recAt(base))});`
      case 'gk:tdAddCoins':
        return `${pad}SZGameKit.tdAddCoins(${compileExpr(valueToExpr(stmt.n), 0, identifiers, recAt(base))});`
      case 'gk:setOpacity':
        return `${pad}SZGameKit.setOpacity(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.percent), 0, identifiers, recAt(base))});`
      case 'gk:fadeTo':
        return `${pad}SZGameKit.fadeTo(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.percent), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.seconds), 0, identifiers, recAt(base))});`
      case 'gk:tweenProperty':
        return `${pad}SZGameKit.tweenProperty(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.prop)}, ${compileExpr(valueToExpr(stmt.to), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.seconds), 0, identifiers, recAt(base))});`
      case 'gk:lutaMatch':
        return `${pad}SZGameKit.lutaMatch(${identifiers.get(stmt.p1Var)}, ${identifiers.get(stmt.p2Var)}, ${compileExpr(valueToExpr(stmt.rounds), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.seconds), 0, identifiers, recAt(base))});`
      case 'gk:lutaDrawHud':
        return `${pad}SZGameKit.lutaDrawHud();`
      case 'gk:lutaFighter':
        return `${pad}SZGameKit.lutaFighter(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.left)}, ${JSON.stringify(stmt.right)}, ${JSON.stringify(stmt.jump)}, ${JSON.stringify(stmt.crouch)}, ${JSON.stringify(stmt.guard)}, ${identifiers.get(stmt.dtVar)});`
      case 'gk:lutaAI':
        return `${pad}SZGameKit.lutaAI(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.level)});`
      case 'gk:lutaMove':
        return `${pad}SZGameKit.lutaMove(${JSON.stringify(stmt.name)}, ${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.speed)}, ${compileExpr(valueToExpr(stmt.damage), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.range), 0, identifiers, recAt(base))}, ${stmt.pierce}, ${stmt.special});`
      case 'gk:lutaMoveAnim':
        return `${pad}SZGameKit.lutaMoveAnim(${JSON.stringify(stmt.name)}, ${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.from), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.to), 0, identifiers, recAt(base))});`
      case 'gk:lutaAttack':
        return `${pad}SZGameKit.lutaAttack(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.move)});`
      case 'gk:setSwingWindow':
        return `${pad}SZGameKit.setSwingWindow(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.start), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.active), 0, identifiers, recAt(base))});`
      case 'gk:playAnimOnce':
        return `${pad}SZGameKit.playAnimOnce(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.from), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.to), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.fps), 0, identifiers, recAt(base))});`
      case 'gk:setEntityState':
        return `${pad}SZGameKit.setEntityState(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.state)}, ${compileExpr(valueToExpr(stmt.seconds), 0, identifiers, recAt(base))});`
      case 'gk:stateAnim':
        return `${pad}SZGameKit.stateAnim(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.state)}, ${compileExpr(valueToExpr(stmt.from), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.to), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.fps), 0, identifiers, recAt(base))}, ${stmt.once});`
      case 'gk:stateLook':
        return `${pad}SZGameKit.stateLook(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.state)}, ${JSON.stringify(stmt.look)});`
      case 'gk:autoAnimate':
        return `${pad}SZGameKit.autoAnimate(${identifiers.get(stmt.charVar)});`
      case 'gk:thrust':
        return `${pad}SZGameKit.thrust(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.degrees), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.force), 0, identifiers, recAt(base))});`
      case 'gk:applyFriction':
        return `${pad}SZGameKit.applyFriction(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.factor), 0, identifiers, recAt(base))}, ${identifiers.get(stmt.dtVar)});`
      case 'gk:waitThen': {
        const espera = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return [
          `${pad}SZGameKit.waitThen(${compileExpr(valueToExpr(stmt.seconds), 0, identifiers, recAt(base))}, () => {`,
          espera,
          `${pad}});`,
        ].join('\n')
      }
      case 'gk:setHitbox':
        return `${pad}SZGameKit.setHitbox(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.ox), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.oy), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))});`
      case 'gk:setHitboxShape':
        return `${pad}SZGameKit.setHitboxShape(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.shape)}, ${compileExpr(valueToExpr(stmt.radius), 0, identifiers, recAt(base))});`
      case 'gk:fadeScreen':
        return `${pad}SZGameKit.fadeScreen(${JSON.stringify(stmt.color)}, ${compileExpr(valueToExpr(stmt.seconds), 0, identifiers, recAt(base))}, ${stmt.toDark});`
      case 'gk:flashScreen':
        return `${pad}SZGameKit.flashScreen(${JSON.stringify(stmt.color)}, ${compileExpr(valueToExpr(stmt.times), 0, identifiers, recAt(base))});`
      case 'gk:saveValue':
        return `${pad}SZGameKit.saveValue(${JSON.stringify(stmt.name)}, ${compileExpr(stmt.value, 0, identifiers, recAt(base))});`
      case 'gk:playMusic':
        return `${pad}SZGameKit.playMusic(${JSON.stringify(stmt.sound)});`
      case 'gk:stopSound':
        return `${pad}SZGameKit.stopSound(${JSON.stringify(stmt.sound)});`
      case 'gk:setVolume':
        return `${pad}SZGameKit.setVolume(${JSON.stringify(stmt.sound)}, ${compileExpr(valueToExpr(stmt.level), 0, identifiers, recAt(base))});`
      case 'gk:createEmptyTilemap':
        return `${pad}SZGameKit.createEmptyTilemap(${JSON.stringify(stmt.name)}, ${compileExpr(valueToExpr(stmt.cols), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.rows), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.fill), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.asset)});`
      case 'gk:moveWithCustomKeys':
        return `${pad}SZGameKit.moveWithCustomKeys(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.up)}, ${JSON.stringify(stmt.down)}, ${JSON.stringify(stmt.left)}, ${JSON.stringify(stmt.right)}, ${identifiers.get(stmt.dtVar)});`
      case 'gk:attackFacing':
        return `${pad}SZGameKit.attackFacing(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.range), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.duration), 0, identifiers, recAt(base))});`
      case 'gk:patrolAround':
        return `${pad}SZGameKit.patrolAround(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.ox), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.oy), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.radius), 0, identifiers, recAt(base))});`
      case 'gk:drawHearts':
        return `${pad}SZGameKit.drawHearts(${compileExpr(valueToExpr(stmt.current), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.max), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))});`
      case 'gk:drawBackground':
        return `${pad}SZGameKit.drawBackground(${JSON.stringify(stmt.color)}, ${stmt.grid ? 'true' : 'false'});`
      case 'gk:createCharacter': {
        const v = identifiers.get(stmt.varName)
        return `${pad}const ${v} = SZGameKit.createCharacter({ image: ${JSON.stringify(stmt.image)}, w: ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, h: ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))}, speed: ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))}, color: ${JSON.stringify(stmt.color)} });`
      }
      case 'gk:moveWithKeys':
        return `${pad}SZGameKit.moveWithKeys(${identifiers.get(stmt.charVar)}, ${identifiers.get(stmt.dtVar)});`
      case 'gk:keepOnScreen':
        return `${pad}SZGameKit.keepOnScreen(${identifiers.get(stmt.charVar)});`
      case 'gk:drawCharacter':
        return `${pad}SZGameKit.drawCharacter(${identifiers.get(stmt.charVar)});`
      case 'gk:placeCharacter':
        return `${pad}SZGameKit.placeCharacter(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))});`
      case 'gk:resetCharacter':
        return `${pad}SZGameKit.resetCharacter(${identifiers.get(stmt.charVar)});`
      case 'gk:setSpeedMultiplier':
        return `${pad}SZGameKit.setSpeedMultiplier(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.factor), 0, identifiers, recAt(base))});`
      case 'gk:setPauseKey':
        return `${pad}SZGameKit.setPauseKey(${JSON.stringify(stmt.key)});`
      // ----- game-2d-advanced P24: arquitetura de jogo real -----
      case 'gk:onEvent': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.on(${JSON.stringify(stmt.event)}, () => {\n${body}\n${pad}});`
      }
      case 'gk:emit':
        return `${pad}SZGameKit.emit(${JSON.stringify(stmt.event)});`
      case 'gk:defineMold':
        return `${pad}SZGameKit.defineMold(${JSON.stringify(stmt.name)}, { w: ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, h: ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))}, health: ${compileExpr(valueToExpr(stmt.health), 0, identifiers, recAt(base))}, speed: ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))}, damage: ${compileExpr(valueToExpr(stmt.damage), 0, identifiers, recAt(base))}, color: ${JSON.stringify(stmt.color)}, image: ${JSON.stringify(stmt.image)}, look: ${JSON.stringify(stmt.look)}${stmt.shape ? `, shape: ${JSON.stringify(stmt.shape)}` : ''} });`
      case 'gk:spawnFromMold':
        return `${pad}SZGameKit.spawnFromMold(${JSON.stringify(stmt.mold)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))});`
      case 'gk:startSpawner':
        return `${pad}SZGameKit.startSpawner(${JSON.stringify(stmt.mold)}, ${compileExpr(valueToExpr(stmt.seconds), 0, identifiers, recAt(base))});`
      case 'gk:stopSpawner':
        return `${pad}SZGameKit.stopSpawner(${JSON.stringify(stmt.mold)});`
      case 'gk:spawnNamed': {
        const v = identifiers.get(stmt.varName)
        return `${pad}const ${v} = SZGameKit.spawnFromMold(${JSON.stringify(stmt.mold)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))});`
      }
      case 'gk:forEachActive': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit.forEachActive(${JSON.stringify(stmt.mold)}, (${identifiers.get(stmt.itemName)}) => {\n${body}\n${pad}});`
      }
      case 'gk:cullOffscreen':
        return `${pad}SZGameKit.cullOffscreen(${JSON.stringify(stmt.mold)}, ${compileExpr(valueToExpr(stmt.margin), 0, identifiers, recAt(base))});`
      case 'gk:recycle':
        return `${pad}SZGameKit.recycle(${identifiers.get(stmt.charVar)});`
      case 'gk:drawActive':
        return `${pad}SZGameKit.drawActive(${JSON.stringify(stmt.mold)});`
      case 'gk:defineLook': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        // baseW/baseH viraram args do runtime (drawLook escala do tamanho-base);
        // IR v0.2 sem eles emite a forma antiga de 2 args (o runtime assume 40).
        const baseLine = base + 1 + countLines(body)
        const size =
          stmt.baseW !== undefined && stmt.baseH !== undefined
            ? `, ${compileExpr(valueToExpr(stmt.baseW), 0, identifiers, recAt(baseLine))}, ${compileExpr(valueToExpr(stmt.baseH), 0, identifiers, recAt(baseLine))}`
            : ''
        return `${pad}SZGameKit.defineLook(${JSON.stringify(stmt.name)}, (${identifiers.get(stmt.ctxName)}) => {\n${body}\n${pad}}${size});`
      }
      case 'gk:drawLook':
        return `${pad}SZGameKit.drawLook(${JSON.stringify(stmt.look)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))});`
      case 'gk:seek':
        return `${pad}SZGameKit.seek(${identifiers.get(stmt.charVar)}, ${identifiers.get(stmt.targetVar)}, ${identifiers.get(stmt.dtVar)});`
      case 'gk:drift':
        return `${pad}SZGameKit.drift(${identifiers.get(stmt.charVar)}, ${identifiers.get(stmt.dtVar)});`
      case 'gk:face':
        return `${pad}SZGameKit.face(${identifiers.get(stmt.charVar)}, ${identifiers.get(stmt.targetVar)});`
      case 'gk:hurt':
        return `${pad}SZGameKit.hurt(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.amount), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.iframes), 0, identifiers, recAt(base))});`
      case 'gk:knockback':
        return `${pad}SZGameKit.knockback(${identifiers.get(stmt.charVar)}, ${identifiers.get(stmt.fromVar)}, ${compileExpr(valueToExpr(stmt.force), 0, identifiers, recAt(base))});`
      case 'gk:drawHealthBar':
        return `${pad}SZGameKit.drawHealthBar(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.max), 0, identifiers, recAt(base))});`
      case 'gk:setMission':
        return `${pad}SZGameKit.setMission(${compileExpr(valueToExpr(stmt.seconds), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.killCount), 0, identifiers, recAt(base))});`
      case 'gk:missionKill':
        return `${pad}SZGameKit.missionKill();`
      case 'gk:drawTimer':
        return `${pad}SZGameKit.drawTimer(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))});`
      case 'gk:defineEffect':
        return `${pad}SZGameKit.defineEffect(${JSON.stringify(stmt.name)}, { count: ${compileExpr(valueToExpr(stmt.count), 0, identifiers, recAt(base))}, color: ${JSON.stringify(stmt.color)}, size: ${compileExpr(valueToExpr(stmt.size), 0, identifiers, recAt(base))}, life: ${compileExpr(valueToExpr(stmt.life), 0, identifiers, recAt(base))}, speed: ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))}, gravity: ${compileExpr(valueToExpr(stmt.gravity), 0, identifiers, recAt(base))} });`
      case 'gk:burst':
        return `${pad}SZGameKit.burst(${JSON.stringify(stmt.effect)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))});`
      case 'gk:drawEffects':
        return `${pad}SZGameKit.drawEffects();`
      case 'gk:loadSound':
        return `${pad}SZGameKit.loadSound(${JSON.stringify(stmt.name)}, ${JSON.stringify(stmt.asset)});`
      case 'gk:playSound':
        return `${pad}SZGameKit.playSound(${JSON.stringify(stmt.name)});`
      case 'gk:playEffect':
        return `${pad}SZGameKit.playEffect(${JSON.stringify(stmt.fx)});`
      case 'gk:playTone':
        return `${pad}SZGameKit.playTone(${compileExpr(valueToExpr(stmt.freq), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.ms), 0, identifiers, recAt(base))});`
      default:
        throw new GeneratorError(`Statement de extensão sem gerador: ${stmt.type}`)
    }
  }

  function gameKitThreeDStatementToCode(): string {
    const codecTools = {
      pad,
      id: (name: string) => identifiers.get(name),
      expression: (value: JSExpr) => compileExpr(value, 0, identifiers, recAt(base)),
      body: (body: JSStatement[]) =>
        compileStatements(body, indent + 1, identifiers, childMapContext(mapContext, base + 1)),
    }
    const model =
      sceneGameKit3DStatementToCode(stmt, codecTools) ??
      gameKit3DModelStatementToCode(stmt, codecTools) ??
      gameKit3DGameplayStatementToCode(stmt, codecTools)
    if (model !== undefined) return model
    switch (stmt.type) {
      // ---- Jogo 3D Avançado (game-3d-advanced): window.SZGameKit3D ----
      case 'g3k:setup':
        return `${pad}SZGameKit3D.setup({ width: ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, height: ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))}, world: ${compileExpr(valueToExpr(stmt.world), 0, identifiers, recAt(base))}, sky: ${JSON.stringify(stmt.sky)}, ground: ${JSON.stringify(stmt.ground)} });`
      case 'g3k:scatterDecor':
        return `${pad}SZGameKit3D.scatterDecor(${compileExpr(valueToExpr(stmt.count), 0, identifiers, recAt(base))});`
      case 'g3k:setEffects':
        return `${pad}SZGameKit3D.setEffects({ shadows: ${stmt.shadows}, bloom: ${stmt.bloom}, strength: ${compileExpr(valueToExpr(stmt.strength), 0, identifiers, recAt(base))}, vignette: ${stmt.vignette} });`
      case 'g3k:start':
        // Compatibilidade com projetos antigos: o envelope de ciclo de vida já
        // inicia o motor uma única vez depois de registrar toda a fábrica.
        return ''
      case 'g3k:defineMold': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit3D.defineMold(${JSON.stringify(stmt.name)}, { health: ${compileExpr(valueToExpr(stmt.health), 0, identifiers, recAt(base))}, speed: ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))} }, () => {\n${body}\n${pad}});`
      }
      case 'g3k:part':
        return `${pad}SZGameKit3D.part({ shape: ${JSON.stringify(stmt.shape)}, material: ${JSON.stringify(stmt.material)}, color: ${JSON.stringify(stmt.color)}, texture: ${JSON.stringify(stmt.texture)}, model: ${JSON.stringify(stmt.model)}, w: ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))}, h: ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))}, d: ${compileExpr(valueToExpr(stmt.d), 0, identifiers, recAt(base))}, x: ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, y: ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, z: ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))} });`
      case 'g3k:spawn':
        return `${pad}SZGameKit3D.spawn(${JSON.stringify(stmt.mold)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))});`
      case 'g3k:spawnNamed': {
        const v = identifiers.get(stmt.varName)
        return `${pad}const ${v} = SZGameKit3D.spawn(${JSON.stringify(stmt.mold)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))});`
      }
      case 'g3k:spawnFrom':
        return `${pad}SZGameKit3D.spawnFrom(${JSON.stringify(stmt.mold)}, ${identifiers.get(stmt.fromVar)});`
      case 'g3k:spawnRing':
        return `${pad}SZGameKit3D.spawnRing(${JSON.stringify(stmt.mold)}, ${compileExpr(valueToExpr(stmt.count), 0, identifiers, recAt(base))}, ${identifiers.get(stmt.fromVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'g3k:startSpawner':
        return `${pad}SZGameKit3D.startSpawner(${JSON.stringify(stmt.mold)}, ${compileExpr(valueToExpr(stmt.seconds), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.where)});`
      case 'g3k:stopSpawner':
        return `${pad}SZGameKit3D.stopSpawner(${JSON.stringify(stmt.mold)});`
      case 'g3k:forEachAlive': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit3D.forEachAlive(${JSON.stringify(stmt.mold)}, (${identifiers.get(stmt.itemName)}) => {\n${body}\n${pad}});`
      }
      case 'g3k:recycle':
        return `${pad}SZGameKit3D.recycle(${identifiers.get(stmt.charVar)});`
      case 'g3k:recycleAll':
        return `${pad}SZGameKit3D.recycleAll(${JSON.stringify(stmt.mold)});`
      case 'g3k:cullFar':
        return `${pad}SZGameKit3D.cullFar(${JSON.stringify(stmt.mold)}, ${compileExpr(valueToExpr(stmt.dist), 0, identifiers, recAt(base))});`
      case 'g3k:onUpdate': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit3D.onUpdate((${identifiers.get(stmt.dtName)}) => {\n${body}\n${pad}});`
      }
      case 'g3k:moveWithKeys':
        return `${pad}SZGameKit3D.moveWithKeys(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'g3k:setPauseKey':
        return `${pad}SZGameKit3D.setPauseKey(${JSON.stringify(stmt.key)});`
      case 'g3k:cameraFollow':
        return `${pad}SZGameKit3D.cameraFollow(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.dist), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.height), 0, identifiers, recAt(base))});`
      case 'g3k:cameraOrbit':
        return `${pad}SZGameKit3D.cameraOrbit(${compileExpr(valueToExpr(stmt.dist), 0, identifiers, recAt(base))});`
      case 'g3k:cameraTop':
        return `${pad}SZGameKit3D.cameraTop(${compileExpr(valueToExpr(stmt.height), 0, identifiers, recAt(base))});`
      case 'g3k:cameraAngle':
        return `${pad}SZGameKit3D.cameraAngle(${compileExpr(valueToExpr(stmt.az), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.el), 0, identifiers, recAt(base))});`
      case 'g3k:cameraDistance':
        return `${pad}SZGameKit3D.cameraDistance(${compileExpr(valueToExpr(stmt.dist), 0, identifiers, recAt(base))});`
      case 'g3k:cameraLens':
        return `${pad}SZGameKit3D.cameraLens(${compileExpr(valueToExpr(stmt.fov), 0, identifiers, recAt(base))});`
      case 'g3k:cameraLookAt':
        return `${pad}SZGameKit3D.cameraLookAt(${identifiers.get(stmt.charVar)});`
      case 'g3k:cameraLookAtPoint':
        return `${pad}SZGameKit3D.cameraLookAtPoint(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))});`
      case 'g3k:cameraSmooth':
        return `${pad}SZGameKit3D.cameraSmooth(${compileExpr(valueToExpr(stmt.lambda), 0, identifiers, recAt(base))});`
      case 'g3k:place':
        return `${pad}SZGameKit3D.place(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))});`
      case 'g3k:setYaw':
        return `${pad}SZGameKit3D.setYaw(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.degrees), 0, identifiers, recAt(base))});`
      case 'g3k:setVelocity':
        return `${pad}SZGameKit3D.setVelocity(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))});`
      case 'g3k:setDrag':
        return `${pad}SZGameKit3D.setDrag(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.drag), 0, identifiers, recAt(base))});`
      case 'g3k:setEntityValue':
        return `${pad}SZGameKit3D.setEntityValue(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.key)}, ${compileExpr(stmt.value, 0, identifiers, recAt(base))});`
      case 'g3k:lookAt':
        return `${pad}SZGameKit3D.lookAt(${identifiers.get(stmt.charVar)}, ${identifiers.get(stmt.targetVar)});`
      case 'g3k:moveForward':
        return `${pad}SZGameKit3D.moveForward(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'g3k:fall':
        return `${pad}SZGameKit3D.fall(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.g), 0, identifiers, recAt(base))});`
      case 'g3k:jump':
        return `${pad}SZGameKit3D.jump(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.force), 0, identifiers, recAt(base))});`
      case 'g3k:makeSolid':
        return `${pad}SZGameKit3D.makeSolid(${JSON.stringify(stmt.mold)});`
      case 'g3k:platformerKeys':
        return `${pad}SZGameKit3D.platformerKeys(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.jump), 0, identifiers, recAt(base))});`
      case 'g3k:setCollider':
        return `${pad}SZGameKit3D.setCollider(${JSON.stringify(stmt.mold)}, ${JSON.stringify(stmt.shape)});`
      case 'g3k:setPhysics':
        return `${pad}SZGameKit3D.setPhysics(${JSON.stringify(stmt.mold)}, ${JSON.stringify(stmt.kind)});`
      case 'g3k:playAnim':
        return `${pad}SZGameKit3D.playAnim(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.clip)}, ${stmt.loop});`
      case 'g3k:stopAnim':
        return `${pad}SZGameKit3D.stopAnim(${identifiers.get(stmt.charVar)});`
      case 'g3k:playMusic':
        return `${pad}SZGameKit3D.playMusic(${JSON.stringify(stmt.name)});`
      case 'g3k:stopMusic':
        return `${pad}SZGameKit3D.stopMusic();`
      case 'g3k:say':
        return `${pad}SZGameKit3D.say(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.text), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.seconds), 0, identifiers, recAt(base))});`
      case 'g3k:hideSay':
        return `${pad}SZGameKit3D.hideSay(${identifiers.get(stmt.charVar)});`
      case 'g3k:passThrough':
        return `${pad}SZGameKit3D.passThrough(${identifiers.get(stmt.charVar)}, ${stmt.ghost ? 'true' : 'false'});`
      case 'g3k:showHealthBar':
        return `${pad}SZGameKit3D.showHealthBar(${JSON.stringify(stmt.mold)}, ${stmt.on ? 'true' : 'false'});`
      case 'g3k:setSeed':
        return `${pad}SZGameKit3D.setSeed(${compileExpr(valueToExpr(stmt.seed), 0, identifiers, recAt(base))});`
      case 'g3k:makeTrigger':
        return `${pad}SZGameKit3D.makeTrigger(${JSON.stringify(stmt.mold)});`
      case 'g3k:onOverlap': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit3D.onOverlap(${JSON.stringify(stmt.mold)}, (${identifiers.get(stmt.zoneName)}, ${identifiers.get(stmt.whoName)}) => {\n${body}\n${pad}});`
      }
      case 'g3k:setBounce':
        return `${pad}SZGameKit3D.setBounce(${JSON.stringify(stmt.mold)}, ${compileExpr(valueToExpr(stmt.amount), 0, identifiers, recAt(base))});`
      case 'g3k:setFriction':
        return `${pad}SZGameKit3D.setFriction(${JSON.stringify(stmt.mold)}, ${compileExpr(valueToExpr(stmt.amount), 0, identifiers, recAt(base))});`
      case 'g3k:addLight':
        return `${pad}SZGameKit3D.addLight(${JSON.stringify(stmt.color)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.intensity), 0, identifiers, recAt(base))});`
      case 'g3k:setAmbient':
        return `${pad}SZGameKit3D.setAmbient(${compileExpr(valueToExpr(stmt.intensity), 0, identifiers, recAt(base))});`
      case 'g3k:setFog':
        return `${pad}SZGameKit3D.setFog(${JSON.stringify(stmt.color)}, ${compileExpr(valueToExpr(stmt.near), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.far), 0, identifiers, recAt(base))});`
      case 'g3k:setSkyPhoto':
        return `${pad}SZGameKit3D.setSkyPhoto(${JSON.stringify(stmt.photo)});`
      case 'g3k:setSky':
        return `${pad}SZGameKit3D.setSky(${JSON.stringify(stmt.top)}, ${JSON.stringify(stmt.bottom)});`
      case 'g3k:pick': {
        const v = identifiers.get(stmt.varName)
        return `${pad}const ${v} = SZGameKit3D.pick(${JSON.stringify(stmt.mold)});`
      }
      case 'g3k:cameraFps':
        return `${pad}SZGameKit3D.cameraFps(${identifiers.get(stmt.charVar)});`
      case 'g3k:moveFps':
        return `${pad}SZGameKit3D.moveFps(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))});`
      case 'g3k:onEnterEntityState': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit3D.onEnterEntityState(${JSON.stringify(stmt.mold)}, ${JSON.stringify(stmt.state)}, (${identifiers.get(stmt.itemName)}) => {\n${body}\n${pad}});`
      }
      case 'g3k:onEntityStateUpdate': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit3D.onEntityStateUpdate(${JSON.stringify(stmt.mold)}, ${JSON.stringify(stmt.state)}, (${identifiers.get(stmt.itemName)}, ${identifiers.get(stmt.dtName)}) => {\n${body}\n${pad}});`
      }
      case 'g3k:onExitEntityState': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit3D.onExitEntityState(${JSON.stringify(stmt.mold)}, ${JSON.stringify(stmt.state)}, (${identifiers.get(stmt.itemName)}) => {\n${body}\n${pad}});`
      }
      case 'g3k:setEntityState':
        return `${pad}SZGameKit3D.setEntityState(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.state)});`
      case 'g3k:stateTimer':
        return `${pad}SZGameKit3D.stateTimer(${JSON.stringify(stmt.mold)}, ${JSON.stringify(stmt.state)}, ${compileExpr(valueToExpr(stmt.sec), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.next)});`
      case 'g3k:seek':
        return `${pad}SZGameKit3D.seek(${identifiers.get(stmt.charVar)}, ${identifiers.get(stmt.targetVar)});`
      case 'g3k:seekPoint':
        return `${pad}SZGameKit3D.seekPoint(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))});`
      case 'g3k:aimAt':
        return `${pad}SZGameKit3D.aimAt(${identifiers.get(stmt.charVar)}, ${identifiers.get(stmt.targetVar)}, ${compileExpr(valueToExpr(stmt.smooth), 0, identifiers, recAt(base))});`
      case 'g3k:faceVelocity':
        return `${pad}SZGameKit3D.faceVelocity(${identifiers.get(stmt.charVar)});`
      case 'g3k:forEachNear': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit3D.forEachNear(${identifiers.get(stmt.charVar)}, ${JSON.stringify(stmt.mold)}, ${compileExpr(valueToExpr(stmt.radius), 0, identifiers, recAt(base))}, (${identifiers.get(stmt.itemName)}) => {\n${body}\n${pad}});`
      }
      case 'g3k:storeNearest': {
        const v = identifiers.get(stmt.varName)
        return `${pad}const ${v} = SZGameKit3D.nearest(${JSON.stringify(stmt.mold)}, ${identifiers.get(stmt.charVar)});`
      }
      case 'g3k:hurt':
        return `${pad}SZGameKit3D.hurt(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.amount), 0, identifiers, recAt(base))});`
      case 'g3k:heal':
        return `${pad}SZGameKit3D.heal(${identifiers.get(stmt.charVar)}, ${compileExpr(valueToExpr(stmt.amount), 0, identifiers, recAt(base))});`
      case 'g3k:onEntityDeath': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit3D.onEntityDeath(${JSON.stringify(stmt.mold)}, (${identifiers.get(stmt.itemName)}) => {\n${body}\n${pad}});`
      }
      case 'g3k:onHurt': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit3D.onHurt(${JSON.stringify(stmt.mold)}, (${identifiers.get(stmt.itemName)}) => {\n${body}\n${pad}});`
      }
      case 'g3k:defineEffect':
        return `${pad}SZGameKit3D.defineEffect(${JSON.stringify(stmt.name)}, { count: ${compileExpr(valueToExpr(stmt.count), 0, identifiers, recAt(base))}, colorFrom: ${JSON.stringify(stmt.colorFrom)}, colorTo: ${JSON.stringify(stmt.colorTo)}, spread: ${compileExpr(valueToExpr(stmt.spread), 0, identifiers, recAt(base))}, sizeFrom: ${compileExpr(valueToExpr(stmt.sizeFrom), 0, identifiers, recAt(base))}, sizeTo: ${compileExpr(valueToExpr(stmt.sizeTo), 0, identifiers, recAt(base))}, life: ${compileExpr(valueToExpr(stmt.life), 0, identifiers, recAt(base))}, gravity: ${compileExpr(valueToExpr(stmt.gravity), 0, identifiers, recAt(base))} });`
      case 'g3k:burstAt':
        return `${pad}SZGameKit3D.burstAt(${JSON.stringify(stmt.effect)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))});`
      case 'g3k:burstOn':
        return `${pad}SZGameKit3D.burstOn(${JSON.stringify(stmt.effect)}, ${identifiers.get(stmt.charVar)});`
      case 'g3k:defineEmitter':
        return `${pad}SZGameKit3D.defineEmitter(${JSON.stringify(stmt.name)}, { colorFrom: ${JSON.stringify(stmt.colorFrom)}, colorTo: ${JSON.stringify(stmt.colorTo)}, sizeFrom: ${compileExpr(valueToExpr(stmt.sizeFrom), 0, identifiers, recAt(base))}, sizeTo: ${compileExpr(valueToExpr(stmt.sizeTo), 0, identifiers, recAt(base))}, rate: ${compileExpr(valueToExpr(stmt.rate), 0, identifiers, recAt(base))}, speed: ${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))}, cone: ${compileExpr(valueToExpr(stmt.cone), 0, identifiers, recAt(base))}, gravity: ${compileExpr(valueToExpr(stmt.gravity), 0, identifiers, recAt(base))}, glow: ${stmt.glow ? 'true' : 'false'}, curve: ${JSON.stringify(stmt.curve)} });`
      case 'g3k:startEmitter':
        return `${pad}SZGameKit3D.startEmitter(${JSON.stringify(stmt.effect)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))});`
      case 'g3k:emitterOn':
        return `${pad}SZGameKit3D.emitterOn(${JSON.stringify(stmt.effect)}, ${identifiers.get(stmt.charVar)});`
      case 'g3k:stopEmitter':
        return `${pad}SZGameKit3D.stopEmitter(${JSON.stringify(stmt.effect)});`
      case 'g3k:addAttractor':
        return `${pad}SZGameKit3D.addAttractor(${JSON.stringify(stmt.effect)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.intensity), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.radius), 0, identifiers, recAt(base))});`
      case 'g3k:createScreen':
        return `${pad}SZGameKit3D.createScreen(${JSON.stringify(stmt.name)}, ${compileExpr(valueToExpr(stmt.title), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.text), 0, identifiers, recAt(base))});`
      case 'g3k:addButton': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit3D.addButton(${JSON.stringify(stmt.screen)}, ${compileExpr(valueToExpr(stmt.label), 0, identifiers, recAt(base))}, () => {\n${body}\n${pad}});`
      }
      case 'g3k:showScreen':
        return `${pad}SZGameKit3D.showScreen(${JSON.stringify(stmt.name)});`
      case 'g3k:hideScreens':
        return `${pad}SZGameKit3D.hideScreens();`
      case 'g3k:setState':
        return `${pad}SZGameKit3D.setState(${JSON.stringify(stmt.name)});`
      case 'g3k:onEnterState': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit3D.onEnterState(${JSON.stringify(stmt.name)}, () => {\n${body}\n${pad}});`
      }
      case 'g3k:returnToMenu':
        return `${pad}SZGameKit3D.returnToMenu();`
      case 'g3k:onEvent': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZGameKit3D.on(${JSON.stringify(stmt.event)}, () => {\n${body}\n${pad}});`
      }
      case 'g3k:emit':
        return `${pad}SZGameKit3D.emit(${JSON.stringify(stmt.event)});`
      case 'g3k:loadSound':
        return `${pad}SZGameKit3D.loadSound(${JSON.stringify(stmt.name)}, ${JSON.stringify(stmt.asset)});`
      case 'g3k:playSound':
        return `${pad}SZGameKit3D.playSound(${JSON.stringify(stmt.name)});`
      case 'g3k:playEffect':
        return `${pad}SZGameKit3D.playEffect(${JSON.stringify(stmt.fx)});`
      case 'g3k:playTone':
        return `${pad}SZGameKit3D.playTone(${compileExpr(valueToExpr(stmt.freq), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.ms), 0, identifiers, recAt(base))});`
      default:
        throw new GeneratorError(`Statement de extensão sem gerador: ${stmt.type}`)
    }
  }

  function worldThreeDStatementToCode(): string {
    const lot10 = world3DNewStatementToCode(stmt, {
      pad,
      expression: (value) => compileExpr(value, 0, identifiers, recAt(base)),
      body: (body) =>
        compileStatements(body, indent + 1, identifiers, childMapContext(mapContext, base + 1)),
    })
    if (lot10 !== undefined) return lot10
    switch (stmt.type) {
      // ---- Mundo 3D (world-3d) ----
      case 'w3d:setup':
        return `${pad}SZWorld3D.setup({ style: ${JSON.stringify(stmt.style)}, world: ${compileExpr(valueToExpr(stmt.world), 0, identifiers, recAt(base))} });`
      case 'w3d:terrain':
        return `${pad}SZWorld3D.terrain(${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.s), 0, identifiers, recAt(base))});`
      case 'w3d:flatten':
        return `${pad}SZWorld3D.flatten(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.r), 0, identifiers, recAt(base))});`
      case 'w3d:path':
        return `${pad}SZWorld3D.path(${compileExpr(valueToExpr(stmt.x1), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z1), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x2), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z2), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))});`
      case 'w3d:water':
        return `${pad}SZWorld3D.water(${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.color)});`
      case 'w3d:skyPhoto':
        return `${pad}SZWorld3D.skyPhoto(${JSON.stringify(stmt.asset)});`
      case 'w3d:start':
        return `${pad}SZWorld3D.start();`
      case 'w3d:car':
        return `${pad}SZWorld3D.car({ style: ${JSON.stringify(stmt.style)}, color: ${JSON.stringify(stmt.color)} });`
      case 'w3d:carBoost':
        return `${pad}SZWorld3D.carBoost(${compileExpr(valueToExpr(stmt.force), 0, identifiers, recAt(base))});`
      case 'w3d:engineSound':
        return `${pad}SZWorld3D.engineSound(${JSON.stringify(stmt.on ? 'ligado' : 'desligado')});`
      case 'w3d:loadSound':
        return `${pad}SZWorld3D.loadSound(${JSON.stringify(stmt.name)}, ${JSON.stringify(stmt.asset)});`
      case 'w3d:playSound':
        return `${pad}SZWorld3D.playSound(${JSON.stringify(stmt.name)});`
      case 'w3d:playMusic':
        return `${pad}SZWorld3D.playMusic(${JSON.stringify(stmt.name)});`
      case 'w3d:stopMusic':
        return `${pad}SZWorld3D.stopMusic();`
      case 'w3d:say':
        return `${pad}SZWorld3D.say(${compileExpr(valueToExpr(stmt.text), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.secs), 0, identifiers, recAt(base))});`
      case 'w3d:point':
        return `${pad}SZWorld3D.point(${JSON.stringify(stmt.name)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))});`
      case 'w3d:onPoint': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZWorld3D.onPoint(${JSON.stringify(stmt.name)}, () => {\n${body}\n${pad}});`
      }
      case 'w3d:zone':
        return `${pad}SZWorld3D.zone(${JSON.stringify(stmt.name)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.r), 0, identifiers, recAt(base))});`
      case 'w3d:onZone': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZWorld3D.onZone(${JSON.stringify(stmt.name)}, () => {\n${body}\n${pad}});`
      }
      case 'w3d:totemText':
        return `${pad}SZWorld3D.totemText(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.title)}, ${JSON.stringify(stmt.body)});`
      case 'w3d:totemImage':
        return `${pad}SZWorld3D.totemImage(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.image)}, ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))});`
      case 'w3d:galleryCreate':
        return `${pad}SZWorld3D.galleryCreate(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.title)});`
      case 'w3d:galleryAdd':
        return `${pad}SZWorld3D.galleryAdd(${JSON.stringify(stmt.image)}, ${JSON.stringify(stmt.caption)});`
      case 'w3d:raceCreate':
        return `${pad}SZWorld3D.raceCreate(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.deg), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.laps), 0, identifiers, recAt(base))});`
      case 'w3d:raceCheckpoint':
        return `${pad}SZWorld3D.raceCheckpoint(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.deg), 0, identifiers, recAt(base))});`
      case 'w3d:raceOnStart': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZWorld3D.raceOnStart(() => {\n${body}\n${pad}});`
      }
      case 'w3d:raceOnCheckpoint': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZWorld3D.raceOnCheckpoint(() => {\n${body}\n${pad}});`
      }
      case 'w3d:raceOnFinish': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZWorld3D.raceOnFinish(() => {\n${body}\n${pad}});`
      }
      case 'w3d:bowlingCreate':
        return `${pad}SZWorld3D.bowlingCreate(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.deg), 0, identifiers, recAt(base))});`
      case 'w3d:bowlingReset':
        return `${pad}SZWorld3D.bowlingReset();`
      case 'w3d:bowlingOnStrike': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZWorld3D.bowlingOnStrike(() => {\n${body}\n${pad}});`
      }
      case 'w3d:stack':
        return `${pad}SZWorld3D.stack(${compileExpr(valueToExpr(stmt.n), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.thing)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))});`
      case 'w3d:carStats':
        return `${pad}SZWorld3D.carStats(${compileExpr(valueToExpr(stmt.speed), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.turn), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.jump), 0, identifiers, recAt(base))});`
      case 'w3d:carPlace':
        return `${pad}SZWorld3D.carPlace(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.deg), 0, identifiers, recAt(base))});`
      case 'w3d:grass':
        return `${pad}SZWorld3D.grass(${JSON.stringify(stmt.amount)});`
      case 'w3d:scatter':
        return `${pad}SZWorld3D.scatter(${compileExpr(valueToExpr(stmt.n), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.thing)});`
      case 'w3d:scatterModel':
        return `${pad}SZWorld3D.scatterModel(${compileExpr(valueToExpr(stmt.n), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.model)}, ${compileExpr(valueToExpr(stmt.s), 0, identifiers, recAt(base))});`
      case 'w3d:placeThing':
        return `${pad}SZWorld3D.placeThing(${JSON.stringify(stmt.thing)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.s), 0, identifiers, recAt(base))});`
      case 'w3d:placeModel':
        return `${pad}SZWorld3D.placeModel(${JSON.stringify(stmt.model)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.s), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.deg), 0, identifiers, recAt(base))}${stmt.clip ? `, ${JSON.stringify(stmt.clip)}` : ''});`
      case 'w3d:clearArea':
        return `${pad}SZWorld3D.clearArea(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.r), 0, identifiers, recAt(base))});`
      case 'w3d:onCrash': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZWorld3D.onCrash(() => {\n${body}\n${pad}});`
      }
      case 'w3d:horn':
        return `${pad}SZWorld3D.horn();`
      case 'w3d:onHorn': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZWorld3D.onHorn(() => {\n${body}\n${pad}});`
      }
      case 'w3d:carLights':
        return `${pad}SZWorld3D.carLights();`
      case 'w3d:tireMarks':
        return `${pad}SZWorld3D.tireMarks(${JSON.stringify(stmt.on ? 'ligadas' : 'desligadas')});`
      case 'w3d:carPaint':
        return `${pad}SZWorld3D.carPaint(${JSON.stringify(stmt.paint)});`
      case 'w3d:achievement':
        return `${pad}SZWorld3D.achievement(${JSON.stringify(stmt.name)});`
      case 'w3d:onAchievement': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZWorld3D.onAchievement(${JSON.stringify(stmt.name)}, () => {\n${body}\n${pad}});`
      }
      case 'w3d:minimap':
        return `${pad}SZWorld3D.minimap(${JSON.stringify(stmt.mode)});`
      case 'w3d:racePodium':
        return `${pad}SZWorld3D.racePodium();`
      case 'w3d:whisperCorner':
        return `${pad}SZWorld3D.whisperCorner(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))});`
      case 'w3d:flameNote':
        return `${pad}SZWorld3D.flameNote(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.text)});`
      case 'w3d:coinsScatter':
        return `${pad}SZWorld3D.coinsScatter(${compileExpr(valueToExpr(stmt.n), 0, identifiers, recAt(base))});`
      case 'w3d:coinsRing':
        return `${pad}SZWorld3D.coinsRing(${compileExpr(valueToExpr(stmt.n), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.r), 0, identifiers, recAt(base))});`
      case 'w3d:coinsLine':
        return `${pad}SZWorld3D.coinsLine(${compileExpr(valueToExpr(stmt.n), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x1), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z1), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x2), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z2), 0, identifiers, recAt(base))});`
      case 'w3d:onCollect': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZWorld3D.onCollect(() => {\n${body}\n${pad}});`
      }
      case 'w3d:quest':
        return `${pad}SZWorld3D.quest(${JSON.stringify(stmt.name)}, ${JSON.stringify(stmt.desc)});`
      case 'w3d:questDone':
        return `${pad}SZWorld3D.questDone(${JSON.stringify(stmt.name)});`
      case 'w3d:onQuestDone': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZWorld3D.onQuestDone(${JSON.stringify(stmt.name)}, () => {\n${body}\n${pad}});`
      }
      case 'w3d:marker':
        return `${pad}SZWorld3D.marker(${JSON.stringify(stmt.icon)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))});`
      case 'w3d:guideArrow':
        return `${pad}SZWorld3D.guideArrow(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.on ? 'ligada' : 'desligada')});`
      case 'w3d:npc':
        return `${pad}SZWorld3D.npc(${JSON.stringify(stmt.name)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.color)}, ${JSON.stringify(stmt.hat)});`
      case 'w3d:npcWander':
        return `${pad}SZWorld3D.npcWander(${JSON.stringify(stmt.name)}, ${compileExpr(valueToExpr(stmt.r), 0, identifiers, recAt(base))});`
      case 'w3d:npcTalk': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZWorld3D.npcTalk(${JSON.stringify(stmt.name)}, () => {\n${body}\n${pad}});`
      }
      case 'w3d:npcSay':
        return `${pad}SZWorld3D.npcSay(${JSON.stringify(stmt.name)}, ${JSON.stringify(stmt.text)});`
      case 'w3d:npcEmote':
        return `${pad}SZWorld3D.npcEmote(${JSON.stringify(stmt.name)}, ${JSON.stringify(stmt.emote)});`
      case 'w3d:islands':
        return `${pad}SZWorld3D.islands(${compileExpr(valueToExpr(stmt.n), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.y), 0, identifiers, recAt(base))});`
      case 'w3d:boat':
        return `${pad}SZWorld3D.boat(${JSON.stringify(stmt.color)});`
      case 'w3d:bridge':
        return `${pad}SZWorld3D.bridge(${compileExpr(valueToExpr(stmt.x1), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z1), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x2), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z2), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.w), 0, identifiers, recAt(base))});`
      case 'w3d:lighthouse':
        return `${pad}SZWorld3D.lighthouse(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))});`
      case 'w3d:ambience':
        return `${pad}SZWorld3D.ambience(${JSON.stringify(stmt.kind)});`
      case 'w3d:person':
        return `${pad}SZWorld3D.person(${JSON.stringify(stmt.color)}, ${JSON.stringify(stmt.hat)});`
      case 'w3d:personStats':
        return `${pad}SZWorld3D.personStats(${compileExpr(valueToExpr(stmt.walk), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.run), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.jump), 0, identifiers, recAt(base))});`
      case 'w3d:personPlace':
        return `${pad}SZWorld3D.personPlace(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.deg), 0, identifiers, recAt(base))});`
      case 'w3d:personAccessory':
        return `${pad}SZWorld3D.personAccessory(${JSON.stringify(stmt.acc)});`
      case 'w3d:personEmote':
        return `${pad}SZWorld3D.personEmote(${JSON.stringify(stmt.emote)});`
      case 'w3d:onVehicle': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZWorld3D.onVehicle(${JSON.stringify(stmt.when)}, () => {\n${body}\n${pad}});`
      }
      case 'w3d:waterfall':
        return `${pad}SZWorld3D.waterfall(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.h), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.deg), 0, identifiers, recAt(base))});`
      case 'w3d:lamp':
        return `${pad}SZWorld3D.lamp(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))});`
      case 'w3d:city':
        return `${pad}SZWorld3D.city(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.size)}, ${JSON.stringify(stmt.mode)});`
      case 'w3d:district':
        return `${pad}SZWorld3D.district(${JSON.stringify(stmt.kind)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.size), 0, identifiers, recAt(base))});`
      case 'w3d:roadGrid':
        return `${pad}SZWorld3D.roadGrid(${JSON.stringify(stmt.layout)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.size), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.width), 0, identifiers, recAt(base))});`
      case 'w3d:houseRow':
        return `${pad}SZWorld3D.houseRow(${compileExpr(valueToExpr(stmt.n), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x1), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z1), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x2), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z2), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.style)});`
      case 'w3d:quality':
        return `${pad}SZWorld3D.quality(${JSON.stringify(stmt.mode)});`
      case 'w3d:inventoryGive':
        return `${pad}SZWorld3D.inventoryGive(${JSON.stringify(stmt.item)}, ${compileExpr(valueToExpr(stmt.n), 0, identifiers, recAt(base))});`
      case 'w3d:inventoryRemove':
        return `${pad}SZWorld3D.inventoryRemove(${JSON.stringify(stmt.item)}, ${compileExpr(valueToExpr(stmt.n), 0, identifiers, recAt(base))});`
      case 'w3d:stringLights':
        return `${pad}SZWorld3D.stringLights(${compileExpr(valueToExpr(stmt.x1), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z1), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x2), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z2), 0, identifiers, recAt(base))});`
      case 'w3d:traffic':
        return `${pad}SZWorld3D.traffic(${compileExpr(valueToExpr(stmt.n), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.sem)});`
      case 'w3d:door':
        return `${pad}SZWorld3D.door(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.deg), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.title)}, ${JSON.stringify(stmt.body)}, ${JSON.stringify(stmt.image)});`
      case 'w3d:crops':
        return `${pad}SZWorld3D.crops(${compileExpr(valueToExpr(stmt.n), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.kind)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))});`
      case 'w3d:barn':
        return `${pad}SZWorld3D.barn(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.deg), 0, identifiers, recAt(base))});`
      case 'w3d:windmill':
        return `${pad}SZWorld3D.windmill(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))});`
      case 'w3d:fence':
        return `${pad}SZWorld3D.fence(${compileExpr(valueToExpr(stmt.x1), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z1), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x2), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z2), 0, identifiers, recAt(base))});`
      case 'w3d:animals':
        return `${pad}SZWorld3D.animals(${compileExpr(valueToExpr(stmt.n), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.kind)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.r), 0, identifiers, recAt(base))});`
      case 'w3d:crater':
        return `${pad}SZWorld3D.crater(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.r), 0, identifiers, recAt(base))});`
      case 'w3d:flag':
        return `${pad}SZWorld3D.flag(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${JSON.stringify(stmt.color)});`
      case 'w3d:rocket':
        return `${pad}SZWorld3D.rocket(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))});`
      case 'w3d:npcAsk': {
        const bodyA = compileStatements(
          stmt.bodyA,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        const bodyB = compileStatements(
          stmt.bodyB,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 2 + stmt.bodyA.length),
        )
        return `${pad}SZWorld3D.npcAsk(${JSON.stringify(stmt.name)}, ${JSON.stringify(stmt.question)}, ${JSON.stringify(stmt.optA)}, () => {\n${bodyA}\n${pad}}, ${JSON.stringify(stmt.optB)}, () => {\n${bodyB}\n${pad}});`
      }
      case 'w3d:fireflies':
        return `${pad}SZWorld3D.fireflies(${JSON.stringify(stmt.amount)});`
      case 'w3d:campfire':
        return `${pad}SZWorld3D.campfire(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))});`
      case 'w3d:pushPlace':
        return `${pad}SZWorld3D.pushPlace(${JSON.stringify(stmt.thing)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))});`
      case 'w3d:pushScatter':
        return `${pad}SZWorld3D.pushScatter(${compileExpr(valueToExpr(stmt.n), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.r), 0, identifiers, recAt(base))});`
      case 'w3d:letters':
        return `${pad}SZWorld3D.letters(${JSON.stringify(stmt.word)}, ${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.s), 0, identifiers, recAt(base))});`
      case 'w3d:explosive':
        return `${pad}SZWorld3D.explosive(${compileExpr(valueToExpr(stmt.x), 0, identifiers, recAt(base))}, ${compileExpr(valueToExpr(stmt.z), 0, identifiers, recAt(base))});`
      case 'w3d:onExplosion': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZWorld3D.onExplosion(() => {\n${body}\n${pad}});`
      }
      case 'w3d:confetti':
        return `${pad}SZWorld3D.confetti();`
      case 'w3d:fireworks':
        return `${pad}SZWorld3D.fireworks();`
      case 'w3d:tornado':
        return `${pad}SZWorld3D.tornado(${compileExpr(valueToExpr(stmt.secs), 0, identifiers, recAt(base))});`
      case 'w3d:season':
        return `${pad}SZWorld3D.season(${JSON.stringify(stmt.season)});`
      case 'w3d:clouds':
        return `${pad}SZWorld3D.clouds(${JSON.stringify(stmt.amount)});`
      case 'w3d:cameraMode':
        return `${pad}SZWorld3D.cameraMode(${JSON.stringify(stmt.mode)});`
      case 'w3d:effects':
        return `${pad}SZWorld3D.setEffects(${JSON.stringify(stmt.on ? 'ligados' : 'desligados')}, ${compileExpr(valueToExpr(stmt.strength), 0, identifiers, recAt(base))});`
      case 'w3d:dayNight':
        return `${pad}SZWorld3D.dayNight(${compileExpr(valueToExpr(stmt.minutes), 0, identifiers, recAt(base))});`
      case 'w3d:setTime':
        return `${pad}SZWorld3D.setTime(${JSON.stringify(stmt.time)});`
      case 'w3d:weather':
        return `${pad}SZWorld3D.weather(${JSON.stringify(stmt.kind)});`
      case 'w3d:wind':
        return `${pad}SZWorld3D.setWind(${compileExpr(valueToExpr(stmt.force), 0, identifiers, recAt(base))});`
      case 'w3d:onDayNight': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZWorld3D.onDayNight(${JSON.stringify(stmt.when)}, () => {\n${body}\n${pad}});`
      }
      case 'w3d:onUpdate': {
        const body = compileStatements(
          stmt.body,
          indent + 1,
          identifiers,
          childMapContext(mapContext, (mapContext?.startLine ?? 1) + 1),
        )
        return `${pad}SZWorld3D.onUpdate((${identifiers.get(stmt.dtName)}) => {\n${body}\n${pad}});`
      }
      default:
        throw new GeneratorError(`Statement de extensão sem gerador: ${stmt.type}`)
    }
  }
}

function childMapContext(
  mapContext: CompileMapContext | undefined,
  startLine: number,
): CompileMapContext | undefined {
  return mapContext ? { map: mapContext.map, startLine } : undefined
}

/** Acesso a um data-attribute: `.dataset.chave` (chave identificadora) ou `.dataset["chave"]`. */
function datasetAccess(base: string, key: string): string {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key)
    ? `${base}.dataset.${key}`
    : `${base}.dataset[${JSON.stringify(key)}]`
}

/** Acesso a uma propriedade de estilo: `.style.left` (camelCase) ou `.style["z-index"]`. */
function styleAccess(base: string, prop: string): string {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(prop)
    ? `${base}.style.${prop}`
    : `${base}.style[${JSON.stringify(prop)}]`
}

function lastLineEndColumn(code: string): number {
  const lines = code.split('\n')
  return (lines[lines.length - 1]?.length ?? 0) + 1
}

function createPreparedIdentifierScope(statements: JSStatement[]): IdentifierScope {
  // Guarda também o caminho de `compileStatements` chamado de fora (sem passar
  // um escopo) — aqui as recursões de reserva/coleta rodam primeiro. Iterativo,
  // então não estoura a pilha por conta própria.
  assertJSDepth(statements)
  const identifiers = createIdentifierScope()
  // Reserva o elemento <canvas> de cada `canvasSetup` ANTES dos nomes de
  // variável. Assim o elemento fica sempre com o nome `canvas` (estável), em vez
  // de virar `canvas_2` quando, por acaso, existe uma variável homônima ou a
  // ordem dos blocos muda (ex.: ao reorganizar). A alocação preguiçosa anterior
  // dependia da ordem de compilação e causava o nome instável.
  reserveCanvasElements(statements, identifiers)
  // Reserva nomes de CLASSE antes das variáveis: a classe fica com o nome e uma
  // variável homônima (ex.: a instância) recebe um sufixo, evitando
  // `class X {}` + `const X = new X()` (Identifier 'X' already declared).
  reserveClassNames(statements, identifiers)
  const names = collectIdentifierNames(statements)
  for (const name of orderIdentifierNames(names)) identifiers.get(name)
  return identifiers
}

/** Chave única de uma declaração de classe (id do bloco; cai no nome se ausente). */
function classKey(stmt: Extract<JSStatement, { type: 'classDecl' }>): string {
  return stmt.__id ?? stmt.name
}

/** Reserva os nomes de todas as classes declaradas (inclui corpos aninhados). */
function reserveClassNames(statements: JSStatement[], scope: IdentifierScope): void {
  for (const stmt of statements) {
    if (stmt.type === 'classDecl') {
      scope.declareClassName(classKey(stmt), stmt.name)
    }
    switch (stmt.type) {
      case 'if':
        reserveClassNames(stmt.then, scope)
        if (stmt.else) reserveClassNames(stmt.else, scope)
        break
      case 'repeat':
      case 'while':
      case 'doWhile':
      case 'forOf':
      case 'forRange':
      case 'event':
      case 'forEach':
      case 'setTimeout':
      case 'setInterval':
      case 'setTimeoutSeconds':
      case 'setIntervalSeconds':
      case 'animationLoop':
      case 'physicsLiteCollisionEvent':
      case 'physicsLiteTriggerEvent':
      case 'g2d:onStart':
      case 'g2d:updateEachFrame':
      case 'g2d:onSpriteClick':
      case 'g2d:onGroupClick':
      case 'g2d:onPointer':
      case 'g2d:onKey':
      case 'g2d:onActionPressed':
      case 'g2d:onOverlap':
      case 'g2d:onTouchGroup':
      case 'g2d:onJump':
      case 'g2d:onAnyInput':
      case 'g2d:onLevelEnter':
      case 'g2d:forEachInGroup':
      case 'g2d:forEachTileContact':
      case 'g2d:pruneOffscreen':
      case 'g2d:onGroupOverlap':
      case 'g2d:onSpriteGroupOverlap':
      case 'g2d:onEnemyDefeated':
      case 'g2d:onEnemyShotHit':
      case 'g2d:defineShape':
      case 'g2d:everyFrames':
      case 'g2d:everySeconds':
      case 'g2d:afterSeconds':
      case 'g3d:onTouch':
      case 'g3d:animate':
      case 'g3d:forEachInGroup':
      case 'g3d:pruneOffscreen':
      case 'g3d:everySeconds':
        reserveClassNames(stmt.body, scope)
        break
      case 'classDecl':
        reserveClassNames(stmt.ctorBody, scope)
        for (const method of stmt.methods) reserveClassNames(method.body, scope)
        break
      case 'tryCatch':
        reserveClassNames(stmt.body, scope)
        reserveClassNames(stmt.handler, scope)
        if (stmt.finalizer) reserveClassNames(stmt.finalizer, scope)
        break
      case 'fetchJson':
        reserveClassNames(stmt.body, scope)
        if (stmt.catchBody) reserveClassNames(stmt.catchBody, scope)
        break
    }
  }
}

/** Reserva, em ordem, o elemento <canvas> de cada `canvasSetup` (inclui corpos aninhados). */
function reserveCanvasElements(statements: JSStatement[], scope: IdentifierScope): void {
  for (const stmt of statements) {
    if (stmt.type === 'canvasSetup') scope.getCanvasElement(stmt.varName)
    switch (stmt.type) {
      case 'if':
        reserveCanvasElements(stmt.then, scope)
        if (stmt.else) reserveCanvasElements(stmt.else, scope)
        break
      case 'repeat':
      case 'while':
      case 'doWhile':
      case 'forOf':
      case 'forRange':
      case 'event':
      case 'forEach':
      case 'setTimeout':
      case 'setInterval':
      case 'setTimeoutSeconds':
      case 'setIntervalSeconds':
      case 'animationLoop':
      case 'physicsLiteCollisionEvent':
      case 'physicsLiteTriggerEvent':
      case 'g2d:onStart':
      case 'g2d:updateEachFrame':
      case 'g2d:onSpriteClick':
      case 'g2d:onGroupClick':
      case 'g2d:onPointer':
      case 'g2d:onKey':
      case 'g2d:onActionPressed':
      case 'g2d:onOverlap':
      case 'g2d:onTouchGroup':
      case 'g2d:onJump':
      case 'g2d:onAnyInput':
      case 'g2d:onLevelEnter':
      case 'g2d:forEachInGroup':
      case 'g2d:forEachTileContact':
      case 'g2d:pruneOffscreen':
      case 'g2d:onGroupOverlap':
      case 'g2d:onSpriteGroupOverlap':
      case 'g2d:onEnemyDefeated':
      case 'g2d:onEnemyShotHit':
      case 'g2d:defineShape':
      case 'g2d:everyFrames':
      case 'g2d:everySeconds':
      case 'g2d:afterSeconds':
      case 'g3d:onTouch':
      case 'g3d:animate':
      case 'g3d:forEachInGroup':
      case 'g3d:pruneOffscreen':
      case 'g3d:everySeconds':
        reserveCanvasElements(stmt.body, scope)
        break
      case 'classDecl':
        for (const method of stmt.methods) reserveCanvasElements(method.body, scope)
        break
      case 'tryCatch':
        reserveCanvasElements(stmt.body, scope)
        reserveCanvasElements(stmt.handler, scope)
        if (stmt.finalizer) reserveCanvasElements(stmt.finalizer, scope)
        break
      case 'fetchJson':
        reserveCanvasElements(stmt.body, scope)
        if (stmt.catchBody) reserveCanvasElements(stmt.catchBody, scope)
        break
    }
  }
}

function orderIdentifierNames(names: Set<string>): string[] {
  return [...names].sort((a, b) => identifierPriority(a) - identifierPriority(b))
}

function identifierPriority(name: string): number {
  return normalizeIdentifier(name) === name ? 0 : 1
}

function collectIdentifierNames(statements: JSStatement[]): Set<string> {
  const names = new Set<string>()
  for (const statement of statements) collectStatementIdentifiers(statement, names)
  return names
}

function collectStatementIdentifiers(stmt: JSStatement, names: Set<string>): void {
  if (collectGameKitDrawingIdentifiers(stmt, names, collectExprIdentifiers)) return
  if (isSceneStatement(stmt)) {
    for (const arg of stmt.args) collectExprIdentifiers(arg, names)
    if ('parameter' in stmt && stmt.parameter) names.add(stmt.parameter)
    if ('body' in stmt) for (const child of stmt.body) collectStatementIdentifiers(child, names)
    return
  }
  const cenaChildren = cenaChildStatements(stmt)
  if (cenaChildren) {
    for (const child of cenaChildren) collectStatementIdentifiers(child, names)
    return
  }
  if (isTrainingStatement(stmt)) {
    const children =
      stmt.type === 'jt:game'
        ? [...stmt.jtLook, ...stmt.jtRule, ...stmt.jtRounds]
        : stmt.type === 'jt:event'
          ? (stmt.body ?? [])
          : []
    if (stmt.type !== 'jt:game') for (const arg of stmt.args) collectExprIdentifiers(arg, names)
    for (const child of children) collectStatementIdentifiers(child, names)
    return
  }
  if (collectGameRulesIdentifiers(stmt, names, collectExprIdentifiers, collectStatementIdentifiers))
    return
  if (
    collectMultiplayerIdentifiers(stmt, names, collectExprIdentifiers, collectStatementIdentifiers)
  )
    return
  if (stmt.type.startsWith('g2d:')) {
    gameTwoDStatementIdentifiers()
    return
  }
  if (stmt.type.startsWith('g3d:')) {
    gameThreeDStatementIdentifiers()
    return
  }
  if (stmt.type.startsWith('gk:')) {
    gameKitStatementIdentifiers()
    return
  }
  if (stmt.type.startsWith('g3k:')) {
    gameKitThreeDStatementIdentifiers()
    return
  }
  if (stmt.type.startsWith('w3d:')) {
    worldThreeDStatementIdentifiers()
    return
  }

  switch (stmt.type) {
    case 'var':
    case 'assign':
      names.add(stmt.name)
      collectExprIdentifiers(stmt.value, names)
      return
    case 'declareVar':
      names.add(stmt.name)
      return
    case 'if':
      collectExprIdentifiers(stmt.cond, names)
      for (const child of stmt.then) collectStatementIdentifiers(child, names)
      for (const child of stmt.else ?? []) collectStatementIdentifiers(child, names)
      return
    case 'repeat':
      collectExprIdentifiers(stmt.times, names)
      for (const child of stmt.body) collectStatementIdentifiers(child, names)
      return
    case 'while':
    case 'doWhile':
      collectExprIdentifiers(stmt.cond, names)
      for (const child of stmt.body) collectStatementIdentifiers(child, names)
      return
    case 'break':
    case 'continue':
      return
    case 'importStar':
      // O nome importado (ex.: THREE) É um identificador de escopo — reservá-lo
      // impede que uma variável do aluno o renomeie/colida.
      names.add(stmt.name)
      return
    case 'importNamed':
      for (const n of stmt.names) names.add(n)
      return
    case 'forOf':
      names.add(stmt.itemName)
      names.add(stmt.iterableVar)
      for (const child of stmt.body) collectStatementIdentifiers(child, names)
      return
    case 'forRange':
      names.add(stmt.varName)
      collectExprIdentifiers(stmt.from, names)
      collectExprIdentifiers(stmt.to, names)
      collectExprIdentifiers(stmt.step, names)
      for (const child of stmt.body) collectStatementIdentifiers(child, names)
      return
    case 'tryCatch':
      if (stmt.errorName) names.add(stmt.errorName)
      for (const child of stmt.body) collectStatementIdentifiers(child, names)
      for (const child of stmt.handler) collectStatementIdentifiers(child, names)
      for (const child of stmt.finalizer ?? []) collectStatementIdentifiers(child, names)
      return
    case 'fetchJson':
      collectExprIdentifiers(stmt.url, names)
      names.add(stmt.okName)
      if (stmt.catchName) names.add(stmt.catchName)
      for (const child of stmt.body) collectStatementIdentifiers(child, names)
      for (const child of stmt.catchBody ?? []) collectStatementIdentifiers(child, names)
      return
    case 'event':
    case 'animationLoop':
    case 'g2d:onStart':
    case 'g2d:updateEachFrame':
      for (const child of stmt.body) collectStatementIdentifiers(child, names)
      return
    case 'consoleLog':
      collectExprIdentifiers(stmt.value, names)
      return
    case 'setText':
      collectExprIdentifiers(stmt.value, names)
      return
    case 'querySelector':
    case 'querySelectorAll':
    case 'getElementById':
    case 'keyboardSimple':
      names.add(stmt.varName)
      return
    case 'storageSet':
      collectExprIdentifiers(stmt.key, names)
      collectExprIdentifiers(stmt.value, names)
      return
    case 'storageRemove':
      collectExprIdentifiers(stmt.key, names)
      return
    case 'eventMethod':
      return
    case 'createElement':
    case 'createElementNS':
      names.add(stmt.varName)
      return
    case 'getAttribute':
      names.add(stmt.varName)
      if (stmt.targetKind === 'var') names.add(stmt.targetId)
      return
    case 'appendChild':
      names.add(stmt.parentVar)
      names.add(stmt.childVar)
      return
    case 'throwError':
      collectExprIdentifiers(stmt.message, names)
      return
    case 'objectAssign':
      names.add(stmt.targetVar)
      names.add(stmt.sourceVar)
      return
    case 'switch':
      collectExprIdentifiers(stmt.subject, names)
      for (const c of stmt.cases) {
        collectExprIdentifiers(c.match, names)
        for (const s of c.body) collectStatementIdentifiers(s, names)
      }
      for (const s of stmt.default ?? []) collectStatementIdentifiers(s, names)
      return
    case 'setDataset':
    case 'setStyle':
    case 'setAttribute':
      if (stmt.targetKind === 'var') names.add(stmt.targetId)
      collectExprIdentifiers(stmt.value, names)
      return
    case 'canvasSetup':
      names.add(stmt.varName)
      return
    case 'canvasClear':
      names.add(stmt.ctxVar)
      return
    case 'canvasFillStyle':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.color, names)
      return
    case 'canvasFillRect':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.x, names)
      collectExprIdentifiers(stmt.y, names)
      collectExprIdentifiers(stmt.w, names)
      collectExprIdentifiers(stmt.h, names)
      return
    case 'canvasArc':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.x, names)
      collectExprIdentifiers(stmt.y, names)
      collectExprIdentifiers(stmt.r, names)
      return
    case 'canvasStrokeRect':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.x, names)
      collectExprIdentifiers(stmt.y, names)
      collectExprIdentifiers(stmt.w, names)
      collectExprIdentifiers(stmt.h, names)
      return
    case 'canvasClearRect':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.x, names)
      collectExprIdentifiers(stmt.y, names)
      collectExprIdentifiers(stmt.w, names)
      collectExprIdentifiers(stmt.h, names)
      return
    case 'canvasRoundRect':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.x, names)
      collectExprIdentifiers(stmt.y, names)
      collectExprIdentifiers(stmt.w, names)
      collectExprIdentifiers(stmt.h, names)
      collectExprIdentifiers(stmt.r, names)
      return
    case 'canvasEllipse':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.x, names)
      collectExprIdentifiers(stmt.y, names)
      collectExprIdentifiers(stmt.rx, names)
      collectExprIdentifiers(stmt.ry, names)
      return
    case 'canvasArcSlice':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.x, names)
      collectExprIdentifiers(stmt.y, names)
      collectExprIdentifiers(stmt.r, names)
      collectExprIdentifiers(stmt.start, names)
      collectExprIdentifiers(stmt.end, names)
      return
    case 'canvasQuadraticCurve':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.cpx, names)
      collectExprIdentifiers(stmt.cpy, names)
      collectExprIdentifiers(stmt.x, names)
      collectExprIdentifiers(stmt.y, names)
      return
    case 'canvasBezierCurve':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.cp1x, names)
      collectExprIdentifiers(stmt.cp1y, names)
      collectExprIdentifiers(stmt.cp2x, names)
      collectExprIdentifiers(stmt.cp2y, names)
      collectExprIdentifiers(stmt.x, names)
      collectExprIdentifiers(stmt.y, names)
      return
    case 'canvasShadow':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.color, names)
      collectExprIdentifiers(stmt.blur, names)
      return
    case 'canvasStrokeText':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.text, names)
      collectExprIdentifiers(stmt.x, names)
      collectExprIdentifiers(stmt.y, names)
      return
    case 'canvasLineDash':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.segment, names)
      return

    case 'canvasFillText':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.text, names)
      collectExprIdentifiers(stmt.x, names)
      collectExprIdentifiers(stmt.y, names)
      return
    case 'canvasDrawImage':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.x, names)
      collectExprIdentifiers(stmt.y, names)
      collectExprIdentifiers(stmt.w, names)
      collectExprIdentifiers(stmt.h, names)
      return
    // Apelido de som é texto solto, não identificador do programa.
    case 'somLoad':
    case 'somPlay':
    case 'somStop':
    case 'somPlayMusic':
    case 'somStopMusic':
      return
    case 'somVolume':
      collectExprIdentifiers(stmt.level, names)
      return
    case 'somTone':
      collectExprIdentifiers(stmt.frequency, names)
      collectExprIdentifiers(stmt.duration, names)
      collectExprIdentifiers(stmt.level, names)
      return
    case 'somNoise':
      collectExprIdentifiers(stmt.duration, names)
      collectExprIdentifiers(stmt.level, names)
      return
    case 'canvasSave':
    case 'canvasRestore':
      names.add(stmt.ctxVar)
      return
    case 'canvasTranslate':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.x, names)
      collectExprIdentifiers(stmt.y, names)
      return
    case 'canvasRotate':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.angle, names)
      return
    case 'canvasScale':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.sx, names)
      collectExprIdentifiers(stmt.sy, names)
      return
    case 'canvasGradient':
      names.add(stmt.ctxVar)
      names.add(stmt.varName)
      collectExprIdentifiers(stmt.x0, names)
      collectExprIdentifiers(stmt.y0, names)
      collectExprIdentifiers(stmt.x1, names)
      collectExprIdentifiers(stmt.y1, names)
      return
    case 'canvasBeginPath':
    case 'canvasClosePath':
    case 'canvasStroke':
    case 'canvasFill':
    case 'canvasFont':
    case 'canvasTextAlign':
    case 'canvasTextBaseline':
      names.add(stmt.ctxVar)
      return
    case 'canvasArcTo':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.x1, names)
      collectExprIdentifiers(stmt.y1, names)
      collectExprIdentifiers(stmt.x2, names)
      collectExprIdentifiers(stmt.y2, names)
      collectExprIdentifiers(stmt.r, names)
      return
    case 'canvasMoveTo':
    case 'canvasLineTo':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.x, names)
      collectExprIdentifiers(stmt.y, names)
      return
    case 'canvasRect':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.x, names)
      collectExprIdentifiers(stmt.y, names)
      collectExprIdentifiers(stmt.w, names)
      collectExprIdentifiers(stmt.h, names)
      return
    case 'canvasClip':
      names.add(stmt.ctxVar)
      return
    case 'canvasStrokeStyle':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.color, names)
      return
    case 'canvasLineWidth':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.width, names)
      return
    case 'canvasGlobalAlpha':
      names.add(stmt.ctxVar)
      collectExprIdentifiers(stmt.alpha, names)
      return
    case 'classDecl':
      for (const param of stmt.ctorParams ?? []) names.add(param)
      for (const child of stmt.ctorBody) collectStatementIdentifiers(child, names)
      for (const m of stmt.methods) {
        for (const param of m.params) names.add(param)
        for (const child of m.body) collectStatementIdentifiers(child, names)
      }
      return
    case 'newInstance':
      names.add(stmt.varName)
      if (stmt.namespace) names.add(stmt.namespace)
      for (const arg of stmt.args ?? []) collectExprIdentifiers(arg, names)
      return
    case 'callMethod':
      names.add(stmt.objectVar)
      for (const arg of stmt.args ?? []) collectExprIdentifiers(arg, names)
      return
    case 'eventHandler':
      names.add(stmt.handlerName)
      if (stmt.targetKind === 'var') names.add(stmt.target)
      return
    case 'setThisProp':
      collectExprIdentifiers(stmt.value, names)
      return
    case 'setProp':
      names.add(stmt.objectVar)
      collectExprIdentifiers(stmt.value, names)
      return
    case 'memberSet':
      collectExprIdentifiers(stmt.object, names)
      collectExprIdentifiers(stmt.value, names)
      return
    case 'newImage':
      names.add(stmt.varName)
      collectExprIdentifiers(stmt.src, names)
      return
    case 'memberCall':
      collectExprIdentifiers(stmt.object, names)
      for (const arg of stmt.args) collectExprIdentifiers(arg, names)
      return
    case 'superCall':
    case 'superMethodCall':
      for (const arg of stmt.args) collectExprIdentifiers(arg, names)
      return
    case 'exprStatement':
      collectExprIdentifiers(stmt.value, names)
      return
    case 'requestFrame':
      names.add(stmt.fn)
      return
    case 'mountRenderer':
      names.add(stmt.renderer)
      return
    case 'indexSet':
      collectExprIdentifiers(stmt.object, names)
      collectExprIdentifiers(stmt.index, names)
      collectExprIdentifiers(stmt.value, names)
      return
    case 'imageOnLoad':
    case 'imageOnError':
    case 'onClickAssign':
      collectExprIdentifiers(stmt.target, names)
      for (const child of stmt.body) collectStatementIdentifiers(child, names)
      return
    case 'requestFrameDo':
      if (stmt.param) names.add(stmt.param)
      for (const child of stmt.body) collectStatementIdentifiers(child, names)
      return
    case 'threeSceneLoad':
      names.add(stmt.scene)
      names.add(stmt.renderer)
      names.add(stmt.param)
      names.add(stmt.errorParam ?? 'erro')
      for (const child of stmt.body) collectStatementIdentifiers(child, names)
      for (const child of stmt.errorBody ?? []) collectStatementIdentifiers(child, names)
      return
    case 'threeSceneUpdate':
      names.add(stmt.scene)
      names.add(stmt.camera)
      names.add(stmt.focus)
      collectExprIdentifiers(stmt.dt, names)
      return
    case 'physicsLiteScene':
      names.add(stmt.world)
      names.add(stmt.scene)
      return
    case 'loaderLoad':
      names.add(stmt.loaderVar)
      names.add(stmt.param)
      names.add(stmt.errorParam ?? 'erro')
      collectExprIdentifiers(stmt.url, names)
      for (const child of stmt.body) collectStatementIdentifiers(child, names)
      for (const child of stmt.errorBody ?? []) collectStatementIdentifiers(child, names)
      return
    case 'traverseEach':
      collectExprIdentifiers(stmt.object, names)
      names.add(stmt.param)
      for (const child of stmt.body) collectStatementIdentifiers(child, names)
      return
    case 'threeSceneSetup':
      names.add(stmt.scene)
      return
    case 'threeRendererSetup':
      names.add(stmt.renderer)
      return
    case 'threeCameraSetup':
      names.add(stmt.camera)
      collectExprIdentifiers(stmt.fov, names)
      collectExprIdentifiers(stmt.near, names)
      collectExprIdentifiers(stmt.far, names)
      return
    case 'threeLightSetup':
      names.add(stmt.light)
      names.add(stmt.scene)
      collectExprIdentifiers(stmt.color, names)
      collectExprIdentifiers(stmt.intensity, names)
      return
    case 'rendererConfig':
      names.add(stmt.renderer)
      return
    case 'rendererResponsive':
      names.add(stmt.renderer)
      names.add(stmt.camera)
      names.add(stmt.cleanup)
      if (stmt.composer) names.add(stmt.composer)
      return
    case 'environmentLoad':
      names.add(stmt.scene)
      names.add(stmt.texture)
      return
    case 'disposeObject':
      names.add(stmt.object)
      return
    case 'lerpPosition':
      names.add(stmt.object)
      collectExprIdentifiers(stmt.target, names)
      collectExprIdentifiers(stmt.alpha, names)
      collectExprIdentifiers(stmt.dt, names)
      return
    case 'bloomSetup':
      names.add(stmt.composer)
      names.add(stmt.renderer)
      names.add(stmt.scene)
      names.add(stmt.camera)
      collectExprIdentifiers(stmt.strength, names)
      collectExprIdentifiers(stmt.radius, names)
      collectExprIdentifiers(stmt.threshold, names)
      return
    case 'particlesSetup':
      names.add(stmt.particles)
      names.add(stmt.scene)
      collectExprIdentifiers(stmt.count, names)
      collectExprIdentifiers(stmt.size, names)
      collectExprIdentifiers(stmt.spread, names)
      collectExprIdentifiers(stmt.color, names)
      return
    case 'waterSetup':
      names.add(stmt.water)
      names.add(stmt.scene)
      collectExprIdentifiers(stmt.size, names)
      collectExprIdentifiers(stmt.color, names)
      return
    case 'waterTime':
      names.add(stmt.water)
      if (stmt.dt) collectExprIdentifiers(stmt.dt, names)
      return
    case 'grassSetup':
      names.add(stmt.grass)
      names.add(stmt.scene)
      collectExprIdentifiers(stmt.count, names)
      collectExprIdentifiers(stmt.size, names)
      collectExprIdentifiers(stmt.spread, names)
      collectExprIdentifiers(stmt.color, names)
      return
    case 'grassTime':
      names.add(stmt.grass)
      if (stmt.dt) collectExprIdentifiers(stmt.dt, names)
      return
    case 'signSetup':
      names.add(stmt.sign)
      names.add(stmt.scene)
      collectExprIdentifiers(stmt.size, names)
      collectExprIdentifiers(stmt.color, names)
      return
    case 'primitiveSetup':
      names.add(stmt.mesh)
      names.add(stmt.scene)
      collectExprIdentifiers(stmt.width, names)
      collectExprIdentifiers(stmt.height, names)
      collectExprIdentifiers(stmt.depth, names)
      collectExprIdentifiers(stmt.color, names)
      return
    case 'terrainSetup':
      names.add(stmt.terrain)
      names.add(stmt.scene)
      names.add(stmt.heightFunction)
      collectExprIdentifiers(stmt.size, names)
      collectExprIdentifiers(stmt.segments, names)
      collectExprIdentifiers(stmt.hills, names)
      collectExprIdentifiers(stmt.smooth, names)
      collectExprIdentifiers(stmt.color, names)
      return
    case 'roadSetup':
      names.add(stmt.road)
      names.add(stmt.scene)
      collectExprIdentifiers(stmt.x1, names)
      collectExprIdentifiers(stmt.z1, names)
      collectExprIdentifiers(stmt.x2, names)
      collectExprIdentifiers(stmt.z2, names)
      collectExprIdentifiers(stmt.width, names)
      collectExprIdentifiers(stmt.color, names)
      if (stmt.heightFunction) names.add(stmt.heightFunction)
      if (stmt.segments) collectExprIdentifiers(stmt.segments, names)
      return
    case 'buildingSetup':
      names.add(stmt.building)
      names.add(stmt.scene)
      collectExprIdentifiers(stmt.x, names)
      collectExprIdentifiers(stmt.z, names)
      collectExprIdentifiers(stmt.width, names)
      collectExprIdentifiers(stmt.height, names)
      collectExprIdentifiers(stmt.depth, names)
      collectExprIdentifiers(stmt.color, names)
      collectExprIdentifiers(stmt.roofColor, names)
      if (stmt.heightFunction) names.add(stmt.heightFunction)
      return
    case 'citySetup':
      names.add(stmt.city)
      names.add(stmt.scene)
      names.add(stmt.heightFunction)
      collectExprIdentifiers(stmt.blocksX, names)
      collectExprIdentifiers(stmt.blocksZ, names)
      collectExprIdentifiers(stmt.spacing, names)
      collectExprIdentifiers(stmt.roadWidth, names)
      collectExprIdentifiers(stmt.minHeight, names)
      collectExprIdentifiers(stmt.maxHeight, names)
      collectExprIdentifiers(stmt.seed, names)
      collectExprIdentifiers(stmt.color, names)
      collectExprIdentifiers(stmt.roofColor, names)
      return
    case 'physicsLiteSetup':
      names.add(stmt.world)
      if (stmt.heightFunction) names.add(stmt.heightFunction)
      collectExprIdentifiers(stmt.gravity, names)
      collectExprIdentifiers(stmt.maxSubSteps, names)
      return
    case 'physicsLiteStaticBox':
      names.add(stmt.world)
      collectExprIdentifiers(stmt.x, names)
      collectExprIdentifiers(stmt.y, names)
      collectExprIdentifiers(stmt.z, names)
      collectExprIdentifiers(stmt.width, names)
      collectExprIdentifiers(stmt.height, names)
      collectExprIdentifiers(stmt.depth, names)
      return
    case 'physicsLiteStaticSphere':
      names.add(stmt.world)
      collectExprIdentifiers(stmt.x, names)
      collectExprIdentifiers(stmt.y, names)
      collectExprIdentifiers(stmt.z, names)
      collectExprIdentifiers(stmt.radius, names)
      return
    case 'physicsLiteStaticObject':
      names.add(stmt.world)
      names.add(stmt.object)
      return
    case 'physicsLiteStaticCity':
      names.add(stmt.world)
      names.add(stmt.city)
      return
    case 'physicsLiteBody':
      names.add(stmt.world)
      names.add(stmt.object)
      collectExprIdentifiers(stmt.width, names)
      collectExprIdentifiers(stmt.height, names)
      collectExprIdentifiers(stmt.depth, names)
      collectExprIdentifiers(stmt.friction, names)
      collectExprIdentifiers(stmt.bounce, names)
      return
    case 'physicsLiteMove':
      names.add(stmt.world)
      collectExprIdentifiers(stmt.x, names)
      collectExprIdentifiers(stmt.z, names)
      collectExprIdentifiers(stmt.speed, names)
      return
    case 'physicsLiteJump':
      names.add(stmt.world)
      collectExprIdentifiers(stmt.speed, names)
      return
    case 'physicsLiteTrigger':
      names.add(stmt.world)
      collectExprIdentifiers(stmt.x, names)
      collectExprIdentifiers(stmt.y, names)
      collectExprIdentifiers(stmt.z, names)
      collectExprIdentifiers(stmt.width, names)
      collectExprIdentifiers(stmt.height, names)
      collectExprIdentifiers(stmt.depth, names)
      return
    case 'physicsLiteStep':
      names.add(stmt.world)
      collectExprIdentifiers(stmt.dt, names)
      return
    case 'physicsLiteVelocity':
    case 'physicsLiteImpulse':
    case 'physicsLiteTeleport':
      names.add(stmt.world)
      collectExprIdentifiers(stmt.x, names)
      collectExprIdentifiers(stmt.y, names)
      collectExprIdentifiers(stmt.z, names)
      return
    case 'physicsLiteRemove':
    case 'physicsLiteClear':
      names.add(stmt.world)
      return
    case 'physicsLiteCollisionEvent':
      names.add(stmt.world)
      names.add(stmt.bodyParam)
      names.add(stmt.colliderParam)
      for (const child of stmt.body) collectStatementIdentifiers(child, names)
      return
    case 'physicsLiteTriggerEvent':
      names.add(stmt.world)
      names.add(stmt.bodyParam)
      names.add(stmt.triggerParam)
      names.add(stmt.enteringParam)
      for (const child of stmt.body) collectStatementIdentifiers(child, names)
      return
    case 'physicsLiteRaycast':
      names.add(stmt.world)
      names.add(stmt.result)
      collectExprIdentifiers(stmt.ox, names)
      collectExprIdentifiers(stmt.oy, names)
      collectExprIdentifiers(stmt.oz, names)
      collectExprIdentifiers(stmt.dx, names)
      collectExprIdentifiers(stmt.dy, names)
      collectExprIdentifiers(stmt.dz, names)
      collectExprIdentifiers(stmt.maxDistance, names)
      return
    case 'physicsLiteBodyState':
    case 'physicsLiteStats':
      names.add(stmt.world)
      names.add(stmt.result)
      return
    case 'return':
      if (stmt.value !== undefined) collectExprIdentifiers(stmt.value, names)
      return
    case 'funcDecl':
      names.add(stmt.name)
      for (const param of stmt.params) names.add(param)
      for (const child of stmt.body) collectStatementIdentifiers(child, names)
      return
    case 'callFunction':
      names.add(stmt.name)
      for (const arg of stmt.args) collectExprIdentifiers(arg, names)
      return
    case 'awaitStmt':
      collectExprIdentifiers(stmt.value, names)
      return
    case 'setTimeoutCall':
      names.add(stmt.fn)
      collectExprIdentifiers(stmt.delay, names)
      return
    case 'forEach':
      collectExprIdentifiers(stmt.arrayExpr, names)
      names.add(stmt.itemName)
      if (stmt.indexName) names.add(stmt.indexName)
      for (const child of stmt.body) collectStatementIdentifiers(child, names)
      return
    case 'setTimeout':
    case 'setInterval':
    case 'setTimeoutSeconds':
    case 'setIntervalSeconds':
      collectExprIdentifiers(stmt.delay, names)
      for (const child of stmt.body) collectStatementIdentifiers(child, names)
      return
    case 'arrayPush':
      names.add(stmt.arrayVar)
      collectExprIdentifiers(stmt.value, names)
      return
    case 'arrayRemove':
      names.add(stmt.arrayVar)
      return
    case 'arraySplice':
      names.add(stmt.arrayVar)
      collectExprIdentifiers(stmt.start, names)
      collectExprIdentifiers(stmt.count, names)
      return
    case 'classOp':
    case 'rawJS':
    // Tela cheia: sem variáveis a coletar (alvo fixo = a página).
    case 'requestFullscreen':
    case 'exitFullscreen':
    case 'toggleFullscreen':
      return
  }

  function gameTwoDStatementIdentifiers(): void {
    if (
      collectGameTwoDActionIdentifiers(
        stmt,
        names,
        collectExprIdentifiers,
        collectStatementIdentifiers,
      )
    )
      return
    if (
      collectTextSpriteIdentifiers(stmt, names, collectExprIdentifiers, collectStatementIdentifiers)
    )
      return
    switch (stmt.type) {
      case 'g2d:createSprite':
        names.add(stmt.varName)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        return

      case 'g2d:drawSprite':
        names.add(stmt.ctxVar)
        names.add(stmt.spriteVar)
        return
      case 'g2d:setPosition':
        names.add(stmt.spriteVar)
        collectExprIdentifiers(stmt.x, names)
        collectExprIdentifiers(stmt.y, names)
        return
      case 'g2d:setVelocity':
        names.add(stmt.spriteVar)
        collectExprIdentifiers(stmt.vx, names)
        collectExprIdentifiers(stmt.vy, names)
        return

      case 'g2d:gameOver':
        names.add(stmt.ctxVar)
        collectExprIdentifiers(valueToExpr(stmt.text), names)
        return
      case 'g2d:applyVelocity':
      case 'g2d:applyGravity':
        names.add(stmt.spriteVar)
        return
      case 'g2d:bounceOnEdges':
      case 'g2d:bounceOnEdgePair':
        names.add(stmt.spriteVar)
        names.add(stmt.ctxVar)
        return
      case 'g2d:arrowsY':
        names.add(stmt.spriteVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'g2d:paddleBounce':
        names.add(stmt.ballVar)
        names.add(stmt.paddleVar)
        collectExprIdentifiers(valueToExpr(stmt.boost), names)
        return

      case 'g2d:setGravity':
        collectExprIdentifiers(valueToExpr(stmt.value), names)
        return
      case 'g2d:playSound':
        collectExprIdentifiers(valueToExpr(stmt.freq), names)
        collectExprIdentifiers(valueToExpr(stmt.durationMs), names)
        return
      case 'g2d:playNote':
        collectExprIdentifiers(valueToExpr(stmt.ms), names)
        return
      case 'g2d:playFx':
      case 'g2d:playMusic':

      case 'g2d:pauseGame':
      case 'g2d:resumeGame':
      // Apelido de som é texto solto, não identificador do programa.
      case 'g2d:loadSound':
      case 'g2d:playClip':
      case 'g2d:stopClip':
      case 'g2d:playTrack':
      case 'g2d:stopTrack':
        return
      case 'g2d:setVolume':
        collectExprIdentifiers(valueToExpr(stmt.level), names)
        return

      case 'g2d:showFps':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        return
      case 'g2d:drawHitbox':
        names.add(stmt.spriteVar)
        return

      case 'g2d:breakTile':
        names.add(stmt.mapVar)
        names.add(stmt.spriteVar)
        return
      case 'g2d:setTile':
        names.add(stmt.mapVar)
        names.add(stmt.spriteVar)
        collectExprIdentifiers(valueToExpr(stmt.index), names)
        return
      case 'g2d:bringToFront':
      case 'g2d:sendToBack':
        names.add(stmt.spriteVar)
        names.add(stmt.groupVar)
        return
      case 'g2d:aimAt':
        names.add(stmt.spriteVar)
        names.add(stmt.targetVar)
        return
      case 'g2d:moveToward':
        names.add(stmt.spriteVar)
        names.add(stmt.targetVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'g2d:flipSprite':
      case 'g2d:wrapEdges':
        names.add(stmt.spriteVar)
        return
      case 'g2d:setOpacity':
        names.add(stmt.spriteVar)
        collectExprIdentifiers(valueToExpr(stmt.percent), names)
        return
      case 'g2d:setHealth':
        names.add(stmt.spriteVar)
        collectExprIdentifiers(valueToExpr(stmt.amount), names)
        return
      case 'g2d:changeHealth':
        names.add(stmt.spriteVar)
        collectExprIdentifiers(valueToExpr(stmt.delta), names)
        return
      case 'g2d:damageSprite':
        names.add(stmt.spriteVar)
        collectExprIdentifiers(valueToExpr(stmt.amount), names)
        collectExprIdentifiers(valueToExpr(stmt.invincibilityFrames), names)
        return
      case 'g2d:setSize':
        names.add(stmt.spriteVar)
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        return
      case 'g2d:scaleSprite':
        names.add(stmt.spriteVar)
        collectExprIdentifiers(valueToExpr(stmt.factor), names)
        return
      case 'g2d:pruneOld':
        names.add(stmt.groupVar)
        collectExprIdentifiers(valueToExpr(stmt.seconds), names)
        return
      case 'g2d:onPointer':
        names.add(stmt.xName)
        names.add(stmt.yName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g2d:onKey':
      case 'g2d:onActionPressed':
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g2d:onOverlap':
        names.add(stmt.aVar)
        names.add(stmt.bVar)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g2d:onJump':
        names.add(stmt.spriteVar)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g2d:onAnyInput':
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g2d:onLevelEnter':
        names.add(stmt.levelVar)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g2d:createGroup':
      case 'g2d:allEnemiesGroup':
        names.add(stmt.varName)
        return
      case 'g2d:spawnInGroup':
      case 'g2d:spawnImageInGroup':
        names.add(stmt.groupVar)
        if (stmt.varName) names.add(stmt.varName)
        collectExprIdentifiers(stmt.x, names)
        collectExprIdentifiers(stmt.y, names)
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        collectExprIdentifiers(stmt.vx, names)
        collectExprIdentifiers(stmt.vy, names)
        return
      case 'g2d:updateGroup':
      case 'g2d:applyGravityToGroup':
      case 'g2d:clearGroup':
        names.add(stmt.groupVar)
        return
      case 'g2d:drawGroup':
        names.add(stmt.groupVar)
        names.add(stmt.ctxVar)
        return
      case 'g2d:drawGroupByY':
        names.add(stmt.groupVar)
        names.add(stmt.ctxVar)
        return
      case 'g2d:forEachInGroup':
        names.add(stmt.groupVar)
        names.add(stmt.itemName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g2d:forEachTileContact':
        names.add(stmt.spriteVar)
        names.add(stmt.mapVar)
        names.add(stmt.contactName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g2d:pruneOffscreen':
        names.add(stmt.groupVar)
        names.add(stmt.ctxVar)
        names.add(stmt.itemName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g2d:onGroupOverlap':
        names.add(stmt.aGroup)
        names.add(stmt.bGroup)
        names.add(stmt.aName)
        names.add(stmt.bName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g2d:addToGroup':
      case 'g2d:removeFromGroup':
        names.add(stmt.groupVar)
        names.add(stmt.spriteVar)
        return
      case 'g2d:everyFrames':
        collectExprIdentifiers(stmt.n, names)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g2d:everySeconds':
        collectExprIdentifiers(valueToExpr(stmt.seconds), names)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g2d:afterSeconds':
        collectExprIdentifiers(valueToExpr(stmt.seconds), names)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g2d:setHitboxScale':
        names.add(stmt.spriteVar)
        collectExprIdentifiers(valueToExpr(stmt.percent), names)
        return
      case 'g2d:spawnBullet':
        names.add(stmt.groupVar)
        collectExprIdentifiers(stmt.x, names)
        collectExprIdentifiers(stmt.y, names)
        collectExprIdentifiers(valueToExpr(stmt.radius), names)
        collectExprIdentifiers(stmt.vx, names)
        collectExprIdentifiers(stmt.vy, names)
        return
      case 'g2d:blinkSprite':
        names.add(stmt.spriteVar)
        collectExprIdentifiers(valueToExpr(stmt.frames), names)
        return
      case 'g2d:arrowsX':
        names.add(stmt.spriteVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'g2d:drawScore':
        names.add(stmt.ctxVar)
        collectExprIdentifiers(stmt.value, names)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.size), names)
        return
      case 'g2d:drawLabel':
        collectExprIdentifiers(valueToExpr(stmt.text), names)
        names.add(stmt.ctxVar)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.size), names)
        return

      case 'g2d:drawSpriteHealth':
        names.add(stmt.ctxVar)
        names.add(stmt.spriteVar)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.size), names)
        return
      case 'g2d:drawBar':
        names.add(stmt.ctxVar)
        collectExprIdentifiers(stmt.value, names)
        collectExprIdentifiers(stmt.max, names)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        return
      case 'g2d:showScreen':
        names.add(stmt.ctxVar)
        collectExprIdentifiers(screenTextToExpr(stmt.title), names)
        collectExprIdentifiers(screenTextToExpr(stmt.subtitle), names)
        collectExprIdentifiers(screenTextToExpr(stmt.hint), names)
        return
      case 'g2d:starfield':
        names.add(stmt.ctxVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'g2d:dragX':
      case 'g2d:explode':
        names.add(stmt.spriteVar)
        return
      case 'g2d:createShip':
        names.add(stmt.varName)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        return
      case 'g2d:spawnAsteroid':
        names.add(stmt.groupVar)
        collectExprIdentifiers(stmt.x, names)
        collectExprIdentifiers(stmt.y, names)
        collectExprIdentifiers(valueToExpr(stmt.size), names)
        collectExprIdentifiers(stmt.vx, names)
        collectExprIdentifiers(stmt.vy, names)
        return
      case 'g2d:onSpriteGroupOverlap':
      case 'g2d:onTouchGroup':
        names.add(stmt.spriteVar)
        names.add(stmt.groupVar)
        names.add(stmt.itemName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g2d:steerThrust':
        names.add(stmt.spriteVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        collectExprIdentifiers(valueToExpr(stmt.turn), names)
        return
      case 'g2d:rotateSprite':
      case 'g2d:pointSprite':
        names.add(stmt.spriteVar)
        collectExprIdentifiers(valueToExpr(stmt.deg), names)
        return
      case 'g2d:thrust':
        names.add(stmt.spriteVar)
        collectExprIdentifiers(valueToExpr(stmt.force), names)
        return
      case 'g2d:applyFriction':
        names.add(stmt.spriteVar)
        collectExprIdentifiers(valueToExpr(stmt.factor), names)
        return
      case 'g2d:shootFrom':
        names.add(stmt.spriteVar)
        names.add(stmt.groupVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'g2d:spawnAsteroidEdge':
        names.add(stmt.groupVar)
        collectExprIdentifiers(valueToExpr(stmt.size), names)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'g2d:jumpOnGround':
      case 'g2d:controlDino':
        names.add(stmt.spriteVar)
        names.add(stmt.ctxVar)
        collectExprIdentifiers(valueToExpr(stmt.jump), names)
        return
      case 'g2d:createDino':
        names.add(stmt.varName)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.size), names)
        return
      case 'g2d:createStickHero':
        names.add(stmt.varName)
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        return
      case 'g2d:createStickPath':
      case 'g2d:createBalloonPath':
        names.add(stmt.varName)
        names.add(stmt.ctxVar)
        return
      case 'g2d:createBalloon':
        names.add(stmt.varName)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        return
      case 'g2d:stickPathScenery':
      case 'g2d:stickPathDrop':
      case 'g2d:stickPathDraw':
      case 'g2d:balloonPathScenery':
        names.add(stmt.pathVar)
        return
      case 'g2d:stickPathGrow':
        names.add(stmt.pathVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'g2d:stickPathWalk':
      case 'g2d:balloonPathScroll':
        names.add(stmt.pathVar)
        names.add(stmt.spriteVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'g2d:balloonFire':
        names.add(stmt.spriteVar)
        collectExprIdentifiers(valueToExpr(stmt.force), names)
        return
      case 'g2d:balloonFly':
        names.add(stmt.spriteVar)
        return
      case 'g2d:onStickPathCross':
      case 'g2d:onStickPathPerfect':
      case 'g2d:onBalloonPathTreeHit':
        names.add(stmt.pathVar)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g2d:spawnObstacle':
        names.add(stmt.groupVar)
        names.add(stmt.ctxVar)
        collectExprIdentifiers(stmt.x, names)
        collectExprIdentifiers(valueToExpr(stmt.size), names)
        collectExprIdentifiers(stmt.vx, names)
        return
      case 'g2d:spawnEgg':
        names.add(stmt.groupVar)
        collectExprIdentifiers(stmt.x, names)
        collectExprIdentifiers(stmt.y, names)
        collectExprIdentifiers(stmt.vx, names)
        return
      case 'g2d:forest':
        names.add(stmt.ctxVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'g2d:createCity':
        names.add(stmt.varName)
        return
      case 'g2d:drawCity':
      case 'g2d:drawWind':
      case 'g2d:drawBanana':
        names.add(stmt.ctxVar)
        names.add(stmt.cityVar)
        return
      case 'g2d:placeThrower':
        names.add(stmt.varName)
        names.add(stmt.cityVar)
        return
      case 'g2d:newWind':
      case 'g2d:updateBanana':
        names.add(stmt.cityVar)
        return
      case 'g2d:aimDrag':
        names.add(stmt.ctxVar)
        names.add(stmt.throwerVar)
        return
      case 'g2d:throwBanana':
        names.add(stmt.throwerVar)
        names.add(stmt.cityVar)
        return
      case 'g2d:setStageDescription':
      case 'g2d:setScene':
      case 'g2d:restart':
        return

      case 'g2d:fitScreen':
        collectExprIdentifiers(valueToExpr(stmt.percent), names)
        return
      case 'g2d:stageBorder':
        collectExprIdentifiers(valueToExpr(stmt.width), names)
        return
      case 'g2d:setBackdrop':
        return
      case 'g2d:drawBackdrop':
        names.add(stmt.ctxVar)
        return
      case 'g2d:setupStage':
        collectExprIdentifiers(valueToExpr(stmt.width), names)
        collectExprIdentifiers(valueToExpr(stmt.height), names)
        return
      case 'g2d:setupFull':
        return
      case 'g2d:computerTurn':
        names.add(stmt.throwerVar)
        names.add(stmt.cityVar)
        names.add(stmt.enemyVar)
        return
      case 'g2d:drawAimReadout':
        names.add(stmt.ctxVar)
        return
      case 'g2d:createImageSprite':
        names.add(stmt.varName)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        return
      case 'g2d:setImage':
        names.add(stmt.spriteVar)
        return
      case 'g2d:defineShape':
        // 'ctx' é o parâmetro da figura (binder) — reservar como o onPointer faz
        // com px/py, para os paint_* dentro resolverem `ctx` no mesmo escopo.
        names.add('ctx')
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g2d:createShapeSprite':
        names.add(stmt.varName)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        return
      case 'g2d:setShape':
        names.add(stmt.spriteVar)
        return
      case 'g2d:paintRect':
      case 'g2d:paintEllipse':
        names.add(stmt.ctxVar)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        return
      case 'g2d:paintCircle':
        names.add(stmt.ctxVar)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.r), names)
        return
      case 'g2d:paintTriangle':
        names.add(stmt.ctxVar)
        collectExprIdentifiers(valueToExpr(stmt.x1), names)
        collectExprIdentifiers(valueToExpr(stmt.y1), names)
        collectExprIdentifiers(valueToExpr(stmt.x2), names)
        collectExprIdentifiers(valueToExpr(stmt.y2), names)
        collectExprIdentifiers(valueToExpr(stmt.x3), names)
        collectExprIdentifiers(valueToExpr(stmt.y3), names)
        return
      case 'g2d:paintLine':
        names.add(stmt.ctxVar)
        collectExprIdentifiers(valueToExpr(stmt.x1), names)
        collectExprIdentifiers(valueToExpr(stmt.y1), names)
        collectExprIdentifiers(valueToExpr(stmt.x2), names)
        collectExprIdentifiers(valueToExpr(stmt.y2), names)
        collectExprIdentifiers(valueToExpr(stmt.width), names)
        return
      case 'g2d:loadSpritesheet':
        names.add(stmt.varName)
        collectExprIdentifiers(valueToExpr(stmt.frameW), names)
        collectExprIdentifiers(valueToExpr(stmt.frameH), names)
        return
      case 'g2d:animateSprite':
      case 'g2d:animateOnce':
        names.add(stmt.spriteVar)
        names.add(stmt.sheetVar)
        collectExprIdentifiers(valueToExpr(stmt.from), names)
        collectExprIdentifiers(valueToExpr(stmt.to), names)
        collectExprIdentifiers(valueToExpr(stmt.fps), names)
        return
      case 'g2d:setStateAnim':
        names.add(stmt.spriteVar)
        names.add(stmt.sheetVar)
        collectExprIdentifiers(valueToExpr(stmt.from), names)
        collectExprIdentifiers(valueToExpr(stmt.to), names)
        collectExprIdentifiers(valueToExpr(stmt.fps), names)
        return
      case 'g2d:autoAnimate':
        names.add(stmt.spriteVar)
        return
      case 'g2d:defineEnemySmart':
      case 'g2d:defineEnemyType':
        names.add(stmt.varName)
        collectExprIdentifiers(valueToExpr(stmt.hp), names)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        collectExprIdentifiers(valueToExpr(stmt.dmg), names)
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        return
      case 'g2d:enemyStateAnim':
        names.add(stmt.typeVar)
        names.add(stmt.sheetVar)
        collectExprIdentifiers(valueToExpr(stmt.from), names)
        collectExprIdentifiers(valueToExpr(stmt.to), names)
        collectExprIdentifiers(valueToExpr(stmt.fps), names)
        return
      case 'g2d:setEnemyTypeParam':
        names.add(stmt.typeVar)
        collectExprIdentifiers(valueToExpr(stmt.value), names)
        return
      case 'g2d:enemyAddBehavior':
        names.add(stmt.typeVar)
        return
      case 'g2d:spawnEnemy':
        names.add(stmt.typeVar)
        if (stmt.varName) names.add(stmt.varName)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        return
      case 'g2d:updateEnemyType':
        names.add(stmt.typeVar)
        names.add(stmt.ctxVar)
        names.add(stmt.targetVar)
        return
      case 'g2d:drawEnemyType':
        names.add(stmt.ctxVar)
        names.add(stmt.typeVar)
        return
      case 'g2d:onEnemyDefeated':
      case 'g2d:onEnemyHurt':
        names.add(stmt.typeVar)
        names.add(stmt.itemName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g2d:onEnemyBeamHit':
      case 'g2d:onEnemyShotHit':
        names.add(stmt.spriteVar)
        names.add(stmt.typeVar)
        names.add(stmt.itemName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g2d:hurtByEnemy':
        names.add(stmt.spriteVar)
        names.add(stmt.enemyVar)
        return
      case 'g2d:stompEnemy':
        names.add(stmt.spriteVar)
        names.add(stmt.typeVar)
        collectExprIdentifiers(valueToExpr(stmt.bounce), names)
        return
      case 'g2d:drawFrame':
        names.add(stmt.ctxVar)
        names.add(stmt.sheetVar)
        collectExprIdentifiers(valueToExpr(stmt.index), names)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        return
      case 'g2d:clampToScreen':
        names.add(stmt.spriteVar)
        names.add(stmt.ctxVar)
        return
      case 'g2d:platformer':
        names.add(stmt.spriteVar)
        names.add(stmt.ctxVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        collectExprIdentifiers(valueToExpr(stmt.jump), names)
        return
      case 'g2d:platformerWithTerrain':
        names.add(stmt.spriteVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        collectExprIdentifiers(valueToExpr(stmt.jump), names)
        return
      case 'g2d:jumpWithTerrain':
        names.add(stmt.spriteVar)
        collectExprIdentifiers(valueToExpr(stmt.jump), names)
        return
      case 'g2d:topDown':
      case 'g2d:flyFree':
      case 'g2d:swim':
      case 'g2d:followPointer':
        names.add(stmt.spriteVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'g2d:flap':
        names.add(stmt.spriteVar)
        names.add(stmt.ctxVar)
        collectExprIdentifiers(valueToExpr(stmt.force), names)
        return
      case 'g2d:flash':
      case 'g2d:drawParticles':
        names.add(stmt.ctxVar)
        return
      case 'g2d:shake':
        names.add(stmt.ctxVar)
        collectExprIdentifiers(valueToExpr(stmt.intensity), names)
        return
      case 'g2d:emitParticles':
        collectExprIdentifiers(valueToExpr(stmt.count), names)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        return
      case 'g2d:createTileMap':
        names.add(stmt.varName)
        collectExprIdentifiers(valueToExpr(stmt.tile), names)
        return
      case 'g2d:createTileMapFromAsset':
        names.add(stmt.varName)
        return
      case 'g2d:fitTileMapToStage':
      case 'g2d:drawPreparedTileMap':
        names.add(stmt.mapVar)
        names.add(stmt.ctxVar)
        return
      case 'g2d:placeTileMap':
        names.add(stmt.mapVar)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.size), names)
        return

      case 'g2d:tileMapCollide':
        names.add(stmt.spriteVar)
        names.add(stmt.mapVar)
        return
      case 'g2d:createWorld':
        names.add(stmt.varName)
        collectExprIdentifiers(valueToExpr(stmt.width), names)
        collectExprIdentifiers(valueToExpr(stmt.height), names)
        return
      case 'g2d:createWorldFromTileMap':
        names.add(stmt.varName)
        names.add(stmt.mapVar)
        collectExprIdentifiers(valueToExpr(stmt.size), names)
        return
      case 'g2d:addTileMapToWorld':
        names.add(stmt.worldVar)
        names.add(stmt.mapVar)
        return
      case 'g2d:addSolidGroupToWorld':
      case 'g2d:addPlatformGroupToWorld':
        names.add(stmt.worldVar)
        names.add(stmt.groupVar)
        return
      case 'g2d:addEnemyTypeToWorld':
        names.add(stmt.worldVar)
        names.add(stmt.typeVar)
        return
      case 'g2d:setWorldEdges':
        names.add(stmt.worldVar)
        return
      case 'g2d:configureWorldCamera':
        names.add(stmt.worldVar)
        collectExprIdentifiers(valueToExpr(stmt.deadZoneX), names)
        collectExprIdentifiers(valueToExpr(stmt.deadZoneY), names)
        return
      case 'g2d:collideWorld':
      case 'g2d:followCameraInWorld':
        names.add(stmt.spriteVar)
        names.add(stmt.worldVar)
        return
      case 'g2d:drawWorld':
        names.add(stmt.ctxVar)
        names.add(stmt.worldVar)
        return
      case 'g2d:createLevel':
        names.add(stmt.varName)
        names.add(stmt.worldVar)
        collectExprIdentifiers(valueToExpr(stmt.spawnX), names)
        collectExprIdentifiers(valueToExpr(stmt.spawnY), names)
        return
      case 'g2d:enterLevel':
      case 'g2d:restartLevel':
        names.add(stmt.levelVar)
        names.add(stmt.spriteVar)
        return
      case 'g2d:resetGroupWithLevel':
        names.add(stmt.levelVar)
        names.add(stmt.groupVar)
        return
      case 'g2d:collideCurrentLevel':
      case 'g2d:followCurrentLevelCamera':
        names.add(stmt.spriteVar)
        return
      case 'g2d:drawCurrentLevel':
        names.add(stmt.ctxVar)
        return
      case 'g2d:collideGroup':
        names.add(stmt.spriteVar)
        names.add(stmt.groupVar)
        return
      case 'g2d:collideSprite':
        names.add(stmt.spriteVar)
        names.add(stmt.otherVar)
        return
      case 'g2d:collidePlatform':
        names.add(stmt.spriteVar)
        names.add(stmt.otherVar)
        return
      case 'g2d:collidePlatformGroup':
        names.add(stmt.spriteVar)
        names.add(stmt.groupVar)
        return
      default:
        return
    }
  }

  function gameThreeDStatementIdentifiers(): void {
    switch (stmt.type) {
      case 'g3d:createScene':
      case 'g3d:createFullscreenScene':
        names.add(stmt.varName)
        return
      case 'g3d:setBackground':
        names.add(stmt.worldVar)
        return
      case 'g3d:setCameraPosition':
        names.add(stmt.worldVar)
        collectExprIdentifiers(stmt.x, names)
        collectExprIdentifiers(stmt.y, names)
        collectExprIdentifiers(stmt.z, names)
        return
      case 'g3d:createBox':
        names.add(stmt.varName)
        names.add(stmt.worldVar)
        collectExprIdentifiers(valueToExpr(stmt.size), names)
        return
      case 'g3d:createSphere':
        names.add(stmt.varName)
        names.add(stmt.worldVar)
        collectExprIdentifiers(valueToExpr(stmt.radius), names)
        return
      case 'g3d:setPosition':
      case 'g3d:setRotation':
        names.add(stmt.objVar)
        collectExprIdentifiers(stmt.x, names)
        collectExprIdentifiers(stmt.y, names)
        collectExprIdentifiers(stmt.z, names)
        return
      case 'g3d:animate':
        names.add(stmt.worldVar)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g3d:createBlock':
        names.add(stmt.varName)
        names.add(stmt.worldVar)
        collectExprIdentifiers(valueToExpr(stmt.width), names)
        collectExprIdentifiers(valueToExpr(stmt.height), names)
        collectExprIdentifiers(valueToExpr(stmt.depth), names)
        return
      case 'g3d:setVelocity':
        names.add(stmt.objVar)
        collectExprIdentifiers(stmt.x, names)
        collectExprIdentifiers(stmt.y, names)
        collectExprIdentifiers(stmt.z, names)
        return
      case 'g3d:jump':
        names.add(stmt.objVar)
        collectExprIdentifiers(stmt.force, names)
        return
      case 'g3d:setScale':
        names.add(stmt.objVar)
        collectExprIdentifiers(stmt.factor, names)
        return
      case 'g3d:applyGravity':
        names.add(stmt.objVar)
        names.add(stmt.groundVar)
        return
      case 'g3d:topDown':
        names.add(stmt.objVar)
        collectExprIdentifiers(stmt.speed, names)
        return
      case 'g3d:walkArea':
        names.add(stmt.objVar)
        collectExprIdentifiers(stmt.minX, names)
        collectExprIdentifiers(stmt.maxX, names)
        collectExprIdentifiers(stmt.minZ, names)
        collectExprIdentifiers(stmt.maxZ, names)
        return
      case 'g3d:frameScene':
        names.add(stmt.worldVar)
        collectExprIdentifiers(stmt.width, names)
        collectExprIdentifiers(stmt.height, names)
        collectExprIdentifiers(stmt.depth, names)
        return
      case 'g3d:onTouch':
        names.add(stmt.objVar)
        names.add(stmt.otherVar)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g3d:walkAnimations':
        names.add(stmt.objVar)
        return
      case 'g3d:controlWithKeys':
        names.add(stmt.objVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'g3d:cameraMode':
        names.add(stmt.worldVar)
        if (stmt.objVar) names.add(stmt.objVar)
        return
      case 'g3d:cameraDistance':
        names.add(stmt.worldVar)
        collectExprIdentifiers(valueToExpr(stmt.dist), names)
        collectExprIdentifiers(valueToExpr(stmt.height), names)
        return
      case 'g3d:createGroup':
        names.add(stmt.varName)
        return
      case 'g3d:spawnEnemy':
        names.add(stmt.worldVar)
        names.add(stmt.groupVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'g3d:updateGroup':
        names.add(stmt.groupVar)
        names.add(stmt.groundVar)
        return
      case 'g3d:updateGroupNoGravity':
        names.add(stmt.groupVar)
        return
      case 'g3d:removeFromGroup':
        names.add(stmt.groupVar)
        names.add(stmt.objVar)
        return
      case 'g3d:clearGroup':
        names.add(stmt.groupVar)
        return
      case 'g3d:everySeconds':
        collectExprIdentifiers(valueToExpr(stmt.secs), names)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g3d:createCrossingScene':
        names.add(stmt.varName)
        return
      case 'g3d:createCrosser':
        names.add(stmt.varName)
        names.add(stmt.worldVar)
        return
      case 'g3d:crosserMove':
      case 'g3d:gridStep':
      case 'g3d:gridMove':
        names.add(stmt.objVar)
        return
      case 'g3d:crosserStep':
      case 'g3d:crosserReset':
        names.add(stmt.objVar)
        names.add(stmt.worldVar)
        return
      case 'g3d:addRow':
        names.add(stmt.worldVar)
        collectExprIdentifiers(stmt.rowIndex, names)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'g3d:moveTraffic':
        names.add(stmt.worldVar)
        return
      case 'g3d:generateRows':
        names.add(stmt.worldVar)
        collectExprIdentifiers(valueToExpr(stmt.count), names)
        return
      case 'g3d:moveAcross':
        names.add(stmt.groupVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        collectExprIdentifiers(valueToExpr(stmt.min), names)
        collectExprIdentifiers(valueToExpr(stmt.max), names)
        return
      case 'g3d:gridPosition':
        names.add(stmt.objVar)
        collectExprIdentifiers(stmt.row, names)
        collectExprIdentifiers(stmt.col, names)
        return
      case 'g3d:moveInCircle':
        names.add(stmt.objVar)
        collectExprIdentifiers(valueToExpr(stmt.radius), names)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'g3d:createRaceScene':
        names.add(stmt.varName)
        return
      case 'g3d:createRaceCar':
        names.add(stmt.varName)
        names.add(stmt.worldVar)
        return
      case 'g3d:createRaceTrack':
      case 'g3d:runRivals':
        names.add(stmt.worldVar)
        return
      case 'g3d:raceStep':
      case 'g3d:raceReset':
        names.add(stmt.objVar)
        names.add(stmt.worldVar)
        return
      case 'g3d:raceControl':
        names.add(stmt.objVar)
        return
      case 'g3d:fall':
        names.add(stmt.objVar)
        return
      case 'g3d:slideBetween':
        names.add(stmt.objVar)
        collectExprIdentifiers(valueToExpr(stmt.min), names)
        collectExprIdentifiers(valueToExpr(stmt.max), names)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'g3d:spin':
        names.add(stmt.objVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'g3d:createStackScene':
        names.add(stmt.varName)
        return
      case 'g3d:createStackTower':
      case 'g3d:stackDrop':
      case 'g3d:stackStep':
      case 'g3d:stackReset':
        names.add(stmt.worldVar)
        return
      case 'g3d:moveBy':
        names.add(stmt.objVar)
        collectExprIdentifiers(stmt.x, names)
        collectExprIdentifiers(stmt.y, names)
        collectExprIdentifiers(stmt.z, names)
        return
      case 'g3d:moveTowards':
        names.add(stmt.objVar)
        collectExprIdentifiers(stmt.x, names)
        collectExprIdentifiers(stmt.y, names)
        collectExprIdentifiers(stmt.z, names)
        collectExprIdentifiers(valueToExpr(stmt.factor), names)
        return
      case 'g3d:rotateBy':
        names.add(stmt.objVar)
        collectExprIdentifiers(stmt.amount, names)
        return
      case 'g3d:lookAtObject':
        names.add(stmt.aVar)
        names.add(stmt.bVar)
        return
      case 'g3d:lookAtPoint':
        names.add(stmt.objVar)
        collectExprIdentifiers(stmt.x, names)
        collectExprIdentifiers(stmt.y, names)
        collectExprIdentifiers(stmt.z, names)
        return
      case 'g3d:moveForward':
        names.add(stmt.objVar)
        collectExprIdentifiers(stmt.dist, names)
        return
      case 'g3d:faceVelocity':
      case 'g3d:setSolid':
        names.add(stmt.objVar)
        return
      case 'g3d:body':
        names.add(stmt.objVar)
        collectExprIdentifiers(valueToExpr(stmt.gravity), names)
        return
      case 'g3d:stepBody':
        names.add(stmt.objVar)
        names.add(stmt.worldVar)
        return
      case 'g3d:platformerControls':
        names.add(stmt.objVar)
        names.add(stmt.worldVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        collectExprIdentifiers(valueToExpr(stmt.jump), names)
        return
      case 'g3d:fpsControls':
        names.add(stmt.objVar)
        names.add(stmt.worldVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'g3d:classicPlatformer':
        names.add(stmt.objVar)
        names.add(stmt.worldVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        collectExprIdentifiers(valueToExpr(stmt.jump), names)
        return
      case 'g3d:forEachHit':
        names.add(stmt.objVar)
        names.add(stmt.itemName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g3d:objectFlag':
        names.add(stmt.objVar)
        return
      case 'g3d:setObjectValue':
        names.add(stmt.objVar)
        collectExprIdentifiers(valueToExpr(stmt.value), names)
        return
      case 'g3d:createPlatformScene':
        names.add(stmt.varName)
        return
      case 'g3d:createHero':
        names.add(stmt.varName)
        names.add(stmt.worldVar)
        return
      case 'g3d:stageFrame':
        names.add(stmt.worldVar)
        names.add(stmt.objVar)
        return
      case 'g3d:stage':
        names.add(stmt.worldVar)
        if (stmt.a !== undefined) collectExprIdentifiers(valueToExpr(stmt.a), names)
        if (stmt.b !== undefined) collectExprIdentifiers(valueToExpr(stmt.b), names)
        return
      case 'g3d:onStage':
        names.add(stmt.worldVar)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g3d:resolveCollision':
        names.add(stmt.aVar)
        names.add(stmt.bVar)
        return
      case 'g3d:cameraLookAt':
        names.add(stmt.worldVar)
        names.add(stmt.objVar)
        return
      case 'g3d:setFOV':
        names.add(stmt.worldVar)
        collectExprIdentifiers(valueToExpr(stmt.deg), names)
        return
      case 'g3d:createCylinder':
      case 'g3d:createCone':
        names.add(stmt.varName)
        names.add(stmt.worldVar)
        collectExprIdentifiers(valueToExpr(stmt.radius), names)
        collectExprIdentifiers(valueToExpr(stmt.height), names)
        return
      case 'g3d:createPlane':
        names.add(stmt.varName)
        names.add(stmt.worldVar)
        collectExprIdentifiers(valueToExpr(stmt.width), names)
        collectExprIdentifiers(valueToExpr(stmt.depth), names)
        return
      case 'g3d:createTorus':
        names.add(stmt.varName)
        names.add(stmt.worldVar)
        collectExprIdentifiers(valueToExpr(stmt.radius), names)
        collectExprIdentifiers(valueToExpr(stmt.tube), names)
        return
      case 'g3d:createModel':
        names.add(stmt.varName)
        names.add(stmt.worldVar)
        return
      case 'g3d:createModelFile':
        names.add(stmt.varName)
        names.add(stmt.worldVar)
        collectExprIdentifiers(valueToExpr(stmt.size), names)
        return
      case 'g3d:skyPhoto':
      case 'g3d:loadScene':
        names.add(stmt.worldVar)
        return
      case 'g3d:setColor':
      case 'g3d:setMaterial':
      case 'g3d:setVisible':
      case 'g3d:modelAnimation':
      case 'g3d:sceneStart':
        names.add(stmt.objVar)
        return
      case 'g3d:setTexture':
        names.add(stmt.objVar)
        if (stmt.repeat !== undefined) collectExprIdentifiers(valueToExpr(stmt.repeat), names)
        return
      case 'g3d:setOpacity':
        names.add(stmt.objVar)
        collectExprIdentifiers(valueToExpr(stmt.opacity), names)
        return
      case 'g3d:removeObject':
        names.add(stmt.worldVar)
        names.add(stmt.objVar)
        return
      case 'g3d:addToModel':
        names.add(stmt.modelVar)
        names.add(stmt.partVar)
        return
      case 'g3d:setSky':
      case 'g3d:setShadows':
        names.add(stmt.worldVar)
        return
      case 'g3d:addAmbientLight':
      case 'g3d:addSunLight':
        names.add(stmt.worldVar)
        collectExprIdentifiers(valueToExpr(stmt.intensity), names)
        return
      case 'g3d:addPointLight':
        names.add(stmt.worldVar)
        collectExprIdentifiers(valueToExpr(stmt.intensity), names)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'g3d:setFog':
        names.add(stmt.worldVar)
        collectExprIdentifiers(valueToExpr(stmt.near), names)
        collectExprIdentifiers(valueToExpr(stmt.far), names)
        return
      case 'g3d:spawnCopy':
        names.add(stmt.groupVar)
        names.add(stmt.originalVar)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'g3d:forEachInGroup':
        names.add(stmt.groupVar)
        names.add(stmt.itemName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g3d:pruneOffscreen':
        names.add(stmt.worldVar)
        names.add(stmt.groupVar)
        names.add(stmt.itemName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g3d:pruneArea':
        names.add(stmt.groupVar)
        collectExprIdentifiers(valueToExpr(stmt.min), names)
        collectExprIdentifiers(valueToExpr(stmt.max), names)
        return
      case 'g3d:playEffect':
        return
      case 'g3d:playNote':
        collectExprIdentifiers(valueToExpr(stmt.freq), names)
        collectExprIdentifiers(valueToExpr(stmt.ms), names)
        return
      // Apelido de som é texto solto, não identificador do programa — só o volume
      // aceita expressão e portanto pode carregar variável da criança.
      case 'g3d:loadSound':
      case 'g3d:playSound':
      case 'g3d:stopSound':
      case 'g3d:playMusic':
      case 'g3d:stopMusic':
        return
      case 'g3d:setVolume':
        collectExprIdentifiers(valueToExpr(stmt.level), names)
        return
      default:
        return
    }
  }

  function gameKitStatementIdentifiers(): void {
    switch (stmt.type) {
      case 'gk:setup':
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        return
      case 'gk:stageBorder':
        collectExprIdentifiers(valueToExpr(stmt.width), names)
        return
      case 'gk:setupFull':
      case 'gk:setStageDescription':
      case 'gk:useFont':
      case 'gk:setBackdrop':
      case 'gk:drawBackdrop':
      case 'gk:showHitboxes':
      case 'gk:start':
      case 'gk:loadImage':
      case 'gk:setScreenBg':
      case 'gk:showScreen':
      case 'gk:hideScreens':
      case 'gk:setState':
      case 'gk:restartGame':
      case 'gk:pause':
      case 'gk:resume':
      case 'gk:returnToMenu':
      case 'gk:endGame':
      case 'gk:defineCampaignStage':
      case 'gk:startCampaign':
      case 'gk:goToStage':
      case 'gk:saveCampaign':
      case 'gk:loadCampaign':
      case 'gk:deleteCampaignSave':
      case 'gk:startReplayRecording':
      case 'gk:stopReplayRecording':
      case 'gk:playLastReplay':
      case 'gk:drawBackground':
      case 'gk:setPauseKey':
      case 'gk:rpgHealHero':
        return
      case 'gk:fixedSetup':
        collectExprIdentifiers(valueToExpr(stmt.seed), names)
        return
      case 'gk:defineCampaign':
        collectExprIdentifiers(valueToExpr(stmt.version), names)
        collectExprIdentifiers(valueToExpr(stmt.players), names)
        collectExprIdentifiers(valueToExpr(stmt.seed), names)
        collectExprIdentifiers(valueToExpr(stmt.requiredGems), names)
        return
      case 'gk:setScreenText':
        collectExprIdentifiers(valueToExpr(stmt.title), names)
        collectExprIdentifiers(valueToExpr(stmt.text), names)
        collectExprIdentifiers(valueToExpr(stmt.button), names)
        return
      case 'gk:createScreen':
        collectExprIdentifiers(valueToExpr(stmt.title), names)
        collectExprIdentifiers(valueToExpr(stmt.text), names)
        return
      case 'gk:addButton':
        collectExprIdentifiers(valueToExpr(stmt.label), names)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'gk:onEnterState':
      case 'gk:onGameStart':
      case 'gk:onCampaignEvent':
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'gk:onUpdate':
        names.add(stmt.dtName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'gk:onFixedUpdate':
        names.add(stmt.dtName)
        names.add(stmt.tickName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'gk:onDraw':
      case 'gk:onDrawHud':
        names.add(stmt.ctxName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'gk:onGameClick':
        names.add(stmt.xName)
        names.add(stmt.yName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'gk:setSheet':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.fw), names)
        collectExprIdentifiers(valueToExpr(stmt.fh), names)
        return
      case 'gk:playAnim':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.from), names)
        collectExprIdentifiers(valueToExpr(stmt.to), names)
        collectExprIdentifiers(valueToExpr(stmt.fps), names)
        return
      case 'gk:cameraFollow':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        return
      case 'gk:cameraFollowMap':
        names.add(stmt.charVar) // o mapa é STRING
        return
      case 'gk:cameraStop':
        return
      case 'gk:launchTowards':
        names.add(stmt.charVar)
        names.add(stmt.targetVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'gk:moveByVelocity':
        names.add(stmt.charVar)
        names.add(stmt.dtVar)
        return
      case 'gk:setAngle':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.degrees), names)
        return
      case 'gk:drawBar':
        collectExprIdentifiers(valueToExpr(stmt.current), names)
        collectExprIdentifiers(valueToExpr(stmt.max), names)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        return
      case 'gk:drawCounter':
        for (const value of [stmt.label, stmt.value, stmt.x, stmt.y])
          collectExprIdentifiers(value, names)
        return
      case 'gk:setHealth':
        names.add(stmt.charVar)
        collectExprIdentifiers(stmt.lives, names)
        return
      case 'gk:rpgMoveGrid':
        names.add(stmt.charVar)
        names.add(stmt.dtVar)
        collectExprIdentifiers(valueToExpr(stmt.cell), names)
        return
      case 'gk:rpgBlockCell':
        collectExprIdentifiers(valueToExpr(stmt.cx), names)
        collectExprIdentifiers(valueToExpr(stmt.cy), names)
        return
      case 'gk:rpgCreateNpc':
        collectExprIdentifiers(valueToExpr(stmt.cx), names)
        collectExprIdentifiers(valueToExpr(stmt.cy), names)
        return
      case 'gk:rpgDrawNpcs':
      case 'gk:rpgAddFlag':
      case 'gk:rpgGiveItem':
      case 'gk:rpgRemoveItem':
      case 'gk:rpgGoMap':
      case 'gk:rpgSetStartMap':
      case 'gk:rpgFace':
      case 'gk:rpgNpcWander':
        // Nomes de flag/item/mapa/NPC são STRING (JSON.stringify), não identifier.
        return
      case 'gk:rpgCreateMap':
        collectExprIdentifiers(valueToExpr(stmt.cols), names)
        collectExprIdentifiers(valueToExpr(stmt.rows), names)
        names.add(stmt.ctxName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'gk:rpgOnTalk':
      case 'gk:rpgOnEnterMap':
      case 'gk:rpgOnBattleEnd':
      case 'gk:rpgOnFoeTurn':
      case 'gk:rpgCutscene':
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'gk:rpgSave':
      case 'gk:rpgLoad':
      case 'gk:loadTilemap':
      case 'gk:drawTilemap':
      case 'gk:tilemapSolid':
        // name/asset/layer são STRING (JSON.stringify), não identifier.
        return
      case 'gk:drawShadow':
      case 'gk:drawByDepth':
        names.add(stmt.charVar)
        return
      case 'gk:cameraShake':
        collectExprIdentifiers(valueToExpr(stmt.intensity), names)
        collectExprIdentifiers(valueToExpr(stmt.seconds), names)
        return
      case 'gk:applyGravity':
        names.add(stmt.charVar)
        names.add(stmt.dtVar)
        collectExprIdentifiers(valueToExpr(stmt.g), names)
        return
      case 'gk:jump':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.force), names)
        return
      case 'gk:setVelocity':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.vx), names)
        collectExprIdentifiers(valueToExpr(stmt.vy), names)
        return
      case 'gk:setTerminalVelocity':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.max), names)
        return
      case 'gk:bounceOnEdges':
      case 'gk:wrapEdges':
        names.add(stmt.charVar)
        return
      case 'gk:paddleBounce':
        names.add(stmt.ballVar)
        names.add(stmt.paddleVar)
        return
      case 'gk:boardCreate':
        collectExprIdentifiers(valueToExpr(stmt.cols), names)
        collectExprIdentifiers(valueToExpr(stmt.rows), names)
        collectExprIdentifiers(valueToExpr(stmt.empty), names)
        return
      case 'gk:boardSet':
        collectExprIdentifiers(valueToExpr(stmt.value), names)
        collectExprIdentifiers(valueToExpr(stmt.col), names)
        collectExprIdentifiers(valueToExpr(stmt.row), names)
        return
      case 'gk:playersSetup':
        collectExprIdentifiers(valueToExpr(stmt.n), names)
        return
      case 'gk:nextPlayer':
        return
      case 'gk:moveAlongTrack':
        names.add(stmt.who)
        collectExprIdentifiers(valueToExpr(stmt.spaces), names)
        return
      case 'gk:onTurnChange':
      case 'gk:onLandSpace':
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'gk:pileMoveTop':
        names.add(stmt.fromVar)
        names.add(stmt.toVar)
        return
      case 'gk:pileShuffleFrom':
        names.add(stmt.deckVar)
        names.add(stmt.discardVar)
        return
      case 'gk:cardFlip':
        collectExprIdentifiers(valueToExpr(stmt.card), names)
        return
      case 'gk:handDraw':
        names.add(stmt.pileVar)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        return
      case 'gk:cardsStart':
        collectExprIdentifiers(valueToExpr(stmt.heroHp), names)
        collectExprIdentifiers(valueToExpr(stmt.enemyHp), names)
        return
      case 'gk:cardsEnergyPerTurn':
      case 'gk:cardsSpend':
      case 'gk:cardsHurtEnemy':
      case 'gk:cardsHurtMe':
      case 'gk:cardsGainBlock':
        collectExprIdentifiers(valueToExpr(stmt.n), names)
        return
      case 'gk:cardsEnemyIntent':
        collectExprIdentifiers(valueToExpr(stmt.value), names)
        return
      case 'gk:cardsEndTurn':
      case 'gk:cardsDrawHud':
        return
      case 'gk:cardsOnTurn':
      case 'gk:cardsOnEnemyTurn':
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'gk:collideTilemap':
      case 'gk:collideGroup':
      case 'gk:breakTileAt':
        // map/mold são STRING (JSON.stringify), não identifier.
        names.add(stmt.charVar)
        return
      case 'gk:overlapGroups':
        names.add(stmt.aName)
        names.add(stmt.bName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'gk:everySeconds':
        collectExprIdentifiers(valueToExpr(stmt.seconds), names)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'gk:setTileSize':
        collectExprIdentifiers(valueToExpr(stmt.px), names)
        return
      case 'gk:setTileAt':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.index), names)
        return
      case 'gk:setProperty':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.value), names)
        return
      case 'gk:setFacingDir':
        names.add(stmt.charVar)
        return
      case 'gk:tweenTo':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.seconds), names)
        return
      // 🏃 Kit Plataforma
      case 'gk:platformerHero':
        names.add(stmt.charVar)
        names.add(stmt.dtVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        collectExprIdentifiers(valueToExpr(stmt.force), names)
        return
      case 'gk:setJumpFeel':
        collectExprIdentifiers(valueToExpr(stmt.coyote), names)
        collectExprIdentifiers(valueToExpr(stmt.buffer), names)
        collectExprIdentifiers(valueToExpr(stmt.hold), names)
        collectExprIdentifiers(valueToExpr(stmt.gravity), names)
        return
      case 'gk:doubleJump':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.force), names)
        collectExprIdentifiers(valueToExpr(stmt.times), names)
        return
      case 'gk:wallSlide':
      case 'gk:patrolTurnAtWall':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'gk:wallJump':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.forceX), names)
        collectExprIdentifiers(valueToExpr(stmt.forceY), names)
        return
      case 'gk:climbLadder':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.tile), names)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'gk:oneWayPlatform':
        names.add(stmt.charVar)
        names.add(stmt.dtVar)
        return
      case 'gk:dropThrough':
      case 'gk:respawn':
      case 'gk:platformerAnim':
        names.add(stmt.charVar)
        return
      // 👾 R16
      case 'gk:pkmCreature':
        collectExprIdentifiers(valueToExpr(stmt.hp), names)
        collectExprIdentifiers(valueToExpr(stmt.str), names)
        collectExprIdentifiers(valueToExpr(stmt.def), names)
        collectExprIdentifiers(valueToExpr(stmt.spd), names)
        return
      case 'gk:pkmMove':
        collectExprIdentifiers(valueToExpr(stmt.dmg), names)
        collectExprIdentifiers(valueToExpr(stmt.acc), names)
        return
      case 'gk:pkmTypeChart':
        collectExprIdentifiers(valueToExpr(stmt.mult), names)
        return
      case 'gk:pkmEvolve':
      case 'gk:pkmGive':
      case 'gk:pkmBattleWild':
      case 'gk:pkmTrainerCreature':
        collectExprIdentifiers(valueToExpr(stmt.level), names)
        return
      case 'gk:pkmCatchDifficulty':
      case 'gk:pkmHealTeam':
        return
      case 'gk:pkmGiveBall':
        collectExprIdentifiers(valueToExpr(stmt.count), names)
        collectExprIdentifiers(valueToExpr(stmt.power), names)
        return
      case 'gk:pkmDrawTeam':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        return
      case 'gk:pkmGrassCells':
        collectExprIdentifiers(valueToExpr(stmt.x1), names)
        collectExprIdentifiers(valueToExpr(stmt.y1), names)
        collectExprIdentifiers(valueToExpr(stmt.x2), names)
        collectExprIdentifiers(valueToExpr(stmt.y2), names)
        return
      case 'gk:pkmGrassTiles':
        collectExprIdentifiers(valueToExpr(stmt.index), names)
        return
      case 'gk:pkmWild':
        collectExprIdentifiers(valueToExpr(stmt.min), names)
        collectExprIdentifiers(valueToExpr(stmt.max), names)
        return
      case 'gk:pkmEncounterRate':
        collectExprIdentifiers(valueToExpr(stmt.percent), names)
        return
      case 'gk:pkmBattleTrainer':
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      // 🧭 R15
      case 'gk:defineRegion':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        return
      case 'gk:launchToPoint':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'gk:setVelocityAngle':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.degrees), names)
        collectExprIdentifiers(valueToExpr(stmt.force), names)
        return
      // R21 — primitivos gerais
      case 'gk:floatText':
        collectExprIdentifiers(valueToExpr(stmt.text), names)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.size), names)
        return
      case 'gk:trailOn':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.size), names)
        collectExprIdentifiers(valueToExpr(stmt.rate), names)
        collectExprIdentifiers(valueToExpr(stmt.life), names)
        return
      case 'gk:trailOff':
        names.add(stmt.charVar)
        return
      case 'gk:shockwave':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.radius), names)
        collectExprIdentifiers(valueToExpr(stmt.seconds), names)
        return
      case 'gk:scrollImage':
        collectExprIdentifiers(valueToExpr(stmt.vx), names)
        collectExprIdentifiers(valueToExpr(stmt.vy), names)
        return
      case 'gk:leanOnMove':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.degrees), names)
        return
      case 'gk:fanShot':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.count), names)
        collectExprIdentifiers(valueToExpr(stmt.arc), names)
        collectExprIdentifiers(valueToExpr(stmt.degrees), names)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      // 🚀 R22 — Kit Nave
      case 'gk:naveShip':
        names.add(stmt.charVar)
        names.add(stmt.dtVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        collectExprIdentifiers(valueToExpr(stmt.lean), names)
        return
      case 'gk:navePowerup':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.seconds), names)
        return
      case 'gk:naveWave':
        collectExprIdentifiers(valueToExpr(stmt.cols), names)
        collectExprIdentifiers(valueToExpr(stmt.rows), names)
        collectExprIdentifiers(valueToExpr(stmt.gap), names)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        collectExprIdentifiers(valueToExpr(stmt.drop), names)
        collectExprIdentifiers(valueToExpr(stmt.accel), names)
        return
      case 'gk:naveWaveShooter':
        collectExprIdentifiers(valueToExpr(stmt.seconds), names)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'gk:naveInvasionLine':
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        return
      case 'gk:naveStarfield':
        collectExprIdentifiers(valueToExpr(stmt.count), names)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'gk:naveBomb':
        collectExprIdentifiers(valueToExpr(stmt.radius), names)
        return
      // 🛤️ R25 — caminhos + paralaxe + explosão por folha
      case 'gk:definePath':
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'gk:pathPoint':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        return
      case 'gk:followPath':
        names.add(stmt.charVar)
        names.add(stmt.dtVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'gk:parallaxLayer':
        collectExprIdentifiers(valueToExpr(stmt.fx), names)
        collectExprIdentifiers(valueToExpr(stmt.fy), names)
        return
      case 'gk:sheetBurst':
        collectExprIdentifiers(valueToExpr(stmt.frames), names)
        collectExprIdentifiers(valueToExpr(stmt.fps), names)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.size), names)
        return
      // 🏰 R26 — Kit Defesa de Torre
      case 'gk:tdWave':
        collectExprIdentifiers(valueToExpr(stmt.count), names)
        collectExprIdentifiers(valueToExpr(stmt.gap), names)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'gk:tdSlot':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.size), names)
        return
      case 'gk:tdDrawSlots':
        return
      case 'gk:tdOnBuy':
        names.add(stmt.xName)
        names.add(stmt.yName)
        collectExprIdentifiers(valueToExpr(stmt.cost), names)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'gk:tdFreeSlot':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        return
      case 'gk:tdDrawRange':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.radius), names)
        return
      case 'gk:tdSetCoins':
        collectExprIdentifiers(valueToExpr(stmt.n), names)
        return
      case 'gk:tdAddCoins':
        collectExprIdentifiers(valueToExpr(stmt.n), names)
        return
      case 'gk:setOpacity':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.percent), names)
        return
      case 'gk:fadeTo':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.percent), names)
        collectExprIdentifiers(valueToExpr(stmt.seconds), names)
        return
      case 'gk:tweenProperty':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.to), names)
        collectExprIdentifiers(valueToExpr(stmt.seconds), names)
        return
      case 'gk:setHitbox':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.ox), names)
        collectExprIdentifiers(valueToExpr(stmt.oy), names)
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        return
      case 'gk:setHitboxShape':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.radius), names)
        return
      case 'gk:lutaMatch':
        names.add(stmt.p1Var)
        names.add(stmt.p2Var)
        collectExprIdentifiers(valueToExpr(stmt.rounds), names)
        collectExprIdentifiers(valueToExpr(stmt.seconds), names)
        return
      case 'gk:lutaDrawHud':
        return
      case 'gk:lutaFighter':
        names.add(stmt.charVar)
        names.add(stmt.dtVar)
        return
      case 'gk:lutaAI':
      case 'gk:lutaAttack':
        names.add(stmt.charVar)
        return
      case 'gk:lutaMove':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.damage), names)
        collectExprIdentifiers(valueToExpr(stmt.range), names)
        return
      case 'gk:lutaMoveAnim':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.from), names)
        collectExprIdentifiers(valueToExpr(stmt.to), names)
        return
      case 'gk:setSwingWindow':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.start), names)
        collectExprIdentifiers(valueToExpr(stmt.active), names)
        return
      case 'gk:playAnimOnce':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.from), names)
        collectExprIdentifiers(valueToExpr(stmt.to), names)
        collectExprIdentifiers(valueToExpr(stmt.fps), names)
        return
      case 'gk:setEntityState':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.seconds), names)
        return
      case 'gk:stateAnim':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.from), names)
        collectExprIdentifiers(valueToExpr(stmt.to), names)
        collectExprIdentifiers(valueToExpr(stmt.fps), names)
        return
      case 'gk:stateLook':
      case 'gk:autoAnimate':
        names.add(stmt.charVar)
        return
      case 'gk:thrust':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.degrees), names)
        collectExprIdentifiers(valueToExpr(stmt.force), names)
        return
      case 'gk:applyFriction':
        names.add(stmt.charVar)
        names.add(stmt.dtVar) // o "usando o tempo" é uma VARIÁVEL, não um valor
        collectExprIdentifiers(valueToExpr(stmt.factor), names)
        return
      case 'gk:waitThen':
        collectExprIdentifiers(valueToExpr(stmt.seconds), names)
        // ⚠️ o corpo é por-statement: sem o laço, a variável criada lá dentro some
        for (const s of stmt.body) collectStatementIdentifiers(s, names)
        return
      case 'gk:fadeScreen':
        collectExprIdentifiers(valueToExpr(stmt.seconds), names)
        return
      case 'gk:flashScreen':
        collectExprIdentifiers(valueToExpr(stmt.times), names)
        return
      case 'gk:saveValue':
        collectExprIdentifiers(stmt.value, names)
        return
      case 'gk:playMusic':
      case 'gk:stopSound':
        return
      case 'gk:setVolume':
        collectExprIdentifiers(valueToExpr(stmt.level), names)
        return
      case 'gk:createEmptyTilemap':
        collectExprIdentifiers(valueToExpr(stmt.cols), names)
        collectExprIdentifiers(valueToExpr(stmt.rows), names)
        collectExprIdentifiers(valueToExpr(stmt.fill), names)
        return
      case 'gk:moveWithCustomKeys':
        names.add(stmt.charVar)
        names.add(stmt.dtVar)
        return
      case 'gk:movingPlatform':
        names.add(stmt.charVar)
        names.add(stmt.dtVar)
        collectExprIdentifiers(valueToExpr(stmt.x1), names)
        collectExprIdentifiers(valueToExpr(stmt.y1), names)
        collectExprIdentifiers(valueToExpr(stmt.x2), names)
        collectExprIdentifiers(valueToExpr(stmt.y2), names)
        collectExprIdentifiers(valueToExpr(stmt.seconds), names)
        return
      case 'gk:rideOn':
        names.add(stmt.charVar)
        return
      case 'gk:stompKill':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.bounce), names)
        return
      case 'gk:setCheckpoint':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        return
      case 'gk:platStateFrames':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.from), names)
        collectExprIdentifiers(valueToExpr(stmt.to), names)
        collectExprIdentifiers(valueToExpr(stmt.fps), names)
        return
      case 'gk:attackFacing':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.range), names)
        collectExprIdentifiers(valueToExpr(stmt.duration), names)
        return
      case 'gk:patrolAround':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.ox), names)
        collectExprIdentifiers(valueToExpr(stmt.oy), names)
        collectExprIdentifiers(valueToExpr(stmt.radius), names)
        return
      case 'gk:drawHearts':
        collectExprIdentifiers(valueToExpr(stmt.current), names)
        collectExprIdentifiers(valueToExpr(stmt.max), names)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        return
      case 'gk:rpgMenu':
        collectExprIdentifiers(valueToExpr(stmt.title), names)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'gk:rpgOption':
        collectExprIdentifiers(valueToExpr(stmt.label), names)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'gk:setWalkSheet':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.fw), names)
        collectExprIdentifiers(valueToExpr(stmt.fh), names)
        return
      case 'gk:rpgWait':
        collectExprIdentifiers(valueToExpr(stmt.seconds), names)
        return
      case 'gk:rpgNpcWalkTo':
        collectExprIdentifiers(valueToExpr(stmt.cx), names)
        collectExprIdentifiers(valueToExpr(stmt.cy), names)
        return
      case 'gk:rpgOnStep':
        collectExprIdentifiers(valueToExpr(stmt.cx), names)
        collectExprIdentifiers(valueToExpr(stmt.cy), names)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'gk:rpgSay':
        collectExprIdentifiers(valueToExpr(stmt.text), names)
        collectExprIdentifiers(valueToExpr(stmt.speaker), names)
        return
      case 'gk:rpgDrawInventory':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        return
      case 'gk:rpgCreateDoor':
        collectExprIdentifiers(valueToExpr(stmt.cx), names)
        collectExprIdentifiers(valueToExpr(stmt.cy), names)
        return
      // 🌍 Mundo aberto (side/map são STRING; não há refs de identificador)
      case 'gk:rpgConnectEdge':
        return
      case 'gk:rpgBattleStats':
        collectExprIdentifiers(valueToExpr(stmt.hp), names)
        collectExprIdentifiers(valueToExpr(stmt.str), names)
        collectExprIdentifiers(valueToExpr(stmt.def), names)
        return
      case 'gk:rpgBattleStart':
        collectExprIdentifiers(valueToExpr(stmt.hp), names)
        collectExprIdentifiers(valueToExpr(stmt.str), names)
        collectExprIdentifiers(valueToExpr(stmt.def), names)
        return
      case 'gk:rpgSetSpecial':
        collectExprIdentifiers(valueToExpr(stmt.dmg), names)
        collectExprIdentifiers(valueToExpr(stmt.cost), names)
        return
      case 'gk:rpgGivePotion':
        collectExprIdentifiers(valueToExpr(stmt.heal), names)
        return
      case 'gk:rpgBattleReward':
        collectExprIdentifiers(valueToExpr(stmt.xp), names)
        return
      case 'gk:rpgInflict':
        collectExprIdentifiers(valueToExpr(stmt.turns), names)
        return
      case 'gk:rpgAddAlly':
      case 'gk:rpgAddFoe':
        collectExprIdentifiers(valueToExpr(stmt.hp), names)
        collectExprIdentifiers(valueToExpr(stmt.str), names)
        collectExprIdentifiers(valueToExpr(stmt.def), names)
        return
      case 'gk:rpgTeachMove':
        collectExprIdentifiers(valueToExpr(stmt.dmg), names)
        collectExprIdentifiers(valueToExpr(stmt.cost), names)
        return
      case 'gk:rpgTeachHeal':
        collectExprIdentifiers(valueToExpr(stmt.amount), names)
        collectExprIdentifiers(valueToExpr(stmt.cost), names)
        return
      case 'gk:rpgAddBoss':
      case 'gk:rpgDefineBattler':
        collectExprIdentifiers(valueToExpr(stmt.hp), names)
        collectExprIdentifiers(valueToExpr(stmt.str), names)
        collectExprIdentifiers(valueToExpr(stmt.def), names)
        return
      case 'gk:rpgBattleNamed':
      case 'gk:rpgAddFoeNamed':
      case 'gk:rpgFoeUse':
        return
      case 'gk:rpgFoeHitAll':
        collectExprIdentifiers(valueToExpr(stmt.dmg), names)
        return
      case 'gk:createCharacter':
        names.add(stmt.varName)
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'gk:moveWithKeys':
        names.add(stmt.charVar)
        names.add(stmt.dtVar)
        return
      case 'gk:keepOnScreen':
      case 'gk:drawCharacter':
      case 'gk:resetCharacter':
        names.add(stmt.charVar)
        return
      case 'gk:placeCharacter':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        return
      case 'gk:setSpeedMultiplier':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.factor), names)
        return
      // ----- game-2d-advanced P24 -----
      case 'gk:emit':
      case 'gk:drawActive':
      case 'gk:missionKill':
      case 'gk:drawEffects':
      case 'gk:playEffect':
      case 'gk:playSound':
      case 'gk:loadSound':
        // Nomes de aviso/molde/efeito/som são STRING (JSON.stringify), não identifier.
        return
      case 'gk:onEvent':
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'gk:defineMold':
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        collectExprIdentifiers(valueToExpr(stmt.health), names)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        collectExprIdentifiers(valueToExpr(stmt.damage), names)
        return
      case 'gk:spawnFromMold':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        return
      case 'gk:startSpawner':
        collectExprIdentifiers(valueToExpr(stmt.seconds), names)
        return
      case 'gk:stopSpawner':
        return
      case 'gk:spawnNamed':
        names.add(stmt.varName)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        return
      case 'gk:forEachActive':
        names.add(stmt.itemName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'gk:cullOffscreen':
        collectExprIdentifiers(valueToExpr(stmt.margin), names)
        return
      case 'gk:recycle':
        names.add(stmt.charVar)
        return
      case 'gk:defineLook':
        names.add(stmt.ctxName)
        if (stmt.baseW !== undefined) collectExprIdentifiers(valueToExpr(stmt.baseW), names)
        if (stmt.baseH !== undefined) collectExprIdentifiers(valueToExpr(stmt.baseH), names)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'gk:drawLook':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        return
      case 'gk:seek':
        names.add(stmt.charVar)
        names.add(stmt.targetVar)
        names.add(stmt.dtVar)
        return
      case 'gk:drift':
        names.add(stmt.charVar)
        names.add(stmt.dtVar)
        return
      case 'gk:face':
        names.add(stmt.charVar)
        names.add(stmt.targetVar)
        return
      case 'gk:hurt':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.amount), names)
        collectExprIdentifiers(valueToExpr(stmt.iframes), names)
        return
      case 'gk:knockback':
        names.add(stmt.charVar)
        names.add(stmt.fromVar)
        collectExprIdentifiers(valueToExpr(stmt.force), names)
        return
      case 'gk:drawHealthBar':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.max), names)
        return
      case 'gk:setMission':
        collectExprIdentifiers(valueToExpr(stmt.seconds), names)
        collectExprIdentifiers(valueToExpr(stmt.killCount), names)
        return
      case 'gk:drawTimer':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        return
      case 'gk:defineEffect':
        collectExprIdentifiers(valueToExpr(stmt.count), names)
        collectExprIdentifiers(valueToExpr(stmt.size), names)
        collectExprIdentifiers(valueToExpr(stmt.life), names)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        collectExprIdentifiers(valueToExpr(stmt.gravity), names)
        return
      case 'gk:burst':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        return
      case 'gk:playTone':
        collectExprIdentifiers(valueToExpr(stmt.freq), names)
        collectExprIdentifiers(valueToExpr(stmt.ms), names)
        return
      default:
        return
    }
  }

  function gameKitThreeDStatementIdentifiers(): void {
    if (
      collectSceneGameKit3DIdentifiers(stmt, names) ||
      collectGameKit3DModelIdentifiers(
        stmt,
        names,
        collectExprIdentifiers,
        collectStatementIdentifiers,
      ) ||
      collectGameKit3DGameplayIdentifiers(
        stmt,
        names,
        collectExprIdentifiers,
        collectStatementIdentifiers,
      )
    )
      return
    switch (stmt.type) {
      // ---- Jogo 3D Avançado (game-3d-advanced) ----
      case 'g3k:setup':
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        collectExprIdentifiers(valueToExpr(stmt.world), names)
        return
      case 'g3k:scatterDecor':
        collectExprIdentifiers(valueToExpr(stmt.count), names)
        return
      case 'g3k:setEffects':
        collectExprIdentifiers(valueToExpr(stmt.strength), names)
        return
      case 'g3k:defineEffect':
        collectExprIdentifiers(valueToExpr(stmt.count), names)
        collectExprIdentifiers(valueToExpr(stmt.spread), names)
        collectExprIdentifiers(valueToExpr(stmt.sizeFrom), names)
        collectExprIdentifiers(valueToExpr(stmt.sizeTo), names)
        collectExprIdentifiers(valueToExpr(stmt.life), names)
        collectExprIdentifiers(valueToExpr(stmt.gravity), names)
        return
      case 'g3k:burstAt':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'g3k:burstOn':
        names.add(stmt.charVar)
        return
      case 'g3k:defineEmitter':
        collectExprIdentifiers(valueToExpr(stmt.sizeFrom), names)
        collectExprIdentifiers(valueToExpr(stmt.sizeTo), names)
        collectExprIdentifiers(valueToExpr(stmt.rate), names)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        collectExprIdentifiers(valueToExpr(stmt.cone), names)
        collectExprIdentifiers(valueToExpr(stmt.gravity), names)
        return
      case 'g3k:startEmitter':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'g3k:emitterOn':
        names.add(stmt.charVar)
        return
      case 'g3k:stopEmitter':
        return
      case 'g3k:addAttractor':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.intensity), names)
        collectExprIdentifiers(valueToExpr(stmt.radius), names)
        return
      // Nomes de molde/estado/tela/aviso/som são STRING (JSON.stringify), não identifier.
      case 'g3k:start':
      case 'g3k:stopSpawner':
      case 'g3k:recycleAll':
      case 'g3k:setPauseKey':
      case 'g3k:showScreen':
      case 'g3k:hideScreens':
      case 'g3k:setState':
      case 'g3k:returnToMenu':
      case 'g3k:emit':
      case 'g3k:loadSound':
      case 'g3k:playSound':
      case 'g3k:playEffect':
        return
      case 'g3k:defineMold':
        collectExprIdentifiers(valueToExpr(stmt.health), names)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g3k:part':
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        collectExprIdentifiers(valueToExpr(stmt.d), names)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'g3k:spawn':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'g3k:spawnNamed':
        names.add(stmt.varName)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'g3k:spawnFrom':
        names.add(stmt.fromVar)
        return
      case 'g3k:spawnRing':
        names.add(stmt.fromVar)
        collectExprIdentifiers(valueToExpr(stmt.count), names)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'g3k:startSpawner':
        collectExprIdentifiers(valueToExpr(stmt.seconds), names)
        return
      case 'g3k:forEachAlive':
        names.add(stmt.itemName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g3k:recycle':
      case 'g3k:faceVelocity':
        names.add(stmt.charVar)
        return
      case 'g3k:cullFar':
        collectExprIdentifiers(valueToExpr(stmt.dist), names)
        return
      case 'g3k:onUpdate':
        names.add(stmt.dtName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g3k:moveWithKeys':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'g3k:cameraFollow':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.dist), names)
        collectExprIdentifiers(valueToExpr(stmt.height), names)
        return
      case 'g3k:cameraOrbit':
        collectExprIdentifiers(valueToExpr(stmt.dist), names)
        return
      case 'g3k:cameraTop':
        collectExprIdentifiers(valueToExpr(stmt.height), names)
        return
      case 'g3k:cameraAngle':
        collectExprIdentifiers(valueToExpr(stmt.az), names)
        collectExprIdentifiers(valueToExpr(stmt.el), names)
        return
      case 'g3k:cameraDistance':
        collectExprIdentifiers(valueToExpr(stmt.dist), names)
        return
      case 'g3k:cameraLens':
        collectExprIdentifiers(valueToExpr(stmt.fov), names)
        return
      case 'g3k:cameraLookAt':
        names.add(stmt.charVar)
        return
      case 'g3k:cameraLookAtPoint':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'g3k:cameraSmooth':
        collectExprIdentifiers(valueToExpr(stmt.lambda), names)
        return
      case 'g3k:place':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'g3k:setYaw':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.degrees), names)
        return
      case 'g3k:setVelocity':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'g3k:setDrag':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.drag), names)
        return
      case 'g3k:setEntityValue':
        names.add(stmt.charVar)
        collectExprIdentifiers(stmt.value, names)
        return
      case 'g3k:fall':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.g), names)
        return
      case 'g3k:jump':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.force), names)
        return
      case 'g3k:makeSolid':
      case 'g3k:makeTrigger':
      case 'g3k:setCollider':
      case 'g3k:setPhysics':
        return
      case 'g3k:passThrough':
        names.add(stmt.charVar)
        return
      case 'g3k:showHealthBar':
        return
      case 'g3k:onOverlap':
        names.add(stmt.zoneName)
        names.add(stmt.whoName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g3k:setSeed':
        collectExprIdentifiers(valueToExpr(stmt.seed), names)
        return
      case 'g3k:setBounce':
      case 'g3k:setFriction':
        collectExprIdentifiers(valueToExpr(stmt.amount), names)
        return
      case 'g3k:platformerKeys':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        collectExprIdentifiers(valueToExpr(stmt.jump), names)
        return
      case 'g3k:addLight':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.intensity), names)
        return
      case 'g3k:setAmbient':
        collectExprIdentifiers(valueToExpr(stmt.intensity), names)
        return
      case 'g3k:setFog':
        collectExprIdentifiers(valueToExpr(stmt.near), names)
        collectExprIdentifiers(valueToExpr(stmt.far), names)
        return
      case 'g3k:setSky':
      case 'g3k:setSkyPhoto':
        return
      case 'g3k:pick':
        names.add(stmt.varName)
        return
      case 'g3k:cameraFps':
        names.add(stmt.charVar)
        return
      case 'g3k:moveFps':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'g3k:lookAt':
      case 'g3k:seek':
        names.add(stmt.charVar)
        names.add(stmt.targetVar)
        return
      case 'g3k:seekPoint':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'g3k:moveForward':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        return
      case 'g3k:onEnterEntityState':
      case 'g3k:onExitEntityState':
        names.add(stmt.itemName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g3k:onEntityStateUpdate':
        names.add(stmt.itemName)
        names.add(stmt.dtName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g3k:setEntityState':
        names.add(stmt.charVar)
        return
      case 'g3k:stateTimer':
        collectExprIdentifiers(valueToExpr(stmt.sec), names)
        return
      case 'g3k:aimAt':
        names.add(stmt.charVar)
        names.add(stmt.targetVar)
        collectExprIdentifiers(valueToExpr(stmt.smooth), names)
        return
      case 'g3k:forEachNear':
        names.add(stmt.charVar)
        names.add(stmt.itemName)
        collectExprIdentifiers(valueToExpr(stmt.radius), names)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g3k:storeNearest':
        names.add(stmt.varName)
        names.add(stmt.charVar)
        return
      case 'g3k:hurt':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.amount), names)
        return
      case 'g3k:heal':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.amount), names)
        return
      case 'g3k:onEntityDeath':
        names.add(stmt.itemName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g3k:onHurt':
        names.add(stmt.itemName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g3k:createScreen':
        collectExprIdentifiers(valueToExpr(stmt.title), names)
        collectExprIdentifiers(valueToExpr(stmt.text), names)
        return
      case 'g3k:addButton':
        collectExprIdentifiers(valueToExpr(stmt.label), names)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g3k:onEnterState':
      case 'g3k:onEvent':
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'g3k:playAnim':
      case 'g3k:stopAnim':
      case 'g3k:hideSay':
        names.add(stmt.charVar)
        return
      case 'g3k:say':
        names.add(stmt.charVar)
        collectExprIdentifiers(valueToExpr(stmt.text), names)
        collectExprIdentifiers(valueToExpr(stmt.seconds), names)
        return
      case 'g3k:playMusic':
      case 'g3k:stopMusic':
        return
      case 'g3k:playTone':
        collectExprIdentifiers(valueToExpr(stmt.freq), names)
        collectExprIdentifiers(valueToExpr(stmt.ms), names)
        return
      default:
        return
    }
  }

  function worldThreeDStatementIdentifiers(): void {
    if (
      collectWorld3DNewIdentifiers(stmt, names, collectExprIdentifiers, collectStatementIdentifiers)
    )
      return
    switch (stmt.type) {
      // ---- Mundo 3D (world-3d) ----
      case 'w3d:setup':
        collectExprIdentifiers(valueToExpr(stmt.world), names)
        return
      case 'w3d:terrain':
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        collectExprIdentifiers(valueToExpr(stmt.s), names)
        return
      case 'w3d:start':
      case 'w3d:car':
      case 'w3d:grass':
      case 'w3d:skyPhoto':
      case 'w3d:engineSound':
      case 'w3d:loadSound':
      case 'w3d:playSound':
      case 'w3d:playMusic':
      case 'w3d:stopMusic':
        return
      case 'w3d:flatten':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.r), names)
        return
      case 'w3d:path':
        collectExprIdentifiers(valueToExpr(stmt.x1), names)
        collectExprIdentifiers(valueToExpr(stmt.z1), names)
        collectExprIdentifiers(valueToExpr(stmt.x2), names)
        collectExprIdentifiers(valueToExpr(stmt.z2), names)
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        return
      case 'w3d:water':
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        return
      case 'w3d:carBoost':
        collectExprIdentifiers(valueToExpr(stmt.force), names)
        return
      case 'w3d:say':
        collectExprIdentifiers(valueToExpr(stmt.text), names)
        collectExprIdentifiers(valueToExpr(stmt.secs), names)
        return
      case 'w3d:point':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'w3d:zone':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.r), names)
        return
      case 'w3d:onPoint':
      case 'w3d:onZone':
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'w3d:totemText':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'w3d:totemImage':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        return
      case 'w3d:galleryCreate':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'w3d:galleryAdd':
        return
      case 'w3d:raceCreate':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.deg), names)
        collectExprIdentifiers(valueToExpr(stmt.laps), names)
        return
      case 'w3d:raceCheckpoint':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.deg), names)
        return
      case 'w3d:raceOnStart':
      case 'w3d:raceOnCheckpoint':
      case 'w3d:raceOnFinish':
      case 'w3d:bowlingOnStrike':
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'w3d:bowlingCreate':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.deg), names)
        return
      case 'w3d:bowlingReset':
        return
      case 'w3d:stack':
        collectExprIdentifiers(valueToExpr(stmt.n), names)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'w3d:carStats':
        collectExprIdentifiers(valueToExpr(stmt.speed), names)
        collectExprIdentifiers(valueToExpr(stmt.turn), names)
        collectExprIdentifiers(valueToExpr(stmt.jump), names)
        return
      case 'w3d:carPlace':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.deg), names)
        return
      case 'w3d:scatter':
        collectExprIdentifiers(valueToExpr(stmt.n), names)
        return
      case 'w3d:scatterModel':
        collectExprIdentifiers(valueToExpr(stmt.n), names)
        collectExprIdentifiers(valueToExpr(stmt.s), names)
        return
      case 'w3d:placeThing':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.s), names)
        return
      case 'w3d:placeModel':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.s), names)
        collectExprIdentifiers(valueToExpr(stmt.deg), names)
        return
      case 'w3d:clearArea':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.r), names)
        return
      case 'w3d:onCrash':
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'w3d:onHorn':
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'w3d:npcAsk':
        for (const child of stmt.bodyA) collectStatementIdentifiers(child, names)
        for (const child of stmt.bodyB) collectStatementIdentifiers(child, names)
        return
      case 'w3d:horn':
      case 'w3d:carLights':
      case 'w3d:tireMarks':
      case 'w3d:carPaint':
      case 'w3d:confetti':
      case 'w3d:fireworks':
      case 'w3d:season':
      case 'w3d:clouds':
        return
      case 'w3d:tornado':
        collectExprIdentifiers(valueToExpr(stmt.secs), names)
        return
      case 'w3d:pushPlace':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'w3d:waterfall':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.h), names)
        collectExprIdentifiers(valueToExpr(stmt.deg), names)
        return
      case 'w3d:lamp':
      case 'w3d:campfire':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'w3d:city':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'w3d:district':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.size), names)
        return
      case 'w3d:roadGrid':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.size), names)
        collectExprIdentifiers(valueToExpr(stmt.width), names)
        return
      case 'w3d:houseRow':
        collectExprIdentifiers(valueToExpr(stmt.n), names)
        collectExprIdentifiers(valueToExpr(stmt.x1), names)
        collectExprIdentifiers(valueToExpr(stmt.z1), names)
        collectExprIdentifiers(valueToExpr(stmt.x2), names)
        collectExprIdentifiers(valueToExpr(stmt.z2), names)
        return
      case 'w3d:quality':
        return
      case 'w3d:inventoryGive':
      case 'w3d:inventoryRemove':
        collectExprIdentifiers(valueToExpr(stmt.n), names)
        return
      case 'w3d:stringLights':
        collectExprIdentifiers(valueToExpr(stmt.x1), names)
        collectExprIdentifiers(valueToExpr(stmt.z1), names)
        collectExprIdentifiers(valueToExpr(stmt.x2), names)
        collectExprIdentifiers(valueToExpr(stmt.z2), names)
        return
      case 'w3d:traffic':
        collectExprIdentifiers(valueToExpr(stmt.n), names)
        return
      case 'w3d:door':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.deg), names)
        return
      case 'w3d:crops':
        collectExprIdentifiers(valueToExpr(stmt.n), names)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'w3d:barn':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.deg), names)
        return
      case 'w3d:windmill':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'w3d:fence':
        collectExprIdentifiers(valueToExpr(stmt.x1), names)
        collectExprIdentifiers(valueToExpr(stmt.z1), names)
        collectExprIdentifiers(valueToExpr(stmt.x2), names)
        collectExprIdentifiers(valueToExpr(stmt.z2), names)
        return
      case 'w3d:animals':
        collectExprIdentifiers(valueToExpr(stmt.n), names)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.r), names)
        return
      case 'w3d:crater':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.r), names)
        return
      case 'w3d:flag':
      case 'w3d:rocket':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'w3d:fireflies':
      case 'w3d:person':
      case 'w3d:personAccessory':
      case 'w3d:personEmote':
      case 'w3d:boat':
      case 'w3d:ambience':
      case 'w3d:npcSay':
      case 'w3d:npcEmote':
        return
      case 'w3d:npc':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'w3d:npcWander':
        collectExprIdentifiers(valueToExpr(stmt.r), names)
        return
      case 'w3d:npcTalk':
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'w3d:quest':
      case 'w3d:questDone':
      case 'w3d:achievement':
      case 'w3d:minimap':
      case 'w3d:racePodium':
        return
      case 'w3d:onAchievement':
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'w3d:whisperCorner':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'w3d:flameNote':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'w3d:coinsScatter':
        collectExprIdentifiers(valueToExpr(stmt.n), names)
        return
      case 'w3d:coinsRing':
        collectExprIdentifiers(valueToExpr(stmt.n), names)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.r), names)
        return
      case 'w3d:coinsLine':
        collectExprIdentifiers(valueToExpr(stmt.n), names)
        collectExprIdentifiers(valueToExpr(stmt.x1), names)
        collectExprIdentifiers(valueToExpr(stmt.z1), names)
        collectExprIdentifiers(valueToExpr(stmt.x2), names)
        collectExprIdentifiers(valueToExpr(stmt.z2), names)
        return
      case 'w3d:onCollect':
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'w3d:onQuestDone':
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'w3d:marker':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'w3d:guideArrow':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'w3d:islands':
        collectExprIdentifiers(valueToExpr(stmt.n), names)
        collectExprIdentifiers(valueToExpr(stmt.y), names)
        return
      case 'w3d:bridge':
        collectExprIdentifiers(valueToExpr(stmt.x1), names)
        collectExprIdentifiers(valueToExpr(stmt.z1), names)
        collectExprIdentifiers(valueToExpr(stmt.x2), names)
        collectExprIdentifiers(valueToExpr(stmt.z2), names)
        collectExprIdentifiers(valueToExpr(stmt.w), names)
        return
      case 'w3d:lighthouse':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'w3d:personStats':
        collectExprIdentifiers(valueToExpr(stmt.walk), names)
        collectExprIdentifiers(valueToExpr(stmt.run), names)
        collectExprIdentifiers(valueToExpr(stmt.jump), names)
        return
      case 'w3d:personPlace':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.deg), names)
        return
      case 'w3d:onVehicle':
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'w3d:pushScatter':
        collectExprIdentifiers(valueToExpr(stmt.n), names)
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.r), names)
        return
      case 'w3d:letters':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        collectExprIdentifiers(valueToExpr(stmt.s), names)
        return
      case 'w3d:explosive':
        collectExprIdentifiers(valueToExpr(stmt.x), names)
        collectExprIdentifiers(valueToExpr(stmt.z), names)
        return
      case 'w3d:onExplosion':
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'w3d:effects':
        collectExprIdentifiers(valueToExpr(stmt.strength), names)
        return
      case 'w3d:cameraMode':
        return
      case 'w3d:dayNight':
        collectExprIdentifiers(valueToExpr(stmt.minutes), names)
        return
      case 'w3d:setTime':
      case 'w3d:weather':
        return
      case 'w3d:wind':
        collectExprIdentifiers(valueToExpr(stmt.force), names)
        return
      case 'w3d:onDayNight':
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      case 'w3d:onUpdate':
        names.add(stmt.dtName)
        for (const child of stmt.body) collectStatementIdentifiers(child, names)
        return
      default:
        return
    }
  }
}

function collectExprIdentifiers(expr: JSExpr, names: Set<string>): void {
  if (collectGameRulesExpressionIdentifiers(expr, names, collectExprIdentifiers)) return
  if (collectMultiplayerExpressionIdentifiers(expr, names, collectExprIdentifiers)) return
  if (collectGameKit3DGameplayExpressionIdentifiers(expr, names, collectExprIdentifiers)) return
  if (isSceneExpression(expr)) {
    for (const arg of expr.args) collectExprIdentifiers(arg, names)
    return
  }
  if (isTrainingExpression(expr)) {
    for (const arg of expr.args) collectExprIdentifiers(arg, names)
    return
  }
  if (expr.type === 'g2d:spriteText' || expr.type === 'g2d:spriteData') {
    names.add(expr.spriteVar)
    if (expr.type === 'g2d:spriteData') collectExprIdentifiers(expr.fallback, names)
    return
  }
  switch (expr.type) {
    case 'var':
      names.add(expr.name)
      return
    case 'arrayMap':
      names.add(expr.arrayVar)
      names.add(expr.itemName)
      collectExprIdentifiers(expr.transform, names)
      return
    case 'binop':
    case 'logical':
      collectExprIdentifiers(expr.left, names)
      collectExprIdentifiers(expr.right, names)
      return
    case 'logicalNot':
      collectExprIdentifiers(expr.value, names)
      return
    case 'ternary':
      collectExprIdentifiers(expr.condition, names)
      collectExprIdentifiers(expr.whenTrue, names)
      collectExprIdentifiers(expr.whenFalse, names)
      return
    case 'call':
      names.add(expr.name)
      for (const arg of expr.args) collectExprIdentifiers(arg, names)
      return
    case 'mathUnary':
      collectExprIdentifiers(expr.arg, names)
      return
    case 'mathBinary':
    case 'distance':
      collectExprIdentifiers(expr.a, names)
      collectExprIdentifiers(expr.b, names)
      return
    case 'propAccess':
      names.add(expr.objectVar)
      return
    case 'storageGet':
      collectExprIdentifiers(expr.key, names)
      return
    case 'jsonParse':
    case 'jsonStringify':
      collectExprIdentifiers(expr.value, names)
      return
    case 'gamepadConnected':
      collectExprIdentifiers(expr.index, names)
      return
    case 'gamepadAxis':
      collectExprIdentifiers(expr.index, names)
      collectExprIdentifiers(expr.axis, names)
      return
    case 'gamepadButton':
      collectExprIdentifiers(expr.index, names)
      collectExprIdentifiers(expr.button, names)
      return
    case 'callMethodExpr':
      names.add(expr.objectVar)
      for (const arg of expr.args) collectExprIdentifiers(arg, names)
      return
    case 'datasetGet':
      names.add(expr.objectVar)
      return
    case 'classContains':
      if (expr.targetKind === 'var') names.add(expr.targetId)
      return
    case 'concat':
    case 'concatArrays':
      for (const part of expr.parts) collectExprIdentifiers(part, names)
      return
    case 'index':
      names.add(expr.arrayVar)
      collectExprIdentifiers(expr.index, names)
      return
    case 'shuffle':
      names.add(expr.arrayVar)
      return
    case 'angleConvert':
      collectExprIdentifiers(expr.arg, names)
      return
    case 'vec2':
      collectExprIdentifiers(expr.x, names)
      collectExprIdentifiers(expr.y, names)
      return
    case 'vec3':
      collectExprIdentifiers(expr.x, names)
      collectExprIdentifiers(expr.y, names)
      collectExprIdentifiers(expr.z, names)
      return
    case 'array':
      for (const item of expr.items) collectExprIdentifiers(item, names)
      return
    case 'arrayLength':
      names.add(expr.arrayVar)
      return
    case 'objectLiteral':
      for (const e of expr.entries) collectExprIdentifiers(e.value, names)
      return
    case 'memberGet':
      collectExprIdentifiers(expr.object, names)
      return
    case 'memberCallExpr':
      collectExprIdentifiers(expr.object, names)
      for (const arg of expr.args) collectExprIdentifiers(arg, names)
      return
    case 'newExpr':
      // O nome da CLASSE resolve por getClassReference/reserveClassNames (igual
      // ao newInstance) — só os argumentos entram na coleta de identificadores.
      // O namespace (biblioteca, ex.: THREE) É um identificador de escopo.
      if (expr.namespace) names.add(expr.namespace)
      for (const arg of expr.args) collectExprIdentifiers(arg, names)
      return
    case 'promiseAll':
      collectExprIdentifiers(expr.list, names)
      return
    case 'newPromise':
      names.add(expr.param)
      for (const child of expr.body) collectStatementIdentifiers(child, names)
      return
    case 'objectOp':
      collectExprIdentifiers(expr.object, names)
      return
    case 'indexGet':
      collectExprIdentifiers(expr.object, names)
      collectExprIdentifiers(expr.index, names)
      return
    case 'hslColor':
      collectExprIdentifiers(expr.h, names)
      collectExprIdentifiers(expr.s, names)
      collectExprIdentifiers(expr.l, names)
      return
    case 'g2d:countGroup':
      names.add(expr.groupVar)
      return
    case 'g2d:spriteAngle':
      names.add(expr.spriteVar)
      return
    case 'g2d:distance':
    case 'g2d:angleTo':
      names.add(expr.aVar)
      names.add(expr.bVar)
      return
    case 'g2d:getHealth':
    case 'g2d:getMaxHealth':
    case 'g2d:enemyDamage':
    // O "quem" deste também é VARIÁVEL — só que o campo aqui é `spriteVar`,
    // não `charVar` (o grupo da gk logo abaixo usa o outro nome).
    case 'g2d:animEnded':
    case 'g2d:spriteX':
    case 'g2d:spriteY':
    case 'g2d:spriteW':
    case 'g2d:spriteH':
    case 'g2d:centerX':
    case 'g2d:centerY':
    case 'g2d:spriteVx':
    case 'g2d:spriteVy':
    case 'g2d:spriteSpeed':
    case 'g2d:isMoving':
    case 'g2d:isMovingH':
    case 'g2d:isMovingV':
    case 'g2d:hasHealth':
    case 'g2d:healthDepleted':
    case 'g2d:isInvincible':
      names.add(expr.spriteVar)
      return
    case 'g2d:circleTouches':
      names.add(expr.aVar)
      names.add(expr.bVar)
      return
    case 'g2d:cooldownReady':
      names.add(expr.spriteVar)
      collectExprIdentifiers(valueToExpr(expr.frames), names)
      return
    case 'g2d:tileAtSprite':
      names.add(expr.mapVar)
      names.add(expr.spriteVar)
      return
    case 'g2d:levelIsActive':
      names.add(expr.levelVar)
      return
    case 'g2d:stickPathFell':
    case 'g2d:balloonPathMeters':
      names.add(expr.pathVar)
      return
    case 'g2d:balloonFuel':
    case 'g2d:balloonLandedOut':
      names.add(expr.spriteVar)
      return
    case 'g2d:aimReleased':
      names.add(expr.throwerVar)
      return
    case 'g2d:bananaHitThrower':
      names.add(expr.cityVar)
      names.add(expr.throwerVar)
      return
    case 'g2d:bananaHitCity':
      names.add(expr.cityVar)
      return
    case 'gk:charactersTouch':
      names.add(expr.aVar)
      names.add(expr.bVar)
      return
    case 'gk:charX':
    case 'gk:charY':
      names.add(expr.charVar)
      return
    case 'gk:touchCircle':
    case 'gk:didHit':
      names.add(expr.aVar)
      names.add(expr.bVar)
      return
    // 🎬 R18 — dois nomes: quem gira e para quem
    case 'gk:angleTo':
      names.add(expr.charVar)
      names.add(expr.targetVar)
      return
    case 'gk:nearestActive':
      collectExprIdentifiers(valueToExpr(expr.x), names)
      collectExprIdentifiers(valueToExpr(expr.y), names)
      return
    // Sem variável nenhuma: o molde/item/round são strings literais.
    case 'gk:countItem':
    case 'gk:lutaWinner':
    case 'gk:lutaRound':
    case 'gk:randomActive':
    case 'gk:pickActive': // 🛤️ R25: molde/modo/propriedade são strings
      return
    case 'gk:isDead':
    case 'gk:isInvincible':
    case 'gk:healthOf':
    // 🎬 R18 — o "quem" destes é uma VARIÁVEL: sem coletar, o gerador renomeia errado
    case 'gk:animEnded':
    case 'gk:entityState':
    case 'gk:angleOf':
    // 🥊 R19
    case 'gk:lutaWinsOf':
    case 'gk:lutaCombo':
    case 'gk:lutaSpecial':
    case 'gk:lutaIsGuarding':
    // 🚀 R22
    case 'gk:navePowerOf':
    // 🛤️ R25 — o "quem" é uma VARIÁVEL
    case 'gk:pathProgress':
    case 'gk:isOnGround':
    case 'gk:velocityOf':
    case 'gk:propertyOf':
    case 'gk:facingOf':
    // 🧭 R15
    case 'gk:isInside':
    case 'gk:overlapPercent':
    case 'gk:opacityOf':
      names.add(expr.charVar)
      return
    case 'gk:cooldownReady':
      names.add(expr.charVar)
      collectExprIdentifiers(valueToExpr(expr.seconds), names)
      return
    case 'gk:chance':
      collectExprIdentifiers(valueToExpr(expr.percent), names)
      return
    case 'gk:distanceBetween':
      names.add(expr.a)
      names.add(expr.b)
      return
    case 'gk:pointIn':
      names.add(expr.charVar)
      collectExprIdentifiers(valueToExpr(expr.x), names)
      collectExprIdentifiers(valueToExpr(expr.y), names)
      return
    case 'gk:savedValue':
    case 'gk:pkmLevelOf':
    case 'gk:pkmHas':
    case 'gk:pkmTeamSize':
    case 'gk:pkmBallCount':
    case 'gk:pkmCaught':
      return
    case 'gk:tileAt':
      collectExprIdentifiers(valueToExpr(expr.x), names)
      collectExprIdentifiers(valueToExpr(expr.y), names)
      return
    case 'gk:boardGet':
    case 'gk:boardIn':
      collectExprIdentifiers(valueToExpr(expr.col), names)
      collectExprIdentifiers(valueToExpr(expr.row), names)
      return
    case 'gk:boardCount':
      collectExprIdentifiers(valueToExpr(expr.value), names)
      return
    case 'gk:rollDice':
      collectExprIdentifiers(valueToExpr(expr.faces), names)
      return
    case 'gk:spaceOf':
      names.add(expr.who)
      return
    case 'gk:pileTop':
    case 'gk:pileSize':
      names.add(expr.pileVar)
      return
    case 'gk:card':
      collectExprIdentifiers(valueToExpr(expr.front), names)
      collectExprIdentifiers(valueToExpr(expr.back), names)
      return
    case 'gk:cardIsUp':
    case 'gk:cardFace':
      collectExprIdentifiers(valueToExpr(expr.card), names)
      return
    case 'gk:cardAt':
      collectExprIdentifiers(valueToExpr(expr.x), names)
      collectExprIdentifiers(valueToExpr(expr.y), names)
      names.add(expr.pileVar)
      return
    case 'gk:cardsEnergy':
    case 'gk:cardsHeroLife':
    case 'gk:cardsEnemyLife':
    case 'gk:cardsIntentAction':
    case 'gk:cardsIntentValue':
      return
    case 'gk:currentPlayer':
    case 'gk:countActive':
    case 'gk:timeSurvived':
    case 'gk:kills':
    case 'gk:rpgHasFlag':
    case 'gk:rpgHasItem':
    case 'gk:rpgBattleWon':
    case 'gk:rpgHasSave':
    case 'gk:rpgLevel':
    case 'gk:rpgXp':
    case 'gk:battlerLife': // 👑 o nome é STRING — sem refs
    case 'gk:battlerMaxLife':
    case 'gk:tdCoins': // 🏰 R26: as moedas — sem refs
    case 'gk:rpgCurrentMap': // 🌍 o nome do mapa — sem refs
      // mold/flag/item são STRING; os getters de estado não têm refs.
      return
    case 'gk:rpgCell':
      collectExprIdentifiers(valueToExpr(expr.n), names)
      return
    // ---- Jogo 3D Avançado (game-3d-advanced) ----
    case 'g3k:posOf':
    case 'g3k:exists':
    case 'g3k:isMold':
    case 'g3k:entityStateIs':
    case 'g3k:healthOf':
    case 'g3k:entityValue':
    case 'g3k:stateTime':
    case 'g3k:onGround':
    case 'g3k:pointerOver':
    case 'g3k:velocityOf':
    case 'g3k:maxHealthOf':
    case 'g3k:stateOf':
      names.add(expr.charVar)
      return
    case 'g3k:distanceBetween':
      names.add(expr.aVar)
      names.add(expr.bVar)
      return
    case 'g3k:isAimingAt':
      names.add(expr.aVar)
      names.add(expr.bVar)
      return
    case 'g3k:touches':
      names.add(expr.aVar)
      names.add(expr.bVar)
      collectExprIdentifiers(valueToExpr(expr.dist), names)
      return
    case 'g3k:worldSize':
    case 'g3k:countAlive':
    case 'g3k:keyDown':
    case 'g3k:keyPressed':
    case 'g3k:mouseDown':
    case 'g3k:mousePressed':
    case 'g3k:stateIs':
    case 'g3k:gameState':
    case 'g3k:groundPoint':
    case 'w3d:worldSize':
    case 'w3d:playerPos':
    case 'w3d:carSpeed':
    case 'w3d:isDriving':
    case 'w3d:coinCount':
    case 'w3d:hasAchievement':
    case 'w3d:inventoryCount':
    case 'w3d:keyDown':
    case 'w3d:keyPressed':
    case 'w3d:timeOfDay':
    case 'w3d:raceTime':
    case 'w3d:raceBest':
    case 'w3d:pinsDown':
    case 'w3d:knockedCount':
      return
    case 'w3d:inventoryHas':
      collectExprIdentifiers(valueToExpr(expr.n), names)
      return
    case 'w3d:groundHeight':
      collectExprIdentifiers(valueToExpr(expr.x), names)
      collectExprIdentifiers(valueToExpr(expr.z), names)
      return
    case 'canvasMeasureText':
      collectExprIdentifiers(expr.text, names)
      return
    case 'canvasIsPointInPath':
    case 'canvasIsPointInStroke':
      names.add(expr.ctxVar)
      collectExprIdentifiers(expr.x, names)
      collectExprIdentifiers(expr.y, names)
      return
    case 'arrayLast':
      names.add(expr.arrayVar)
      return
    case 'arrayFind':
      names.add(expr.arrayVar)
      names.add(expr.itemName)
      collectExprIdentifiers(expr.cond, names)
      return
    case 'arrayFilter':
      names.add(expr.itemName)
      collectExprIdentifiers(expr.array, names)
      collectExprIdentifiers(expr.cond, names)
      return
    case 'g2d:randomBetween':
      collectExprIdentifiers(valueToExpr(expr.min), names)
      collectExprIdentifiers(valueToExpr(expr.max), names)
      return
    case 'g2d:randomChance':
      collectExprIdentifiers(valueToExpr(expr.percent), names)
      return
    default:
      return
  }
}
