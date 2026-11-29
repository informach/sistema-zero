import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { ResolvedOffer } from '../../src/domain/ports/catalog-gateway.port'
import { buildApp, signedWebhookHeaders } from '../helpers'

// Famílias e Escolas, lote 16 (contrato `docs/familias-e-escolas/contratos/lote-16-cortesia.md`,
// seções 3.6, 3.8, 7.1 e 7.3): o members não muda para a cortesia. A concessão da oferta do plano
// pelo código pelo `grant-manual`, com o `sourceId` da cortesia, dá teto 2, deixa o degrau em
// `instituicao`, sai com `origin: 'institution-courtesy'` e não conta como família pagante.
const TOKEN = 'internal-token-16-chars!!'
const ACCOUNT = '33333333-3333-4333-8333-333333333333'
const INSTITUTION = '44444444-4444-4444-8444-444444444444'
const COURTESY = '55555555-5555-4555-8555-555555555555'
const SOURCE = `institution:${INSTITUTION}:cortesia:${COURTESY}:2026-06`
const GRANT_PATH = '/members/webhooks/grant-manual'

/** A oferta do plano pelo código mensal do seed do catálogo (chave-mestra Kids + ferramentas). */
function codePlanOffer(): ResolvedOffer {
  const tool = (ref: string) => ({
    productId: randomUUID(),
    sku: ref,
    name: ref,
    kind: 'tool',
    isPrimary: false,
    fulfillment: { accessType: 'community' as const, courseRef: ref },
  })
  return {
    offerId: randomUUID(),
    offerSlug: 'plano-familia-codigo-mensal',
    items: [
      {
        productId: randomUUID(),
        sku: 'plano-familia-codigo',
        name: 'Plano da família pelo código',
        kind: 'course',
        isPrimary: true,
        fulfillment: { accessType: 'all_kids_courses', maxProfiles: 2 },
      },
      ...['estudio-completo', 'pensa', 'pinta', 'molda'].map(tool),
    ],
  }
}

describe('a cortesia pelo grant-manual (o members não muda)', () => {
  test('teto 2, degrau instituicao, origem da cortesia e fora dos pagantes', async () => {
    const { app, catalog, entitlements } = buildApp({ internalToken: TOKEN })
    catalog.set('plano-familia-codigo-mensal', codePlanOffer())
    const raw = JSON.stringify({
      mode: 'offer',
      userId: ACCOUNT,
      offerRef: 'plano-familia-codigo-mensal',
      expiresAt: '2026-07-03T03:00:00.000Z',
      sourceId: SOURCE,
    })
    const delivery = `institution-courtesy:${COURTESY}:2026-06`
    const grant = await app.handle(
      new Request(`http://local${GRANT_PATH}`, {
        method: 'POST',
        headers: signedWebhookHeaders(GRANT_PATH, raw, delivery),
        body: raw,
      }),
    )
    expect(grant.status).toBe(200)
    expect(await grant.json()).toEqual({ ok: true, granted: 5 })
    // A repetição (o ciclo do institutions tentando de novo) cai no dedupe do x-delivery-id.
    const again = await app.handle(
      new Request(`http://local${GRANT_PATH}`, {
        method: 'POST',
        headers: signedWebhookHeaders(GRANT_PATH, raw, delivery),
        body: raw,
      }),
    )
    expect(await again.json()).toEqual({ ok: true, deduped: true })
    const snapshots = (await entitlements.listByUserId(ACCOUNT)).map((e) => e.toSnapshot())
    expect(snapshots).toHaveLength(5)
    expect(new Set(snapshots.map((s) => `${s.sourceKind}|${s.sourceId}`))).toEqual(
      new Set([`manual|${SOURCE}`]),
    )
    const internal = { 'x-internal-token': TOKEN }
    // O teto de perfis: 2, como o plano pago.
    const allowance = await app.handle(
      new Request(`http://local/members/internal/profile-allowance?accountId=${ACCOUNT}`, {
        headers: internal,
      }),
    )
    expect(await allowance.json()).toEqual({ maxProfiles: 2 })
    // O degrau pelo `sourceId` (`institution:` vem primeiro): instituicao, sem o plano completo.
    const check = await app.handle(
      new Request('http://local/members/internal/access-check', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...internal },
        body: JSON.stringify({ userId: ACCOUNT, courseRefs: [] }),
      }),
    )
    expect(await check.json()).toMatchObject({ familyTier: 'instituicao', fullPlan: false })
    // O `/members/commerce/access`: o `kind` continua `manual`; a origem diz que é a cortesia.
    const access = await app.handle(
      new Request('http://local/members/commerce/access', {
        headers: {
          ...internal,
          'x-auth-user-id': ACCOUNT,
          'x-auth-user-role': 'customer',
          'x-auth-user-status': 'active',
        },
      }),
    )
    const { items } = (await access.json()) as { items: { kind: string; origin: unknown }[] }
    expect(items).toHaveLength(5)
    expect(new Set(items.map((i) => `${i.kind}|${String(i.origin)}`))).toEqual(
      new Set(['manual|institution-courtesy']),
    )
    // A cortesia não conta como família pagante pelo código.
    const payers = await app.handle(
      new Request('http://local/members/internal/families/code-plan-payers', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...internal,
          'x-consumer-id': 'institutions',
        },
        body: JSON.stringify({ accountIds: [ACCOUNT] }),
      }),
    )
    expect(await payers.json()).toEqual({ payers: [] })
  })
})
