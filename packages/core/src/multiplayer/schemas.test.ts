import { describe, expect, test } from 'bun:test'
import manifestFuture from './fixtures/manifest.future.json'
import manifestV1 from './fixtures/manifest.v1.json'
import corpus from './fixtures/schema-corpus.v1.json'
import { MULTIPLAYER_LIMITS_V1 } from './limits'
import { parseMultiplayerManifest, parsePlayerInput, parseRuleCommand } from './schemas'
import type { MultiplayerManifest } from './types'

const hash = 'a'.repeat(64)
function manifestFixture(): MultiplayerManifest {
  return {
    formatVersion: 1,
    mode: 'cooperative',
    enabledModes: ['cooperative'],
    minimumPlayers: 2,
    engine: {
      engineId: 'game-2d',
      language: 'javascript',
      engineVersion: '2.1.0',
      adapterVersion: '1.0.0',
      engineHash: hash,
      protocolVersion: 1,
    },
    rulesHash: hash,
    kernelHash: hash,
    protocolVersion: 1,
    limitsVersion: 1,
  }
}
const input = { seq: 1, tick: 1, action: 'move', values: [1, 0] }
const command = {
  operationId: '12345678-1234-1234-1234-123456789abc',
  expectedRevision: 1,
  action: 'collect',
  entityId: 7,
  values: [],
}

describe('fronteiras Multiplayer', () => {
  test('corpus versionado mantém exemplos positivos e negativos para fuzz e outros hosts', () => {
    expect(corpus.version).toBe(1)
    expect(parseMultiplayerManifest(manifestV1).ok).toBe(true)
    expect(parseMultiplayerManifest(manifestFuture).ok).toBe(false)
    for (const sample of corpus.cases) {
      const parsed =
        sample.parser === 'input' ? parsePlayerInput(sample.input) : parseRuleCommand(sample.input)
      expect(parsed.ok, sample.name).toBe(sample.accepted)
    }
  })
  test('lê manifesto v1 sem mutar e sem conceder autorização de hospedagem', () => {
    const source = manifestFixture()
    const before = structuredClone(source)
    expect(parseMultiplayerManifest(source)).toEqual({ ok: true, value: source })
    expect(source).toEqual(before)
    expect(parseMultiplayerManifest({ ...source, hostingAllowed: true }).ok).toBe(false)
  })
  test('todos os dez motores exigem a linguagem correspondente', () => {
    const ids = [
      'game-2d',
      'game-2d-advanced',
      'game-3d',
      'game-3d-advanced',
      'world-3d',
      'python-turtle',
      'python-pgzero',
      'python-pygame',
      'python-raylib-2d',
      'python-raylib-3d',
    ]
    for (const engineId of ids) {
      const source = manifestFixture()
      const language = engineId.startsWith('python-') ? 'python' : 'javascript'
      expect(
        parseMultiplayerManifest({ ...source, engine: { ...source.engine, engineId, language } })
          .ok,
      ).toBe(true)
      expect(
        parseMultiplayerManifest({
          ...source,
          engine: {
            ...source.engine,
            engineId,
            language: language === 'python' ? 'javascript' : 'python',
          },
        }).ok,
      ).toBe(false)
    }
  })
  test('versões desconhecidas falham explicitamente, inclusive no motor aninhado', () => {
    const source = manifestFixture()
    for (const field of ['formatVersion', 'protocolVersion', 'limitsVersion']) {
      expect(parseMultiplayerManifest({ ...source, [field]: 2 })).toMatchObject({
        ok: false,
        diagnostics: [expect.objectContaining({ code: 'PROTOCOL_MISMATCH' })],
      })
    }
    expect(
      parseMultiplayerManifest({ ...source, engine: { ...source.engine, protocolVersion: 2 } }),
    ).toMatchObject({
      ok: false,
      diagnostics: [expect.objectContaining({ code: 'PROTOCOL_MISMATCH' })],
    })
  })
  test('modalidade dominante e lista habilitada precisam ser coerentes', () => {
    const source = manifestFixture()
    expect(
      parseMultiplayerManifest({ ...source, enabledModes: ['cooperative', 'cooperative'] }).ok,
    ).toBe(false)
    expect(parseMultiplayerManifest({ ...source, enabledModes: [] }).ok).toBe(false)
    expect(parseMultiplayerManifest({ ...source, mode: 'turn-based' }).ok).toBe(false)
    expect(
      parseMultiplayerManifest({ ...source, enabledModes: ['cooperative', 'competitive-action'] })
        .ok,
    ).toBe(false)
    expect(
      parseMultiplayerManifest({
        ...source,
        mode: 'competitive-action',
        enabledModes: ['turn-based', 'cooperative', 'competitive-action'],
      }).ok,
    ).toBe(true)
  })
  test('não aceita hash, número de pessoas ou identidade de motor inventados', () => {
    const source = manifestFixture()
    for (const patch of [
      { minimumPlayers: 1 },
      { minimumPlayers: 5 },
      { rulesHash: 'x' },
      { kernelHash: hash.toUpperCase() },
      { engine: { ...source.engine, engineId: 'user-code' } },
      { engine: { ...source.engine, engineVersion: '^2.1.0' } },
    ]) {
      expect(parseMultiplayerManifest({ ...source, ...patch }).ok).toBe(false)
    }
  })
  test('entradas e comandos rejeitam NaN, infinitos e extremos', () => {
    for (const value of [
      NaN,
      Infinity,
      -Infinity,
      Number.MAX_VALUE,
      -(MULTIPLAYER_LIMITS_V1.maxNumericMagnitude + 1),
    ]) {
      expect(parsePlayerInput({ ...input, values: [value] }).ok).toBe(false)
      expect(parseRuleCommand({ ...command, values: [value] }).ok).toBe(false)
    }
    expect(parsePlayerInput(input)).toEqual({ ok: true, value: input })
    expect(parseRuleCommand(command)).toEqual({ ok: true, value: command })
  })
  test('seq, tick, revisão e entidade têm intervalos inteiros explícitos', () => {
    for (const value of [-1, 1.5, 2 ** 32, Number.MAX_SAFE_INTEGER, Infinity]) {
      for (const field of ['seq', 'tick'])
        expect(parsePlayerInput({ ...input, [field]: value }).ok).toBe(false)
      for (const field of ['expectedRevision', 'entityId'])
        expect(parseRuleCommand({ ...command, [field]: value }).ok).toBe(false)
    }
    expect(parsePlayerInput({ ...input, seq: 0, tick: 0 }).ok).toBe(true)
    expect(parseRuleCommand({ ...command, entityId: null }).ok).toBe(true)
  })
  test('não permite campos extras, texto livre ou argumentos acima do teto', () => {
    for (const patch of [
      { text: 'oi' },
      { action: 'Olá pessoal!' },
      { values: ['segredo'] },
      { values: Array(MULTIPLAYER_LIMITS_V1.maxActionValues + 1).fill(0) },
    ]) {
      expect(parsePlayerInput({ ...input, ...patch }).ok).toBe(false)
      expect(parseRuleCommand({ ...command, ...patch }).ok).toBe(false)
    }
    expect(parseRuleCommand({ ...command, operationId: 'texto livre' }).ok).toBe(false)
  })
  test('recusa envelope acima de 4 KiB sem truncar dados', () => {
    const source = { ...command, action: 'x'.repeat(4096) }
    expect(parseRuleCommand(source).ok).toBe(false)
    expect(source.action.length).toBe(4096)
  })
  test('fronteira contextual recusa referência alheia sem revelar propriedade privada', () => {
    expect(parseRuleCommand(command, { allowedEntityIds: new Set([7]) }).ok).toBe(true)
    expect(parseRuleCommand(command, { allowedEntityIds: new Set([8]) })).toMatchObject({
      ok: false,
      diagnostics: [expect.objectContaining({ code: 'RULES_INVALID', path: '$.entityId' })],
    })
  })
})
