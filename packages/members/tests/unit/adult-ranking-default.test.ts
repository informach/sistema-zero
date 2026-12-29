/**
 * Ranking e liga desligados por padrão para o adulto (16/12/2026): quem nunca escolheu não aparece
 * para os outros; quem escolheu fica como escolheu; a criança não muda.
 */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import { CurrentRankingService } from '../../src/application/gamification/current-ranking.service'
import { GetPublicProfileService } from '../../src/application/profiles/get-public-profile.service'
import { CurrentCohortWindow } from '../../src/domain/gamification/current-cohort'
import type { CurrentRankingRow } from '../../src/domain/gamification/current-ranking'
import { localDateSaoPaulo } from '../../src/domain/gamification/gamification'
import type { ProfileIdentity } from '../../src/domain/ports/auth-gateway.port'
import {
  adultLeagueVisibility,
  effectiveSelfOnly,
  type RankingSelfOnlyReader,
  readSelfOnly,
} from '../../src/domain/ports/ranking-self-only.port'
import { currentLearningActorFixture } from '../support/learning-creation-context-fixture'

const NEVER = randomUUID(),
  SHOWN = randomUUID(),
  HIDDEN = randomUUID()
/** O que está guardado em `platform.leagueSelfOnly`: NEVER nunca escolheu. */
const stored = new Map([
  [SHOWN, false],
  [HIDDEN, true],
])

describe('a regra', () => {
  test('adulto: nunca escolheu não aparece; escolheu aparecer aparece; escolheu sair não aparece', () => {
    expect(adultLeagueVisibility(undefined)).toEqual({ selfOnly: true, chosen: false })
    expect(adultLeagueVisibility(false)).toEqual({ selfOnly: false, chosen: true })
    expect(adultLeagueVisibility(true)).toEqual({ selfOnly: true, chosen: true })
    expect([...effectiveSelfOnly([NEVER, SHOWN, HIDDEN], stored, 'adult_account')].sort()).toEqual(
      [NEVER, HIDDEN].sort(),
    )
  })

  test('criança inalterada: só o "Só para mim" guardado esconde', () => {
    expect([...effectiveSelfOnly([NEVER, SHOWN, HIDDEN], stored, 'learner_profile')]).toEqual([
      HIDDEN,
    ])
    expect([...effectiveSelfOnly([NEVER, SHOWN, HIDDEN], stored)]).toEqual([HIDDEN])
  })

  test('leitura que falha ou sem leitor: o adulto fica de fora, a criança como antes', async () => {
    const broken: RankingSelfOnlyReader = {
      selfOnly: async () => {
        throw new Error('banco fora')
      },
    }
    expect([...(await readSelfOnly(broken, [SHOWN], 'adult_account'))]).toEqual([SHOWN])
    expect([...(await readSelfOnly(undefined, [SHOWN], 'adult_account'))]).toEqual([SHOWN])
    expect([...(await readSelfOnly(broken, [HIDDEN], 'learner_profile'))]).toEqual([])
    expect([...(await readSelfOnly(undefined, [HIDDEN]))]).toEqual([])
  })
})

/** O leitor real sobre o mapa guardado (sem banco). */
const reader = (calls: string[][] = []): RankingSelfOnlyReader => ({
  selfOnly: async (ids, kind) => {
    calls.push([...ids])
    return effectiveSelfOnly(ids, stored, kind)
  },
})

function row(userId: string, position: number, xp: number): CurrentRankingRow {
  return {
    userId,
    position,
    xp,
    photoUrl: `https://cdn.example.invalid/${userId}.png`,
    publicProfileEligible: true,
    publicProfileEnabled: true,
    division: 'ouro',
  }
}

function adultService(me: string, rows: CurrentRankingRow[], selfOnly?: RankingSelfOnlyReader) {
  const clock = () => new Date()
  const service = new CurrentRankingService({
    clock,
    actors: {
      resolve: async (actor: LearningDeliveryActor) =>
        currentLearningActorFixture({
          kind: 'adult_account',
          accountId: me,
          role: 'customer',
          clock,
          authCreatedAtUTC6: '2026-01-01T00:00:00.000001Z',
          deliveryActor: actor,
        }),
    },
    prepare: {
      prepare: async (viewer: Parameters<typeof CurrentCohortWindow.begin>[0], scope: unknown) => {
        const window = CurrentCohortWindow.begin(viewer, clock, randomUUID())
        return {
          window,
          capture: { candidates: [], scope },
          assertCurrent: () => window.assertCurrent(),
        }
      },
    },
    ages: { read: async () => null },
    store: {
      monthly: async () => ({
        items: rows,
        me: rows.find((r) => r.userId === me) ?? null,
        total: rows.length,
        hasMore: false,
      }),
      ownLeagueState: async () => null,
      enroll: async () => ({ tier: 'ouro' }),
      league: async () => ({
        rows,
        myPosition: rows.find((r) => r.userId === me)?.position ?? 0,
      }),
    },
    cursors: { encode: () => 'c', decode: () => null },
    identities: async (ids: string[]) =>
      new Map<string, ProfileIdentity>(
        ids.map((id) => [id, { firstName: `Pessoa ${id.slice(0, 4)}`, public: true }]),
      ),
    ...(selfOnly ? { selfOnly } : {}),
  } as unknown as ConstructorParameters<typeof CurrentRankingService>[0])
  const actor = currentLearningActorFixture({
    kind: 'adult_account',
    accountId: me,
    role: 'customer',
    clock,
    authCreatedAtUTC6: '2026-01-01T00:00:00.000001Z',
  }).actor
  return { service, actor }
}

describe('ranking do mês e liga da semana do adulto (o caminho vivo)', () => {
  const me = randomUUID()
  const rows = [row(SHOWN, 1, 90), row(NEVER, 2, 80), row(HIDDEN, 3, 70), row(me, 4, 60)]
  const byPosition = <T extends { position: number }>(items: readonly T[], position: number) =>
    items.find((item) => item.position === position)!

  test('ranking: só quem escolheu aparecer mostra nome, foto e link; a pessoa se vê', async () => {
    const calls: string[][] = []
    const { service, actor } = adultService(me, rows, reader(calls))
    const view = await service.monthly(actor, { audience: 'adult', limit: 20 })
    expect(byPosition(view.items, 1)).toMatchObject({
      firstName: `Pessoa ${SHOWN.slice(0, 4)}`,
      profileId: SHOWN,
    })
    for (const position of [2, 3]) {
      const entry = byPosition(view.items, position)
      expect(entry).toMatchObject({ firstName: null, photoUrl: null, isMe: false })
      expect(entry.profileId).toBeUndefined()
    }
    expect(view.me).toMatchObject({ isMe: true, position: 4, xp: 60 })
    expect(view.me?.photoUrl).toContain(me)
    // A própria pessoa nunca é perguntada: ela sempre se vê.
    expect(calls.flat()).not.toContain(me)
  })

  test('liga: a mesma régua; a posição e o XP de quem não aparece continuam', async () => {
    const { service, actor } = adultService(me, rows, reader())
    const league = await service.league(actor, 'adult')
    expect(byPosition(league.entries, 1)).toMatchObject({ profileId: SHOWN })
    expect(byPosition(league.entries, 2)).toMatchObject({
      weeklyXp: 80,
      firstName: null,
      photoUrl: null,
      division: null,
    })
    expect(byPosition(league.entries, 3)).toMatchObject({ firstName: null })
    expect(byPosition(league.entries, 4)).toMatchObject({ isMe: true, weeklyXp: 60 })
    expect(league.myPosition).toBe(4)
  })

  test('sem leitor ou com a leitura falhando, ninguém aparece para os outros', async () => {
    const { service, actor } = adultService(me, rows)
    const view = await service.monthly(actor, { audience: 'adult', limit: 20 })
    expect(view.items.filter((e) => !e.isMe).every((e) => e.firstName === null)).toBe(true)
    expect(view.me?.photoUrl).toContain(me)
  })
})

describe('criança inalterada no caminho vivo', () => {
  test('o ranking do mês da criança não pergunta a preferência nem esconde ninguém por ela', async () => {
    const clock = () => new Date(),
      me = randomUUID(),
      account = randomUUID(),
      family = randomUUID()
    const viewerOf = (deliveryActor?: LearningDeliveryActor) =>
      currentLearningActorFixture({
        kind: 'learner_profile',
        profileId: me,
        creatorAccountSnapshotId: account,
        authorizerAccountId: account,
        familyId: family,
        financialOriginAccountId: account,
        clock,
        authCreatedAtUTC6: '2020-01-01T00:00:00.000001Z',
        ...(deliveryActor ? { deliveryActor } : {}),
      })
    const calls: string[][] = []
    const rows = [row(NEVER, 1, 90), row(HIDDEN, 2, 80), row(me, 3, 10)]
    const service = new CurrentRankingService({
      clock,
      actors: { resolve: async (actor: LearningDeliveryActor) => viewerOf(actor) },
      prepare: {
        prepare: async (
          viewer: Parameters<typeof CurrentCohortWindow.begin>[0],
          scope: unknown,
        ) => {
          const window = CurrentCohortWindow.begin(viewer, clock, randomUUID())
          return {
            window,
            capture: { candidates: [], scope },
            assertCurrent: () => window.assertCurrent(),
          }
        },
      },
      ages: {
        read: async (ids: string[]) => ({
          today: localDateSaoPaulo(clock()),
          bands: ids.map((profileId) => ({ profileId, band: 'inventor' })),
        }),
      },
      store: {
        monthly: async () => ({ items: rows, me: rows[2], total: 3, hasMore: false }),
      },
      cursors: { encode: () => 'c', decode: () => null },
      identities: async (ids: string[]) =>
        new Map<string, ProfileIdentity>(
          ids.map((id) => [id, { firstName: 'Colega', public: true }]),
        ),
      selfOnly: reader(calls),
    } as unknown as ConstructorParameters<typeof CurrentRankingService>[0])
    const view = await service.monthly(viewerOf().actor, { audience: 'kids', limit: 20 })
    expect(view.items.map((item) => item.firstName)).toEqual(['Colega', 'Colega', 'Colega'])
    expect(calls).toEqual([])
  })
})

describe('posição no perfil público do adulto', () => {
  function profileService(selfOnly?: RankingSelfOnlyReader) {
    const ranking = { position: 3, totalStudents: 10 }
    const empty = async () => []
    return new GetPublicProfileService(
      {
        getProfile: async (id: string) => ({ accountId: id, xp: 50 }),
        listBadges: empty,
        getRanking: async () => ranking,
      } as never,
      { getConfig: async () => null, getPhotoUrl: async () => null } as never,
      { getState: async () => null, listInventory: empty } as never,
      { listShowcaseByAuthor: empty } as never,
      () => new Date(),
      { owners: empty } as never,
      { get: async () => ({ publicEnabled: true }) } as never,
      undefined,
      null,
      undefined,
      selfOnly,
    )
  }

  test('nunca escolheu ou saiu: os outros não veem a posição; a própria pessoa vê', async () => {
    const service = profileService(reader())
    const viewer = randomUUID()
    expect((await service.execute(NEVER, 'adult', viewer)).ranking).toBeNull()
    expect((await service.execute(HIDDEN, 'adult', viewer)).ranking).toBeNull()
    expect((await service.execute(SHOWN, 'adult', viewer)).ranking).toEqual({
      position: 3,
      totalStudents: 10,
    })
    expect((await service.execute(NEVER, 'adult', NEVER)).ranking).toEqual({
      position: 3,
      totalStudents: 10,
    })
    expect((await profileService().execute(SHOWN, 'adult', viewer)).ranking).toBeNull()
  })
})
