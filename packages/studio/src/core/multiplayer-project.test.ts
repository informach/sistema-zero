import { beforeAll, describe, expect, test } from 'bun:test'
import {
  canonicalRulesBytes,
  MULTIPLAYER_LIMITS_V1,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { compilationMatchesProject } from '../official-extensions/multiplayer/compiler'
import { migrateProjectDocument } from '../project-migrations'
import { prepareEditableStudioProject } from '../state/editableProjectValidation'
import { multiplayerProjectFixture } from '../state/fixtures/multiplayerProjects'
import { documentFixture } from '../state/fixtures/projectDocuments'
import { refineJavaScriptProjectDocument } from '../state/javaScriptProjectValidation'
import {
  sanitizeCloudProjectSnapshot,
  sanitizeImportedProjectSnapshot,
  sanitizeProjectForHost,
  sanitizeStoredProject,
  validateEditableStudioCreationSnapshot,
} from '../state/projectValidation'
import { refinePythonProjectDocument } from '../state/pythonProjectValidation'
import type { EditableStudioProject } from './editableProject'
import {
  assertMultiplayerRecord,
  compiledMultiplayerRecord,
  multiplayerConfiguration,
  multiplayerProjectStatus,
  projectWithMultiplayer,
} from './multiplayerProject'
import { createEmptyProject, type Project } from './project'
import { assertProjectContentPreserved, prepareProjectDocument } from './projectDocument'

/**
 * MP-31, parte local: o registro Multiplayer no documento do projeto, com o compilador real
 * da MP-08 e os mesmos leitores do editor, da nuvem e da importação.
 */
const VARIANTS = [
  ['javascript', 'classic'],
  ['javascript', 'pro'],
  ['python', 'classic'],
  ['python', 'pro'],
] as const
type Fixture = Awaited<ReturnType<typeof multiplayerProjectFixture>>
const fixtures = new Map<string, Fixture>()
const fixture = (language: string, kind: string) => fixtures.get(`${language}-${kind}`)!

beforeAll(async () => {
  for (const [language, kind] of VARIANTS)
    fixtures.set(`${language}-${kind}`, await multiplayerProjectFixture(language, kind))
})

async function refusal(raw: unknown, code: 'invalid-document' | 'future-format', path?: string) {
  const before = JSON.stringify(raw)
  const error = await prepareEditableStudioProject(raw).then(
    () => null,
    (cause: unknown) => cause,
  )
  expect(error, before.slice(-400)).toMatchObject(path ? { code, path } : { code })
  // A recusa nunca mexe no que chegou.
  expect(JSON.stringify(raw)).toBe(before)
}

describe('os quatro tipos de projeto guardam o registro', () => {
  for (const [language, kind] of VARIANTS)
    test(`${language} ${kind}: abrir e guardar de novo preserva código, regras e hashes`, async () => {
      const { document, record, result, source } = fixture(language, kind)
      const saved = JSON.stringify(document)
      expect(saved).not.toMatch(/"(?:upgradeTicket|reconnectionToken|inviteToken|refreshToken)"/)
      // `runtime.profileId` é o ambiente do projeto; o registro não tem identidade de ninguém.
      expect(JSON.stringify(record)).not.toMatch(
        /"(?:accountId|profileId|publicationId|playId|roomId)"/,
      )
      const opened = (await prepareEditableStudioProject(JSON.parse(saved)))!
      expect(opened.multiplayer).toEqual(record)
      expect(opened.multiplayer?.rulesHash).toBe(result.manifest.rulesHash)
      expect(opened.multiplayer?.manifest).toEqual({
        ...result.manifest,
        enabledModes: [...result.manifest.enabledModes],
      })
      const checkedRules = validateRules(opened.multiplayer!.rules)
      if (!checkedRules.ok) throw new Error('The reopened multiplayer rules were not valid')
      expect(canonicalRulesBytes(checkedRules.value)).toEqual(canonicalRulesBytes(result.rules))
      expect(JSON.stringify(opened)).toContain(JSON.stringify(source))
      expect(multiplayerProjectStatus(opened)).toBe('server-check-required')
      // Ponto fixo: abrir o que foi guardado não muda mais nada.
      const again = await prepareEditableStudioProject(JSON.parse(JSON.stringify(opened)))
      expect(JSON.parse(JSON.stringify(again))).toEqual(JSON.parse(JSON.stringify(opened)))
      // A criação enviada à conta passa pelo mesmo leitor.
      expect(
        (await validateEditableStudioCreationSnapshot(document, document.id)).multiplayer,
      ).toEqual(record)
    })

  test('só a configuração também é guardada, sem inventar hash', async () => {
    for (const [language, kind] of VARIANTS) {
      const { plain, record } = fixture(language, kind)
      const configuration = multiplayerConfiguration(undefined, {
        minimumPlayers: 4,
        engine: record.engine,
      })
      expect(Object.keys(configuration).sort()).toEqual(['engine', 'minimumPlayers', 'version'])
      const opened = (await prepareEditableStudioProject({ ...plain, multiplayer: configuration }))!
      expect(opened.multiplayer).toEqual(configuration)
      expect(multiplayerProjectStatus(opened)).toBe('configuration-only')
    }
  })

  test('guardar a compilação muda o documento: a publicação recompila o documento final', async () => {
    const { plain, document, result } = fixture('javascript', 'classic')
    const matches = (project: unknown) =>
      compilationMatchesProject(result, project, result.manifest.engine, 'c'.repeat(64), 3)
    expect(await matches(plain)).toBe(true)
    expect(await matches(document)).toBe(false)
  })
})

describe('documentos antigos', () => {
  test('v3 sem o registro não ganha chave nova', async () => {
    for (const [language, kind] of VARIANTS) {
      const raw = { ...documentFixture(language, kind), assets: [] }
      const opened = (await prepareEditableStudioProject(raw))!
      expect('multiplayer' in opened).toBe(false)
      expect(multiplayerProjectStatus(opened)).toBe('absent')
    }
  })

  test('v1 e v2 sem o registro continuam iguais', async () => {
    const v2 = createEmptyProject('antigo', 'Antigo')
    expect(await prepareProjectDocument(v2)).toBe(v2)
    expect('multiplayer' in sanitizeStoredProject(v2)!).toBe(false)
    const migrated = await migrateProjectDocument({ ...v2, formatVersion: 1 })
    expect(migrated.toVersion).toBe(2)
    expect('multiplayer' in migrated.document).toBe(false)
  })

  test('v1 e v2 com o registro são recusados em todos os leitores, sem perder o original', async () => {
    const { record } = fixture('javascript', 'classic')
    for (const [formatVersion, multiplayer] of [undefined, 1, 2].flatMap((version) => [
      [version, record],
      // Um registro "mais novo" num formato antigo: atualizar a página não resolveria.
      [version, { version: 2, novo: true }],
    ])) {
      const raw = { ...createEmptyProject('antigo', 'Antigo'), formatVersion, multiplayer }
      const before = JSON.stringify(raw)
      const readers: (() => unknown)[] = [
        () => sanitizeStoredProject(raw),
        () => sanitizeProjectForHost(raw),
        () => sanitizeImportedProjectSnapshot(raw),
        () => sanitizeCloudProjectSnapshot(raw, { expectedId: 'antigo' }),
        () => prepareProjectDocument(raw),
        () => migrateProjectDocument(raw),
        () => prepareEditableStudioProject(raw),
        () => validateEditableStudioCreationSnapshot(raw, 'antigo'),
      ]
      for (const [index, read] of readers.entries()) {
        const error = await Promise.resolve()
          .then(read)
          .then(
            () => null,
            (cause: unknown) => cause,
          )
        expect(error, `leitor ${index}`).toMatchObject({
          code: 'invalid-document',
          path: '$.multiplayer',
        })
      }
      expect(JSON.stringify(raw)).toBe(before)
    }
  })

  test('perder ou trocar o registro na leitura é uma falha, nunca um sucesso', () => {
    const { document, plain } = fixture('javascript', 'classic')
    expect(() => assertProjectContentPreserved(document, plain)).toThrow('$.multiplayer')
    expect(() =>
      assertProjectContentPreserved(document, {
        ...document,
        multiplayer: { ...document.multiplayer, minimumPlayers: 2 },
      }),
    ).toThrow('$.multiplayer')
  })
})

describe('dados adulterados, limites e versões futuras', () => {
  test('cada adulteração é recusada e o original fica igual', async () => {
    for (const [language, kind] of VARIANTS) {
      const { document, record } = fixture(language, kind)
      const rules = record.rules as Record<string, unknown> & {
        objectives: { target: number }[]
        entities: object[]
      }
      const manifest = record.manifest!
      const other = record.rulesHash!.replace(/^./, (first) => (first === '0' ? '1' : '0'))
      for (const [changed, path] of [
        [
          { rulesHash: other, manifest: { ...manifest, rulesHash: other } },
          '$.multiplayer.rulesHash',
        ],
        [
          { rules: { ...rules, objectives: [{ ...rules.objectives[0]!, target: 5 }] } },
          '$.multiplayer.rulesHash',
        ],
        [
          {
            manifest: {
              ...manifest,
              mode: 'competitive-action',
              enabledModes: ['competitive-action'],
            },
          },
          '$.multiplayer.manifest.mode',
        ],
        [
          { manifest: { ...manifest, enabledModes: ['cooperative', 'turn-based'] } },
          '$.multiplayer.manifest.mode',
        ],
        // Um limite próprio não existe, nem no registro nem dentro das regras.
        [{ rules: { ...rules, limits: { maxEntities: 9999 } } }, undefined],
        [{ rules: { ...rules, inviteToken: 'segredo' } }, undefined],
        [
          {
            rules: {
              ...rules,
              entities: rules.entities.map((entity) => ({
                ...entity,
                maxInstances: MULTIPLAYER_LIMITS_V1.maxEntities + 1,
              })),
            },
          },
          undefined,
        ],
      ] as const)
        await refusal(
          { ...document, multiplayer: { ...record, ...changed } },
          'invalid-document',
          path,
        )
    }
  })

  test('regras de outra dimensão não combinam com o manifesto do motor', async () => {
    const { record } = fixture('javascript', 'classic')
    const engine = { ...record.engine, engineId: 'game-3d' as const }
    await expect(
      assertMultiplayerRecord({
        ...record,
        engine,
        manifest: { ...record.manifest, engine: { ...record.manifest!.engine, ...engine } },
      }),
    ).rejects.toMatchObject({ path: '$.multiplayer.rules.dimension' })
  })

  test('cada parte de uma versão futura pede a atualização da página e preserva os dados', async () => {
    for (const [language, kind] of VARIANTS) {
      const { document, record } = fixture(language, kind)
      for (const changed of [
        // A versão 2 é a da troca de motor (MP-31): a próxima é a 3.
        { version: 3, formatoNovo: { qualquer: true } },
        { manifest: { ...record.manifest, formatVersion: 2 } },
        { manifest: { ...record.manifest, limitsVersion: 2 } },
        { rules: { ...record.rules, abiVersion: 2 } },
        { rules: { ...record.rules, compilerVersion: '1.1.0' } },
      ]) {
        const raw = { ...document, multiplayer: { ...record, ...changed } }
        await refusal(raw, 'future-format')
        // Os leitores de cada linguagem, chamados direto, dão a mesma resposta.
        const direct = await Promise.resolve()
          .then(async () =>
            language === 'python'
              ? refinePythonProjectDocument(raw)
              : refineJavaScriptProjectDocument(raw),
          )
          .then(
            () => null,
            (cause: unknown) => cause,
          )
        expect(direct).toMatchObject({ code: 'future-format' })
      }
    }
  })

  test('um getter no registro nunca é executado', async () => {
    let calls = 0
    const raw = Object.defineProperty({ ...fixture('python', 'classic').plain }, 'multiplayer', {
      enumerable: true,
      get: () => {
        calls++
        return undefined
      },
    })
    await expect(prepareEditableStudioProject(raw)).rejects.toMatchObject({
      code: 'invalid-document',
    })
    expect(calls).toBe(0)
  })
})

describe('mudanças e situação do registro', () => {
  test('trocar o mínimo de jogadores ou o motor tira só o manifesto antigo', () => {
    const { record } = fixture('javascript', 'classic')
    const same = multiplayerConfiguration(record, record)
    expect(same).toEqual(record)
    for (const changed of [
      { minimumPlayers: 2 as const, engine: record.engine },
      { minimumPlayers: 3 as const, engine: { ...record.engine, engineVersion: '9.0.0' } },
    ]) {
      const next = multiplayerConfiguration(record, changed)
      expect(next.manifest).toBeUndefined()
      expect(next.rules).toEqual(record.rules)
      expect(next.rulesHash).toBe(record.rulesHash)
      expect(next.minimumPlayers).toBe(changed.minimumPlayers)
      expect(next.engine).toEqual(changed.engine)
    }
    // O descritor do servidor traz mais campos: só a escolha de autoria é guardada.
    expect(
      multiplayerConfiguration(undefined, {
        minimumPlayers: 2,
        engine: record.manifest!.engine,
      }).engine,
    ).toEqual(record.engine)
    expect(record.manifest).toBeDefined()
  })

  test('um resultado recusado ou montado à mão não passa sem conferência', async () => {
    const { result } = fixture('python', 'classic')
    await expect(compiledMultiplayerRecord({ ok: false, diagnostics: [] })).rejects.toMatchObject({
      code: 'invalid-document',
    })
    await expect(
      compiledMultiplayerRecord({
        ...result,
        manifest: { ...result.manifest, rulesHash: 'd'.repeat(64) },
      }),
    ).rejects.toMatchObject({ path: '$.multiplayer.rulesHash' })
    expect(JSON.stringify(await compiledMultiplayerRecord(result))).not.toContain('projectHash')
  })

  test('trocar motor, extensão ou linguagem muda a situação, mas o projeto continua abrindo', async () => {
    for (const [language, kind] of VARIANTS) {
      const { document, record } = fixture(language, kind)
      const status = async (change: object) => {
        const opened = await prepareEditableStudioProject({ ...document, ...change })
        expect(opened?.multiplayer).toEqual(record)
        return multiplayerProjectStatus(opened as EditableStudioProject)
      }
      const [engine, companion] = document.installedExtensions as [
        { id: string; version: string; installedAt: number },
        { id: string; version: string; installedAt: number },
      ]
      expect(await status({})).toBe('server-check-required')
      expect(await status({ installedExtensions: [engine] })).toBe('extension-unavailable')
      expect(await status({ installedExtensions: [] })).toBe('extension-unavailable')
      expect(
        await status({
          installedExtensions: [
            { ...engine, id: language === 'python' ? 'python-turtle' : 'game-3d' },
            companion,
          ],
        }),
      ).toBe('engine-changed')
    }
  })

  test('o Pro pode usar o motor sem declará-lo, e o Clássico não', () => {
    for (const [language, kind] of VARIANTS) {
      const { document } = fixture(language, kind)
      expect(
        multiplayerProjectStatus({
          ...document,
          installedExtensions: document.installedExtensions.filter(
            (item) => item.id === 'multiplayer',
          ),
        } as EditableStudioProject),
      ).toBe(kind === 'pro' ? 'server-check-required' : 'engine-changed')
    }
  })

  test('guardar e apagar só vale no formato 3 e não altera o projeto recebido', async () => {
    const { plain, record } = fixture('javascript', 'classic')
    const opened = (await prepareEditableStudioProject(plain)) as Project
    const withRecord = projectWithMultiplayer(opened, record)
    expect(withRecord.multiplayer).toEqual(record)
    expect('multiplayer' in opened).toBe(false)
    expect('multiplayer' in projectWithMultiplayer(withRecord, null)).toBe(false)
    expect(() => projectWithMultiplayer(createEmptyProject('antigo', 'Antigo'), record)).toThrow(
      'precisa ser convertido',
    )
  })
})
