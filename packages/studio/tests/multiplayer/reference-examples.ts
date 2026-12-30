/**
 * Executor dos projetos de referência do Multiplayer (MP-51). Para cada exemplo do catálogo
 * (`src/examples/multiplayer/catalog.ts`), com as peças reais:
 *
 * 1. `abre-no-editor`: o arquivo do exemplo abre como o Estúdio abre. No JavaScript, a Ponte lê o
 *    código (`parseProjectFilesFromParts`), monta a IR e os blocos e o gerador escreve o
 *    `script.js` que o projeto guarda; no Python, o analisador CPython 3.14.2 do editor projeta o
 *    `main.py` nos blocos, que voltam iguais. Os blocos Multiplayer da projeção são exatamente os
 *    `requiredBlocks` do exemplo, sem nenhum "código mantido".
 * 2. `regras`: o compilador da MP-08, com o descritor do motor, devolve as regras declaradas no
 *    catálogo, byte a byte, no modo e nas modalidades do exemplo (o mundo do Mundo 3D é
 *    fotografado pelo motor real, como no laboratório: o `mp` sem partida).
 * 3. A partida: a sala local do laboratório do Estúdio (`createLocalRoom`) com o kernel
 *    qualificado, de 2 a 4 jogadores, roda o percurso do arquétipo e confere cada
 *    `expectedChecks` no estado confirmado de todas as telas.
 * 4. Os alvos do motor: no JavaScript, o Pro (a conversão real, o descritor lido das cópias e as
 *    mesmas regras) e a cópia web (manifesto com o `rulesHash`, código preservado); no Python, a
 *    cópia web recusada com a frase da plataforma e o pacote local do "Baixar fonte" (MP-49) com
 *    o `main.py` do exemplo, as regras e o kernel.
 *
 * É evidência local (Bun, sem navegador). A apresentação de cada motor na tela é a dos harness de
 * adaptadores (MP-33 a MP-43) e dos e2e de cada motor.
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import {
  canonicalRulesBytes,
  type EngineDescriptor,
  type PlayerSlot,
  type PublicState,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { projectRoomOutput } from '@sistemazero/core/multiplayer/output-projection'
import { unzipSync } from 'fflate'
import type { SZIRV2 } from '#ir'
import { compiledMultiplayerRecord } from '../../src/core/multiplayerProject'
import { MULTIPLAYER_EXAMPLES_EDITOR_DATA } from '../../src/examples/multiplayer/__gen_editorData'
import { exampleRules } from '../../src/examples/multiplayer/catalog'
import {
  assembleRules,
  FINISHED,
  HERO,
  kernelPoint,
  OBJECTIVE,
  type PlanePoint,
  REACH,
} from '../../src/examples/multiplayer/rules'
import type { ExpectedCheck, MultiplayerExample } from '../../src/examples/multiplayer/types'
import { exportProject, PYTHON_MULTIPLAYER_EXPORT_REFUSAL } from '../../src/export/exportProject'
import { identityMinifiers } from '../../src/export/minify'
import { MULTIPLAYER_EXPORT_MANIFEST_PATH } from '../../src/export/multiplayerExportFiles'
import { buildPythonSourceFiles } from '../../src/export/pythonSource'
import { generateProjectFiles } from '../../src/generators/project'
import { resolveProMultiplayerDescriptor } from '../../src/modes/pro/multiplayerDescriptor'
import { compileMultiplayerProject } from '../../src/official-extensions/multiplayer/compiler'
import { qualifiedKernel } from '../../src/official-extensions/multiplayer/simulator/__tests__/kernel'
import { createLocalRoom } from '../../src/official-extensions/multiplayer/simulator/controller'
import {
  type LocalRoomController,
  NETWORK_PRESETS,
} from '../../src/official-extensions/multiplayer/simulator/types'
import { isWorld3dMapDefinition } from '../../src/official-extensions/world-3d/multiplayerMapIds'
import { hasBlockingParseDiagnostics, parseProjectFilesFromParts } from '../../src/parsers/project'
import { buildProjectFromIR } from '../../src/projects/projectFromIR'
import {
  type PythonEngine,
  pythonParser,
  throughBlocks,
  visualSummary,
} from '../../src/python/extensions/multiplayer/__tests__/harness'
import { convertClassicToProTree } from '../../src/state/convertToPro'
import { documentFixture } from '../../src/state/fixtures/projectDocuments'

export interface ReferenceCheck {
  readonly id: string
  readonly passed: boolean
  readonly detail: string
}

export interface ReferenceRun {
  readonly id: string
  readonly players: number
  readonly passed: boolean
  readonly checks: readonly ReferenceCheck[]
  readonly rulesHash: string
}

const sha256 = (value: string | Uint8Array) => createHash('sha256').update(value).digest('hex')
const decoder = new TextDecoder()
const KERNEL_FILE = '../../../multiplayer-sim/kernel'
const JS_ONLY_PARSER = {
  parse: () => Promise.reject(new Error('Projeto JavaScript não usa o analisador Python.')),
}

class Ledger {
  readonly checks: ReferenceCheck[] = []
  expect(id: string, passed: boolean, detail: () => string) {
    this.checks.push({ id, passed, detail: passed ? '' : detail() })
  }
}

// ------------------------------------------------------------------ documentos

function descriptorFor(example: MultiplayerExample): EngineDescriptor {
  const engine = example.project.installedExtensions.find((item) => item.id === example.engineId)
  return {
    engineId: example.engineId,
    language: example.project.programmingLanguage,
    engineVersion: engine?.version ?? '',
    adapterVersion: '1.0.0',
    engineHash: 'b'.repeat(64),
    protocolVersion: 1,
  }
}

/** O documento que o compilador lê (v3 clássico), com os arquivos dados. */
function compilerDocument(example: MultiplayerExample, files: Readonly<Record<string, string>>) {
  const python = example.project.programmingLanguage === 'python'
  return {
    formatVersion: 3,
    id: example.id.replace(/[^a-z0-9-]/g, '-'),
    name: example.name,
    createdAt: 1,
    updatedAt: 2,
    // As imagens do exemplo (o `jogador` do Pygame Zero) vão junto, como no projeto da equipe.
    assets: example.project.assets.map((asset) => ({ ...asset })),
    ir: null,
    blocksState: null,
    installedExtensions: example.project.installedExtensions.map((item) => ({
      ...item,
      installedAt: 1,
    })),
    programmingLanguage: example.project.programmingLanguage,
    kind: 'classic',
    mode: 'bridge',
    runtime: python
      ? { profileId: 'python-browser', releaseId: 'referencia-1', manifestSha256: 'a'.repeat(64) }
      : { profileId: 'javascript-web', releaseId: 'referencia-1', manifestSha256: 'a'.repeat(64) },
    files: { ...files },
    ...(python
      ? {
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
      : {}),
  }
}

/** Abre o exemplo JavaScript pela Ponte: código → IR → blocos → código guardado. */
export function openJavaScriptExample(example: MultiplayerExample) {
  const source = example.project.files['script.js'] ?? ''
  const parsed = parseProjectFilesFromParts({ html: [], cssSource: '', jsSource: source })
  if (hasBlockingParseDiagnostics(parsed.diagnostics))
    throw new Error(`A Ponte não leu ${example.id}: ${JSON.stringify(parsed.diagnostics)}`)
  const ir = {
    ...parsed.ir,
    extensions: [{ extensionId: example.engineId }, { extensionId: 'multiplayer' }],
  }
  const files = generateProjectFiles({ ir, projectName: example.name })
  return { ir, files }
}

function blockTypes(state: unknown): string[] {
  const types: string[] = []
  const visit = (value: unknown) => {
    if (Array.isArray(value)) {
      for (const item of value) visit(item)
      return
    }
    if (!value || typeof value !== 'object') return
    const record = value as Record<string, unknown>
    if (typeof record.type === 'string') types.push(record.type)
    for (const [key, child] of Object.entries(record)) if (key !== 'fields') visit(child)
  }
  visit((state as { blocks?: unknown }).blocks)
  return types
}

// ------------------------------------------------------------------ Mundo 3D

let registered = false
async function ensureDocument() {
  if (registered || globalThis.document) return
  const { GlobalRegistrator } = await import('@happy-dom/global-registrator')
  GlobalRegistrator.register({ settings: { disableIframePageLoading: true } })
  registered = true
}

/**
 * A foto do mundo, como no laboratório e no servidor (`world3dCapture.ts`): o `script.js`
 * guardado roda no motor real com um `mp` sem partida (as chamadas não fazem nada).
 */
async function photographWorld(script: string) {
  await ensureDocument()
  const RealThree = await import('three')
  const { world3DRuntime } = await import('../../src/official-extensions/world-3d/runtime')
  type Loop = ((time: number) => void) | null
  const renderers: { loop: Loop }[] = []
  class Renderer {
    loop: Loop = null
    capabilities = { maxTextureSize: 2048 }
    shadowMap = { enabled: false, type: 0 }
    toneMapping = 0
    info = { memory: { geometries: 0, textures: 0 } }
    constructor() {
      renderers.push(this)
    }
    setPixelRatio() {}
    setSize() {}
    setRenderTarget() {}
    setAnimationLoop(loop: Loop) {
      this.loop = loop
    }
    render() {}
    dispose() {}
    forceContextLoss() {}
  }
  const document = globalThis.document.implementation.createHTMLDocument('Mundo 3D')
  const windowObject: Record<string, unknown> = {
    document,
    devicePixelRatio: 1,
    innerWidth: 1280,
    innerHeight: 720,
    addEventListener() {},
    removeEventListener() {},
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    __SZGAME_ASSETS: {},
    __SZGAME_SOUNDS: {},
    __SZGAME_ASSETS_3D: {},
  }
  const quiet = { log() {}, info() {}, debug() {}, warn() {}, error() {} }
  const body = world3DRuntime.replace(/^import \* as THREE from 'three';\n/, '')
  new Function('THREE', 'window', 'document', 'console', body)(
    { ...RealThree, WebGLRenderer: Renderer },
    windowObject,
    document,
    quiet,
  )
  const api = windowObject.SZWorld3D as
    | { exportCollisionMap(): { ok: boolean; code?: string; map?: unknown }; disposeAll(): void }
    | undefined
  if (!api) throw new Error('O runtime não montou window.SZWorld3D.')
  const silent = (): unknown => undefined
  const rules = new Proxy({}, { get: () => silent })
  const mp = new Proxy({}, { get: (_target, key) => (key === 'rules' ? rules : silent) })
  // A medida do script da foto (lote D): a grade do chão, as fogueiras e as pontes.
  const { world3dPhotoMeasure } = await import(
    '../../src/official-extensions/world-3d/multiplayerField'
  )
  const measure = world3dPhotoMeasure(api)
  try {
    new Function('SZWorld3D', 'window', 'mp', script)(api, windowObject, mp)
    for (let index = 0; index < 400 && !renderers[0]?.loop; index++)
      await new Promise((done) => setTimeout(done, 0))
    const result = api.exportCollisionMap()
    if (!result.ok) throw new Error(`O mundo não foi fotografado: ${result.code}`)
    return measure.finish(result.map as never) as never
  } finally {
    api.disposeAll()
  }
}

// ------------------------------------------------------------------ compilar

async function compile(example: MultiplayerExample, files: Readonly<Record<string, string>>) {
  const kernel = await qualifiedKernel()
  const python = example.project.programmingLanguage === 'python'
  const world = example.engineId === 'world-3d'
  const result = await compileMultiplayerProject(
    {
      project: compilerDocument(example, files),
      descriptor: descriptorFor(example),
      kernelHash: kernel.hash,
      minimumPlayers: 2,
    },
    {
      pythonParser: python ? pythonParser : JS_ONLY_PARSER,
      ...(world
        ? { captureWorld3dCollisionMap: () => photographWorld(files['script.js'] ?? '') }
        : {}),
    },
  )
  return result
}

/** As regras declaradas no catálogo, já validadas (o que o compilador precisa devolver). */
export function declaredRules(example: MultiplayerExample) {
  const checked = validateRules(assembleRules(exampleRules(example.space, example.blueprint)))
  if (!checked.ok) throw new Error(`Regras inválidas em ${example.id}`)
  return checked.value
}

// ------------------------------------------------------------------ a partida

class Match {
  readonly slots: readonly PlayerSlot[]
  private constructor(
    readonly room: LocalRoomController,
    players: number,
    readonly threeD: boolean,
  ) {
    this.slots = ([1, 2, 3, 4] as const).slice(0, players)
  }

  static async open(rules: unknown, players: number, threeD: boolean) {
    const kernel = await qualifiedKernel()
    const room = await createLocalRoom({
      rules,
      kernel,
      seed: { public: [5, 1, 5, 1], private: [1, 2, 3, 4, 5, 6, 7, 8] },
      simulationId: 'a0000000-0000-4000-8000-000000000051',
      network: NETWORK_PRESETS.ideal,
      networkSeed: 0x51,
    })
    const match = new Match(room, players, threeD)
    for (const slot of match.slots) await room.join(slot)
    await room.start()
    await match.step(3)
    return match
  }

  async step(ticks = 1) {
    for (let index = 0; index < ticks; index++) await this.room.step()
  }

  state(slot: PlayerSlot = this.slots[0]!): PublicState {
    const confirmed = this.room.view(slot).current().confirmed
    if (!confirmed) throw new Error(`A vaga ${slot} ainda não tem estado confirmado.`)
    return confirmed.publicState
  }

  hero(owner: PlayerSlot, viewer: PlayerSlot = owner) {
    return this.state(viewer).entities.find(
      (entity) => entity.definitionId === HERO && entity.ownerSlot === owner,
    )
  }

  global(fieldId: string, viewer?: PlayerSlot) {
    return this.state(viewer).globals.find((item) => item.fieldId === fieldId)?.value
  }

  objective(viewer?: PlayerSlot) {
    return this.state(viewer).objectives.find((item) => item.objectiveId === OBJECTIVE)
  }

  /** Espera até a condição valer (no máximo `ticks`). */
  async until(test: () => boolean, ticks = 120) {
    for (let index = 0; index < ticks && !test(); index++) await this.step()
    return test()
  }

  /** Todas as telas no mesmo tick e com o mesmo estado público. */
  async sameView() {
    await this.until(() => new Set(this.slots.map((slot) => this.state(slot).tick)).size === 1, 10)
    const states = new Set(this.slots.map((slot) => JSON.stringify(this.state(slot))))
    return states.size === 1
  }

  private planar(position: readonly number[]) {
    return this.threeD ? [position[0]!, position[2]!] : [position[0]!, position[1]!]
  }

  /** Leva o personagem até o ponto (do kernel) com o controle `andar`, tick a tick. */
  async steer(slot: PlayerSlot, target: readonly number[], tolerance: number, speed: number) {
    const [tx, ty] = this.planar(target)
    const view = this.room.view(slot)
    let arrived = false
    for (let tick = 0; tick < 900; tick++) {
      const hero = this.hero(slot)
      if (!hero) break
      const [x, y] = this.planar(hero.position)
      const dx = tx! - x!
      const dy = ty! - y!
      const distance = Math.hypot(dx, dy)
      if (distance <= tolerance) {
        arrived = true
        break
      }
      // Devagar perto do alvo, para não passar dele.
      const scale = Math.min(1, distance / ((speed / 30) * 3)) / distance
      view.sendInput({ action: 'andar', values: [dx * scale, dy * scale] })
      await this.step()
    }
    view.sendInput({ action: 'andar', values: [0, 0] })
    await this.step(2)
    return arrived
  }

  /** Pede uma ação e espera a resposta da sala. */
  async act(slot: PlayerSlot, action: string, values: readonly number[] = []) {
    const view = this.room.view(slot)
    const operationId = view.sendAction({ action, values })
    const status = () => view.current().actions.find((item) => item.operationId === operationId)
    await this.until(() => {
      const current = status()
      return Boolean(current && current.state !== 'pending')
    }, 90)
    await this.step(2)
    return status()?.state ?? 'pending'
  }

  async dispose() {
    await this.room.dispose()
  }
}

const reference = (entityId: number) => [entityId, 0, 1, 0]

function nearest(
  match: Match,
  point: readonly number[],
  skip: ReadonlySet<PlayerSlot> = new Set(),
) {
  let best: PlayerSlot = match.slots[0]!
  let bestDistance = Number.POSITIVE_INFINITY
  for (const slot of match.slots) {
    if (skip.has(slot)) continue
    const hero = match.hero(slot)
    if (!hero) continue
    const distance = Math.hypot(
      hero.position[0] - point[0]!,
      hero.position[1] - point[1]!,
      hero.position[2] - point[2]!,
    )
    if (distance < bestDistance) {
      best = slot
      bestDistance = distance
    }
  }
  return best
}

async function playCooperative(
  match: Match,
  example: MultiplayerExample,
  ledger: Ledger,
  items: readonly PlanePoint[],
) {
  const { space } = example
  const reach = REACH * space.spread
  const speed = 5 * space.spread
  const progress: number[] = []
  let firstSpot: readonly number[] | null = null
  let firstPicker: PlayerSlot | null = null
  for (const point of items) {
    const target = kernelPoint(space, point)
    const slot = nearest(match, target)
    await match.steer(slot, target, reach * 0.5, speed)
    await match.step(3)
    progress.push(match.objective()?.progress ?? -1)
    if (!firstSpot) {
      firstSpot = target
      firstPicker = slot
      // Outra pessoa passa no mesmo lugar: o item já foi, a meta não sobe de novo.
      const other = match.slots.find((candidate) => candidate !== slot)!
      const before = match.objective()?.progress
      await match.steer(other, target, reach * 0.5, speed)
      await match.step(3)
      ledger.expect(
        'conta-uma-vez',
        match.objective()?.progress === before && before === 1,
        () =>
          `a meta foi de ${before} para ${match.objective()?.progress} quando o jogador ${other} ` +
          `passou onde o jogador ${firstPicker} já tinha pegado`,
      )
    }
  }
  await match.step(3)
  const objective = match.objective()
  const state = match.state()
  // No caminho até um item, o personagem pode encostar em outro: a meta sobe sem pular nem passar.
  ledger.expect(
    'objetivo-completo',
    progress.every((value, index) => value >= index + 1 && value <= items.length) &&
      objective?.progress === items.length &&
      objective?.completed === true &&
      state.finished &&
      state.winner === null &&
      match.global(FINISHED) === true,
    () =>
      `progresso ${progress.join(',')}; meta ${JSON.stringify(objective)}; fim ${state.finished}; ` +
      `vencedor ${state.winner}`,
  )
}

async function playDrawing(match: Match, example: MultiplayerExample, ledger: Ledger) {
  if (example.blueprint.kind !== 'drawing') return
  const marks = example.blueprint.theme.marks
  const speed = 5 * example.space.spread
  const accepted: string[] = []
  const misplaced: string[] = []
  for (let index = 0; index < marks; index++) {
    const slot = match.slots[index % match.slots.length]!
    // Cada um anda um pouco antes de marcar: o ponto nasce onde a tartaruga está.
    const hero = match.hero(slot)!
    const target = [hero.position[0] + (index % 2 ? 1 : -1), hero.position[1] + 1, 0]
    await match.steer(slot, target, 0.2, speed)
    const before = match.hero(slot)!.position
    accepted.push(await match.act(slot, 'marcar'))
    const points = match.state().entities.filter((entity) => entity.definitionId === 'ponto')
    const last = points[points.length - 1]
    if (
      !last ||
      Math.abs(last.position[0] - before[0]) > 1e-6 ||
      Math.abs(last.position[1] - before[1]) > 1e-6
    )
      misplaced.push(`${index}: ${JSON.stringify(last?.position)} x ${JSON.stringify(before)}`)
  }
  await match.step(3)
  const state = match.state()
  ledger.expect(
    'objetivo-completo',
    accepted.every((item) => item === 'accepted') &&
      misplaced.length === 0 &&
      match.objective()?.completed === true &&
      state.finished &&
      state.winner === null,
    () =>
      `marcas ${accepted.join(',')}; fora do lugar ${misplaced.join('; ')}; meta ` +
      `${JSON.stringify(match.objective())}; fim ${state.finished}`,
  )
  const extra = await match.act(match.slots[0]!, 'marcar')
  ledger.expect(
    'teto-de-pontos',
    extra === 'refused' &&
      match.state().entities.filter((entity) => entity.definitionId === 'ponto').length === marks,
    () => `a marca depois da meta ficou ${extra}`,
  )
}

async function playTurns(match: Match, example: MultiplayerExample, ledger: Ledger) {
  if (example.blueprint.kind !== 'turns') return
  const { target, maxStep } = example.blueprint.theme
  const total = () => match.global('total') as number
  const first = match.state().currentPlayer
  const outsider = match.slots.find((slot) => slot !== first)!
  const out = await match.act(outsider, 'somar', [1])
  ledger.expect(
    'vez-recusada',
    first === match.slots[0] && out === 'refused' && total() === 0,
    () => `vez do jogador ${first}; o jogador ${outsider} jogou fora da vez: ${out}`,
  )
  const order: PlayerSlot[] = []
  let invalid: string | null = null
  let last: PlayerSlot | null = null
  for (let move = 0; move < 30 && !match.state().finished; move++) {
    const current = match.state().currentPlayer as PlayerSlot
    order.push(current)
    const remaining = target - total()
    let amount: number
    if (remaining >= maxStep) amount = Math.min(maxStep, remaining - (maxStep - 1))
    else {
      // Passar do alvo é recusado, mesmo na vez certa.
      invalid = await match.act(current, 'somar', [maxStep])
      amount = remaining
    }
    const result = await match.act(current, 'somar', [amount])
    if (result !== 'accepted') {
      ledger.expect('vez-roda', false, () => `a jogada ${amount} do jogador ${current}: ${result}`)
      return
    }
    last = current
  }
  const expectedOrder = order.map((_, index) => match.slots[index % match.slots.length])
  ledger.expect(
    'vez-roda',
    JSON.stringify(order) === JSON.stringify(expectedOrder) &&
      match.slots.every((slot) => order.includes(slot)),
    () => `ordem ${order.join(',')}, esperada ${expectedOrder.join(',')}`,
  )
  ledger.expect(
    'jogada-invalida-recusada',
    invalid === 'refused',
    () => `a jogada que passa do alvo ficou ${invalid}`,
  )
  const state = match.state()
  const after = await match.act(match.slots[0]!, 'somar', [1])
  ledger.expect(
    'vencedor-unico',
    state.finished &&
      state.winner === last &&
      total() === target &&
      after === 'refused' &&
      match.state().winner === last &&
      match.room.stats().winner === last,
    () =>
      `fim ${state.finished}, vencedor ${state.winner} (esperado ${last}), total ${total()}, ` +
      `jogada depois do fim ${after}`,
  )
}

async function playFlag(match: Match, example: MultiplayerExample, ledger: Ledger) {
  if (example.blueprint.kind !== 'action' || example.blueprint.theme.kind !== 'flag') return
  const { space } = example
  const flag = kernelPoint(space, example.blueprint.theme.flag)
  const speed = 5 * space.spread
  const [early, runner] = [match.slots[0]!, match.slots[1]!]
  const far = await match.act(early, 'pegar-bandeira')
  ledger.expect(
    'longe-recusado',
    far === 'refused' && !match.state().finished,
    () => `o pedido longe da bandeira ficou ${far}`,
  )
  await match.steer(runner, flag, REACH * space.spread * 0.6, speed)
  const won = await match.act(runner, 'pegar-bandeira')
  const state = match.state()
  ledger.expect(
    'vencedor-unico',
    won === 'accepted' && state.finished && state.winner === runner,
    () => `o pedido perto da bandeira ficou ${won}; vencedor ${state.winner}`,
  )
  await match.steer(early, flag, REACH * space.spread * 0.6, speed)
  const late = await match.act(early, 'pegar-bandeira')
  ledger.expect(
    'depois-do-fim-recusado',
    late === 'refused' && match.state().winner === runner,
    () => `o pedido depois do fim ficou ${late}; vencedor ${match.state().winner}`,
  )
}

async function playRace(match: Match, example: MultiplayerExample, ledger: Ledger) {
  if (example.blueprint.kind !== 'action' || example.blueprint.theme.kind !== 'race') return
  const { space } = example
  const finish = kernelPoint(space, example.blueprint.theme.finish)
  const speed = 5 * space.spread
  const [late, runner] = [match.slots[0]!, match.slots[1]!]
  await match.steer(runner, finish, REACH * space.spread * 0.5, speed)
  await match.step(3)
  const state = match.state()
  await match.steer(late, finish, REACH * space.spread * 0.5, speed)
  await match.step(3)
  ledger.expect(
    'chegada-primeiro',
    state.finished && state.winner === runner && match.state().winner === runner,
    () => `vencedor ${state.winner} e depois ${match.state().winner} (esperado ${runner})`,
  )
  ledger.expect(
    'vencedor-unico',
    match.room.stats().winner === runner && match.global(FINISHED) === true,
    () => `vencedor da sala ${match.room.stats().winner}`,
  )
}

async function playCollect(match: Match, example: MultiplayerExample, ledger: Ledger) {
  if (example.blueprint.kind !== 'action' || example.blueprint.theme.kind !== 'collect') return
  const { space } = example
  const { items, toWin } = example.blueprint.theme
  const reach = REACH * space.spread
  const speed = 5 * space.spread
  const [winner, other] = [match.slots[0]!, match.slots[1]!]
  const points = (slot: PlayerSlot) =>
    (match.hero(slot)?.fields?.find((item) => item.fieldId === 'pontos')?.value as number) ?? -1
  const targets = items.map((point) => kernelPoint(space, point))
  // O outro jogador pega um; depois o primeiro junta o que precisa para vencer.
  await match.steer(other, targets[1]!, reach * 0.5, speed)
  await match.step(3)
  const otherPoints = points(other)
  let finishedEarly = false
  for (const target of [targets[0]!, ...targets.slice(2)].slice(0, toWin)) {
    if (match.state().finished) finishedEarly = true
    await match.steer(winner, target, reach * 0.5, speed)
    await match.step(3)
  }
  const state = match.state()
  ledger.expect(
    'pontos-de-cada-um',
    otherPoints === 1 && points(other) === 1 && points(winner) === toWin && !finishedEarly,
    () =>
      `pontos: jogador ${other} ${otherPoints}/${points(other)}, jogador ${winner} ${points(winner)}`,
  )
  ledger.expect(
    'vencedor-unico',
    state.finished && state.winner === winner,
    () => `fim ${state.finished}, vencedor ${state.winner} (esperado ${winner})`,
  )
  // Depois do fim, ninguém pega mais nada.
  const left = targets.find((_, index) => index !== 1 && index > toWin)
  if (left) {
    await match.steer(other, left, reach * 0.5, speed)
    await match.step(3)
  }
  ledger.expect(
    'depois-do-fim-recusado',
    points(other) === 1 && match.state().winner === winner,
    () => `depois do fim: pontos do jogador ${other} ${points(other)}`,
  )
}

async function playHybrid(match: Match, example: MultiplayerExample, ledger: Ledger) {
  if (example.blueprint.kind !== 'hybrid') return
  const { space } = example
  const { chests, stars, toWin, teams } = example.blueprint.theme
  const reach = REACH * space.spread
  const speed = 5 * space.spread
  const phases: string[] = [match.state().phaseId]
  // Parte 1: baús por referência. Longe, o servidor recusa.
  const chestTargets = chests.map((point) => kernelPoint(space, point))
  const farChest = chestTargets.length - 1
  const far = await match.act(match.slots[1]!, 'abrir-bau', reference(20 + farChest))
  const opened: string[] = []
  for (const [index, target] of chestTargets.entries()) {
    const slot = nearest(match, target)
    await match.steer(slot, target, reach * 0.6, speed)
    opened.push(await match.act(slot, 'abrir-bau', reference(20 + index)))
  }
  ledger.expect(
    'bau-por-referencia',
    far === 'refused' && opened.every((item) => item === 'accepted'),
    () => `baú longe ${far}; baús perto ${opened.join(',')}`,
  )
  const inTurns = await match.until(
    () => match.slots.every((slot) => match.state(slot).phaseId === 'vez'),
    60,
  )
  phases.push(match.state().phaseId)
  // Parte 2: a equipe, na vez de cada um. O 3 e o 4 trocam de equipe.
  const choice: Readonly<Record<number, 0 | 1>> = { 1: 0, 2: 1, 3: 1, 4: 0 }
  const current = match.state().currentPlayer
  const outsider = match.slots.find((slot) => slot !== current)!
  const out = await match.act(outsider, 'escolher-equipe', [choice[outsider]!])
  ledger.expect(
    'vez-recusada',
    current === match.slots[0] && out === 'refused',
    () => `vez do jogador ${current}; escolha fora da vez ${out}`,
  )
  const chosen: string[] = []
  for (let index = 0; index < match.slots.length; index++) {
    const slot = match.state().currentPlayer as PlayerSlot
    chosen.push(`${slot}:${await match.act(slot, 'escolher-equipe', [choice[slot]!])}`)
  }
  const inAction = await match.until(
    () => match.slots.every((slot) => match.state(slot).phaseId === 'disputa'),
    60,
  )
  phases.push(match.state().phaseId)
  const membership = Object.fromEntries(
    match
      .state()
      .teams.map((team) => [team.teamId, [...team.players].sort()] as const)
      .sort(([a], [b]) => a.localeCompare(b)),
  )
  const expected = Object.fromEntries(
    teams
      .map(
        (team, index) => [team.id, match.slots.filter((slot) => choice[slot] === index)] as const,
      )
      .sort(([a], [b]) => a.localeCompare(b)),
  )
  ledger.expect(
    'equipe-escolhida',
    chosen.every((item) => item.endsWith(':accepted')) &&
      JSON.stringify(membership) === JSON.stringify(expected),
    () => `escolhas ${chosen.join(',')}; equipes ${JSON.stringify(membership)}`,
  )
  ledger.expect(
    'transicoes-confirmadas',
    inTurns && inAction && JSON.stringify(phases) === JSON.stringify(['juntos', 'vez', 'disputa']),
    () => `fases ${phases.join(' → ')}`,
  )
  // Parte 3: um jogador da segunda equipe junta as estrelas.
  const runner = match.slots.find((slot) => choice[slot] === 1)!
  for (const point of stars.slice(0, toWin)) {
    await match.steer(runner, kernelPoint(space, point), reach * 0.5, speed)
    await match.step(3)
  }
  const state = match.state()
  const score = (teamId: string) => state.teams.find((team) => team.teamId === teamId)?.score
  ledger.expect(
    'equipe-vence',
    score(teams[1].id) === toWin && score(teams[0].id) === 0,
    () => `placar ${JSON.stringify(state.teams)}`,
  )
  ledger.expect(
    'vencedor-unico',
    state.finished && state.winner === runner && match.room.stats().winner === runner,
    () => `fim ${state.finished}, vencedor ${state.winner} (esperado ${runner})`,
  )
}

async function play(example: MultiplayerExample, rules: unknown, players: number, ledger: Ledger) {
  const match = await Match.open(rules, players, example.space.dimension === '3d')
  try {
    const { blueprint } = example
    if (blueprint.kind === 'cooperative')
      await playCooperative(match, example, ledger, blueprint.theme.items)
    else if (blueprint.kind === 'drawing') await playDrawing(match, example, ledger)
    else if (blueprint.kind === 'turns') await playTurns(match, example, ledger)
    else if (blueprint.kind === 'hybrid') await playHybrid(match, example, ledger)
    else {
      await playFlag(match, example, ledger)
      await playRace(match, example, ledger)
      await playCollect(match, example, ledger)
    }
    ledger.expect('mesma-visao', await match.sameView(), () => 'as telas viram estados diferentes')
    ledger.expect(
      'sala-viva',
      match.room.stats().failure === null && match.room.status !== 'failed',
      () => `a sala falhou: ${match.room.stats().failure}`,
    )
  } finally {
    await match.dispose()
  }
}

// ------------------------------------------------------------------ alvos

async function javascriptTargets(
  example: MultiplayerExample,
  files: Readonly<Record<string, string>>,
  compiled: Extract<Awaited<ReturnType<typeof compile>>, { ok: true }>,
  ledger: Ledger,
) {
  const kernel = await qualifiedKernel()
  const classic = compilerDocument(example, files)
  // Pro: a conversão real; o descritor sai das cópias e as regras são as mesmas.
  const tree = await convertClassicToProTree({ ...classic, extraFiles: [] } as never)
  const pro = {
    ...classic,
    kind: 'pro',
    mode: 'code',
    tree,
    proMeta: { templateId: 'vanilla-vite', devScript: 'dev' },
    files: { 'index.html': '', 'style.css': '', 'script.js': '' },
    extraFiles: [],
  }
  const resolved = resolveProMultiplayerDescriptor(tree, pro as never)
  let proProblem: string | null = resolved.ok ? null : 'o descritor não saiu das cópias'
  if (resolved.ok) {
    const proCompiled = await compileMultiplayerProject(
      { project: pro, descriptor: resolved.value, kernelHash: kernel.hash, minimumPlayers: 2 },
      {
        pythonParser: JS_ONLY_PARSER,
        ...(example.engineId === 'world-3d'
          ? { captureWorld3dCollisionMap: () => photographWorld(files['script.js'] ?? '') }
          : {}),
      },
    )
    if (!proCompiled.ok)
      proProblem = `o Pro não compilou: ${proCompiled.diagnostics.map((d) => d.message).join(' ')}`
    else if (proCompiled.manifest.rulesHash !== compiled.manifest.rulesHash)
      proProblem = 'as regras do Pro não são as do clássico'
  }
  ledger.expect('alvo-pro', proProblem === null, () => proProblem ?? '')
  // Cópia web: o manifesto leva o motor, o modo e o rulesHash; o código sai como está.
  const record = await compiledMultiplayerRecord(compiled)
  const project = { ...classic, multiplayer: record }
  const result = await exportProject(project as never, {
    minifiers: identityMinifiers,
    platformOrigin: 'https://kids.sistemazero.com.br',
    publicationPlayId: '0b9a2f4e-1c3d-4e5f-8a7b-6c5d4e3f2a1b',
  })
  const zip = unzipSync(new Uint8Array(await result.blob.arrayBuffer()))
  const manifestBytes = zip[`public/${MULTIPLAYER_EXPORT_MANIFEST_PATH}`]
  const manifest = manifestBytes ? JSON.parse(decoder.decode(manifestBytes)) : null
  const script = zip['public/script.js'] ? decoder.decode(zip['public/script.js']) : null
  ledger.expect(
    'alvo-web',
    manifest?.multiplayer?.rulesHash === compiled.manifest.rulesHash &&
      manifest?.multiplayer?.engine?.engineId === example.engineId &&
      manifest?.multiplayer?.manifest?.mode === example.mode &&
      script === files['script.js'],
    () =>
      `manifesto ${JSON.stringify(manifest?.multiplayer?.manifest ?? null)}; código igual ` +
      `${script === files['script.js']}`,
  )
}

async function pythonTargets(
  example: MultiplayerExample,
  compiled: Extract<Awaited<ReturnType<typeof compile>>, { ok: true }>,
  ledger: Ledger,
) {
  // Cópia web: recusada com a frase da plataforma (MP-50).
  let refusal: unknown = null
  try {
    await exportProject(compilerDocument(example, example.project.files) as never, {})
  } catch (error) {
    refusal = error
  }
  ledger.expect(
    'alvo-web',
    refusal instanceof Error && refusal.message === PYTHON_MULTIPLAYER_EXPORT_REFUSAL,
    () => `recusa diferente: ${String(refusal)}`,
  )
  // Pacote local do "Baixar fonte" (MP-49): o main.py do exemplo, as regras e o kernel.
  const { COMMITTED_KERNEL_FILE, COMMITTED_KERNEL_HASH } = await import(
    '@sistemazero/multiplayer-sim/committed-kernel'
  )
  const kernelBytes = new Uint8Array(
    readFileSync(new URL(`${KERNEL_FILE}/${COMMITTED_KERNEL_FILE}`, import.meta.url)),
  )
  const raw = documentFixture('python', 'classic')
  if (raw.programmingLanguage !== 'python' || raw.kind !== 'classic')
    throw new Error('documento Python inesperado')
  raw.assets = []
  raw.files = { ...example.project.files }
  raw.installedExtensions = example.project.installedExtensions.map((item) => ({
    ...item,
    installedAt: raw.createdAt,
  }))
  const { files } = await buildPythonSourceFiles(raw, null, {
    multiplayer: async () => ({
      async compile() {
        return {
          engineId: example.engineId as never,
          rules: compiled.rules,
          rulesHash: compiled.manifest.rulesHash,
        }
      },
      async kernel() {
        return { bytes: kernelBytes, hash: COMMITTED_KERNEL_HASH }
      },
    }),
  })
  const text = (bytes: unknown) =>
    typeof bytes === 'string' ? bytes : decoder.decode(bytes as Uint8Array)
  const game = files['sistemazero_multiplayer/partida.json']
    ? JSON.parse(text(files['sistemazero_multiplayer/partida.json']))
    : null
  ledger.expect(
    'alvo-pacote-local',
    game?.motor === example.engineId &&
      game?.entrada === 'main.py' &&
      game?.regras?.sha256 === compiled.manifest.rulesHash &&
      text(files['main.py']) === example.project.files['main.py'] &&
      sha256(files[`sistemazero_multiplayer/kernel/${COMMITTED_KERNEL_FILE}`] as Uint8Array) ===
        COMMITTED_KERNEL_HASH,
    () => `partida.json ${JSON.stringify(game)?.slice(0, 300)}`,
  )
}

// ------------------------------------------------------------------ entrada

export async function runReferenceExample(
  example: MultiplayerExample,
  options: { players?: 2 | 3 | 4; targets?: boolean } = {},
): Promise<ReferenceRun> {
  const ledger = new Ledger()
  const players = options.players ?? example.players.max
  const python = example.project.programmingLanguage === 'python'
  const declared = declaredRules(example)
  const declaredBytes = canonicalRulesBytes(declared)
  let files: Readonly<Record<string, string>> = example.project.files
  // 1. Abrir no editor.
  try {
    if (python) {
      const opened = await throughBlocks(
        example.project.files['main.py'] ?? '',
        example.engineId as PythonEngine,
      )
      const { codecIds, opaque } = visualSummary(opened.projection)
      const multiplayer = [...new Set(codecIds.filter((id) => id.startsWith('sz_py_multiplayer')))]
      const missing = example.requiredBlocks.filter((id) => !multiplayer.includes(id))
      const rulesOpaque = opaque.filter((node) => JSON.stringify(node).includes('"sz"'))
      ledger.expect(
        'abre-no-editor',
        opened.same && missing.length === 0 && rulesOpaque.length === 0,
        () =>
          `volta igual ${opened.same}; faltaram ${missing.join(', ')}; trechos opacos com sz ` +
          `${rulesOpaque.length}; blocos ${multiplayer.join(', ')}`,
      )
    } else {
      // O caminho da seção da equipe: a IR gerada (a mesma que a Ponte lê agora do código) vira
      // blocos e arquivos por `buildProjectFromIR`, como na galeria.
      const opened = openJavaScriptExample(example)
      const editor = MULTIPLAYER_EXAMPLES_EDITOR_DATA.find((entry) => entry.id === example.id)
      if (!editor || JSON.stringify(editor.ir) !== JSON.stringify(opened.ir))
        throw new Error('a IR gerada para o editor não é a que a Ponte lê do código do exemplo')
      const built = buildProjectFromIR(example.name, editor.ir as SZIRV2)
      files = { ...built.files }
      const types = blockTypes(built.blocksState)
      const multiplayer = [...new Set(types.filter((type) => type.startsWith('multiplayer_')))]
      const missing = example.requiredBlocks.filter((id) => !multiplayer.includes(id))
      ledger.expect(
        'abre-no-editor',
        missing.length === 0 && !multiplayer.includes('multiplayer_code'),
        () => `faltaram ${missing.join(', ')}; blocos ${multiplayer.join(', ')}`,
      )
    }
  } catch (error) {
    ledger.expect('abre-no-editor', false, () => String(error))
  }
  // 2. As regras.
  const compiled = await compile(example, files)
  if (!compiled.ok) {
    ledger.expect(
      'regras',
      false,
      () => `não compilou: ${compiled.diagnostics.map((d) => `${d.path} ${d.message}`).join('; ')}`,
    )
    return { id: example.id, players, passed: false, checks: ledger.checks, rulesHash: '' }
  }
  // O Mundo 3D acrescenta às regras declaradas o mapa fotografado (definições, peças e formas
  // com os prefixos reservados do mapa, sempre depois das do projeto).
  const projectPart =
    example.engineId === 'world-3d'
      ? {
          ...compiled.rules,
          entities: compiled.rules.entities.filter((item) => !isWorld3dMapDefinition(item.id)),
          assets: compiled.rules.assets.slice(0, declared.assets.length),
          initialState: {
            ...compiled.rules.initialState,
            entities: compiled.rules.initialState.entities.filter(
              (item) => !isWorld3dMapDefinition(item.definitionId),
            ),
          },
        }
      : compiled.rules
  const bytes = canonicalRulesBytes(projectPart)
  const sameRules = sha256(bytes) === sha256(declaredBytes)
  ledger.expect(
    'regras',
    sameRules &&
      compiled.manifest.mode === example.mode &&
      JSON.stringify(compiled.manifest.enabledModes) === JSON.stringify(example.enabledModes),
    () =>
      `regras iguais ${sameRules}; modo ${compiled.manifest.mode}; modos ` +
      `${compiled.manifest.enabledModes.join(',')}`,
  )
  // MP-58: a sala online abre o exemplo (a saída projetada com deltas cabe no teto; o servidor
  // recusa a publicação que passa dele com `ROOM_OUTPUT_EXCEEDED`).
  const output = projectRoomOutput(compiled.rules)
  ledger.expect(
    'saida-da-sala',
    output.fits,
    () =>
      `${Math.ceil(output.bytesPerSecond / 1024)} KiB/s (teto ${Math.ceil(output.limitBytesPerSecond / 1024)}): ${output.definitions
        .slice(0, 3)
        .map((share) => `${share.definitionId} ${Math.ceil(share.bytesPerSecond / 1024)}`)
        .join(', ')}`,
  )
  // 3. A partida.
  try {
    await play(example, compiled.rules, players, ledger)
  } catch (error) {
    ledger.expect('partida', false, () =>
      error instanceof Error ? (error.stack ?? '') : String(error),
    )
  }
  const ran = new Set(ledger.checks.map((check) => check.id))
  const missing = example.expectedChecks
    .map((check: ExpectedCheck) => check.id)
    .filter((id) => !ran.has(id))
  ledger.expect('checagens-completas', missing.length === 0, () => `faltaram ${missing.join(', ')}`)
  // 4. Os alvos.
  if (options.targets !== false) {
    try {
      if (python) await pythonTargets(example, compiled, ledger)
      else await javascriptTargets(example, files, compiled, ledger)
    } catch (error) {
      ledger.expect('alvos', false, () =>
        error instanceof Error ? (error.stack ?? '') : String(error),
      )
    }
  }
  return {
    id: example.id,
    players,
    passed: ledger.checks.every((check) => check.passed),
    checks: ledger.checks,
    rulesHash: compiled.manifest.rulesHash,
  }
}
