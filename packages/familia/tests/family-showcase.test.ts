import { describe, expect, test } from 'bun:test'
import type { FamilyShowcaseItem } from '@sistemazero/core/family-membership'
import {
  FAMILY_SHOWCASE_GRADIENTS,
  familyShowcaseCaption,
  familyShowcaseGradient,
  familyShowcaseHref,
  familyShowcaseLockNote,
  publishedDayText,
  readFamilyShowcase,
} from '../src/lib/family-showcase'

const item = (over: Partial<FamilyShowcaseItem> = {}): FamilyShowcaseItem => ({
  threadId: '11111111-1111-4111-8111-111111111111',
  playId: '22222222-2222-4222-8222-222222222222',
  title: 'Fuga da Lava',
  coverImageUrl: null,
  createdAt: '2026-12-03T15:00:00.000Z',
  authorKind: 'child',
  authorId: '33333333-3333-4333-8333-333333333333',
  displayName: 'Theo',
  isViewer: false,
  ...over,
})

const now = new Date('2026-12-04T12:00:00.000Z')

describe('readFamilyShowcase', () => {
  test('200 no contrato vira a lista; 403 é recusa; o resto, indisponível', () => {
    const body = { items: [item()], hasMore: false, nextCursor: null }
    expect(readFamilyShowcase({ status: 200, body })).toEqual({ kind: 'ready', view: body })
    expect(readFamilyShowcase({ status: 403, body: {} })).toEqual({ kind: 'refused' })
    expect(readFamilyShowcase({ status: 503, body: {} })).toEqual({ kind: 'unavailable' })
    expect(readFamilyShowcase(null)).toEqual({ kind: 'unavailable' })
    // Fora do contrato (campo a mais, id que não é uuid) não chega à tela.
    expect(
      readFamilyShowcase({ status: 200, body: { items: [{ ...item(), email: 'x@y.z' }] } }),
    ).toEqual({ kind: 'unavailable' })
    expect(
      readFamilyShowcase({ status: 200, body: { items: [item({ playId: 'nao-uuid' })] } }),
    ).toEqual({ kind: 'unavailable' })
  })
})

describe('legenda e data', () => {
  test('o dia civil de São Paulo, com o ano só fora do ano corrente', () => {
    // 02h UTC de 4/12 ainda é 3/12 em São Paulo.
    expect(publishedDayText('2026-12-04T02:00:00.000Z', now)).toBe('3 de dez.')
    expect(publishedDayText('2025-11-20T15:00:00.000Z', now)).toBe('20 de nov. de 2025')
  })

  test('"seu projeto" para o próprio adulto; "publicado em" para os outros', () => {
    expect(familyShowcaseCaption(item({ isViewer: true, displayName: 'Mariana' }), now)).toBe(
      'Mariana · seu projeto',
    )
    expect(familyShowcaseCaption(item(), now)).toBe('Theo · publicado em 3 de dez.')
  })
})

describe('destino do jogo', () => {
  test('adulto abre no Família; criança abre no Kids; sem Kids, sem link', () => {
    const playId = '22222222-2222-4222-8222-222222222222'
    expect(familyShowcaseHref(item({ authorKind: 'adult' }), null)).toBe(`/jogar/${playId}`)
    expect(familyShowcaseHref(item(), 'https://kids.example.com/')).toBe(
      `https://kids.example.com/jogar/${playId}`,
    )
    expect(familyShowcaseHref(item(), null)).toBeNull()
  })
})

describe('recado do cadeado', () => {
  test('nomeia as crianças (sem repetir e sem o rótulo neutro)', () => {
    const items = [
      item(),
      item({ threadId: '44444444-4444-4444-8444-444444444444' }),
      item({ displayName: 'Lia', authorId: '55555555-5555-4555-8555-555555555555' }),
      item({ displayName: 'Criador(a)' }),
      item({ authorKind: 'adult', displayName: 'Mariana' }),
    ]
    expect(familyShowcaseLockNote(items)).toBe(
      'Só os adultos da sua família veem esta aba. Os projetos de Theo e Lia não aparecem para outras famílias.',
    )
  })

  test('sem nome de criança, fala das crianças da família', () => {
    expect(familyShowcaseLockNote([])).toBe(
      'Só os adultos da sua família veem esta aba. Os projetos das crianças da família não aparecem para outras famílias.',
    )
  })
})

test('a capa sem imagem é estável por jogo', () => {
  const a = familyShowcaseGradient('22222222-2222-4222-8222-222222222222')
  expect(FAMILY_SHOWCASE_GRADIENTS).toContain(a as (typeof FAMILY_SHOWCASE_GRADIENTS)[number])
  expect(familyShowcaseGradient('22222222-2222-4222-8222-222222222222')).toBe(a)
})
