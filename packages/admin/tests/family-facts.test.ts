import { describe, expect, test } from 'bun:test'
import type { FamilyDirectoryDetail } from '@sistemazero/core/family-directory'
import { familyTimeline, paymentsOfEmails, whatHappened } from '../src/lib/family-facts'
import type { PaymentView } from '../src/lib/types'

/** O formatador de moeda separa "R$" do valor com espaço que não quebra; o teste lê espaço comum. */
const plain = (text: string) => text.replace(/ /g, ' ')

const NOW = new Date('2026-03-03T13:00:00.000Z')

const family: FamilyDirectoryDetail = {
  familyId: '11111111-1111-4111-8111-111111111111',
  state: 'active',
  createdAt: '2026-01-10T12:00:00.000Z',
  guardians: [
    {
      userId: '22222222-2222-4222-8222-222222222222',
      name: 'Mariana Almeida',
      email: 'mariana@exemplo.com',
      permissions: ['manage_family', 'manage_billing'],
      principal: true,
      since: '2026-01-10T12:00:00.000Z',
    },
  ],
  children: [
    {
      profileId: '33333333-3333-4333-8333-333333333333',
      name: 'Theo',
      nickname: 'Raio Azul',
      ageYears: 9,
    },
  ],
  devices: [
    {
      deviceId: '44444444-4444-4444-8444-444444444444',
      createdAt: '2026-02-01T12:00:00.000Z',
      expiresAt: '2026-06-01T12:00:00.000Z',
      retiredAt: null,
      profiles: [
        {
          profileId: '33333333-3333-4333-8333-333333333333',
          name: 'Theo',
          label: 'Tablet da sala',
          lastUsedAt: '2026-03-02T22:00:00.000Z',
          // 21h04 de 2 de março em São Paulo.
          revokedAt: '2026-03-03T00:04:00.000Z',
        },
      ],
    },
  ],
}

function payment(overrides: Partial<PaymentView>): PaymentView {
  return {
    id: 'p-1',
    consumerId: 'funnel',
    status: 'PAID',
    method: 'PIX',
    amountInCents: '29700',
    currency: 'BRL',
    description: 'Assinatura mensal',
    metadata: {},
    createdAt: '2026-03-01T12:00:00.000Z',
    paidAt: null,
    version: 1,
    provider: 'efi',
    providerPaymentId: null,
    txid: null,
    failureReason: null,
    subscriptionId: null,
    expiresAt: null,
    updatedAt: '2026-03-01T12:00:00.000Z',
    customer: null,
    refundedAt: null,
    providerRefundId: null,
    ...overrides,
  }
}

describe('O que aconteceu', () => {
  test('criança desligada do aparelho e cobrança recusada, do mais novo ao mais antigo', () => {
    const facts = whatHappened({
      family,
      payments: [
        payment({
          id: 'p-2',
          status: 'FAILED',
          updatedAt: '2026-03-02T12:00:00.000Z',
          failureReason: 'cartão recusado',
        }),
        payment({ id: 'p-3', status: 'PENDING', createdAt: '2026-03-01T10:00:00.000Z' }),
      ],
      now: NOW,
    })
    expect(facts.map((fact) => plain(fact.text))).toEqual([
      'Theo foi desligado do aparelho "Tablet da sala" em 02/03 às 21:04.',
      'Uma cobrança de R$ 297,00 foi recusada em 02/03 às 09:00 (cartão recusado).',
      'Uma cobrança de R$ 297,00 espera pagamento desde 01/03 às 07:00.',
    ])
  })

  test('fatos antigos ficam de fora e família sem nada não inventa fato', () => {
    const old = whatHappened({
      family,
      payments: [payment({ status: 'FAILED', updatedAt: '2026-02-01T12:00:00.000Z' })],
      now: new Date('2026-03-10T13:00:00.000Z'),
    })
    expect(old).toEqual([])
    expect(whatHappened({ family: null, payments: [], now: NOW })).toEqual([])
  })

  test('família em recuperação aparece como alerta', () => {
    const facts = whatHappened({
      family: { ...family, state: 'recovery_pending', devices: [] },
      payments: [],
      now: NOW,
    })
    expect(facts.map((fact) => fact.text)).toEqual(['A família está em recuperação de acesso.'])
  })
})

describe('linha do tempo', () => {
  test('junta família, aparelhos, pagamentos, indicação e atendimento, do mais novo ao mais antigo', () => {
    const events = familyTimeline({
      family,
      payments: [payment({ paidAt: '2026-03-01T12:05:00.000Z' })],
      acquisitions: [
        {
          id: 'a-1',
          email: 'mariana@exemplo.com',
          audience: 'kids',
          kind: 'subscription',
          offerId: null,
          offerSlug: 'familia-mensal',
          amountCents: '29700',
          originKind: 'ambassador',
          campaignId: null,
          campaignTitle: null,
          ambassadorId: 'x',
          ambassadorName: 'Ana',
          place: null,
          utmSource: null,
          status: 'active',
          acquiredAt: '2026-01-10T12:00:00.000Z',
          firstEntry: true,
        } as never,
      ],
      tickets: [{ subject: 'Não consigo entrar', createdAt: '2026-03-03T10:00:00.000Z' }],
    })
    expect(events[0]?.text).toBe('Pedido no Atendimento: Não consigo entrar')
    expect(events.map((event) => event.text)).toContain(
      'Theo desligado do aparelho "Tablet da sala".',
    )
    expect(events.map((event) => plain(event.text))).toContain('Pagamento de R$ 297,00 confirmado.')
    expect(events.map((event) => event.text)).toContain(
      'Assinatura (familia-mensal), indicada por Ana.',
    )
    // Família criada, titular e assinatura têm a mesma hora: os três fecham a linha.
    expect(events.slice(-3).map((event) => event.text)).toContain('Família criada.')
  })
})

describe('cobranças da família', () => {
  test('só o e-mail exato de um responsável: ana não traz joana', () => {
    const rows = paymentsOfEmails(
      [
        payment({
          id: 'a',
          customer: { name: 'Ana', email: 'Ana@x.com', document: '', phone: null },
        }),
        payment({
          id: 'b',
          customer: { name: 'Joana', email: 'joana@x.com', document: '', phone: null },
        }),
        payment({ id: 'c', customer: null }),
      ],
      ['ana@x.com'],
    )
    expect(rows.map((row) => row.id)).toEqual(['a'])
  })
})
