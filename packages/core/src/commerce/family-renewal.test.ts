import { describe, expect, test } from 'bun:test'
import {
  FamilyOwnedRenewalPageSchema,
  FamilyOwnedRenewalQuerySchema,
  FamilyRenewalCancelRequestSchema,
  FamilyRenewalFactsRequestSchema,
  FamilyRenewalFactsResponseSchema,
  FamilyRenewalFamiliesPageSchema,
  FamilyRenewalPageSchema,
} from './family-renewal'

const target = {
  orderId: '11111111-1111-4111-8111-111111111111',
  chargeId: '22222222-2222-4222-8222-222222222222',
  subscriptionId: '33333333-3333-4333-8333-333333333333',
}
const familyId = '44444444-4444-4444-8444-444444444444'
describe('renovação do contrato familiar', () => {
  test('lote entre famílias é limitado e não aceita a mesma assinatura em escopos diferentes', () => {
    const input = {
      purpose: 'family_renewal_multi_family_facts_v1',
      contracts: [{ familyId, target }],
    }
    expect(FamilyRenewalFactsRequestSchema.safeParse(input).success).toBe(true)
    expect(
      FamilyRenewalFactsRequestSchema.safeParse({
        ...input,
        contracts: [...input.contracts, { familyId: crypto.randomUUID(), target }],
      }).success,
    ).toBe(false)
    expect(FamilyRenewalFactsRequestSchema.safeParse({ ...input, contracts: [] }).success).toBe(
      false,
    )
    expect(
      FamilyRenewalFactsRequestSchema.safeParse({
        ...input,
        contracts: Array.from({ length: 26 }, () => ({
          familyId,
          target: { ...target, subscriptionId: crypto.randomUUID() },
        })),
      }).success,
    ).toBe(false)
    expect(
      FamilyRenewalFactsRequestSchema.safeParse({ ...input, accountId: familyId }).success,
    ).toBe(false)
  })
  test('consulta de contratos próprios não aceita comprador escolhido no corpo nem detalhes privados', () => {
    expect(FamilyOwnedRenewalQuerySchema.safeParse({}).success).toBe(true)
    expect(FamilyOwnedRenewalQuerySchema.safeParse({ accountId: familyId }).success).toBe(false)
    const item = {
      familyId,
      target,
      label: 'Pacote contratado',
      status: 'renewing',
      paidUntil: null,
    }
    expect(
      FamilyOwnedRenewalPageSchema.safeParse({ items: [item], nextCursor: null }).success,
    ).toBe(true)
    expect(
      FamilyOwnedRenewalPageSchema.safeParse({
        items: [{ ...item, adultNames: ['Nome privado'] }],
        nextCursor: null,
      }).success,
    ).toBe(false)
  })
  test('diretório tem uma pessoa atual por sessão e recusa duplicação ou dados privados', () => {
    const family = {
      familyId,
      createdAt: '2026-12-11T12:00:00.000Z',
      adults: [{ nickname: 'Pessoa', isViewer: true }],
    }
    expect(
      FamilyRenewalFamiliesPageSchema.safeParse({ families: [family], nextCursor: null }).success,
    ).toBe(true)
    for (const families of [
      [family, family],
      [{ ...family, adults: [{ nickname: null, isViewer: false }] }],
      [
        {
          ...family,
          adults: [{ nickname: 'Pessoa', isViewer: true, email: 'privado@example.com' }],
        },
      ],
    ])
      expect(
        FamilyRenewalFamiliesPageSchema.safeParse({ families, nextCursor: null }).success,
      ).toBe(false)
  })
  test('confirmação é explícita e o navegador não escolhe ator ou consumidor', () => {
    const command = { operationId: crypto.randomUUID(), familyId, target, confirmed: true }
    expect(FamilyRenewalCancelRequestSchema.safeParse(command).success).toBe(true)
    for (const changed of [
      { ...command, confirmed: false },
      { ...command, confirmed: undefined },
      { ...command, actorId: familyId },
      { ...command, consumerId: 'funnel' },
      { ...command, reminderDays: 31 },
    ])
      expect(FamilyRenewalCancelRequestSchema.safeParse(changed).success).toBe(false)
  })
  test('fatos em lote são completos, ordenados, únicos e limitados à janela original', () => {
    const answer = {
      request: {
        purpose: 'family_renewal_facts_v1',
        familyId,
        targets: [target],
      },
      facts: [{ target, resolution: 'found', status: 'renewing' }],
      window: { checkedAt: '2026-12-11T12:00:00.000Z', validUntil: '2026-12-11T12:00:02.000Z' },
    }
    expect(FamilyRenewalFactsResponseSchema.safeParse(answer).success).toBe(true)
    expect(FamilyRenewalFactsResponseSchema.safeParse({ ...answer, facts: [] }).success).toBe(false)
    expect(
      FamilyRenewalFactsResponseSchema.safeParse({
        ...answer,
        facts: [{ ...answer.facts[0], target: { ...target, chargeId: familyId } }],
      }).success,
    ).toBe(false)
    expect(
      FamilyRenewalFactsResponseSchema.safeParse({
        ...answer,
        request: { ...answer.request, targets: [target, target] },
      }).success,
    ).toBe(false)
    expect(
      FamilyRenewalFactsResponseSchema.safeParse({
        ...answer,
        window: { ...answer.window, validUntil: '2026-12-11T12:00:02.001Z' },
      }).success,
    ).toBe(false)
  })
  test('visão do outro adulto recusa cartão, dados fiscais e metadata', () => {
    const item = { target, label: 'Plano da família', paidUntil: null, status: 'renewing' }
    const page = { familyId, items: [item], nextCursor: null }
    expect(FamilyRenewalPageSchema.safeParse(page).success).toBe(true)
    for (const sensitive of [
      { card: { brand: 'visa', last4: '1234' } },
      { metadata: {} },
      { customer: { email: 'teste@example.com' } },
      { providerSubscriptionId: 'privado' },
    ])
      expect(
        FamilyRenewalPageSchema.safeParse({ ...page, items: [{ ...item, ...sensitive }] }).success,
      ).toBe(false)
  })
})
