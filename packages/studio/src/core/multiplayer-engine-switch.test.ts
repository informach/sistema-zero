import { beforeAll, describe, expect, test } from 'bun:test'
import {
  canonicalRulesBytes,
  type EngineId,
  type RulesArtifact,
} from '@sistemazero/core/multiplayer'
import type { StudioProjectMultiplayer } from '@sistemazero/core/studio/project-multiplayer'
import { MULTIPLAYER_ENGINE_VERSIONS } from '../examples/multiplayer/engineVersions'
import { prepareEditableStudioProject } from '../state/editableProjectValidation'
import { multiplayerProjectFixture } from '../state/fixtures/multiplayerProjects'
import type { EditableStudioProject } from './editableProject'
import { planMultiplayerEngineSwitch } from './multiplayerEngineSwitch'
import {
  assertMultiplayerRecord,
  multiplayerConfiguration,
  multiplayerProjectStatus,
} from './multiplayerProject'

/**
 * MP-31: a troca de motor leva o registro Multiplayer ao motor instalado com um mapa explícito
 * dos ids, recusa o que não tem par com o lugar e o que trocar, e volta ao motor anterior sem
 * perder nada. Compilação REAL (o registro da fixture vem do compilador da MP-08).
 */
type Fixture = Awaited<ReturnType<typeof multiplayerProjectFixture>>
let javascript: Fixture
let python: Fixture
const opened = new Map<Fixture, EditableStudioProject>()

beforeAll(async () => {
  javascript = await multiplayerProjectFixture('javascript', 'classic')
  python = await multiplayerProjectFixture('python', 'classic')
  for (const fixture of [javascript, python])
    opened.set(fixture, (await prepareEditableStudioProject(fixture.document))!)
})

/** A versão de cada motor no catálogo oficial de agora. */
const versionOf = (id: string) => MULTIPLAYER_ENGINE_VERSIONS[id as EngineId]

/**
 * O projeto aberto pelo leitor do editor, com outro motor na loja (o Multiplayer fica) e o registro
 * dado. A troca não relê o projeto: ela confere só o registro e o que está instalado.
 */
function withEngine(
  fixture: Fixture,
  engineId: string,
  multiplayer: StudioProjectMultiplayer = fixture.record,
): EditableStudioProject {
  return {
    ...opened.get(fixture)!,
    multiplayer,
    installedExtensions: [
      { id: engineId, version: versionOf(engineId), installedAt: 1 },
      { id: 'multiplayer', version: '1.0.0', installedAt: 2 },
    ],
  } as EditableStudioProject
}

async function switched(project: EditableStudioProject) {
  const plan = await planMultiplayerEngineSwitch(project)
  if (!plan.ok) throw new Error(JSON.stringify(plan.problems))
  return plan
}

async function refused(project: EditableStudioProject) {
  const before = JSON.stringify(project)
  const plan = await planMultiplayerEngineSwitch(project)
  // A recusa nunca mexe no projeto recebido.
  expect(JSON.stringify(project)).toBe(before)
  if (plan.ok) throw new Error(`deveria recusar: ${JSON.stringify(plan.record)}`)
  for (const problem of plan.problems) {
    expect(problem.path.startsWith('$.')).toBe(true)
    expect(problem.message).toContain('Nada mudou.')
    // Frase para a criança: sem palavra técnica e sem "pais".
    expect(problem.message).not.toMatch(/\bpais\b|servidor|engine|rules|undefined|\[object/)
  }
  return plan.problems
}

async function hashOf(rules: RulesArtifact): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new Uint8Array(canonicalRulesBytes(rules)))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Um registro sem manifesto com as regras dadas (o hash recalculado), no motor dado. */
async function recordWith(
  fixture: Fixture,
  engineId: string,
  edit: (rules: RulesArtifact) => RulesArtifact,
): Promise<StudioProjectMultiplayer> {
  const rules = edit(structuredClone(fixture.record.rules) as unknown as RulesArtifact)
  return assertMultiplayerRecord({
    version: 1,
    minimumPlayers: fixture.record.minimumPlayers,
    engine: { ...fixture.record.engine, engineId, engineVersion: versionOf(engineId) },
    rules,
    rulesHash: await hashOf(rules),
  })
}

/** A moeda da fixture copiada com outro nome, com um objeto dela no começo da partida. */
function withPiece(rules: RulesArtifact, id: string): RulesArtifact {
  const coin = rules.entities.find((item) => item.id === 'coin')!
  const instance = rules.initialState.entities.find((item) => item.definitionId === 'coin')!
  const entityId = Math.max(...rules.initialState.entities.map((item) => item.entityId)) + 1
  return {
    ...rules,
    entities: [...rules.entities, { ...coin, id }],
    initialState: {
      ...rules.initialState,
      entities: [...rules.initialState.entities, { ...instance, entityId, definitionId: id }],
    },
  }
}

describe('a troca de motor leva o registro com um mapa explícito', () => {
  test('Jogo 2D → Jogo 2D Avançado: cada id vai para o mesmo id, as regras ficam e o manifesto sai', async () => {
    const { record } = javascript
    const project = withEngine(javascript, 'game-2d-advanced')
    expect(multiplayerProjectStatus(project)).toBe('engine-changed')
    const plan = await switched(project)
    expect(plan.outcome).toBe('switched')
    const next = plan.record
    if (next.version !== 2) throw new Error('a troca grava a versão 2')
    expect(next.engine).toEqual({
      engineId: 'game-2d-advanced',
      language: 'javascript',
      engineVersion: versionOf('game-2d-advanced'),
    })
    expect(next.minimumPlayers).toBe(record.minimumPlayers)
    // As regras 2D são as mesmas nos dois motores: a cópia fica, com o mesmo hash.
    expect(JSON.stringify(next.rules)).toBe(JSON.stringify(record.rules))
    expect(next.rulesHash).toBe(record.rulesHash!)
    expect(next.manifest).toBeUndefined()
    const rules = record.rules as unknown as RulesArtifact
    const identity = (list: readonly (string | number)[]) => list.map((id) => [id, id])
    expect(next.engineSwitch.ids).toEqual({
      entities: identity(rules.entities.map((item) => item.id)),
      instances: identity(rules.initialState.entities.map((item) => item.entityId)),
      actions: identity(rules.actions.map((item) => item.id)),
      globals: identity(rules.globals.map((item) => item.id)),
      objectives: identity(rules.objectives.map((item) => item.id)),
      phases: identity(rules.phases.map((item) => item.id)),
      teams: identity(rules.teams.map((item) => item.id)),
      assets: identity(rules.assets.map((item) => item.id)),
      slots: [
        [1, 1],
        [2, 2],
        [3, 3],
        [4, 4],
      ],
    } as never)
    expect(Object.values(next.engineSwitch.removed).flat()).toEqual([])
    expect(next.engineSwitch.from).toEqual(record.engine)
    expect(JSON.stringify(next.engineSwitch.previous)).toBe(JSON.stringify(record))

    // O projeto com o registro novo abre pelo leitor do editor, igual, e já acompanha o motor.
    const reopened = (await prepareEditableStudioProject(
      JSON.parse(JSON.stringify({ ...project, multiplayer: next })),
    ))!
    expect(reopened.multiplayer).toEqual(next)
    expect(multiplayerProjectStatus(reopened)).toBe('server-check-required')
    expect(await planMultiplayerEngineSwitch(reopened)).toEqual({
      ok: true,
      outcome: 'unchanged',
      record: next,
    })
  })

  test('voltar ao motor anterior devolve o registro de antes, byte a byte (manifesto incluído)', async () => {
    const { record } = javascript
    const there = (await switched(withEngine(javascript, 'game-2d-advanced'))).record
    const back = await switched(withEngine(javascript, 'game-2d', there))
    expect(back.outcome).toBe('undone')
    expect(JSON.stringify(back.record)).toBe(JSON.stringify(record))
    expect(back.record.manifest).toEqual(record.manifest!)
  })

  test('Python: os motores 2D trocam entre si; duas trocas seguidas desfazem um passo', async () => {
    const { record } = python
    const turtle = (await switched(withEngine(python, 'python-turtle'))).record
    if (turtle.version !== 2) throw new Error('versão 2')
    expect(turtle.engine.engineId).toBe('python-turtle')
    expect(JSON.stringify(turtle.engineSwitch.previous)).toBe(JSON.stringify(record))
    const pgzero = (await switched(withEngine(python, 'python-pgzero', turtle))).record
    if (pgzero.version !== 2) throw new Error('versão 2')
    expect(pgzero.engineSwitch.from.engineId).toBe('python-turtle')
    // O anterior guardado é o do Turtle, sem o anterior dele: um passo de desfazer.
    const kept = pgzero.engineSwitch.previous
    expect(kept?.engine.engineId).toBe('python-turtle')
    expect(kept?.version === 2 && 'previous' in kept.engineSwitch).toBe(false)
    const undone = await switched(withEngine(python, 'python-turtle', pgzero))
    expect(undone.outcome).toBe('undone')
    expect(undone.record.engine.engineId).toBe('python-turtle')
    // Do Turtle restaurado, ir ao pygame-ce é uma troca nova (o desfazer já foi usado).
    const again = await switched(withEngine(python, 'python-pygame', undone.record))
    expect(again.outcome).toBe('switched')
    expect(JSON.stringify(again.record.rules)).toBe(JSON.stringify(record.rules))
  })

  test('o que era da aventura do Jogo 2D Avançado sai listado, e a volta devolve tudo', async () => {
    const adventure = await recordWith(javascript, 'game-2d-advanced', (rules) =>
      withPiece(rules, 'aventura-moeda'),
    )
    const rules = adventure.rules as unknown as RulesArtifact
    const plan = await switched(withEngine(javascript, 'game-2d', adventure))
    const next = plan.record
    if (next.version !== 2) throw new Error('versão 2')
    expect(next.engineSwitch.removed.entities).toEqual(['aventura-moeda'])
    const instance = rules.initialState.entities.find(
      (item) => item.definitionId === 'aventura-moeda',
    )!
    expect(next.engineSwitch.removed.instances).toEqual([instance.entityId])
    // Os ids da criança ficam no mapa, iguais; a cópia das regras era do motor antigo e sai.
    expect(next.engineSwitch.ids.entities).toEqual([
      ['hero', 'hero'],
      ['coin', 'coin'],
    ])
    expect(next.engineSwitch.ids.instances.map(([id]) => id)).not.toContain(instance.entityId)
    expect(next.rules).toBeUndefined()
    expect(next.rulesHash).toBeUndefined()
    const project = withEngine(javascript, 'game-2d', next)
    expect(multiplayerProjectStatus(project)).toBe('configuration-only')
    const back = await switched(withEngine(javascript, 'game-2d-advanced', next))
    expect(back.outcome).toBe('undone')
    expect(JSON.stringify(back.record)).toBe(JSON.stringify(adventure))
  })
})

describe('a versão nova do mesmo motor', () => {
  test('troca só a versão: os nomes do próprio motor ficam, com as regras e o mesmo hash', async () => {
    const adventure = await recordWith(javascript, 'game-2d-advanced', (rules) =>
      withPiece(rules, 'aventura-moeda'),
    )
    const older = await assertMultiplayerRecord({
      ...adventure,
      engine: { ...adventure.engine, engineVersion: '0.1.0' },
    })
    const plan = await switched(withEngine(javascript, 'game-2d-advanced', older))
    const next = plan.record
    if (next.version !== 2) throw new Error('versão 2')
    expect(next.engine.engineVersion).toBe(versionOf('game-2d-advanced'))
    expect(Object.values(next.engineSwitch.removed).flat()).toEqual([])
    expect(next.engineSwitch.ids.entities).toContainEqual(['aventura-moeda', 'aventura-moeda'])
    expect(next.rulesHash).toBe(older.rulesHash!)
  })
})

describe('o que não tem par é recusado com o lugar e o que trocar', () => {
  test('de 2D para 3D: as regras são 2D e o motor novo é 3D', async () => {
    for (const engineId of ['game-3d', 'game-3d-advanced', 'world-3d']) {
      const [problem] = await refused(withEngine(javascript, engineId))
      expect(problem!.path).toBe('$.multiplayer.rules.dimension')
      expect(problem!.message).toContain('configuração da partida')
      expect(problem!.message).toContain('🧩 Meus moldes')
      expect(problem!.message).toContain('Jogo 2D ou Jogo 2D Avançado')
    }
    const [problem] = await refused(withEngine(python, 'python-raylib-3d'))
    expect(problem!.message).toContain('Turtle, Pygame Zero, pygame-ce ou Raylib 2D')
  })

  test('um nome que o motor novo guarda para si: a peça, o lugar e o que trocar', async () => {
    const named = await recordWith(javascript, 'game-2d', (rules) =>
      withPiece(rules, 'aventura-bau'),
    )
    const problems = await refused(withEngine(javascript, 'game-2d-advanced', named))
    expect(problems.map((item) => item.path)).toEqual(['$.multiplayer.rules.entities.aventura-bau'])
    expect(problems[0]!.message).toContain('A peça "aventura-bau"')
    expect(problems[0]!.message).toContain('a aventura')
    expect(problems[0]!.message).toContain('Troque esse nome')
  })

  test('sem o Multiplayer, com dois motores ou sem motor', async () => {
    const base = withEngine(javascript, 'game-2d-advanced')
    const [without] = await refused({
      ...base,
      installedExtensions: base.installedExtensions.filter((item) => item.id !== 'multiplayer'),
    } as EditableStudioProject)
    expect(without!.message).toContain('Ponha o Multiplayer de volta em Extensões')
    const [two] = await refused({
      ...base,
      installedExtensions: [
        ...base.installedExtensions,
        { id: 'game-2d', version: versionOf('game-2d'), installedAt: 3 },
      ],
    } as EditableStudioProject)
    expect(two!.message).toContain('dois motores')
    const [none] = await refused({
      ...base,
      installedExtensions: base.installedExtensions.filter((item) => item.id === 'multiplayer'),
    } as EditableStudioProject)
    expect(none!.message).toContain('Escolha o motor do jogo em Extensões')
    const { multiplayer: _record, ...plain } = base
    const [absent] = await refused(plain as EditableStudioProject)
    expect(absent!.path).toBe('$.multiplayer')
  })

  test('trocar o motor pela configuração é recusado: só a troca leva o mapa', () => {
    const { record } = javascript
    expect(() =>
      multiplayerConfiguration(record, {
        minimumPlayers: record.minimumPlayers,
        engine: { ...record.engine, engineId: 'game-2d-advanced' },
      }),
    ).toThrow('Para trocar o motor')
  })
})

describe('o registro da troca é conferido como um arquivo importado', () => {
  test('mapa incompleto, renomeado ou com o anterior trocado é recusado; o original fica', async () => {
    const next = (await switched(withEngine(javascript, 'game-2d-advanced'))).record
    if (next.version !== 2) throw new Error('versão 2')
    const { engineSwitch } = next
    const broken: [unknown, string][] = [
      [
        { ...next, engineSwitch: { ...engineSwitch, ids: { ...engineSwitch.ids, entities: [] } } },
        '$.multiplayer.engineSwitch.ids.entities',
      ],
      [
        {
          ...next,
          engineSwitch: {
            ...engineSwitch,
            ids: {
              ...engineSwitch.ids,
              entities: engineSwitch.ids.entities.map(([id]) => [id, `${id}-novo`]),
            },
          },
        },
        '$.multiplayer.engineSwitch.ids.entities',
      ],
      [
        {
          ...next,
          engineSwitch: {
            ...engineSwitch,
            previous: { ...engineSwitch.previous!, rulesHash: 'f'.repeat(64) },
          },
        },
        '$.multiplayer.engineSwitch',
      ],
      [
        { ...next, engineSwitch: { ...engineSwitch, to: engineSwitch.from } },
        '$.multiplayer.engineSwitch',
      ],
      [{ ...next, version: 1 }, '$.multiplayer'],
    ]
    for (const [record, path] of broken) {
      const before = JSON.stringify(record)
      const error = await assertMultiplayerRecord(record).then(
        () => null,
        (cause: unknown) => cause,
      )
      expect(error, before.slice(0, 300)).toMatchObject({ code: 'invalid-document' })
      expect((error as { path: string }).path.startsWith(path)).toBe(true)
      expect(JSON.stringify(record)).toBe(before)
    }
  })

  test('um registro de versão mais nova abre como formato futuro e preserva os bytes', async () => {
    const next = (await switched(withEngine(javascript, 'game-2d-advanced'))).record
    const raw = { ...javascript.document, multiplayer: { ...next, version: 3 } }
    const before = JSON.stringify(raw)
    const error = await prepareEditableStudioProject(raw).then(
      () => null,
      (cause: unknown) => cause,
    )
    expect(error).toMatchObject({ code: 'future-format', path: '$.multiplayer.version' })
    expect(JSON.stringify(raw)).toBe(before)
  })
})
