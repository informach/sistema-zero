import { describe, expect, test } from 'bun:test'
import {
  BAND_TRACK_MAX_ITEMS,
  BandTrackCreateSchema,
  BandTrackPatchSchema,
  bandTrackAudienceIssue,
  bandTrackChallengeIssue,
  learnerTrackSections,
} from './index'

const ID = '8f14e45f-ceea-467a-9575-1b2c3d4e5f60'
const base = {
  name: 'Criação de Jogos · Construtor',
  objective: 'Fazer jogos com placar, vidas e repetição.',
  audience: 'kids',
  areaSlug: 'criacao-de-jogos',
  ageBand: 'construtor',
}

describe('contratos das trilhas por faixa', () => {
  test('o público combina com a faixa; desafio só com faixa anterior', () => {
    expect(bandTrackAudienceIssue('kids', 'realizador')).not.toBeNull()
    expect(bandTrackAudienceIssue('adult', 'construtor')).not.toBeNull()
    expect(bandTrackAudienceIssue('adult', 'realizador')).toBeNull()
    expect(bandTrackAudienceIssue('kids', null)).toBeNull()
    const desafio = [{ challenge: true }]
    expect(bandTrackChallengeIssue('faisca', desafio)).not.toBeNull()
    expect(bandTrackChallengeIssue(null, desafio)).not.toBeNull()
    expect(bandTrackChallengeIssue('explorador', desafio)).toBeNull()
    expect(bandTrackChallengeIssue('faisca', [{ challenge: false }])).toBeNull()
  })

  test('criar: padrões, itens sem repetir, teto e regras no próprio contrato', () => {
    expect(BandTrackCreateSchema.parse(base)).toMatchObject({
      nextTrackId: null,
      goals: [],
      items: [],
    })
    const item = { kind: 'course', id: ID, challenge: false }
    for (const torto of [
      { ...base, items: [item, item] },
      { ...base, items: Array.from({ length: BAND_TRACK_MAX_ITEMS + 1 }, () => item) },
      { ...base, ageBand: 'realizador' },
      { ...base, ageBand: 'faisca', items: [{ ...item, challenge: true }] },
      { ...base, goals: ['ab'] },
      { ...base, extra: true },
    ])
      expect(BandTrackCreateSchema.safeParse(torto).success).toBe(false)
    expect(BandTrackPatchSchema.safeParse({ name: 'Sem versão' }).success).toBe(false)
    expect(BandTrackPatchSchema.safeParse({ version: 1, status: 'published' }).success).toBe(true)
  })
})

describe('onde cada trilha aparece', () => {
  const tracks = [
    { id: 'livre', ageBand: null, nextTrackId: null },
    { id: 'faisca', ageBand: 'faisca', nextTrackId: 'explorador' },
    { id: 'explorador', ageBand: 'explorador', nextTrackId: 'construtor' },
    { id: 'explorador-2', ageBand: 'explorador', nextTrackId: 'construtor' },
    { id: 'construtor', ageBand: 'construtor', nextTrackId: null },
  ] as const

  test('oficial, livre, para relembrar e o desafio; as faixas à frente não aparecem', () => {
    expect(learnerTrackSections('explorador', tracks)).toEqual({
      official: ['explorador', 'explorador-2'],
      free: ['livre'],
      review: ['faisca'],
      challengeFrom: ['construtor'],
    })
    expect(learnerTrackSections('construtor', tracks)).toEqual({
      official: ['construtor'],
      free: ['livre'],
      review: ['explorador', 'explorador-2', 'faisca'],
      challengeFrom: [],
    })
  })

  test('sem faixa: só as livres', () => {
    expect(learnerTrackSections(null, tracks)).toEqual({
      official: [],
      free: ['livre'],
      review: [],
      challengeFrom: [],
    })
  })
})
