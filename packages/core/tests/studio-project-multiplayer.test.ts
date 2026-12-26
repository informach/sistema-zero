import { describe, expect, test } from 'bun:test'
import { studioContentFingerprint } from '../src/creations'
import { MULTIPLAYER_COMPILER_VERSION } from '../src/multiplayer'
import futureManifest from '../src/multiplayer/fixtures/manifest.future.json'
import manifestFixture from '../src/multiplayer/fixtures/manifest.v1.json'
import { StudioProjectDocumentSchema } from '../src/studio/project-document'
import {
  STUDIO_PROJECT_SESSION_KEYS,
  studioProjectMultiplayerIssue,
} from '../src/studio/project-multiplayer-format'

/** O registro Multiplayer do documento (MP-31): estrutura, versões e impressão do conteúdo. */
const hash = 'a'.repeat(64)
const document = {
  formatVersion: 3,
  id: 'partida',
  name: 'Partida da família',
  createdAt: 1,
  updatedAt: 2,
  installedExtensions: [],
  assets: [],
  ir: null,
  blocksState: null,
  programmingLanguage: 'javascript',
  kind: 'classic',
  mode: 'bridge',
  runtime: { profileId: 'javascript-web', releaseId: 'javascript-1', manifestSha256: hash },
  files: { 'index.html': '', 'style.css': '', 'script.js': '' },
}
const manifest = manifestFixture as typeof manifestFixture & {
  minimumPlayers: 2 | 3 | 4
  rulesHash: string
}
const configuration = {
  version: 1,
  minimumPlayers: manifest.minimumPlayers,
  engine: {
    engineId: manifest.engine.engineId,
    language: manifest.engine.language,
    engineVersion: manifest.engine.engineVersion,
  },
}
const rules = {
  version: 1,
  abiVersion: 1,
  protocolVersion: 1,
  limitsVersion: 1,
  compilerVersion: MULTIPLAYER_COMPILER_VERSION,
}
const compiled = { ...configuration, rules, rulesHash: manifest.rulesHash, manifest }
/** A troca de motor (versão 2) da configuração da fixture para o outro motor 2D JavaScript. */
const target = { ...configuration.engine, engineId: 'game-2d-advanced' }
const emptyIds = {
  entities: [],
  instances: [],
  actions: [],
  globals: [],
  objectives: [],
  phases: [],
  teams: [],
  assets: [],
}
const switched = {
  version: 2,
  minimumPlayers: configuration.minimumPlayers,
  engine: target,
  engineSwitch: {
    version: 1,
    from: configuration.engine,
    to: target,
    ids: {
      ...emptyIds,
      slots: [
        [1, 1],
        [2, 2],
        [3, 3],
        [4, 4],
      ],
    },
    removed: emptyIds,
    previous: compiled,
  },
}
const parses = (multiplayer: unknown) =>
  StudioProjectDocumentSchema.safeParse({ ...document, multiplayer }).success

describe('registro Multiplayer no documento v3', () => {
  test('sem o campo o documento volta igual, sem chave nova', () => {
    const parsed = StudioProjectDocumentSchema.parse(document)
    expect(JSON.stringify(Object.keys(parsed).sort())).toBe(
      JSON.stringify(Object.keys(document).sort()),
    )
    expect('multiplayer' in parsed).toBe(false)
  })

  test('aceita só a configuração, as regras sem manifesto e o registro completo', () => {
    for (const record of [
      configuration,
      { ...configuration, rules, rulesHash: manifest.rulesHash },
      compiled,
    ]) {
      const parsed = StudioProjectDocumentSchema.parse({ ...document, multiplayer: record })
      expect(parsed.multiplayer).toEqual(record as never)
    }
  })

  test('recusa partes soltas, incoerentes ou com dados que não pertencem ao projeto', () => {
    const { engineVersion: _version, ...noVersion } = configuration.engine
    for (const record of [
      null,
      [],
      {},
      { ...configuration, version: 2 },
      { ...configuration, minimumPlayers: 1 },
      { ...configuration, minimumPlayers: 5 },
      { ...configuration, engine: noVersion },
      { ...configuration, engine: { ...configuration.engine, engineHash: hash } },
      { ...configuration, engine: { ...configuration.engine, engineId: 'motor-novo' } },
      {
        ...configuration,
        engine: {
          ...configuration.engine,
          language: configuration.engine.language === 'python' ? 'javascript' : 'python',
        },
      },
      { ...configuration, rules },
      { ...configuration, rulesHash: hash },
      { ...configuration, manifest },
      { ...compiled, rules: [] },
      { ...compiled, rulesHash: 'b'.repeat(63) },
      { ...compiled, rulesHash: manifest.rulesHash.replace(/^./, (c) => (c === 'f' ? 'e' : 'f')) },
      { ...compiled, minimumPlayers: manifest.minimumPlayers === 4 ? 2 : 4 },
      { ...compiled, engine: { ...configuration.engine, engineVersion: '9.9.9' } },
      { ...compiled, manifest: { ...manifest, maxPlayers: 8 } },
      { ...configuration, limits: { maxEntities: 9999 } },
      { ...configuration, accountId: 'conta' },
      { ...configuration, publicationId: 'publicação' },
      ...[...STUDIO_PROJECT_SESSION_KEYS].map((key) => ({ ...configuration, [key]: 'segredo' })),
    ])
      expect(parses(record), JSON.stringify(record)).toBe(false)
    for (const key of STUDIO_PROJECT_SESSION_KEYS)
      expect(
        StudioProjectDocumentSchema.safeParse({ ...document, [key]: 'segredo' }).success,
        key,
      ).toBe(false)
  })
})

describe('a troca de motor (versão 2 do registro)', () => {
  const swap = (change: Record<string, unknown>) => ({
    ...switched,
    engineSwitch: { ...switched.engineSwitch, ...change },
  })

  test('aceita o mapa coerente, com o anterior guardado ou já desfeito, e a versão 1 continua igual', () => {
    const { previous: _previous, ...undone } = switched.engineSwitch
    // O anterior pode ser ele mesmo uma troca, sem o anterior dele.
    const nestedOk = swap({
      previous: {
        ...switched,
        engine: configuration.engine,
        engineSwitch: { ...undone, from: target, to: configuration.engine },
      },
    })
    const nested = swap({
      previous: {
        ...switched,
        engine: configuration.engine,
        engineSwitch: { ...switched.engineSwitch, from: target, to: configuration.engine },
      },
    })
    for (const record of [
      switched,
      nestedOk,
      swap({ ids: { ...switched.engineSwitch.ids, entities: [['heroi', 'heroi']] } }),
      swap({ removed: { ...emptyIds, entities: ['aventura-moeda'], instances: [7] } }),
      { ...switched, engineSwitch: undone },
    ]) {
      const parsed = StudioProjectDocumentSchema.parse({ ...document, multiplayer: record })
      expect(parsed.multiplayer).toEqual(record as never)
    }
    // O anterior de um anterior não existe: um passo só de desfazer.
    expect(parses(nested)).toBe(false)
    expect(studioProjectMultiplayerIssue({ multiplayer: nested })).toEqual({
      code: 'invalid-document',
      path: '$.multiplayer.engineSwitch.previous.engineSwitch.previous',
    })
    expect(studioProjectMultiplayerIssue({ multiplayer: switched })).toBeNull()
    expect(
      StudioProjectDocumentSchema.parse({ ...document, multiplayer: compiled }).multiplayer,
    ).toEqual(compiled as never)
  })

  test('recusa a troca incoerente ou com dado que não pertence a ela', () => {
    const python = { engineId: 'python-turtle', language: 'python', engineVersion: '1.0.0' }
    for (const record of [
      { ...switched, engineSwitch: undefined },
      { ...configuration, engineSwitch: switched.engineSwitch },
      { ...switched, version: 1 },
      swap({ to: configuration.engine }),
      swap({ from: target }),
      swap({ from: python, previous: { ...configuration, engine: python } }),
      swap({ previous: { ...compiled, engine: target, manifest: undefined } }),
      swap({
        previous: { ...configuration, minimumPlayers: configuration.minimumPlayers === 4 ? 2 : 4 },
      }),
      swap({
        ids: {
          ...switched.engineSwitch.ids,
          entities: [
            ['heroi', 'heroi'],
            ['heroi', 'heroi'],
          ],
        },
      }),
      swap({ ids: { ...switched.engineSwitch.ids, entities: [['heroi', 'Herói']] } }),
      swap({ ids: { ...switched.engineSwitch.ids, slots: [[1, 2]] } }),
      swap({
        ids: { ...switched.engineSwitch.ids, entities: [['heroi', 'heroi']] },
        removed: { ...emptyIds, entities: ['heroi'] },
      }),
      swap({ removed: { ...emptyIds, entities: ['moeda', 'moeda'] } }),
      swap({ version: 2 }),
      swap({ accountId: 'conta' }),
      swap({ ids: { ...switched.engineSwitch.ids, roomId: [] } }),
      { ...switched, inviteToken: 'segredo' },
    ])
      expect(parses(record), JSON.stringify(record).slice(0, 200)).toBe(false)
  })
})

describe('versões do registro', () => {
  const issue = (multiplayer: unknown) => studioProjectMultiplayerIssue({ multiplayer })

  test('sem registro ou com versões conhecidas não há problema', () => {
    expect(studioProjectMultiplayerIssue({})).toBeNull()
    expect(issue(undefined)).toBeNull()
    expect(issue(configuration)).toBeNull()
    expect(issue(compiled)).toBeNull()
    // Uma correção (terceiro número) do compilador não muda o formato das regras.
    expect(issue({ ...compiled, rules: { ...rules, compilerVersion: '1.0.7' } })).toBeNull()
  })

  test('cada versão mais nova é formato futuro, mesmo com outra parte inválida', () => {
    for (const [record, path] of [
      [{ version: 3, formatoNovo: true }, '$.multiplayer.version'],
      [
        { ...switched, engineSwitch: { ...switched.engineSwitch, version: 2 } },
        '$.multiplayer.engineSwitch.version',
      ],
      [
        {
          ...switched,
          engineSwitch: {
            ...switched.engineSwitch,
            previous: { ...compiled, rules: { ...rules, abiVersion: 2 } },
          },
        },
        '$.multiplayer.engineSwitch.previous.rules.abiVersion',
      ],
      [
        { ...switched, engineSwitch: { ...switched.engineSwitch, previous: { version: 3 } } },
        '$.multiplayer.engineSwitch.previous.version',
      ],
      [
        { ...compiled, manifest: { ...manifest, formatVersion: 2 } },
        '$.multiplayer.manifest.formatVersion',
      ],
      [{ ...compiled, manifest: futureManifest }, '$.multiplayer.manifest.protocolVersion'],
      [
        { ...compiled, manifest: { ...manifest, limitsVersion: 2 } },
        '$.multiplayer.manifest.limitsVersion',
      ],
      [
        {
          ...compiled,
          manifest: { ...manifest, engine: { ...manifest.engine, protocolVersion: 2 } },
        },
        '$.multiplayer.manifest.engine.protocolVersion',
      ],
      ...['version', 'abiVersion', 'protocolVersion', 'limitsVersion'].map(
        (key) =>
          [{ ...compiled, rules: { ...rules, [key]: 2 } }, `$.multiplayer.rules.${key}`] as const,
      ),
      ...['1.1.0', '1.10.0', '2.0.0'].map(
        (compilerVersion) =>
          [
            { ...compiled, rules: { ...rules, compilerVersion } },
            '$.multiplayer.rules.compilerVersion',
          ] as const,
      ),
      [
        { ...compiled, manifest: null, rules: { ...rules, version: 3 } },
        '$.multiplayer.rules.version',
      ],
    ] as const)
      expect(issue(record), path).toEqual({ code: 'future-format', path })
  })

  test('valor malformado é inválido, e um getter nunca é executado', () => {
    for (const record of [
      null,
      [],
      'texto',
      {},
      { version: 0 },
      { version: '1' },
      { version: 1.5 },
      { ...compiled, manifest: [] },
      { ...compiled, rules: { ...rules, compilerVersion: '0.9.0' } },
      { ...compiled, rules: { ...rules, compilerVersion: 'v1' } },
      { ...compiled, rules: { ...rules, compilerVersion: '1.0' } },
    ])
      expect(issue(record)?.code, JSON.stringify(record)).toBe('invalid-document')

    let calls = 0
    const getter = {
      enumerable: true,
      get: () => {
        calls++
        return 1
      },
    }
    expect(
      studioProjectMultiplayerIssue(Object.defineProperty({}, 'multiplayer', getter))?.code,
    ).toBe('invalid-document')
    expect(issue(Object.defineProperty({}, 'version', getter))?.code).toBe('invalid-document')
    expect(issue(Object.defineProperty({ ...configuration }, 'manifest', getter))?.code).toBe(
      'invalid-document',
    )
    expect(calls).toBe(0)
  })
})

test('a impressão do conteúdo só muda quando o registro existe ou muda', async () => {
  const project = {
    formatVersion: 3,
    programmingLanguage: 'python',
    kind: 'classic',
    runtime: { profileId: 'python-browser', releaseId: 'python-1', manifestSha256: hash },
    python: {
      entrypoint: 'main.py',
      dependencyLock: {
        lockVersion: 1,
        target: 'browser',
        runtimeManifestSha256: hash,
        requirementsSha256: 'b'.repeat(64),
        pythonVersion: '3.14.2',
        packages: [],
      },
    },
    files: { 'main.py': 'import turtle\nturtle.forward(40)\n' },
    installedExtensions: [{ id: 'python-turtle', version: '1.0.0', installedAt: 1 }],
    assets: [{ id: 'hero', name: 'hero', source: 'upload', dataUrl: 'data:image/png;base64,YQ==' }],
  }
  // Valor calculado antes de o registro existir.
  const before = 'v2:927df2de4fad2c56169b38519430965228f032a2b1be8d004c4b851a69f8f417'
  expect(await studioContentFingerprint(project)).toBe(before)
  expect(await studioContentFingerprint({ ...project, multiplayer: undefined })).toBe(before)
  const two = await studioContentFingerprint({
    ...project,
    multiplayer: { ...configuration, minimumPlayers: 2 },
  })
  const three = await studioContentFingerprint({
    ...project,
    multiplayer: { ...configuration, minimumPlayers: 3 },
  })
  expect(new Set([before, two, three]).size).toBe(3)
})
