import { describe, expect, test } from 'bun:test'
import {
  GUARDIAN_STUDIO_GAME_NAME_MAX,
  GuardianPensaIdeaDownloadSchema,
  GuardianStudioGameActionSchema,
  GuardianStudioGamesSchema,
  MOLDA_MODEL_NAME_MAX,
  moldaModelName,
  PENSA_IDEA_NAME_MAX,
  PINTA_DRAWING_NAME_MAX,
  pensaIdeaFileName,
  pensaIdeaName,
  pintaDrawingName,
  STUDIO_GAME_MARK_NAME_MAX,
  STUDIO_GAME_MARK_TOOLS,
  StudioGameMarkResolveInputSchema,
  StudioGameMarksSchema,
  studioGameName,
  studioGameRemovedExpiresAt,
} from '../src/parent-controls/guardian-studio-games'
import { PensaBoardSaveSchema } from '../src/pensa/board'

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

  test('o lado da criança: apagar de vez, aplicar o nome e trazer de volta; desistir é do adulto', () => {
    for (const resolution of ['deleted', 'applied', 'restored'])
      expect(StudioGameMarkResolveInputSchema.safeParse({ resolution }).success).toBe(true)
    for (const resolution of ['canceled', 'replaced'])
      expect(StudioGameMarkResolveInputSchema.safeParse({ resolution }).success).toBe(false)
  })
})

describe('os desenhos do Pinta (19/12/2026)', () => {
  test('as marcas valem para o Estúdio, o Pinta, o Molda, o Pensa e o Sonora', () => {
    expect([...STUDIO_GAME_MARK_TOOLS]).toEqual(['studio', 'pinta', 'molda', 'pensa', 'sonora'])
  })

  test('o nome como o Pinta guarda: sem acento, com hífen, até 48', () => {
    expect(pintaDrawingName('Meu Cenário Azul')).toBe('meu-cenario-azul')
    expect(pintaDrawingName('  Dragão_do  Céu!! ')).toBe('dragao-do-ceu')
    expect(pintaDrawingName('---')).toBe(null)
    expect(pintaDrawingName('🙂')).toBe(null)
    const longo = pintaDrawingName(`${'a'.repeat(47)} b c`)
    expect(longo?.length).toBe(47)
    expect((pintaDrawingName('x'.repeat(80)) ?? '').length).toBe(PINTA_DRAWING_NAME_MAX)
  })
})

describe('os modelos do Molda e as ideias do Pensa (19/12/2026)', () => {
  test('o nome como o Molda guarda: a mesma régua do Pinta, até 48', () => {
    expect(moldaModelName('Nave Espacial Azul')).toBe('nave-espacial-azul')
    expect(moldaModelName('  Castelo_do  Dragão!! ')).toBe('castelo-do-dragao')
    expect(moldaModelName('***')).toBe(null)
    expect(moldaModelName('')).toBe(null)
    expect((moldaModelName('m'.repeat(90)) ?? '').length).toBe(MOLDA_MODEL_NAME_MAX)
    expect(moldaModelName(`${'a'.repeat(47)}-b`)).toBe('a'.repeat(47))
  })

  test('o título da ideia do Pensa: sem controle, espaços juntados, de 1 a 120', () => {
    expect(pensaIdeaName('  Minha\u0000 história\n  da praia ')).toBe('Minha história da praia')
    expect(pensaIdeaName('Ação!')).toBe('Ação!')
    expect(pensaIdeaName(' \t ')).toBe(null)
    expect(pensaIdeaName('é'.repeat(200))?.length).toBe(PENSA_IDEA_NAME_MAX)
  })

  test('o nome novo cabe nos contratos até o teto do Pensa', () => {
    expect(STUDIO_GAME_MARK_NAME_MAX).toBe(PENSA_IDEA_NAME_MAX)
    const longo = 'x'.repeat(PENSA_IDEA_NAME_MAX)
    expect(GuardianStudioGameActionSchema.safeParse({ id: 'a1', pendingName: longo }).success).toBe(
      true,
    )
    expect(
      GuardianStudioGameActionSchema.safeParse({ id: 'a1', pendingName: `${longo}x` }).success,
    ).toBe(false)
    expect(GUARDIAN_STUDIO_GAME_NAME_MAX).toBeLessThan(STUDIO_GAME_MARK_NAME_MAX)
  })

  test('a baixa da ideia: o nome do arquivo e o documento do quadro', () => {
    expect(pensaIdeaFileName('Minha História da Praia!')).toBe('minha-historia-da-praia.pensa.json')
    expect(pensaIdeaFileName('???')).toBe('quadro.pensa.json')
    expect(pensaIdeaFileName('a'.repeat(100))).toBe(`${'a'.repeat(60)}.pensa.json`)
    const baixa = {
      profileId: PERFIL,
      id: MARCA,
      name: 'Praia',
      updatedAt: '2026-12-18T15:00:00.000Z',
      fileName: 'praia.pensa.json',
      document: { version: 1, title: 'Praia', nodes: [], links: [] },
    }
    expect(GuardianPensaIdeaDownloadSchema.safeParse(baixa).success).toBe(true)
    expect(
      GuardianPensaIdeaDownloadSchema.safeParse({ ...baixa, fileName: '../x.json' }).success,
    ).toBe(false)
  })

  test('a capa do quadro da Faísca é opcional, imagem webp ou jpeg pequena', () => {
    const salvar = {
      requestId: MARCA,
      baseRevision: 0,
      document: { version: 1, title: 'Praia', nodes: [], links: [] },
    }
    expect(PensaBoardSaveSchema.safeParse(salvar).success).toBe(true)
    expect(
      PensaBoardSaveSchema.safeParse({ ...salvar, cover: 'data:image/webp;base64,UklGRg==' })
        .success,
    ).toBe(true)
    for (const cover of [
      'data:image/png;base64,iVBORw0KGgo=',
      'data:image/svg+xml,<svg/>',
      `data:image/jpeg;base64,${'A'.repeat(20_000)}`,
    ])
      expect(PensaBoardSaveSchema.safeParse({ ...salvar, cover }).success).toBe(false)
  })
})
