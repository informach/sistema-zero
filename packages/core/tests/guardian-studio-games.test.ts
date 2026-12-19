import { describe, expect, test } from 'bun:test'
import {
  GUARDIAN_STUDIO_GAME_NAME_MAX,
  GuardianStudioGamesSchema,
  StudioGameMarkResolveInputSchema,
  StudioGameMarksSchema,
  studioGameName,
  studioGameRemovedExpiresAt,
} from '../src/parent-controls/guardian-studio-games'

const PERFIL = '0b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'
const MARCA = '2b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'

describe('os jogos do Estúdio na área do responsável (18/12/2026)', () => {
  test('o jogo tirado volta por 30 dias', () => {
    const removedAt = new Date('2026-12-18T15:00:00.000Z')
    expect(studioGameRemovedExpiresAt(removedAt).toISOString()).toBe('2027-01-17T15:00:00.000Z')
  })

  test('o nome novo: sem controle, espaços juntados, no teto; vazio = null', () => {
    expect(studioGameName('  Zappy\u0000 na\n  praia ')).toBe('Zappy na praia')
    expect(studioGameName('   ')).toBeNull()
    expect(studioGameName('a'.repeat(100))?.length).toBe(GUARDIAN_STUDIO_GAME_NAME_MAX)
  })

  test('a lista do responsável e as marcas da criança são estritas', () => {
    const lista = {
      profileId: PERFIL,
      items: [
        {
          id: 'nave-1',
          name: 'Nave',
          updatedAt: '2026-12-18T15:00:00.000Z',
          thumb: null,
          pendingName: 'Nave do Zappy',
        },
      ],
      removed: [
        {
          id: 'praia',
          name: 'Zappy na praia',
          thumb: null,
          removedAt: '2026-12-18T15:00:00.000Z',
          expiresAt: '2027-01-17T15:00:00.000Z',
        },
      ],
    }
    expect(GuardianStudioGamesSchema.safeParse(lista).success).toBe(true)
    expect(GuardianStudioGamesSchema.safeParse({ ...lista, extra: 1 }).success).toBe(false)
    expect(
      StudioGameMarksSchema.safeParse({
        removed: [
          {
            id: MARCA,
            itemId: 'praia',
            removedAt: '2026-12-18T15:00:00.000Z',
            expiresAt: '2027-01-17T15:00:00.000Z',
          },
        ],
        renames: [{ id: MARCA, itemId: 'nave-1', name: 'Nave do Zappy' }],
      }).success,
    ).toBe(true)
  })

  test('o aparelho só resolve apagando ou aplicando o nome (trazer de volta é do adulto)', () => {
    expect(StudioGameMarkResolveInputSchema.safeParse({ resolution: 'deleted' }).success).toBe(true)
    expect(StudioGameMarkResolveInputSchema.safeParse({ resolution: 'restored' }).success).toBe(
      false,
    )
  })
})
