import { describe, expect, test } from 'bun:test'
import { type RulesArtifact, validateRules } from '@sistemazero/core/multiplayer'
import { familyRules } from '../../../../tests/multiplayer/fixtures'
import {
  readPgzeroFramePresentation,
  readPygameFramePresentation,
  readRaylib2dFramePresentation,
  readRaylib3dFramePresentation,
} from '../../../runtime/python/multiplayer/pgzeroFramePresentation'
import { readTurtleFramePresentation } from '../../../runtime/python/multiplayer/turtleFramePresentation'
import { game3dRules } from '../adapters/__fixtures__/game3d/rules'
import { pgzeroRules } from '../adapters/__fixtures__/pgzero/rules'
import { PYTHON_PGZERO_PRESENTATION } from '../adapters/pythonPgzeroPresentation'
import {
  createPythonPgzeroRuntimeBridge,
  pythonPgzeroShapes,
} from '../adapters/pythonPgzeroRuntimeBridge'
import { PYTHON_PYGAME_PRESENTATION } from '../adapters/pythonPygamePresentation'
import {
  createPythonPygameRuntimeBridge,
  pythonPygameShapes,
} from '../adapters/pythonPygameRuntimeBridge'
import {
  PYTHON_RAYLIB2D_PRESENTATION,
  PYTHON_RAYLIB3D_PRESENTATION,
} from '../adapters/pythonRaylibPresentation'
import {
  createPythonRaylib2dRuntimeBridge,
  createPythonRaylib3dRuntimeBridge,
  pythonRaylibShapes,
} from '../adapters/pythonRaylibRuntimeBridge'
import { simulatorControls } from '../simulator/rulesControls'
import { LabProblem } from './labInputs'
import {
  labPgzeroPresentation,
  labPygamePresentation,
  labPythonDescriptor,
  labPythonPresentation,
  labRaylibPresentation,
  labTurtlePresentation,
  PYTHON_MULTIPLAYER_ENGINE_FEATURES,
  pythonReleaseOpensMultiplayer,
} from './labPython'

function rules(): RulesArtifact {
  const checked = validateRules(familyRules('cooperative', 'game-2d'))
  if (!checked.ok) throw new Error('Regras da família inválidas.')
  return checked.value
}

describe('laboratório do Multiplayer: Turtle', () => {
  test('a apresentação sai das regras e passa na mesma conferência do quadro protegido', () => {
    const compiled = rules()
    const presentation = readTurtleFramePresentation(labTurtlePresentation(compiled), compiled)
    expect(presentation.appearance).toHaveLength(compiled.entities.length)
    compiled.entities.forEach((entity, index) => {
      const item = presentation.appearance[index]!
      expect(item.role).toBe(entity.owner === 'player' ? 'turtle' : 'marker')
    })
    expect(presentation.drawingBudget).toBe(0)
    // Movimento pela ação do painel; as ações sem argumento em Espaço e E.
    expect(presentation.controls.movement?.axes).toBe(2)
    for (const [key, action] of Object.entries(presentation.controls.keys)) {
      expect([' ', 'e']).toContain(key)
      expect(presentation.controls.buttons).toContain(action)
    }
  })

  test('o descritor é o da distribuição Python do projeto; sem distribuição, recusa', () => {
    const manifest = 'a'.repeat(64)
    expect(labPythonDescriptor('python-turtle', '1.2.0', manifest)).toEqual({
      engineId: 'python-turtle',
      language: 'python',
      engineVersion: '1.2.0',
      adapterVersion: expect.any(String),
      engineHash: manifest,
      protocolVersion: 1,
    })
    expect(() => labPythonDescriptor('python-turtle', '1.2.0', '')).toThrow(LabProblem)
    expect(() => labPythonDescriptor('python-turtle', '1.2.0', 'A'.repeat(64))).toThrow(LabProblem)
    expect(labPythonDescriptor('python-pgzero', '1.0.0', manifest)).toMatchObject({
      engineId: 'python-pgzero',
      language: 'python',
      engineHash: manifest,
    })
    expect(() => labPythonDescriptor('python-pgzero', '1.0.0', '')).toThrow(LabProblem)
  })

  test('só a release Python que declara o Multiplayer desta versão abre o Turtle', async () => {
    const { createStudioRuntimeCatalog, createStudioRuntimeRelease } = await import(
      '@sistemazero/core/studio/runtime-catalog'
    )
    const { MULTIPLAYER_AUTHORING_VERSION } = await import(
      '@sistemazero/core/multiplayer/compiler-contract'
    )
    async function catalogWith(
      extensions: { id: string; versions: string[] }[],
      features: string[] = ['python-multiplayer-turtle-v1'],
    ) {
      const release = await createStudioRuntimeRelease({
        manifestVersion: 1,
        profileId: 'python-lab',
        releaseId: 'r1',
        programmingLanguage: 'python',
        kinds: ['classic'],
        modes: ['blocks', 'bridge'],
        capabilities: ['edit', 'execute'],
        extensions,
        sourceTargets: ['browser'],
        requiredBrowserFeatures: [],
        artifacts: [{ path: 'frame.html', sha256: 'a'.repeat(64) }],
        python: { version: '3.14.2', packages: [], providedModules: [], features },
      } as never)
      const catalog = await createStudioRuntimeCatalog({
        releases: [release],
        profiles: [
          {
            id: 'python-lab',
            languages: ['python'],
            kinds: ['classic'],
            modes: ['blocks', 'bridge'],
            levels: [],
            releases: [{ id: 'r1', manifestSha256: release.manifestSha256 }],
          },
        ],
      })
      return {
        catalog,
        runtime: {
          profileId: 'python-lab',
          releaseId: 'r1',
          manifestSha256: release.manifestSha256,
        },
      }
    }
    const turtle = { id: 'python-turtle', versions: ['1.0.0'] }
    const ok = await catalogWith([
      turtle,
      { id: 'multiplayer', versions: [MULTIPLAYER_AUTHORING_VERSION] },
    ])
    expect(pythonReleaseOpensMultiplayer(ok.catalog, ok.runtime, 'python-turtle')).toBe(true)
    const none = await catalogWith([turtle])
    expect(pythonReleaseOpensMultiplayer(none.catalog, none.runtime, 'python-turtle')).toBe(false)
    const old = await catalogWith([turtle, { id: 'multiplayer', versions: ['0.0.1'] }])
    expect(pythonReleaseOpensMultiplayer(old.catalog, old.runtime, 'python-turtle')).toBe(false)
    expect(pythonReleaseOpensMultiplayer(null, ok.runtime, 'python-turtle')).toBe(false)
    expect(
      pythonReleaseOpensMultiplayer(
        ok.catalog,
        { ...ok.runtime, releaseId: 'r2' },
        'python-turtle',
      ),
    ).toBe(false)
    // Declarar a extensão não basta: a distribuição precisa trazer a execução protegida do motor.
    const bare = await catalogWith(
      [turtle, { id: 'multiplayer', versions: [MULTIPLAYER_AUTHORING_VERSION] }],
      [],
    )
    expect(pythonReleaseOpensMultiplayer(bare.catalog, bare.runtime, 'python-turtle')).toBe(false)
  })

  test('o Pygame Zero só abre numa release que traga a execução protegida do Pygame Zero', async () => {
    const { createStudioRuntimeCatalog, createStudioRuntimeRelease } = await import(
      '@sistemazero/core/studio/runtime-catalog'
    )
    const { MULTIPLAYER_AUTHORING_VERSION } = await import(
      '@sistemazero/core/multiplayer/compiler-contract'
    )
    const release = await createStudioRuntimeRelease({
      manifestVersion: 1,
      profileId: 'python-lab',
      releaseId: 'r1',
      programmingLanguage: 'python',
      kinds: ['classic'],
      modes: ['blocks', 'bridge'],
      capabilities: ['edit', 'execute'],
      extensions: [
        { id: 'python-turtle', versions: ['1.0.0'] },
        { id: 'python-pgzero', versions: ['1.0.0'] },
        { id: 'multiplayer', versions: [MULTIPLAYER_AUTHORING_VERSION] },
      ],
      sourceTargets: ['browser'],
      requiredBrowserFeatures: [],
      artifacts: [{ path: 'frame.html', sha256: 'a'.repeat(64) }],
      python: {
        version: '3.14.2',
        packages: [],
        providedModules: [],
        features: ['python-multiplayer-turtle-v1'],
      },
    } as never)
    const catalog = await createStudioRuntimeCatalog({
      releases: [release],
      profiles: [
        {
          id: 'python-lab',
          languages: ['python'],
          kinds: ['classic'],
          modes: ['blocks', 'bridge'],
          levels: [],
          releases: [{ id: 'r1', manifestSha256: release.manifestSha256 }],
        },
      ],
    })
    const runtime = {
      profileId: 'python-lab',
      releaseId: 'r1',
      manifestSha256: release.manifestSha256,
    }
    // A mesma release abre o Turtle, mas o recurso do Turtle não serve ao Pygame Zero.
    expect(pythonReleaseOpensMultiplayer(catalog, runtime, 'python-turtle')).toBe(true)
    expect(pythonReleaseOpensMultiplayer(catalog, runtime, 'python-pgzero')).toBe(false)
    // Com o recurso do Pygame Zero nos bytes, ele abre; o Turtle continua com o dele.
    const both = await createStudioRuntimeRelease({
      manifestVersion: 1,
      profileId: 'python-lab',
      releaseId: 'r2',
      programmingLanguage: 'python',
      kinds: ['classic'],
      modes: ['blocks', 'bridge'],
      capabilities: ['edit', 'execute'],
      extensions: [
        { id: 'python-turtle', versions: ['1.0.0'] },
        { id: 'python-pgzero', versions: ['1.0.0'] },
        { id: 'multiplayer', versions: [MULTIPLAYER_AUTHORING_VERSION] },
      ],
      sourceTargets: ['browser'],
      requiredBrowserFeatures: [],
      artifacts: [{ path: 'frame.html', sha256: 'a'.repeat(64) }],
      python: {
        version: '3.14.2',
        packages: [],
        providedModules: [],
        features: ['python-multiplayer-turtle-v1', 'python-multiplayer-pgzero-v1'],
      },
    } as never)
    const second = await createStudioRuntimeCatalog({
      releases: [both],
      profiles: [
        {
          id: 'python-lab',
          languages: ['python'],
          kinds: ['classic'],
          modes: ['blocks', 'bridge'],
          levels: [],
          releases: [{ id: 'r2', manifestSha256: both.manifestSha256 }],
        },
      ],
    })
    const current = {
      profileId: 'python-lab',
      releaseId: 'r2',
      manifestSha256: both.manifestSha256,
    }
    expect(pythonReleaseOpensMultiplayer(second, current, 'python-pgzero')).toBe(true)
    expect(pythonReleaseOpensMultiplayer(second, current, 'python-turtle')).toBe(true)
    expect(PYTHON_MULTIPLAYER_ENGINE_FEATURES['python-pgzero']).toBe('python-multiplayer-pgzero-v1')
  })
})

describe('laboratório do Multiplayer: Pygame Zero', () => {
  function pgzero(): RulesArtifact {
    const checked = validateRules(pgzeroRules('cooperative'))
    if (!checked.ok) throw new Error('Regras do Pygame Zero inválidas.')
    return checked.value
  }

  test('a apresentação sai das regras e passa na mesma conferência do quadro protegido', () => {
    const compiled = pgzero()
    const presentation = readPgzeroFramePresentation(labPgzeroPresentation(compiled), compiled)
    expect(presentation.appearance).toHaveLength(compiled.entities.length)
    compiled.entities.forEach((entity, index) => {
      expect(presentation.appearance[index]?.role).toBe(
        entity.owner === 'player' ? 'player' : 'item',
      )
    })
    expect(presentation.controls.movement).toEqual({ action: 'move', arity: 2, axes: 2 })
    expect(presentation.controls.buttons).toContain('turbo')
    for (const [key, action] of Object.entries(presentation.controls.keys)) {
      expect([' ', 'e']).toContain(key)
      expect(presentation.controls.buttons).toContain(action)
    }
    expect(labPythonPresentation('python-pgzero', compiled)).toBe(labPgzeroPresentation(compiled))
    expect(labPythonPresentation('python-turtle', rules())).toBe(labTurtlePresentation(rules()))
  })

  test('a ponte do Pygame Zero aceita a apresentação do laboratório sem recusar nenhum lote', () => {
    const compiled = pgzero()
    const presentation = readPgzeroFramePresentation(labPgzeroPresentation(compiled), compiled)
    const batches: unknown[] = []
    const bridge = createPythonPgzeroRuntimeBridge({
      target: { apply: (batch) => batches.push(batch), subscribeInput: () => () => {} },
      definitions: compiled.entities.map((entity) => entity.id),
      appearance: presentation.appearance,
      shapes: pythonPgzeroShapes(compiled),
      palette: presentation.palette,
      descriptor: PYTHON_PGZERO_PRESENTATION,
      controls: simulatorControls(compiled),
      buttons: presentation.controls.keys,
    })
    expect(bridge.engineId).toBe('python-pgzero')
    bridge.dispose()
  })
})

describe('laboratório do Multiplayer: pygame-ce', () => {
  function pygame(): RulesArtifact {
    const checked = validateRules(pgzeroRules('cooperative'))
    if (!checked.ok) throw new Error('Regras da nave inválidas.')
    return checked.value
  }

  test('só a release com a marca do pygame-ce abre o pygame-ce, nunca a do Pygame Zero', async () => {
    const { createStudioRuntimeCatalog, createStudioRuntimeRelease } = await import(
      '@sistemazero/core/studio/runtime-catalog'
    )
    const { MULTIPLAYER_AUTHORING_VERSION } = await import(
      '@sistemazero/core/multiplayer/compiler-contract'
    )
    const release = await createStudioRuntimeRelease({
      manifestVersion: 1,
      profileId: 'python-lab',
      releaseId: 'r1',
      programmingLanguage: 'python',
      kinds: ['classic'],
      modes: ['blocks', 'bridge'],
      capabilities: ['edit', 'execute'],
      extensions: [
        { id: 'python-pygame', versions: ['1.0.0'] },
        { id: 'python-pgzero', versions: ['1.0.0'] },
        { id: 'multiplayer', versions: [MULTIPLAYER_AUTHORING_VERSION] },
      ],
      sourceTargets: ['browser'],
      requiredBrowserFeatures: [],
      artifacts: [{ path: 'frame.html', sha256: 'a'.repeat(64) }],
      python: {
        version: '3.14.2',
        packages: [],
        providedModules: [],
        features: ['python-multiplayer-turtle-v1', 'python-multiplayer-pgzero-v1'],
      },
    } as never)
    const catalog = await createStudioRuntimeCatalog({
      releases: [release],
      profiles: [
        {
          id: 'python-lab',
          languages: ['python'],
          kinds: ['classic'],
          modes: ['blocks', 'bridge'],
          levels: [],
          releases: [{ id: 'r1', manifestSha256: release.manifestSha256 }],
        },
      ],
    })
    const runtime = {
      profileId: 'python-lab',
      releaseId: 'r1',
      manifestSha256: release.manifestSha256,
    }
    // O recurso do Pygame Zero não serve ao pygame-ce: cada motor exige a execução protegida dele.
    expect(pythonReleaseOpensMultiplayer(catalog, runtime, 'python-pgzero')).toBe(true)
    expect(pythonReleaseOpensMultiplayer(catalog, runtime, 'python-pygame')).toBe(false)
    expect(PYTHON_MULTIPLAYER_ENGINE_FEATURES['python-pygame']).toBe('python-multiplayer-pygame-v1')
  })

  test('a apresentação sai das regras, sem imagem, e passa na conferência do quadro protegido', () => {
    const compiled = pygame()
    const raw = labPygamePresentation(compiled)
    const presentation = readPygameFramePresentation(raw, compiled)
    expect(presentation.appearance).toHaveLength(compiled.entities.length)
    for (const item of presentation.appearance) expect(item.image).toBeUndefined()
    expect(presentation.controls.movement).toEqual({ action: 'move', arity: 2, axes: 2 })
    expect(labPythonPresentation('python-pygame', compiled)).toBe(raw)
    expect(labPythonDescriptor('python-pygame', '1.0.0', 'c'.repeat(64))).toMatchObject({
      engineId: 'python-pygame',
      language: 'python',
      engineHash: 'c'.repeat(64),
    })
  })

  test('a ponte do pygame-ce aceita a apresentação do laboratório sem recusar nenhum lote', () => {
    const compiled = pygame()
    const presentation = readPygameFramePresentation(labPygamePresentation(compiled), compiled)
    const batches: unknown[] = []
    const bridge = createPythonPygameRuntimeBridge({
      target: { apply: (batch) => batches.push(batch), subscribeInput: () => () => {} },
      definitions: compiled.entities.map((entity) => entity.id),
      appearance: presentation.appearance,
      shapes: pythonPygameShapes(compiled),
      palette: presentation.palette,
      descriptor: PYTHON_PYGAME_PRESENTATION,
      controls: simulatorControls(compiled),
      buttons: presentation.controls.keys,
    })
    expect(bridge.engineId).toBe('python-pygame')
    bridge.dispose()
  })
})

describe('laboratório do Multiplayer: Raylib 2D e 3D', () => {
  function checked(raw: unknown) {
    const result = validateRules(raw)
    if (!result.ok) throw new Error('Regras da fixture inválidas.')
    return result.value
  }

  test('cada extensão abre só pela própria marca, nunca pela do outro motor', async () => {
    const { createStudioRuntimeCatalog, createStudioRuntimeRelease } = await import(
      '@sistemazero/core/studio/runtime-catalog'
    )
    const { MULTIPLAYER_AUTHORING_VERSION } = await import(
      '@sistemazero/core/multiplayer/compiler-contract'
    )
    async function opens(features: string[]) {
      const release = await createStudioRuntimeRelease({
        manifestVersion: 1,
        profileId: 'python-lab',
        releaseId: 'r1',
        programmingLanguage: 'python',
        kinds: ['classic'],
        modes: ['blocks', 'bridge'],
        capabilities: ['edit', 'execute'],
        extensions: [
          { id: 'python-raylib-2d', versions: ['1.0.0'] },
          { id: 'python-raylib-3d', versions: ['1.0.0'] },
          { id: 'multiplayer', versions: [MULTIPLAYER_AUTHORING_VERSION] },
        ],
        sourceTargets: ['browser'],
        requiredBrowserFeatures: [],
        artifacts: [{ path: 'frame.html', sha256: 'a'.repeat(64) }],
        python: { version: '3.14.2', packages: [], providedModules: [], features },
      } as never)
      const catalog = await createStudioRuntimeCatalog({
        releases: [release],
        profiles: [
          {
            id: 'python-lab',
            languages: ['python'],
            kinds: ['classic'],
            modes: ['blocks', 'bridge'],
            levels: [],
            releases: [{ id: 'r1', manifestSha256: release.manifestSha256 }],
          },
        ],
      })
      const runtime = {
        profileId: 'python-lab',
        releaseId: 'r1',
        manifestSha256: release.manifestSha256,
      }
      return [
        pythonReleaseOpensMultiplayer(catalog, runtime, 'python-raylib-2d'),
        pythonReleaseOpensMultiplayer(catalog, runtime, 'python-raylib-3d'),
      ]
    }
    const base = ['python-multiplayer-turtle-v1', 'python-multiplayer-pygame-v1']
    expect(await opens(base)).toEqual([false, false])
    expect(await opens([...base, 'python-multiplayer-raylib2d-v1'])).toEqual([true, false])
    expect(await opens([...base, 'python-multiplayer-raylib3d-v1'])).toEqual([false, true])
    expect(PYTHON_MULTIPLAYER_ENGINE_FEATURES['python-raylib-2d']).toBe(
      'python-multiplayer-raylib2d-v1',
    )
    expect(PYTHON_MULTIPLAYER_ENGINE_FEATURES['python-raylib-3d']).toBe(
      'python-multiplayer-raylib3d-v1',
    )
  })

  test('a apresentação sai das regras, sem imagem, e a ponte de cada extensão aceita', () => {
    for (const [engineId, compiled, read, create, descriptor] of [
      [
        'python-raylib-2d',
        checked(pgzeroRules('cooperative')),
        readRaylib2dFramePresentation,
        createPythonRaylib2dRuntimeBridge,
        PYTHON_RAYLIB2D_PRESENTATION,
      ],
      [
        'python-raylib-3d',
        checked(game3dRules('cooperative')),
        readRaylib3dFramePresentation,
        createPythonRaylib3dRuntimeBridge,
        PYTHON_RAYLIB3D_PRESENTATION,
      ],
    ] as const) {
      const raw = labRaylibPresentation(compiled)
      expect(labPythonPresentation(engineId, compiled)).toBe(raw)
      const presentation = read(raw, compiled)
      for (const item of presentation.appearance) expect(item.image).toBeUndefined()
      const bridge = create({
        target: { apply: () => {}, subscribeInput: () => () => {} },
        definitions: compiled.entities.map((entity) => entity.id),
        appearance: presentation.appearance,
        shapes: pythonRaylibShapes(compiled),
        palette: presentation.palette,
        descriptor,
        controls: simulatorControls(compiled),
        buttons: presentation.controls.keys,
      })
      expect(bridge.engineId).toBe(engineId)
      bridge.dispose()
      expect(labPythonDescriptor(engineId, '1.0.0', 'c'.repeat(64))).toMatchObject({ engineId })
    }
  })
})
