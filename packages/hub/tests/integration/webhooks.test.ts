import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import type { AccessConfig } from '../../src/domain/access/access-config'
import type { SpaceFields } from '../../src/domain/ports/community-admin-repository.port'
import { buildApp, studentHeaders, TEST_WEBHOOK_SECRET } from '../helpers'

const GATED: AccessConfig = { visibility: 'course_gated', courses: ['curso-x'], roles: [] }

const spaceFields = (over: Partial<SpaceFields> & { slug: string }): SpaceFields => ({
  name: over.slug,
  description: null,
  iconUrl: null,
  audience: 'adult',
  accessConfig: GATED,
  requiresApproval: false,
  teaserWhenLocked: false,
  status: 'active',
  ...over,
})
const WEBHOOK_PATH = '/hub/webhooks/grant'

function webhookRequest(
  bodyStr: string,
  opts: { secret?: string; deliveryId?: string; nowSeconds?: number } = {},
): Request {
  const ts = opts.nowSeconds ?? Math.floor(Date.now() / 1000)
  const sig = signHmac(
    opts.secret ?? TEST_WEBHOOK_SECRET,
    canonicalHmacMessage({
      method: 'POST',
      path: WEBHOOK_PATH,
      deliveryId: opts.deliveryId,
      body: bodyStr,
    }),
    ts,
  )
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    'x-signature': `t=${ts},v1=${sig}`,
  }
  if (opts.deliveryId) headers['x-delivery-id'] = opts.deliveryId
  return new Request(`http://local${WEBHOOK_PATH}`, { method: 'POST', headers, body: bodyStr })
}

describe('webhook de concessão (cache-bust de acesso)', () => {
  // O corte geral do Hub por sujeito tirou o cache de permissão ("não há cache de permissão por
  // B", `docs/implantacao/fase-1/acesso-qualificado-hub.md`): cada leitura consulta a fonte
  // qualificada. O webhook segue aceito (o gateway continua entregando), mas a concessão e a
  // revogação já valem na leitura seguinte, sem esperar TTL nem entrega.
  test('assinatura válida é aceita; o acesso re-resolve a cada leitura, sem janela de cache', async () => {
    const ctx = buildApp({ accessCacheTtlMs: 60_000 })
    await ctx.repo.createSpace(spaceFields({ slug: 'curso-x' }))
    const user = randomUUID()
    const headers = studentHeaders(user)
    const visible = async () =>
      (
        (await (
          await ctx.app.handle(new Request('http://local/hub/spaces', { headers }))
        ).json()) as { items: Array<{ slug: string }> }
      ).items.map((space) => space.slug)

    // Sem matrícula: space gated não aparece (a resolução vai ao members).
    expect(await visible()).toEqual([])
    const callsAfterFirst = ctx.members.calls
    expect(callsAfterFirst).toBeGreaterThan(0)

    // Concede no members: mesmo com TTL de 60s configurado, a leitura seguinte NÃO serve o
    // "sem acesso" antigo; ela volta ao members e já mostra o servidor.
    ctx.members.grantsByUser.set(user, new Set(['curso-x']))
    expect(await visible()).toEqual(['curso-x'])
    expect(ctx.members.calls).toBe(callsAfterFirst + 1)

    // Webhook de grant: assinatura válida → 200, entrega registrada para o dedupe.
    const body = JSON.stringify({ userId: user, event: 'grant' })
    const res = await ctx.app.handle(webhookRequest(body, { deliveryId: 'd-1' }))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
    expect(await ctx.processedWebhookRepo.isProcessed('d-1')).toBe(true)

    // Depois do webhook o acesso segue re-resolvendo no members.
    expect(await visible()).toEqual(['curso-x'])
    expect(ctx.members.calls).toBe(callsAfterFirst + 2)

    // A revogação também vale na hora: nenhuma leitura fica aberta por permissão guardada.
    ctx.members.grantsByUser.delete(user)
    expect(await visible()).toEqual([])
    expect(ctx.members.calls).toBe(callsAfterFirst + 3)
  })

  test('assinatura inválida → 401', async () => {
    const ctx = buildApp()
    const body = JSON.stringify({ userId: randomUUID() })
    const res = await ctx.app.handle(webhookRequest(body, { secret: 'segredo-errado-aqui-1234' }))
    expect(res.status).toBe(401)
  })

  test('dedupe por x-delivery-id (entrega repetida)', async () => {
    const ctx = buildApp()
    const body = JSON.stringify({ userId: randomUUID() })
    const a = await ctx.app.handle(webhookRequest(body, { deliveryId: 'dup-1' }))
    expect(a.status).toBe(200)
    expect((await a.json()) as { deduped?: boolean }).not.toHaveProperty('deduped')

    const b = await ctx.app.handle(webhookRequest(body, { deliveryId: 'dup-1' }))
    expect(b.status).toBe(200)
    expect(((await b.json()) as { deduped?: boolean }).deduped).toBe(true)
  })
})
