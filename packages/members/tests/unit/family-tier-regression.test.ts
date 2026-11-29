import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { isFullPlanTier } from '@sistemazero/core/family-tier'
import { Elysia } from 'elysia'
import { AccessCheckService } from '../../src/application/access-check/access-check.service'
import type { Course } from '../../src/domain/course/course'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import { arquipelagoInternalRoutes } from '../../src/interfaces/http/routes/arquipelago-internal.routes'
import {
  InMemoryCourseRepository,
  InMemoryEntitlementRepository,
  InMemoryGamificationRepository,
} from '../fakes/in-memory'
import {
  buildFamilyTierCases,
  FAMILY_TIER_COURSES,
  FAMILY_TIER_NOW,
  type FamilyTierCase,
} from '../fixtures/family-tier-cases'

/**
 * Prova de não regressão do lote 12 (Famílias e Escolas, "degrau da família e travas"): cada
 * tipo de matrícula que existe hoje, gravado pelo caminho de produção, continua com o
 * Arquipélago (`/members/internal/arquipelago/degrau`), o Mural dos Criadores (o `fullPlan` do
 * access-check que o hub lê) e o ranking/liga gerais (a coorte) exatamente como antes. Só a conta
 * com APENAS matrículas da instituição e/ou do plano pelo código fecha as três coisas. A coorte
 * aqui é a do repositório em memória (espelho); o SQL real está em `tests/db/ranking-sql.test.ts`.
 */
const cases = await buildFamilyTierCases()
const token = 'token-de-leitura-do-jogo-exclusivo-e-longo'

function mount(c: FamilyTierCase) {
  const entitlements = new InMemoryEntitlementRepository()
  for (const state of c.states) entitlements.seed(EntitlementAggregate.restore(state))
  const courses = new InMemoryCourseRepository()
  for (const { slug, audience } of FAMILY_TIER_COURSES)
    courses.courses.push({
      id: randomUUID(),
      slug,
      audience,
      status: 'published',
      modality: 'recorded',
    } as Course)
  const accessCheck = new AccessCheckService(entitlements, () => FAMILY_TIER_NOW)
  const gamification = new InMemoryGamificationRepository({ entitlements, courses })
  const app = new Elysia().use(
    arquipelagoInternalRoutes({
      kidsJourney: {} as never,
      adultJourney: {} as never,
      leituras: {} as never,
      objetivos: {} as never,
      degrau: accessCheck,
      token,
    }),
  )
  return { accessCheck, gamification, app }
}

async function observe(c: FamilyTierCase) {
  const { accessCheck, gamification, app } = mount(c)
  const res = await app.handle(
    new Request(`http://local/members/internal/arquipelago/degrau?accountId=${c.accountId}`, {
      headers: { 'x-arquipelago-token': token },
    }),
  )
  const arquipelago = (await res.json()) as { degrau: string; planoCompleto: boolean }
  const hub = await accessCheck.execute(c.accountId, [])
  return {
    status: res.status,
    arquipelago,
    hub: { familyTier: hub.familyTier, fullPlan: hub.fullPlan },
    ranking: {
      kids: await gamification.hasActiveAudienceAccess(c.accountId, 'kids', FAMILY_TIER_NOW),
      adult: await gamification.hasActiveAudienceAccess(c.accountId, 'adult', FAMILY_TIER_NOW),
    },
  }
}

describe('lote 12: nenhum tipo de matrícula de hoje perde Arquipélago, ranking ou Mural', () => {
  const existing = cases.filter((c) => c.kind === 'existing')

  test('o levantamento cobre os tipos de hoje (compra, assinatura, equipe, presente, legado)', () => {
    expect(existing.length).toBeGreaterThanOrEqual(24)
  })

  for (const c of existing) {
    test(c.name, async () => {
      const seen = await observe(c)
      expect(seen.status).toBe(200)
      // Arquipélago e Mural: nada fecha para quem existe hoje.
      expect(seen.arquipelago.planoCompleto).toBe(true)
      expect(seen.hub.fullPlan).toBe(true)
      expect(seen.arquipelago.degrau).toBe(c.tier)
      expect(seen.hub.familyTier).toBe(c.tier)
      // Ranking e liga gerais: exatamente a coorte de antes do lote.
      expect(seen.ranking).toEqual(c.today)
    })
  }
})

describe('lote 12: só instituição e só plano pelo código fecham as três coisas', () => {
  for (const c of cases.filter((x) => x.kind === 'new')) {
    test(c.name, async () => {
      const seen = await observe(c)
      const full = isFullPlanTier(c.tier)
      expect(seen.arquipelago).toEqual({ degrau: c.tier, planoCompleto: full })
      expect(seen.hub).toEqual({ familyTier: c.tier, fullPlan: full })
      expect(seen.ranking).toEqual({ kids: c.today.kids && full, adult: c.today.adult && full })
    })
  }

  test('os degraus fechados são exatamente instituição e plano pelo código', () => {
    const closed = cases.filter((c) => !isFullPlanTier(c.tier)).map((c) => c.tier)
    expect(new Set(closed)).toEqual(new Set(['instituicao', 'plano-pelo-codigo']))
    // E instituição + um plano completo abre.
    expect(cases.find((c) => c.name.startsWith('instituição + Comunidade'))?.tier).toBe('completo')
  })
})
