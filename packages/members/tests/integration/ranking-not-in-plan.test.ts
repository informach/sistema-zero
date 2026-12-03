import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CODE_PLAN_PRODUCT_SKU, INSTITUTION_SOURCE_PREFIX } from '@sistemazero/core/family-tier'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import { buildApp, grantLifetime, seedSampleCourse } from '../helpers'

/**
 * Ranking e liga GERAIS para a conta só da instituição (29/11/2026, Famílias e Escolas, lote 12):
 * a recusa tem motivo PRÓPRIO (403 `RANKING_NOT_IN_PLAN`), para a tela da criança mostrar um
 * recado neutro em vez do "tente de novo" de uma falha. Sem matrícula segue `ACCESS_DENIED`.
 */
const ACCOUNT = '11111111-1111-1111-1111-111111111111'
const PROFILE = '22222222-2222-2222-2222-222222222222'
const NOW = new Date('2026-06-02T12:00:00.000Z')

function grantInstitution(entitlements: ReturnType<typeof buildApp>['entitlements']) {
  entitlements.seed(
    EntitlementAggregate.grant({
      id: randomUUID(),
      userId: ACCOUNT,
      productId: '00000000-0000-0000-0000-000000000001',
      productKind: 'course',
      accessType: 'all_kids_courses',
      courseRef: null,
      offerId: null,
      snapshot: {
        offerId: '',
        offerSlug: '',
        productId: '00000000-0000-0000-0000-000000000001',
        sku: '',
        name: 'Todos os cursos kids',
        kind: 'course',
        accessType: 'all_kids_courses',
        courseRef: null,
        fulfillment: { accessType: 'all_kids_courses' },
        resolvedAt: NOW.toISOString(),
      },
      sourceKind: 'manual',
      sourceId: `${INSTITUTION_SOURCE_PREFIX}${randomUUID()}:vaga`,
      grantedAt: NOW,
      idempotencyKey: `institution:${randomUUID()}`,
    }),
  )
}

/** O plano pelo código (lote 13): a oferta do snapshot identifica, a matrícula é a chave-mestra Kids. */
function grantCodePlan(entitlements: ReturnType<typeof buildApp>['entitlements']) {
  entitlements.seed(
    EntitlementAggregate.grant({
      id: randomUUID(),
      userId: ACCOUNT,
      productId: '00000000-0000-0000-0000-000000000002',
      productKind: 'course',
      accessType: 'all_kids_courses',
      courseRef: null,
      offerId: null,
      snapshot: {
        offerId: '',
        offerSlug: `${CODE_PLAN_PRODUCT_SKU}-mensal`,
        productId: '00000000-0000-0000-0000-000000000002',
        sku: CODE_PLAN_PRODUCT_SKU,
        name: 'Plano da família pelo código',
        kind: 'course',
        accessType: 'all_kids_courses',
        courseRef: null,
        fulfillment: { accessType: 'all_kids_courses' },
        resolvedAt: NOW.toISOString(),
      },
      sourceKind: 'payment',
      sourceId: randomUUID(),
      grantedAt: NOW,
      idempotencyKey: `code-plan:${randomUUID()}`,
    }),
  )
}

const kidsHeaders = {
  'x-auth-user-id': PROFILE,
  'x-auth-account-id': ACCOUNT,
  'x-auth-kids-context': 'student',
}
const get = (
  app: ReturnType<typeof buildApp>['app'],
  path: string,
  headers: Record<string, string> = kidsHeaders,
) => app.handle(new Request(`http://localhost${path}`, { headers }))

describe('ranking e liga gerais fora do acesso da conta (lote 12)', () => {
  test('só a instituição: liga e ranking respondem RANKING_NOT_IN_PLAN', async () => {
    const ctx = buildApp({ now: NOW })
    grantInstitution(ctx.entitlements)
    for (const path of [
      '/members/gamification/league/me?audience=kids',
      '/members/gamification/ranking?audience=kids&limit=20',
    ]) {
      const res = await get(ctx.app, path)
      expect(res.status).toBe(403)
      const body = (await res.json()) as { error: { code: string } }
      expect(body.error.code).toBe('RANKING_NOT_IN_PLAN')
    }
    expect(ctx.gamification.leagueMemberships).toHaveLength(0)
  })

  test('fora do plano só na vitrine que a conta teria sem a trava: o adulto segue ACCESS_DENIED', async () => {
    for (const grant of [grantInstitution, grantCodePlan]) {
      const ctx = buildApp({ now: NOW })
      grant(ctx.entitlements)
      for (const path of [
        '/members/gamification/league/me?audience=kids',
        '/members/gamification/ranking?audience=kids&limit=20',
      ]) {
        const res = await get(ctx.app, path)
        const code = ((await res.json()) as { error: { code: string } }).error.code
        expect({ grant: grant.name, path, status: res.status, code }).toEqual({
          grant: grant.name,
          path,
          status: 403,
          code: 'RANKING_NOT_IN_PLAN',
        })
      }
      // A chave-mestra Kids não abre o adulto: lá é "sem matrícula", não "fora do plano".
      for (const path of [
        '/members/gamification/league/me?audience=adult',
        '/members/gamification/ranking?audience=adult&limit=20',
      ]) {
        const res = await get(ctx.app, path, { 'x-auth-user-id': ACCOUNT })
        const code = ((await res.json()) as { error: { code: string } }).error.code
        expect({ grant: grant.name, path, status: res.status, code }).toEqual({
          grant: grant.name,
          path,
          status: 403,
          code: 'ACCESS_DENIED',
        })
      }
    }
  })

  // ⚠️ Corte G3 (03/12/2026): a gamificação própria nativa ainda não confere a coorte do ranking.
  // Até lá, pedir a posição em "Meu perfil" responde 503 EXPLÍCITO para quem não é da equipe:
  // a indisponibilidade nunca vira posição zero/nula nem um `rankingNotInPlan` inventado. O motivo
  // "fora do plano" segue provado acima, nas rotas da liga e do ranking (403 RANKING_NOT_IN_PLAN).
  test('Meu perfil: pedir a posição responde 503 explícito enquanto a coorte não é conferida, com ou sem o plano completo', async () => {
    for (const planoCompleto of [false, true]) {
      const ctx = buildApp({ now: NOW })
      grantCodePlan(ctx.entitlements)
      if (planoCompleto) {
        const course = seedSampleCourse(ctx.courses, 'curso-kids', 'published', 'kids')
        grantLifetime(ctx.entitlements, { userId: ACCOUNT, courseRef: course.slug })
      }
      ctx.kidsJourneySnapshots.owners.set(PROFILE, ACCOUNT)
      const res = await get(ctx.app, '/members/gamification/me?audience=kids&ranking=true')
      expect(res.status).toBe(503)
      const body = (await res.json()) as {
        error?: { code: string }
        ranking?: unknown
        rankingNotInPlan?: boolean
      }
      expect(body.error?.code).toBe('OWN_GAMIFICATION_UNAVAILABLE')
      expect(body.ranking).toBeUndefined()
      expect(body.rankingNotInPlan).toBeUndefined()

      // Sem pedir o ranking a gamificação responde, e sem o aviso de plano.
      const plain = await get(ctx.app, '/members/gamification/me?audience=kids')
      expect(plain.status).toBe(200)
      const own = (await plain.json()) as {
        xp: number
        ranking?: unknown
        rankingNotInPlan?: boolean
      }
      expect(own.xp).toBe(0)
      expect(own.ranking).toBeUndefined()
      expect(own.rankingNotInPlan).toBeUndefined()

      // No adulto a posição também aguarda a coorte: mesma indisponibilidade, sem aviso de plano.
      const adult = await get(ctx.app, '/members/gamification/me?audience=adult&ranking=true', {
        'x-auth-user-id': ACCOUNT,
      })
      expect(adult.status).toBe(503)
      const adultBody = (await adult.json()) as {
        error?: { code: string }
        rankingNotInPlan?: boolean
      }
      expect(adultBody.error?.code).toBe('OWN_GAMIFICATION_UNAVAILABLE')
      expect(adultBody.rankingNotInPlan).toBeUndefined()
    }
  })

  test('sem matrícula nenhuma continua ACCESS_DENIED', async () => {
    const ctx = buildApp({ now: NOW })
    const res = await get(ctx.app, '/members/gamification/league/me?audience=kids')
    expect(res.status).toBe(403)
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('ACCESS_DENIED')
  })

  test('instituição + um curso comprado: a liga abre como antes', async () => {
    const ctx = buildApp({ now: NOW })
    grantInstitution(ctx.entitlements)
    const course = seedSampleCourse(ctx.courses, 'curso-kids', 'published', 'kids')
    grantLifetime(ctx.entitlements, { userId: ACCOUNT, courseRef: course.slug })
    ctx.kidsJourneySnapshots.owners.set(PROFILE, ACCOUNT)
    const res = await get(ctx.app, '/members/gamification/league/me?audience=kids')
    expect(res.status).toBe(200)
  })
})
