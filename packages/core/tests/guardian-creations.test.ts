import { describe, expect, test } from 'bun:test'
import {
  CreationDropsSchema,
  GUARDIAN_CREATION_DROP_MAX_BYTES,
  GuardianCreationDownloadSchema,
  GuardianCreationsSchema,
  guardianCreationDropFileName,
  guardianCreationDropKey,
  isGuardianCreationDropKey,
} from '../src/parent-controls/guardian-creations'

const PERFIL = '0b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'
const OUTRO = '1b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'
const ENVIO = '2b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'

describe('as criações da criança na área do responsável (16/12/2026)', () => {
  test('a chave do envio fica na pasta do perfil e só confere com o mesmo perfil, ferramenta e id', () => {
    const key = guardianCreationDropKey(PERFIL.toUpperCase(), 'pinta', ENVIO)
    expect(key).toBe(`creations/${PERFIL}/envios-do-responsavel/pinta/${ENVIO}`)
    expect(isGuardianCreationDropKey(key, PERFIL, 'pinta', ENVIO)).toBe(true)
    expect(isGuardianCreationDropKey(key, OUTRO, 'pinta', ENVIO)).toBe(false)
    expect(isGuardianCreationDropKey(key, PERFIL, 'molda', ENVIO)).toBe(false)
    expect(isGuardianCreationDropKey(key, PERFIL, 'pinta', OUTRO)).toBe(false)
    expect(isGuardianCreationDropKey(`${key}/x`, PERFIL, 'pinta', ENVIO)).toBe(false)
  })

  test('o nome do arquivo: sem pasta, com a extensão da ferramenta', () => {
    expect(guardianCreationDropFileName('C:\\fotos\\gato.pinta.json', 'pinta')).toBe(
      'gato.pinta.json',
    )
    expect(guardianCreationDropFileName('casa.zip', 'molda')).toBe('casa.zip')
    expect(guardianCreationDropFileName('casa.molda.json', 'molda')).toBe('casa.molda.json')
    expect(guardianCreationDropFileName('foto.png', 'pinta')).toBeNull()
    expect(guardianCreationDropFileName('.json', 'pinta')).toBeNull()
    expect(guardianCreationDropFileName(`${'a'.repeat(200)}.json`, 'pinta')).toBeNull()
    expect(GUARDIAN_CREATION_DROP_MAX_BYTES.pinta).toBe(32 * 1024 * 1024)
  })

  test('os contratos são estritos', () => {
    expect(
      GuardianCreationsSchema.safeParse({
        profileId: PERFIL,
        tool: 'pinta',
        items: [
          {
            id: 'gato-1',
            name: 'gato',
            kind: 'vector',
            updatedAt: '2026-12-16T10:00:00.000Z',
            bytes: 10,
            formatVersion: 1,
            thumb: null,
          },
        ],
      }).success,
    ).toBe(true)
    expect(
      GuardianCreationDownloadSchema.safeParse({
        profileId: PERFIL,
        tool: 'molda',
        id: 'casa',
        name: 'casa',
        kind: 'model',
        formatVersion: 1,
        bytes: 10,
        encoding: 'gzip',
        url: 'https://r2.example/x',
        key: 'nunca',
      }).success,
    ).toBe(false)
    expect(
      CreationDropsSchema.safeParse({ tool: 'pinta', drops: [{ id: ENVIO, key: 'x' }] }).success,
    ).toBe(false)
  })
})
