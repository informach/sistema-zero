import { describe, expect, test } from 'bun:test'
import { readExtraProfileSlots } from '../../src/server/extra-profile-slots'
import { extraProfileClaimKey } from '../../src/server/member-commerce-plan-group'
import type { MemberProductClaim } from '../../src/server/member-commerce-store'
import { createFakeRepo } from '../fakes/fake-db'
import { createFakeGateway } from '../fakes/fake-gateway'
import { createFakeMemberCommerceStore } from '../fakes/fake-member-commerce-store'

const ACCOUNT = '10000000-0000-4000-8000-000000000001'

async function fixture(status: string | null, delivered = true) {
  const state = createFakeRepo()
  const gateway = createFakeGateway().gateway
  const lead = await state.repo.createLead('kids/member-commerce')
  await state.repo.updateLead(lead.id, {
    buyerUserId: ACCOUNT,
    offerRef: 'perfil-extra-mensal',
    ...(delivered
      ? {
          subscriptionId: 'extra-old',
          paymentId: 'paid-old',
          paidAt: new Date('2026-09-01T12:00:00.000Z'),
          membersGrantedAt: new Date('2026-09-01T12:00:01.000Z'),
        }
      : {}),
  })
  const claim: MemberProductClaim = {
    accountId: ACCOUNT,
    productId: extraProfileClaimKey(1),
    checkoutId: crypto.randomUUID(),
    leadId: lead.id,
    createdAt: new Date(),
  }
  gateway.getSubscription = async (id) =>
    status === null ? { status: 503, body: null } : { status: 200, body: { id, status } }
  return {
    read: (active = 0, activeSubscriptionIds: string[] = []) =>
      readExtraProfileSlots({
        accountId: ACCOUNT,
        store: { extraProfileClaims: async () => [claim] },
        repo: state.repo,
        gateway,
        active,
        known: true,
        activeSubscriptionIds,
      }),
  }
}

describe('review003: disponibilidade pela fonte do slot', () => {
  test('mil claims alheios ao extra não provocam leitura individual de leads', async () => {
    const state = createFakeRepo()
    const { store, claims } = createFakeMemberCommerceStore(state)
    for (let index = 0; index < 1000; index++) {
      const productId = crypto.randomUUID()
      claims.set(`${ACCOUNT}:${productId}`, {
        accountId: ACCOUNT,
        productId,
        checkoutId: crypto.randomUUID(),
        leadId: crypto.randomUUID(),
        createdAt: new Date(),
      })
    }
    let reads = 0
    const slots = await readExtraProfileSlots({
      accountId: ACCOUNT,
      store,
      gateway: createFakeGateway().gateway,
      repo: {
        getLead: async () => {
          reads++
          throw new Error('Compra alheia ao extra não deve ser lida.')
        },
      },
      active: 0,
      known: true,
      activeSubscriptionIds: [],
    })
    expect(reads).toBe(0)
    expect(slots).toMatchObject({ known: true, nextSlot: 1 })
  })
  test('fonte encerrada preserva a capacidade de outro extra legado sem claim numerado', async () => {
    const ctx = await fixture('CANCELED')
    const slots = await ctx.read(1, ['extra-old-other-slot'])
    // Fonte ativa sem claim numerado conserva a capacidade, sem tomar o slot de fonte encerrada.
    expect(slots.slots.filter((item) => item.state === 'occupied')).toHaveLength(1)
    expect(slots.slots.find((item) => item.slot === 1)?.claim?.leadId).toBeTruthy()
  })
  test('assinatura ACTIVE continua ocupando o slot mesmo sem matrícula ativa', async () => {
    const ctx = await fixture('ACTIVE')
    expect(await ctx.read()).toMatchObject({ known: true, nextSlot: 2 })
  })
  test('consulta desconhecida conserva reserva e não oferece cobrança nova', async () => {
    const ctx = await fixture(null)
    expect(await ctx.read()).toMatchObject({ known: false, nextSlot: null })
  })
  test('outra fonte desconhecida suspende nova compra mesmo havendo slots sem claim', async () => {
    const ctx = await fixture(null)
    const result = await ctx.read()
    expect(result.slots.find((slot) => slot.slot === 2)?.state).toBe('free')
    expect(result.nextSlot).toBeNull()
  })
  test('criação com resposta ainda ausente conserva a reserva do slot', async () => {
    const ctx = await fixture('CANCELED', false)
    expect(await ctx.read()).toMatchObject({ known: false, nextSlot: null })
  })
})
