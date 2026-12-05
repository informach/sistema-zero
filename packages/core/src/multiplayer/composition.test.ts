import { describe, expect, test } from 'bun:test'
import { inspectExtensionRoles, validateComposition } from './composition'
import type { CompositionInput } from './types'

function fixture(
  ids: readonly string[],
  language: 'javascript' | 'python' = 'javascript',
): CompositionInput {
  return {
    language,
    extensions: ids.map((id) => ({ id, version: '0.1.0' })),
    catalog: [
      { id: 'game-2d', role: 'primary', language: 'javascript', versions: ['0.1.0'] },
      { id: 'game-3d', role: 'primary', language: 'javascript', versions: ['0.1.0'] },
      { id: 'python-turtle', role: 'primary', language: 'python', versions: ['0.1.0'] },
      { id: 'multiplayer', role: 'companion', language: 'both', versions: ['0.1.0'] },
    ],
    adapters: [
      {
        engineId: 'game-2d',
        engineVersion: '0.1.0',
        language: 'javascript',
        adapterVersion: '0.1.0',
        protocolVersion: 1,
      },
      {
        engineId: 'python-turtle',
        engineVersion: '0.1.0',
        language: 'python',
        adapterVersion: '0.1.0',
        protocolVersion: 1,
      },
    ],
  }
}

describe('composição oficial sem concessão implícita de execução', () => {
  test('documento vazio e um motor continuam válidos', () => {
    expect(validateComposition(fixture([]))).toEqual({
      ok: true,
      primary: null,
      multiplayer: false,
    })
    expect(validateComposition(fixture(['game-2d']))).toMatchObject({
      ok: true,
      multiplayer: false,
      primary: { engineId: 'game-2d', language: 'javascript', engineVersion: '0.1.0' },
    })
  })

  for (const ids of [
    ['game-2d', 'game-3d'],
    ['game-2d', 'game-3d', 'multiplayer'],
    ['game-2d', 'multiplayer', 'multiplayer'],
    ['multiplayer'],
  ]) {
    test(`recusa composição conflitante ${ids.join(', ')} sem remover declarações`, () => {
      const input = fixture(ids)
      const before = structuredClone(input)
      expect(validateComposition(input)).toMatchObject({
        ok: false,
        diagnostics: expect.arrayContaining([
          expect.objectContaining({ code: 'COMPOSITION_CONFLICT' }),
        ]),
      })
      expect(input).toEqual(before)
    })
  }

  test('Multiplayer é o único complemento, com adapter homologado', () => {
    expect(validateComposition(fixture(['game-2d', 'multiplayer']))).toMatchObject({
      ok: true,
      multiplayer: true,
    })
    expect(validateComposition(fixture(['python-turtle', 'multiplayer'], 'python'))).toMatchObject({
      ok: true,
      multiplayer: true,
    })
    const input = fixture(['game-3d', 'multiplayer'])
    expect(validateComposition(input)).toMatchObject({
      ok: false,
      diagnostics: expect.arrayContaining([
        expect.objectContaining({ code: 'ADAPTER_UNSUPPORTED' }),
      ]),
    })
  })

  test('ausência do adapter não vira instalação parcial nem troca de motor', () => {
    const input = { ...fixture(['game-2d', 'multiplayer']), adapters: [] }
    expect(validateComposition(input).ok).toBe(false)
    expect(input.extensions.map((item) => item.id)).toEqual(['game-2d', 'multiplayer'])
  })

  test('versão desconhecida e motor de outra linguagem são recusados', () => {
    const input = fixture(['game-2d'])
    input.extensions = [{ id: 'game-2d', version: '9.0.0' }]
    expect(validateComposition(input).ok).toBe(false)
    expect(validateComposition(fixture(['python-turtle'])).ok).toBe(false)
  })

  test('catálogo não pode declarar uma segunda extensão como complemento permitido', () => {
    const input = fixture(['game-2d', 'game-3d'])
    input.catalog = input.catalog.map((entry) =>
      entry.id === 'game-3d' ? { ...entry, role: 'companion' } : entry,
    )
    expect(validateComposition(input).ok).toBe(false)
  })

  test('biblioteca npm não entra na lista de extensões oficiais', () => {
    expect(validateComposition(fixture(['game-2d', 'three']))).toMatchObject({ ok: false })
  })

  test('descritor Pro resolve motor copiado sem inventar hash de publicação', () => {
    const input = fixture(['multiplayer'])
    input.proEngine = { engineId: 'game-2d', engineVersion: '0.1.0', language: 'javascript' }
    expect(validateComposition(input)).toMatchObject({ ok: true, multiplayer: true })
    input.extensions = [
      { id: 'game-3d', version: '0.1.0' },
      { id: 'multiplayer', version: '0.1.0' },
    ]
    expect(validateComposition(input).ok).toBe(false)
  })
})

describe('extensão principal sem adaptador Multiplayer', () => {
  test('o Jogo de Treino é a extensão principal de um projeto individual', () => {
    expect(inspectExtensionRoles(['jogo-de-treino'])).toEqual({
      ok: true,
      primaryId: 'jogo-de-treino',
      multiplayer: false,
    })
  })

  test('continua contando como a única extensão principal', () => {
    const roles = inspectExtensionRoles(['jogo-de-treino', 'game-2d'])
    expect(roles.ok).toBe(false)
    if (!roles.ok)
      expect(roles.diagnostics.map((item) => item.code)).toContain('COMPOSITION_CONFLICT')
  })

  test('pedir Multiplayer nele é recusado com o projeto preservado', () => {
    const roles = inspectExtensionRoles(['jogo-de-treino', 'multiplayer'])
    expect(roles.ok).toBe(false)
    if (!roles.ok)
      expect(roles.diagnostics).toContainEqual({
        code: 'ADAPTER_UNSUPPORTED',
        path: '$.extensions',
        message:
          'Esta extensão principal ainda não aceita Multiplayer. Seu projeto foi preservado.',
      })
  })
})
