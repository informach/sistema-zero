import { describe, expect, test } from 'bun:test'
import type { AgeBand, LearnerAgeBandView } from '@sistemazero/core/age-bands'
import type { BandTrackAudience } from '@sistemazero/core/band-tracks'
import { LearnerTracksService } from '../../src/application/band-tracks/learner-tracks.service'
import {
  BandTrackError,
  type LearnerTrackReader,
  type OpenableTrackItem,
  type PublishedBandTrack,
} from '../../src/domain/band-tracks/band-tracks'

const ANA = '00000000-0000-4000-8000-000000000001'
const CONTA = '00000000-0000-4000-8000-0000000000aa'

const item = (id: string, extra: Partial<OpenableTrackItem> = {}): OpenableTrackItem => ({
  kind: 'course',
  id,
  slug: id,
  title: id,
  coverImageUrl: null,
  ageBand: null,
  challenge: false,
  ...extra,
})
const trilha = (
  id: string,
  ageBand: AgeBand | null,
  items: OpenableTrackItem[],
  nextTrackId: string | null = null,
): PublishedBandTrack => ({
  id,
  name: id,
  objective: `Objetivo de ${id}`,
  areaSlug: 'criacao-de-jogos',
  ageBand,
  nextTrackId,
  goals: [],
  items,
})

const KIDS: PublishedBandTrack[] = [
  trilha('jornada', null, [item('farol'), item('cade')]),
  trilha('faisca', 'faisca', [item('moedas')]),
  trilha('explorador', 'explorador', [item('farol'), item('jardim')], 'construtor'),
  trilha('vazia', 'explorador', []),
]
const CONSTRUTOR = trilha('construtor', 'construtor', [
  item('nave', { challenge: true }),
  item('patrulha'),
  item('placar', { kind: 'activity', challenge: true }),
])

function montar(band: AgeBand | null) {
  const pedidos: { ids: readonly string[]; viewer: BandTrackAudience }[] = []
  const reader: LearnerTrackReader = {
    async published(audience) {
      return audience === 'kids' ? KIDS : [trilha('realizador', 'realizador', [item('vilao')])]
    },
    async byIds(ids, viewer) {
      pedidos.push({ ids, viewer })
      return ids.includes('construtor') ? [CONSTRUTOR] : []
    },
    async allAgesCourses() {
      return [item('cade'), item('todas')]
    },
    async completedCourses(_user, ids) {
      return new Set(ids.filter((id) => id === 'farol' || id === 'nave'))
    },
    async completedActivities(_profile, ids) {
      return new Set(ids.filter((id) => id === 'placar'))
    },
  }
  const view: LearnerAgeBandView = { band, source: 'age', classEndsOn: null, stale: false }
  const service = new LearnerTracksService({
    reader,
    bands: { ofProfiles: async (ids) => new Map(ids.map((id) => [id, view])) },
  })
  return { service, pedidos }
}

describe('o que quem aprende vê (T6b)', () => {
  test('a criança do Explorador: oficial, desafio, livre, todas as idades e para relembrar', async () => {
    const { service, pedidos } = montar('explorador')
    const view = await service.forLearner({ kind: 'learner_profile', profileId: ANA })
    expect(view.official.map((track) => [track.id, track.done, track.total])).toEqual([
      ['explorador', 1, 2],
    ])
    expect(view.challenges).toEqual({
      band: 'construtor',
      items: [
        expect.objectContaining({ id: 'nave', done: true, trackId: 'construtor' }),
        expect.objectContaining({ id: 'placar', kind: 'activity', done: true }),
      ],
    })
    expect(view.free.map((track) => track.id)).toEqual(['jornada'])
    // O "Cadê" já está na trilha livre: não se repete em "todas as idades".
    expect(view.allAges.map((course) => course.id)).toEqual(['todas'])
    expect(view.review.map((track) => track.id)).toEqual(['faisca'])
    expect(pedidos).toEqual([{ ids: ['construtor'], viewer: 'kids' }])
    // Um curso, um progresso: o Farol está concluído na oficial e na livre.
    expect(view.free[0]?.items.find((course) => course.id === 'farol')?.done).toBe(true)
  })

  test('sem faixa: só as livres e todas as idades; a trilha de outra faixa não abre', async () => {
    const { service } = montar(null)
    const view = await service.forLearner({ kind: 'learner_profile', profileId: ANA })
    expect([view.official, view.review, view.challenges]).toEqual([[], [], null])
    expect(view.free.map((track) => track.id)).toEqual(['jornada'])
    expect(
      await service
        .track({ kind: 'learner_profile', profileId: ANA }, 'faisca')
        .catch((error) => error),
    ).toBeInstanceOf(BandTrackError)
  })

  test('a trilha de onde vem o desafio abre só com os itens de desafio', async () => {
    const { service } = montar('explorador')
    const track = await service.track({ kind: 'learner_profile', profileId: ANA }, 'construtor')
    expect(track.items.map((course) => course.id)).toEqual(['nave', 'placar'])
    expect([track.done, track.total, track.objective]).toEqual([2, 2, 'Objetivo de construtor'])
  })

  test('o adulto é Realizador e vê as trilhas dos adultos', async () => {
    const { service } = montar('explorador')
    const view = await service.forLearner({ kind: 'adult_account', accountId: CONTA })
    expect(view.band.band).toBe('realizador')
    expect(view.official.map((track) => track.id)).toEqual(['realizador'])
    expect(view.challenges).toBeNull()
  })
})
