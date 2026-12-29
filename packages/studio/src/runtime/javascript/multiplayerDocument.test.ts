import { expect, test } from 'bun:test'
import vm from 'node:vm'
import { familyProject } from '../../../tests/multiplayer/fixtures'
import { WORLD_FAMILY_SOURCE } from '../../../tests/multiplayer/world3dProject'
import { createBlankProjectSnapshot } from '../../core/blankProject'
import type { ProjectAsset } from '../../core/projectAssets'
import { photographHeadless } from '../../official-extensions/multiplayer/adapters/__fixtures__/world3d/headless'
import {
  createLocalMultiplayerExecution,
  type LocalMultiplayerExecution,
} from '../../official-extensions/multiplayer/bridge/localExecution'
import { compileMultiplayerProject } from '../../official-extensions/multiplayer/compiler'
import { readMoldaSceneCollision } from '../../official-extensions/multiplayer/moldaSceneReader'
import { pageRunsCodeWhileParsing } from '../../official-extensions/multiplayer/preview/enginePreludes'
import { qualifiedKernel } from '../../official-extensions/multiplayer/simulator/__tests__/kernel'
import { roomConfig } from '../../official-extensions/multiplayer/simulator/__tests__/scenarios'
import {
  type LocalRoomClient,
  openLocalRoom,
} from '../../official-extensions/multiplayer/simulator/roomClient'
import { simulatorControls } from '../../official-extensions/multiplayer/simulator/rulesControls'
import { prepareEditableStudioProject } from '../../state/editableProjectValidation'
import { buildSavedMultiplayerDocument } from './multiplayerDocument'

test('saved document compilation preserves image metadata and owns the real worker execution until revocation', async () => {
  const sprite = {
    frameW: 1,
    frameH: 1,
    animations: [{ name: 'parado', from: 0, to: 0, fps: 8, loop: true }],
    hitbox: { x: 0.1, y: 0.1, w: 0.8, h: 0.8 },
  }
  const image: ProjectAsset = {
    id: 'sprite',
    name: 'sprite',
    kind: 'image',
    source: 'upload',
    dataUrl:
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZ1kAAAAASUVORK5CYII=',
    width: 1,
    height: 1,
    sprite,
  }
  const project = await prepareEditableStudioProject({
    ...familyProject('cooperative', 'game-2d'),
    assets: [image],
  })
  if (!project || project.programmingLanguage === 'python')
    throw new Error('The saved project fixture is invalid')
  expect(project.assets?.[0]?.sprite).toEqual(sprite)
  const original = JSON.stringify(project)
  const owner = new AbortController(),
    request = new AbortController()
  const captured: { room?: LocalRoomClient; execution?: LocalMultiplayerExecution } = {}
  try {
    const result = await buildSavedMultiplayerDocument(
      project,
      {
        parentOrigin: 'https://studio.example',
        transformScript: (source) => source,
        trustedScripts: [],
        multiplayer: {
          signal: request.signal,
          async prepare(snapshot, signal) {
            expect(snapshot).not.toBe(project)
            expect(snapshot).toMatchObject({ files: project.files, assets: project.assets })
            const kernel = await qualifiedKernel()
            const compiled = await compileMultiplayerProject(
              {
                project: snapshot,
                descriptor: {
                  engineId: 'game-2d',
                  language: 'javascript',
                  engineVersion: '1.0.0',
                  adapterVersion: '1.0.0',
                  engineHash: 'b'.repeat(64),
                  protocolVersion: 1,
                },
                kernelHash: kernel.hash,
                minimumPlayers: 2,
              },
              {
                pythonParser: {
                  parse: async () => {
                    throw new Error('No Python parser for a JavaScript project')
                  },
                },
              },
            )
            if (!compiled.ok) throw new Error(JSON.stringify(compiled.diagnostics))
            captured.room = await openLocalRoom(await roomConfig(compiled.rules), {
              createWorker: () =>
                new Worker(
                  new URL(
                    '../../official-extensions/multiplayer/simulator/room.worker.ts',
                    import.meta.url,
                  ).href,
                  { type: 'module' },
                ),
            })
            await captured.room.join(1)
            await captured.room.join(2)
            await captured.room.start()
            captured.execution = await createLocalMultiplayerExecution({
              room: captured.room,
              slot: 1,
              rules: compiled.rules,
              signal,
            })
            const controls = simulatorControls(compiled.rules)
            return {
              execution: captured.execution,
              declarationRules: compiled.declarationRules,
              appearance: compiled.rules.entities.map(() => ({ w: 16, h: 16, color: '#38bdf8' })),
              controls: { movement: controls.movement, buttons: controls.buttons.slice(0, 2) },
              ...(compiled.world3dMap ? { engineData: compiled.world3dMap } : {}),
            }
          },
        },
      },
      owner.signal,
      () => true,
      {},
    )
    if (!('document' in result)) throw new Error('The saved document was not built')
    expect(result.execution).toBe(captured.execution)
    const seed = [...result.document.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)]
      .map((match) => match[1] ?? '')
      .find((source) => source.includes("Object.defineProperty(window, '__SZGAME_ASSETS'"))
    if (!seed) throw new Error('The actual asset bridge script is missing')
    const target: { __SZGAME_ASSETS?: unknown; __SZGAME_ASSET_META?: unknown } = {}
    vm.runInNewContext(seed, { window: target })
    expect(target.__SZGAME_ASSETS).toEqual({ sprite: image.dataUrl })
    expect(target.__SZGAME_ASSET_META).toEqual({ sprite: { hitbox: sprite.hitbox, sprite } })
    owner.abort()
    expect(captured.execution?.signal.aborted).toBe(true)
    // The execution's own signal fence runs first and names owner cancellation 'disposed'.
    expect(await captured.execution?.closed).toBe('disposed')
    expect(JSON.stringify(project)).toBe(original)
    await captured.room?.step()
    expect(captured.room?.closed).toBe(false)
  } finally {
    owner.abort()
    request.abort()
    await captured.execution?.close('replaced')
    await captured.room?.dispose()
  }
}, 20000)

/** Etapa 3: a linha do motor sai da tabela da prévia; o resto da receita é o mesmo. */
async function buildFor(
  engine: 'game-2d-advanced' | 'game-3d' | 'game-3d-advanced' | 'world-3d',
  page?: string,
  change?: (source: ReturnType<typeof familyProject>) => void,
  /** A foto do mundo do Mundo 3D (padrão: o mundo da família, sem cenário). */
  worldPhoto?: () => Promise<unknown>,
) {
  const source = familyProject('cooperative', engine)
  if (page !== undefined) source.files['index.html'] = page
  change?.(source)
  const project = await prepareEditableStudioProject(source)
  if (!project || project.programmingLanguage === 'python')
    throw new Error('The saved project fixture is invalid')
  const owner = new AbortController(),
    request = new AbortController()
  const captured: { room?: LocalRoomClient; execution?: LocalMultiplayerExecution } = {}
  let prepared = 0
  try {
    const result = await buildSavedMultiplayerDocument(
      project,
      {
        parentOrigin: 'https://studio.example',
        transformScript: (source) => source,
        trustedScripts: [],
        multiplayer: {
          signal: request.signal,
          async prepare(snapshot, signal) {
            prepared++
            const kernel = await qualifiedKernel()
            const compiled = await compileMultiplayerProject(
              {
                project: snapshot,
                descriptor: {
                  engineId: engine,
                  language: 'javascript',
                  engineVersion: '1.0.0',
                  adapterVersion: '1.0.0',
                  engineHash: 'b'.repeat(64),
                  protocolVersion: 1,
                },
                kernelHash: kernel.hash,
                minimumPlayers: 2,
              },
              {
                pythonParser: {
                  parse: async () => {
                    throw new Error('No Python parser for a JavaScript project')
                  },
                },
                ...(engine === 'world-3d'
                  ? {
                      captureWorld3dCollisionMap: (worldPhoto ??
                        (() => photographHeadless(WORLD_FAMILY_SOURCE))) as never,
                    }
                  : {}),
                readMoldaSceneCollision,
              },
            )
            if (!compiled.ok) throw new Error(JSON.stringify(compiled.diagnostics))
            captured.room = await openLocalRoom(await roomConfig(compiled.rules), {
              createWorker: () =>
                new Worker(
                  new URL(
                    '../../official-extensions/multiplayer/simulator/room.worker.ts',
                    import.meta.url,
                  ).href,
                  { type: 'module' },
                ),
            })
            await captured.room.join(1)
            await captured.room.join(2)
            await captured.room.start()
            captured.execution = await createLocalMultiplayerExecution({
              room: captured.room,
              slot: 1,
              rules: compiled.rules,
              signal,
            })
            const controls = simulatorControls(compiled.rules)
            return {
              execution: captured.execution,
              declarationRules: compiled.declarationRules,
              appearance: compiled.rules.entities.map(() => ({ w: 16, h: 16, color: '#38bdf8' })),
              controls: { movement: controls.movement, buttons: controls.buttons.slice(0, 2) },
              ...(compiled.world3dMap ? { engineData: compiled.world3dMap } : {}),
            }
          },
        },
      },
      owner.signal,
      () => true,
      {},
    )
    return { result, captured, prepared }
  } finally {
    owner.abort()
    request.abort()
    await captured.execution?.close('replaced')
    await captured.room?.dispose()
  }
}

test('the Advanced 2D Game document carries its own bootstrap and native-port engine variant', async () => {
  const { result, captured, prepared } = await buildFor('game-2d-advanced')
  expect(prepared).toBe(1)
  if (!('document' in result)) throw new Error('The saved document was not built')
  expect(result.execution).toBe(captured.execution)
  // O início preparado entra como script data: (o hash dele vai na CSP).
  const preludes = [...result.document.matchAll(/src="data:text\/javascript;base64,([^"]+)"/g)].map(
    (match) => Buffer.from(match[1] ?? '', 'base64').toString('utf8'),
  )
  const prelude = preludes.find((source) => source.includes('__szInstallMultiplayer'))
  if (!prelude) throw new Error('The prepared prelude is missing')
  expect(prelude.includes('registerGameKit')).toBe(true)
  expect(prelude.includes('registerGame2d')).toBe(false)
  expect(prelude.includes('window.SZGameKit')).toBe(true)
}, 20000)

test('the 3D Game document installs the bootstrap first and loads the native-port engine module', async () => {
  const { result, captured, prepared } = await buildFor('game-3d')
  expect(prepared).toBe(1)
  if (!('document' in result)) throw new Error('The saved document was not built')
  expect(result.execution).toBe(captured.execution)
  const preludes = [...result.document.matchAll(/src="data:text\/javascript;base64,([^"]+)"/g)].map(
    (match) => Buffer.from(match[1] ?? '', 'base64').toString('utf8'),
  )
  const prelude = preludes.find((source) => source.includes('__szInstallMultiplayer'))
  if (!prelude) throw new Error('The prepared prelude is missing')
  // O início preparado só instala a partida: o motor em módulo vem depois e entrega a porta.
  expect(prelude.includes('registerGame3d')).toBe(true)
  expect(prelude.includes('registerGameKit')).toBe(false)
  expect(prelude.includes('_multiplayerObjectCreated')).toBe(false)
  const modules = [...result.document.matchAll(/<script type="module"[^>]*>([\s\S]*?)<\/script>/g)]
    .map((match) => match[1] ?? '')
    .filter((source) => source.includes('window.SZGame3D'))
  expect(modules).toHaveLength(1)
  expect(modules[0]?.includes('_multiplayerObjectCreated')).toBe(true)
}, 20000)

test('MP-36: o documento do Jogo 3D com o cenário do Molda leva o módulo das cenas antes do motor completo', async () => {
  const { criarTransporteDeEnsaio } = await import('../../testing/scene3dTransportFixture')
  const fonte = await criarTransporteDeEnsaio({ comRampa: true })
  const { result, prepared } = await buildFor('game-3d', undefined, (source) => {
    source.assets = fonte.assets as never
    source.files['script.js'] += `
const cena = SZGame3D.createScene('palco');
SZGame3D.loadScene(cena, ${JSON.stringify(fonte.assetId)});`
  })
  expect(prepared).toBe(1)
  if (!('document' in result)) throw new Error('The saved document was not built')
  // O transporte das cenas, o mesmo da prévia individual.
  expect(result.document.includes('__SZGAME_CENAS_3D')).toBe(true)
  const modules = [
    ...result.document.matchAll(/<script type="module"[^>]*>([\s\S]*?)<\/script>/g),
  ].map((match) => match[1] ?? '')
  // O módulo das cenas define `window.SZScene3D`; o motor só o lê.
  const scene = modules.findIndex((source) =>
    /defineProperty\(window,\s*["']SZScene3D["']/.test(source),
  )
  const engine = modules.findIndex((source) => source.includes('window.SZGame3D'))
  expect(scene).toBeGreaterThanOrEqual(0)
  expect(engine).toBeGreaterThan(scene)
  // O motor da partida é a variante com o cenário (o `loadScene` de verdade) e a porta nativa.
  expect(modules[engine]?.includes('_multiplayerObjectCreated')).toBe(true)
  expect(
    modules[engine]?.includes('Traga um cenário do Molda para este projeto antes de carregar.'),
  ).toBe(true)
}, 60000)

test('MP-37: o documento do Jogo 3D Avançado com o cenário do Molda leva o módulo das cenas antes do motor completo', async () => {
  const { criarTransporteDeEnsaio } = await import('../../testing/scene3dTransportFixture')
  const fonte = await criarTransporteDeEnsaio({ comRampa: true })
  const { result, prepared } = await buildFor('game-3d-advanced', undefined, (source) => {
    source.assets = fonte.assets as never
    source.files['script.js'] += `
SZGameKit3D.loadScene(${JSON.stringify(fonte.assetId)});`
  })
  expect(prepared).toBe(1)
  if (!('document' in result)) throw new Error('The saved document was not built')
  // O transporte das cenas, o mesmo da prévia individual.
  expect(result.document.includes('__SZGAME_CENAS_3D')).toBe(true)
  const modules = [
    ...result.document.matchAll(/<script type="module"[^>]*>([\s\S]*?)<\/script>/g),
  ].map((match) => match[1] ?? '')
  const scene = modules.findIndex((source) =>
    /defineProperty\(window,\s*["']SZScene3D["']/.test(source),
  )
  const engine = modules.findIndex((source) => source.includes('window.SZGameKit3D'))
  expect(scene).toBeGreaterThanOrEqual(0)
  expect(engine).toBeGreaterThan(scene)
  // O motor da partida é a variante com o cenário (o `loadScene` de verdade) e a porta nativa.
  expect(modules[engine]?.includes('_multiplayerEntityCreated')).toBe(true)
  expect(
    modules[engine]?.includes('Traga um cenário do Molda para este projeto antes de carregar.'),
  ).toBe(true)
}, 60000)

test('MP-38: o documento do Mundo 3D com o cenário do Molda leva o módulo das cenas antes do motor completo', async () => {
  const { criarTransporteDeEnsaio } = await import('../../testing/scene3dTransportFixture')
  const fonte = await criarTransporteDeEnsaio({ comRampa: true })
  const { result, prepared } = await buildFor(
    'world-3d',
    createBlankProjectSnapshot('id', 'Mundo').files['index.html'],
    (source) => {
      source.assets = fonte.assets as never
      source.files['script.js'] += `
SZWorld3D.loadScene(${JSON.stringify(fonte.assetId)});`
    },
    async () => ({
      version: 1,
      worldSize: 64,
      bounds: { minX: -30.5, maxX: 30.5, minZ: -30.5, maxZ: 30.5 },
      terrain: { rows: 2, columns: 2, heights: [0, 0, 0, 0], sizeX: 64, sizeZ: 64 },
      colliders: [],
      waterLevel: null,
      scene: 'molda',
      campfires: [],
      bridges: [],
      scenes: [fonte.assetId],
      originGround: 0,
    }),
  )
  expect(prepared).toBe(1)
  if (!('document' in result)) throw new Error('The saved document was not built')
  // O transporte das cenas, o mesmo da prévia individual.
  expect(result.document.includes('__SZGAME_CENAS_3D')).toBe(true)
  const modules = [
    ...result.document.matchAll(/<script type="module"[^>]*>([\s\S]*?)<\/script>/g),
  ].map((match) => match[1] ?? '')
  const scene = modules.findIndex((source) =>
    /defineProperty\(window,\s*["']SZScene3D["']/.test(source),
  )
  const engine = modules.findIndex((source) => source.includes('window.SZWorld3D'))
  expect(scene).toBeGreaterThanOrEqual(0)
  expect(engine).toBeGreaterThan(scene)
  // O motor da partida é a variante com o cenário (o `loadScene` de verdade) e a porta nativa.
  expect(modules[engine]?.includes('_multiplayerPersonToken')).toBe(true)
  expect(
    modules[engine]?.includes('traga um cenário do Molda para este projeto antes de usar o bloco'),
  ).toBe(true)
}, 60000)

test('the Advanced 3D Game document installs the bootstrap first and loads the native-port engine module', async () => {
  const { result, captured, prepared } = await buildFor('game-3d-advanced')
  expect(prepared).toBe(1)
  if (!('document' in result)) throw new Error('The saved document was not built')
  expect(result.execution).toBe(captured.execution)
  const preludes = [...result.document.matchAll(/src="data:text\/javascript;base64,([^"]+)"/g)].map(
    (match) => Buffer.from(match[1] ?? '', 'base64').toString('utf8'),
  )
  const prelude = preludes.find((source) => source.includes('__szInstallMultiplayer'))
  if (!prelude) throw new Error('The prepared prelude is missing')
  // O início preparado só instala a partida: o motor em módulo vem depois e entrega a porta.
  expect(prelude.includes('registerGameKit3D')).toBe(true)
  expect(prelude.includes('registerGame3d')).toBe(false)
  expect(prelude.includes('_multiplayerEntityCreated')).toBe(false)
  const modules = [...result.document.matchAll(/<script type="module"[^>]*>([\s\S]*?)<\/script>/g)]
    .map((match) => match[1] ?? '')
    .filter((source) => source.includes('window.SZGameKit3D'))
  expect(modules).toHaveLength(1)
  expect(modules[0]?.includes('_multiplayerEntityCreated')).toBe(true)
}, 20000)

test('só a referência padrão no final do corpo é retirada antes da partida', () => {
  const page = createBlankProjectSnapshot('id', 'Mundo').files['index.html']
  const tag = '<script src="script.js"></script>'
  expect(pageRunsCodeWhileParsing(page)).toBe(false)
  expect(pageRunsCodeWhileParsing(page, [{ language: 'html', content: page }])).toBe(true)
  for (const changed of [
    page.replace(tag, '').replace('</head>', `${tag}</head>`),
    page.replace(tag, tag + tag),
    page.replace('src=', 'async src='),
    page.replace('script.js', 'outro.js'),
    page.replace(tag, `<img onerror="void 0">${tag}`),
    page.replace(tag, `<script>1</script>${tag}`),
  ])
    expect(pageRunsCodeWhileParsing(changed)).toBe(true)
})

test('a module engine refuses a page that runs code before the engine delivers its port', async () => {
  for (const [engine, page] of [
    ['game-3d', '<script>window.__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP</script>'],
    ['game-3d', '<img src="x" onerror="void 0">'],
    ['game-3d-advanced', '<script>window.__SZ_MULTIPLAYER_ENGINE_BOOTSTRAP</script>'],
  ] as const) {
    const { result, prepared } = await buildFor(engine, page).then(
      (built) => ({ result: built.result as unknown, prepared: built.prepared }),
      (error: unknown) => ({ result: error, prepared: 0 }),
    )
    expect(result).toBeInstanceOf(Error)
    expect((result as Error).message).toContain('tem código na página')
    expect(prepared).toBe(0)
  }
}, 20000)

test('the 3D World document carries the published map and loads the native-port engine module', async () => {
  const { result, captured, prepared } = await buildFor(
    'world-3d',
    createBlankProjectSnapshot('id', 'Mundo').files['index.html'],
  )
  expect(prepared).toBe(1)
  if (!('document' in result)) throw new Error('The saved document was not built')
  expect(result.execution).toBe(captured.execution)
  const preludes = [...result.document.matchAll(/src="data:text\/javascript;base64,([^"]+)"/g)].map(
    (match) => Buffer.from(match[1] ?? '', 'base64').toString('utf8'),
  )
  const prelude = preludes.find((source) => source.includes('__szInstallMultiplayer'))
  if (!prelude) throw new Error('The prepared prelude is missing')
  expect(prelude.includes('registerWorld3D')).toBe(true)
  expect(prelude.includes('registerGameKit3D')).toBe(false)
  // O mapa publicado vai junto, para a ponte conferir contra as regras e a foto do mundo.
  expect(prelude.includes('\\"engineData\\":{\\"version\\":1,\\"engineId\\":\\"world-3d\\"')).toBe(
    true,
  )
  expect(prelude.includes('_multiplayerPersonToken')).toBe(false)
  const modules = [...result.document.matchAll(/<script type="module"[^>]*>([\s\S]*?)<\/script>/g)]
    .map((match) => match[1] ?? '')
    .filter((source) => source.includes('window.SZWorld3D'))
  expect(modules).toHaveLength(1)
  expect(modules[0]?.includes('_multiplayerPersonToken')).toBe(true)
}, 30000)
