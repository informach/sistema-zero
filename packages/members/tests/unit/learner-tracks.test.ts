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
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import { pedagogicalClassification } from '../support/pedagogical-classification'

const ANA = '00000000-0000-4000-8000-000000000001'
const CONTA = '00000000-0000-4000-8000-0000000000aa'
const SESSAO = '00000000-0000-4000-8000-0000000000bb'
const EXPIRA = '2099-01-01T00:00:00.000Z'
const CRIANCA = {
  kind: 'learner_profile',
  actor: { userId: CONTA, profileId: ANA, sessionId: SESSAO },
  sessionExpiresAt: EXPIRA,
} as const
const ADULTO = {
  kind: 'adult_account',
  accountId: CONTA,
  sessionId: SESSAO,
  sessionExpiresAt: EXPIRA,
} as const
const KIDS = { app: 'kids', subjectKind: 'learner_profile', schoolStaff: false } as const
const FAMILIA = { app: 'familia', subjectKind: 'adult_account', schoolStaff: false } as const

const item = (id: string, extra: Partial<OpenableTrackItem> = {}): OpenableTrackItem => ({
  kind: 'course',
  id,
  distribution: null,
  slug: id,
  title: id,
  subtitle: null,
  coverImageUrl: null,
  ageBand: null,
  challenge: false,
  activity: null,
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

const TRILHAS_KIDS: PublishedBandTrack[] = [
  trilha('jornada', null, [item('farol'), item('cade')]),
  trilha('faisca', 'faisca', [item('moedas')]),
  trilha('explorador', 'explorador', [item('farol'), item('jardim')], 'construtor'),
  trilha('vazia', 'explorador', []),
]
const CONSTRUTOR = trilha('construtor', 'construtor', [
  item('nave', { challenge: true }),
  item('patrulha'),
  item('placar', {
    kind: 'activity',
    challenge: true,
    activity: { libraryId: 'biblioteca', revisionId: 'revisao' },
  }),
])

function montar(
  band: AgeBand | null,
  overrides: Partial<LearnerTrackReader> = {},
  rights: EntitlementAggregate[] = [],
) {
  const pedidos: { ids: readonly string[]; viewer: BandTrackAudience }[] = []
  const audiences: BandTrackAudience[] = []
  const reader: LearnerTrackReader = {
    async published(audience) {
      return audience === 'kids'
        ? TRILHAS_KIDS
        : [trilha('realizador', 'realizador', [item('vilao')])]
    },
    async byIds(ids, viewer) {
      pedidos.push({ ids, viewer })
      return ids.includes('construtor') ? [CONSTRUTOR] : []
    },
    async allAgesCourses() {
      return [item('cade'), item('todas')]
    },
    async completedCourses(_user, audience, ids) {
      audiences.push(audience)
      return new Set(ids.filter((id) => id === 'farol' || id === 'nave'))
    },
    async completedActivities(_profile, ids) {
      return new Set(ids.filter((id) => id === 'placar'))
    },
    async courseLessons(_user, _audience, ids) {
      return new Map(ids.map((id) => [id, { done: id === 'farol' ? 3 : 0, total: 3 }]))
    },
    ...overrides,
  }
  const view: LearnerAgeBandView = { band, source: 'age', classEndsOn: null, stale: false }
  const service = new LearnerTracksService({
    actors: {
      async resolve(actor) {
        return {
          actor,
          kind: actor.kind,
          financialOrigin: { accountId: CONTA, familyId: null, state: 'known' },
          identity:
            actor.kind === 'learner_profile'
              ? { kind: 'learner_profile', profileId: actor.actor.profileId }
              : { kind: 'adult_account', accountId: actor.accountId },
          validUntil: new Date(Date.now() + 2000).toISOString(),
          assertCurrent: () => Date.now(),
        } as never
      },
    },
    reader,
    journeyAccess: {
      entitlements: { listActiveByUser: async () => rights },
      inventory: { profileEvidence: async () => [] },
    },
    bands: {
      async profileView(profileId, signal) {
        expect(profileId).toBe(ANA)
        expect(signal?.aborted).not.toBe(true)
        return view
      },
    },
  })
  return { service, pedidos, audiences }
}

describe('o que quem aprende vê (T6b)', () => {
  test('curso e atividade mostram só a classificação revisada da faixa atual, sem mudar progresso', async () => {
    const entries = [
      pedagogicalClassification(),
      pedagogicalClassification({ topic: 'Caminhos', status: 'reviewed' }),
      pedagogicalClassification({ ageBand: 'construtor', status: 'reviewed' }),
    ]
    const { service } = montar('explorador', {
      published: async () => [
        trilha('mista', 'explorador', [
          item('farol', { pedagogicalClassifications: entries }),
          item('placar', {
            kind: 'activity',
            pedagogicalClassifications: entries,
            activity: { libraryId: 'biblioteca', revisionId: 'revisao' },
          }),
        ]),
      ],
    })
    const view = await service.forLearner(CRIANCA, KIDS)
    expect(
      view.official[0]?.items.map((entry) =>
        entry.pedagogicalClassifications?.map((classification) => classification.topic),
      ),
    ).toEqual([['Caminhos'], ['Caminhos']])
    expect(view.official[0]?.done).toBe(2)
    expect(view.challenges).toBeNull()
    expect(JSON.stringify(view)).not.toContain('rationale')
    expect(JSON.stringify(view)).not.toContain('"status":"proposed"')
    const unknown = montar(null, {
      allAgesCourses: async () => [item('livre', { pedagogicalClassifications: entries })],
    })
    expect(
      (await unknown.service.forLearner(CRIANCA, KIDS)).allAges[0]?.pedagogicalClassifications,
    ).toBeUndefined()
  })

  test('a criança do Explorador: oficial, desafio, livre, todas as idades e para relembrar', async () => {
    const { service, pedidos } = montar('explorador')
    const view = await service.forLearner(CRIANCA, KIDS)
    expect(view.official.map((track) => [track.id, track.done, track.total])).toEqual([
      ['explorador', 1, 2],
    ])
    // O progresso das aulas de cada curso (a atividade não tem aulas).
    expect(view.official[0]?.items.map((item) => [item.id, item.lessons])).toEqual([
      ['farol', { done: 3, total: 3 }],
      ['jardim', { done: 0, total: 3 }],
    ])
    expect(view.challenges).toEqual({
      band: 'construtor',
      items: [
        expect.objectContaining({ id: 'nave', done: true, trackId: 'construtor' }),
        expect.objectContaining({
          id: 'placar',
          kind: 'activity',
          done: true,
          lessons: null,
          activity: { libraryId: 'biblioteca', revisionId: 'revisao' },
        }),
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
    const view = await service.forLearner(CRIANCA, KIDS)
    expect([view.official, view.review, view.challenges]).toEqual([[], [], null])
    expect(view.free.map((track) => track.id)).toEqual(['jornada'])
    expect(await service.track(CRIANCA, KIDS, 'faisca').catch((error) => error)).toBeInstanceOf(
      BandTrackError,
    )
  })

  test('uma trilha leva o recorte até o leitor e dispensa a vitrine e os desafios alheios', async () => {
    let reads = 0
    const { service, pedidos } = montar('explorador', {
      async published(audience, selection) {
        reads++
        expect(audience).toBe('kids')
        expect(selection).toEqual({ band: 'explorador', trackId: 'explorador' })
        return TRILHAS_KIDS.filter((track) => track.id === selection?.trackId)
      },
      async allAgesCourses() {
        throw new Error('vitrine fora da trilha')
      },
    })
    expect((await service.track(CRIANCA, KIDS, 'EXPLORADOR')).items).toHaveLength(2)
    expect(reads).toBe(1)
    expect(pedidos).toEqual([])
  })

  test('abrir o baú da unidade implícita confere apenas a trilha pedida e nunca a vitrine', async () => {
    const { service, pedidos } = montar('explorador', {
      async published(audience, selection) {
        expect(audience).toBe('kids')
        expect(selection).toEqual({ band: 'explorador', trackId: 'explorador' })
        return [trilha('explorador', 'explorador', [item('farol')])]
      },
      async allAgesCourses() {
        throw new Error('vitrine fora da trilha')
      },
      async openedTrackChests(_user, _audience, ids) {
        expect(ids).toEqual(['explorador'])
        return new Set()
      },
    })
    const result = await service.unitChest(CRIANCA, KIDS, 'EXPLORADOR', 'EXPLORADOR')
    expect(result.unit.chest.state).toBe('pronto')
    expect(pedidos).toEqual([])
    await expect(service.unitChest(CRIANCA, KIDS, 'explorador', 'outra')).rejects.toBeInstanceOf(
      BandTrackError,
    )
  })

  test('a trilha de onde vem o desafio abre só com os itens de desafio', async () => {
    const { service } = montar('explorador')
    const track = await service.track(CRIANCA, KIDS, 'construtor')
    expect(track.items.map((course) => course.id)).toEqual(['nave', 'placar'])
    expect([track.done, track.total, track.objective]).toEqual([2, 2, 'Objetivo de construtor'])
  })

  test('o adulto é Realizador e vê as trilhas dos adultos', async () => {
    const { service } = montar('explorador')
    const view = await service.forLearner(ADULTO, FAMILIA)
    expect(view.band.band).toBe('realizador')
    expect(view.official.map((track) => track.id)).toEqual(['realizador'])
    expect(view.challenges).toBeNull()
  })

  test('revisão: o progresso é do público da pessoa; a sessão filtra o curso que ela não abre', async () => {
    const { service, audiences } = montar('explorador')
    await service.forLearner(CRIANCA, KIDS)
    expect(new Set(audiences)).toEqual(new Set(['kids']))
    // O curso da Família (para pais) na trilha livre não aparece na sessão do Kids.
    TRILHAS_KIDS[0] = trilha('jornada', null, [
      item('farol'),
      item('cade'),
      item('pais', {
        distribution: {
          origin: 'app_specific',
          destination: 'familia',
          audience: 'kids',
          learner: 'parents',
        },
      }),
    ])
    const view = await service.forLearner(CRIANCA, KIDS)
    expect(view.free[0]?.items.map((course) => course.id)).toEqual(['farol', 'cade'])
  })
})

test('a etapa biblioteca inteira (Marco B): as atividades em ordem com o feito; feita com todas', async () => {
  const biblioteca = item('regras', {
    kind: 'library',
    slug: null,
    ageBand: 'faisca',
    library: {
      libraryId: 'regras',
      activities: [
        { id: 'placar', title: 'Placar', revisionId: 'r1' },
        { id: 'vidas', title: 'Vidas', revisionId: 'r2' },
      ],
    },
  })
  const { service } = montar('faisca', {
    async published() {
      return [trilha('faisca', 'faisca', [item('moedas'), biblioteca])]
    },
  })
  const view = await service.forLearner(CRIANCA, KIDS)
  const etapa = view.official[0]?.items[1]
  expect(etapa).toMatchObject({
    kind: 'library',
    done: false,
    lessons: null,
    activity: null,
    library: {
      libraryId: 'regras',
      activities: [
        { id: 'placar', title: 'Placar', revisionId: 'r1', done: true },
        { id: 'vidas', title: 'Vidas', revisionId: 'r2', done: false },
      ],
      done: 1,
      total: 2,
    },
  })
  expect([view.official[0]?.done, view.official[0]?.total]).toEqual([0, 2])
  // O curso não traz o campo `library`.
  expect('library' in (view.official[0]?.items[0] ?? {})).toBe(false)
  const { service: tudo } = montar('faisca', {
    async published() {
      return [trilha('faisca', 'faisca', [biblioteca])]
    },
    async completedActivities() {
      return new Set(['placar', 'vidas'])
    },
  })
  const feita = await tudo.forLearner(CRIANCA, KIDS)
  expect([feita.official[0]?.items[0]?.done, feita.official[0]?.done]).toEqual([true, 1])
})

test('as missões do computador contam na etapa como as outras paradas do mapa', async () => {
  const mapa = item('mapa', {
    kind: 'library',
    ageBand: 'construtor',
    library: {
      libraryId: 'mapa',
      activities: [
        { id: 'placar', title: 'Placar', revisionId: 'r1' },
        { id: 'extra', title: 'Laboratório · Medidas', revisionId: 'r2' },
      ],
    },
  })
  const etapa = async (...feitas: string[]) => {
    const { service } = montar('construtor', {
      async published() {
        return [trilha('construtor', 'construtor', [mapa])]
      },
      async completedActivities() {
        return new Set(feitas)
      },
    })
    const { done, library } = (await service.forLearner(CRIANCA, KIDS)).official[0]?.items[0] ?? {}
    return [done, library?.done, library?.total]
  }
  expect(await etapa('placar')).toEqual([false, 1, 2])
  expect(await etapa('placar', 'extra')).toEqual([true, 2, 2])
})

test('as unidades da trilha (Marco B, B5): itens agrupados, andamento e o baú de cada unidade', async () => {
  const U1 = '00000000-0000-4000-8000-0000000000c1'
  const U2 = '00000000-0000-4000-8000-0000000000c2'
  const { service } = montar('faisca', {
    async published() {
      return [
        {
          ...trilha('faisca', 'faisca', [
            item('moedas', { unitId: U2 }),
            item('farol', { unitId: U1 }),
            item('placar', { kind: 'activity', unitId: U2 }),
          ]),
          units: [
            { id: U1, title: 'Primeiros passos', position: 0, chest: null },
            { id: U2, title: 'Placar e vidas', position: 1, chest: { xp: 20, coins: 10 } },
          ],
        },
      ]
    },
    async courseUnitChests() {
      return new Map([['farol', { units: 2, opened: 2 }]])
    },
    async openedTrackChests() {
      return new Set([U1])
    },
  })
  const view = await service.forLearner(CRIANCA, KIDS)
  const track = view.official[0]
  expect(track?.items.map((entry) => entry.id)).toEqual(['farol', 'moedas', 'placar'])
  expect(track?.units).toEqual([
    {
      id: U1,
      title: 'Primeiros passos',
      start: 0,
      count: 1,
      done: 1,
      chest: { state: 'aberto', xp: 50, coins: 30 },
    },
    {
      id: U2,
      title: 'Placar e vidas',
      start: 1,
      count: 2,
      done: 1,
      chest: { state: 'fechado', xp: 20, coins: 10 },
    },
  ])
  const plano = await service.unitChest(CRIANCA, KIDS, 'faisca', U2)
  expect(plano.plan).toEqual({
    courseSlugs: ['moedas'],
    pendingModules: 0,
    allModules: 0,
    extra: { xp: 20, coins: 10 },
  })
  // O adulto não tem unidades na leitura (sem baú).
  const adulto = await service.forLearner(ADULTO, FAMILIA)
  expect(adulto.official[0]?.units).toBeUndefined()
})

test('o resumo e a animação da unidade (Marco B, B6) chegam à criança; a implícita não tem', async () => {
  const U1 = '00000000-0000-4000-8000-0000000000d1'
  const sha = 'b'.repeat(64)
  const animation = {
    format: 'edi-animation' as const,
    version: 1 as const,
    url: 'https://media.example.com/admin/module-animation/u/animation.edi-animation.json',
    title: 'Nave',
    sha256: sha,
    bytes: 900,
    poster: {
      url: 'https://media.example.com/admin/module-animation/u/poster.png',
      width: 300,
      height: 200,
      sha256: sha,
    },
  }
  const { service } = montar('faisca', {
    async published() {
      return [
        {
          ...trilha('faisca', 'faisca', [item('farol', { unitId: U1 })]),
          units: [
            {
              id: U1,
              title: 'Primeiros passos',
              position: 0,
              chest: null,
              summary: 'Mover o herói.',
              animation,
            },
          ],
        },
        trilha('livre', 'faisca', [item('cade')]),
      ]
    },
    async courseUnitChests() {
      return new Map()
    },
    async openedTrackChests() {
      return new Set()
    },
  })
  const view = await service.forLearner(CRIANCA, KIDS)
  expect(view.official[0]?.units?.[0]).toMatchObject({ summary: 'Mover o herói.', animation })
  const implicita = view.official[1]?.units?.[0]
  expect([
    implicita?.title,
    'summary' in (implicita ?? {}),
    'animation' in (implicita ?? {}),
  ]).toEqual(['Unidade 1', false, false])
})

test('quem apresenta o curso (Mesa da família, lote 4): só o adulto vê, só quando o curso tem', async () => {
  const comApresentadora = (audience: BandTrackAudience) =>
    audience === 'kids'
      ? [trilha('jornada', null, [item('farol', { presenterName: 'Helena' })])]
      : [
          trilha('realizador', 'realizador', [
            item('vilao', { presenterName: 'Helena' }),
            item('sem', { presenterName: null }),
          ]),
        ]
  const { service } = montar('explorador', {
    published: async (audience) => comApresentadora(audience),
  })
  const adulto = await service.forLearner(ADULTO, FAMILIA)
  const [vilao, sem] = adulto.official[0]?.items ?? []
  expect(vilao?.presenterName).toBe('Helena')
  expect(sem !== undefined && 'presenterName' in sem).toBe(false)
  const crianca = await service.forLearner(CRIANCA, KIDS)
  const farol = crianca.free[0]?.items[0]
  expect(farol?.id).toBe('farol')
  expect(farol !== undefined && 'presenterName' in farol).toBe(false)
})

describe('Jornada arquivada', () => {
  const ago = new Date(Date.now() - 5000)
  const grant = (slug: string, ms = 60000) =>
    EntitlementAggregate.virtualCourse(CONTA, slug, ago, new Date(Date.now() + ms), 'family-course')
  const lookup: Partial<LearnerTrackReader> = {
    published: async () => [trilha('outra', null, [item('independente')])],
    allAgesCourses: async () => [],
    archivedJourney: async (audience, id) =>
      id && id !== 'arquivo'
        ? []
        : [
            trilha(
              'arquivo',
              null,
              audience === 'kids' ? [item('farol'), item('nave')] : [item('farol-adulto')],
            ),
          ],
  }
  test('sem matrícula, vencida, revogada ou com chave geral não há trilha nem leitura por id', async () => {
    const revoked = EntitlementAggregate.restore({
      ...grant('farol').toSnapshot(),
      status: 'revoked',
      revokedAt: ago,
    })
    for (const rights of [
      [],
      [grant('farol', -1)],
      [revoked],
      [EntitlementAggregate.virtualAllCourses(CONTA, ago, 'kids')],
      [grant('farol-adulto')],
    ]) {
      const { service } = montar('explorador', lookup, rights)
      expect((await service.forLearner(CRIANCA, KIDS)).free.map((t) => t.id)).toEqual(['outra'])
      await expect(service.track(CRIANCA, KIDS, 'arquivo')).rejects.toMatchObject({
        code: 'BAND_TRACK_NOT_FOUND',
      })
    }
  })
  test('filtra antes de calcular progresso, unidades e total e preserva a ordem de duas matrículas', async () => {
    for (const rights of [[grant('nave')], [grant('nave'), grant('farol')]]) {
      const { service } = montar('faisca', lookup, rights)
      const result = await service.track(CRIANCA, KIDS, 'arquivo')
      expect(result.items.map((i) => i.slug)).toEqual(
        rights.length === 1 ? ['nave'] : ['farol', 'nave'],
      )
      expect(result.total).toBe(rights.length)
      expect(result.done).toBe(rights.length)
      if (rights.length === 1) expect(JSON.stringify(result)).not.toContain('farol')
    }
  })
  test('a cópia adulta só aparece com matrícula própria no Família', async () => {
    const { service } = montar(null, lookup, [grant('farol-adulto')])
    expect((await service.track(ADULTO, FAMILIA, 'arquivo')).items.map((i) => i.slug)).toEqual([
      'farol-adulto',
    ])
    expect(
      (await service.forLearner(ADULTO, { ...FAMILIA, app: 'escola', schoolStaff: true })).free.map(
        (t) => t.id,
      ),
    ).toEqual(['outra'])
    const kidsOnly = montar(null, lookup, [grant('farol')])
    await expect(kidsOnly.service.track(ADULTO, FAMILIA, 'arquivo')).rejects.toMatchObject({
      code: 'BAND_TRACK_NOT_FOUND',
    })
  })
})
