import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { EntitlementAggregate } from '../../src/domain/entitlement/entitlement.aggregate'
import type { InMemoryEntitlementRepository } from '../fakes/in-memory'
import { buildApp } from '../helpers'

// Famílias e Escolas, lote 16 (contrato `docs/familias-e-escolas/contratos/lote-16-cortesia.md`,
// seção 7.2): "destas contas, quais pagam o plano pelo código?", só para o `institutions`.
const TOKEN = 'internal-token-16-chars!!'
const PATH = '/members/internal/families/code-plan-payers'
const GRANTED_AT = new Date('2026-06-01T00:00:00.000Z')

/** Uma matrícula do plano (a chave-mestra Kids) com a origem e a oferta pedidas. */
function seed(
  entitlements: InMemoryEntitlementRepository,
  opts: {
    userId: string
    sourceKind: 'payment' | 'subscription' | 'manual'
    sourceId: string
    offerSlug: string
    expiresAt?: Date | null
    status?: 'active' | 'revoked' | 'expired'
  },
): void {
  const entitlement = EntitlementAggregate.grant({
    id: randomUUID(),
    userId: opts.userId,
    productId: randomUUID(),
    productKind: 'course',
    accessType: 'all_kids_courses',
    courseRef: null,
    offerId: randomUUID(),
    snapshot: {
      offerId: 'o',
      offerSlug: opts.offerSlug,
      productId: 'p',
      sku: 'todos-os-cursos-kids',
      name: 'Plano',
      kind: 'course',
      accessType: 'all_kids_courses',
      courseRef: null,
      fulfillment: { accessType: 'all_kids_courses', maxProfiles: 2 },
      resolvedAt: GRANTED_AT.toISOString(),
    },
    sourceKind: opts.sourceKind,
    sourceId: opts.sourceId,
    subscriptionId: opts.sourceKind === 'subscription' ? opts.sourceId : null,
    grantedAt: GRANTED_AT,
    expiresAt: opts.expiresAt ?? null,
    idempotencyKey: randomUUID(),
  })
  entitlements.seed(
    opts.status
      ? EntitlementAggregate.restore({ ...entitlement.toSnapshot(), status: opts.status })
      : entitlement,
  )
}

function post(body: unknown, headers: Record<string, string>): Request {
  return new Request(`http://local${PATH}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
}

describe('POST /members/internal/families/code-plan-payers', () => {
  test('só o consumidor institutions, com o token interno configurado', async () => {
    const { app } = buildApp({ internalToken: TOKEN })
    const body = { accountIds: [randomUUID()] }
    expect((await app.handle(post(body, { 'x-consumer-id': 'institutions' }))).status).toBe(401)
    const outro = await app.handle(
      post(body, { 'x-internal-token': TOKEN, 'x-consumer-id': 'funnel' }),
    )
    expect(outro.status).toBe(403)
    expect(await outro.json()).toEqual({
      error: { code: 'FORBIDDEN', message: 'Consumidor não permitido.' },
    })
    // Sem o token interno configurado, nenhum consumidor passa.
    const { app: semToken } = buildApp()
    expect((await semToken.handle(post(body, { 'x-consumer-id': 'institutions' }))).status).toBe(
      403,
    )
  })

  test('mais de 500 contas, nenhuma ou fora do formato: 400', async () => {
    const { app } = buildApp({ internalToken: TOKEN })
    const headers = { 'x-internal-token': TOKEN, 'x-consumer-id': 'institutions' }
    const muitas = Array.from({ length: 501 }, () => randomUUID())
    expect((await app.handle(post({ accountIds: muitas }, headers))).status).toBe(400)
    expect((await app.handle(post({ accountIds: [] }, headers))).status).toBe(400)
    expect((await app.handle(post({ accountIds: ['nao-e-uuid'] }, headers))).status).toBe(400)
    const quinhentas = Array.from({ length: 500 }, () => randomUUID())
    expect((await app.handle(post({ accountIds: quinhentas }, headers))).status).toBe(200)
  })

  test('devolve só as contas pedidas que pagam o plano pelo código agora', async () => {
    const { app, entitlements, clockRef } = buildApp({ internalToken: TOKEN })
    const passado = new Date(clockRef.now.getTime() - 86_400_000)
    const futuro = new Date(clockRef.now.getTime() + 86_400_000)
    const mensal = randomUUID()
    const seisMeses = randomUUID()
    const cancelada = randomUUID()
    const cortesia = randomUUID()
    const presente = randomUUID()
    const comunidade = randomUUID()
    const vencida = randomUUID()
    const estornada = randomUUID()
    const naoPerguntada = randomUUID()
    seed(entitlements, {
      userId: mensal,
      sourceKind: 'subscription',
      sourceId: 'sub-1',
      offerSlug: 'plano-familia-codigo-mensal',
      expiresAt: futuro,
    })
    // Duas matrículas da mesma conta: uma conta só.
    seed(entitlements, {
      userId: mensal,
      sourceKind: 'subscription',
      sourceId: 'sub-1',
      offerSlug: 'plano-familia-codigo-mensal',
      expiresAt: futuro,
    })
    seed(entitlements, {
      userId: seisMeses,
      sourceKind: 'payment',
      sourceId: 'pix-1',
      offerSlug: 'plano-familia-codigo-6-meses',
      expiresAt: futuro,
    })
    // A mensal cancelada continua valendo até o fim do mês pago (o status segue ativo).
    seed(entitlements, {
      userId: cancelada,
      sourceKind: 'subscription',
      sourceId: 'sub-2',
      offerSlug: 'plano-familia-codigo',
      expiresAt: futuro,
    })
    seed(entitlements, {
      userId: cortesia,
      sourceKind: 'manual',
      sourceId: `institution:${randomUUID()}:cortesia:${randomUUID()}:2026-06`,
      offerSlug: 'plano-familia-codigo-mensal',
      expiresAt: futuro,
    })
    seed(entitlements, {
      userId: presente,
      sourceKind: 'manual',
      sourceId: 'scholarship:presente',
      offerSlug: 'plano-familia-codigo-mensal',
    })
    seed(entitlements, {
      userId: comunidade,
      sourceKind: 'subscription',
      sourceId: 'sub-3',
      offerSlug: 'comunidade-dos-criadores-mensal',
    })
    seed(entitlements, {
      userId: vencida,
      sourceKind: 'payment',
      sourceId: 'pix-2',
      offerSlug: 'plano-familia-codigo-6-meses',
      expiresAt: passado,
    })
    seed(entitlements, {
      userId: estornada,
      sourceKind: 'payment',
      sourceId: 'pix-3',
      offerSlug: 'plano-familia-codigo-6-meses',
      status: 'revoked',
    })
    seed(entitlements, {
      userId: naoPerguntada,
      sourceKind: 'payment',
      sourceId: 'pix-4',
      offerSlug: 'plano-familia-codigo-mensal',
    })
    const res = await app.handle(
      post(
        {
          accountIds: [
            mensal,
            seisMeses,
            cancelada,
            cortesia,
            presente,
            comunidade,
            vencida,
            estornada,
            mensal.toUpperCase(),
          ],
        },
        { 'x-internal-token': TOKEN, 'x-consumer-id': 'institutions' },
      ),
    )
    expect(res.status).toBe(200)
    const { payers } = (await res.json()) as { payers: string[] }
    expect(payers.sort()).toEqual([mensal, seisMeses, cancelada].sort())
  })
})
