import { describe, expect, test } from 'bun:test'
import { CreateSubscriptionService } from '../../src/application/create-subscription/create-subscription.service'
import { FirstChargeSetupService } from '../../src/application/create-subscription/first-charge-setup.service'
import { HandleSubscriptionNotificationService } from '../../src/application/handle-subscription-notification/handle-subscription-notification.service'
import { ProviderCreationEvidenceError } from '../../src/domain/ports/provider-creation-observation'
import { SubscriptionActivationRejectedError } from '../../src/domain/subscription/activation-rejected.error'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import type { EfiClient } from '../../src/infrastructure/gateways/efi/efi.client'
import { EfiGatewayError } from '../../src/infrastructure/gateways/efi/efi.errors'
import { EfiPaymentGateway } from '../../src/infrastructure/gateways/efi/efi.gateway'
import type { EfiCobrancasClient } from '../../src/infrastructure/gateways/efi/efi-cobrancas.client'
import {
  InMemoryIdempotencyStore,
  InMemoryPaymentRepository,
  InMemorySubscriptionPlanRegistry,
  InMemorySubscriptionRepository,
  InMemoryWebhookInbox,
  silentLogger,
} from '../fakes/in-memory'

const PAYMENT_ID = 'c73280a9-7ddd-457a-82c3-d65283171237'
const TXID = 'c73280a97ddd457a82c3d65283171237'

function mockClient(over: Partial<EfiClient>): EfiClient {
  return {
    createCharge: async () => ({
      txid: TXID,
      loc: { id: 1 },
      pixCopiaECola: '00020101-COPIA-E-COLA',
      calendario: { expiracao: 3600, criacao: '2026-01-01T00:00:00Z' },
    }),
    detailCharge: async () => ({
      txid: TXID,
      loc: { id: 1 },
      pixCopiaECola: '00020101-COPIA-E-COLA',
      calendario: { expiracao: 3600, criacao: '2026-01-01T00:00:00Z' },
    }),
    generateQrCode: async () => ({
      qrcode: '00020101-QR',
      imagemQrcode: 'data:image/png;base64,QQ==',
    }),
    ...over,
  } as unknown as EfiClient
}

const input = {
  paymentId: PAYMENT_ID,
  amount: Money.fromCents(100),
  pixKey: 'chave@loja.com',
  idempotencyKey: 'idem-12345678',
}

const subscriptionInput = {
  subscriptionId: PAYMENT_ID,
  planId: '42',
  amount: Money.fromCents(4850),
  itemName: 'Assinatura',
  paymentToken: 'qa-token',
  customer: {
    name: 'Pessoa de Teste',
    cpf: '52998224725',
    email: 'qa@example.test',
    phone: '11999999999',
    birth: '1990-05-10',
  },
  billingAddress: {
    street: 'Rua A',
    number: '100',
    neighborhood: 'Centro',
    zipcode: '01001000',
    city: 'São Paulo',
    state: 'SP',
  },
}

test('two-step com parsers reais confirma preço por GET após ACK perdido sem cancelar ou repetir ativação', async () => {
  const payments = new InMemoryPaymentRepository(),
    subscriptions = new InMemorySubscriptionRepository(payments)
  let price = 4850,
    updates = 0,
    activations = 0
  let body: unknown
  const gateway = new EfiPaymentGateway(
    mockClient({}),
    mockCobrancas({
      prepareSubscription: async () => ({
        data: {
          subscription_id: 25328,
          status: 'new',
          charges: [{ charge_id: 511842, status: 'new' }],
        },
      }),
      activateSubscription: async () => {
        activations++
        return {
          data: {
            subscription_id: 25328,
            status: 'active',
            charge: { id: 511842, status: 'paid' },
            first_execution: '30/11/2026',
          },
        }
      },
      detailCharge: async () => ({
        data: {
          charge_id: 511842,
          total: 4850,
          items: [{ name: 'Assinatura', value: 4850, amount: 1 }],
          payment: { method: 'credit_card' },
          status: 'paid',
          paid_at: '2026-12-02T12:00:00.000Z',
        },
      }),
      detailSubscription: async () => ({
        data: {
          subscription_id: 25328,
          status: 'active',
          value: price,
          plan: { plan_id: 2758, interval: 1 },
          history: [{ charge_id: 511842, status: 'paid', created_at: '2026-11-30 09:00:00' }],
        },
      }),
      updateSubscriptionItems: async (_id, input) => {
        body = input
        updates++
        price = 9700
        throw new EfiGatewayError('Synthetic lost update response', undefined, undefined, 500)
      },
    }),
  )
  const clock = () => new Date('2026-12-02T15:00:00Z')
  const cycles = new HandleSubscriptionNotificationService(
    subscriptions,
    payments,
    gateway,
    new InMemoryWebhookInbox(),
    silentLogger,
    clock,
  )
  const setup = new FirstChargeSetupService(
    subscriptions,
    payments,
    gateway,
    cycles,
    silentLogger,
    clock,
  )
  const parent = SubscriptionAggregate.create({
    consumerId: 'funnel',
    amount: Money.fromCents(9700),
    firstChargeAmountInCents: 4850,
    providerPlanId: '2758',
    intervalMonths: 1,
    card: { brand: 'visa', last4: '4242' },
    idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
  })
  const view = await setup.create(parent, {
    ...subscriptionInput,
    subscriptionId: parent.id,
    planId: '2758',
  })
  expect(view.firstPayment?.status).toBe('PAID')
  expect((await subscriptions.findById(parent.id))?.firstChargePricing?.renewalPriceConfirmed).toBe(
    true,
  )
  expect(body).toEqual([{ name: 'Assinatura', value: 9700, amount: 1 }])
  expect(updates).toBe(1)
  expect(activations).toBe(1)
  expect(payments.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(1)
})

test('RAW oficial one-step charge.id/first_execution atravessa gateway e criação sem perder identidade', async () => {
  const payments = new InMemoryPaymentRepository(),
    subscriptions = new InMemorySubscriptionRepository(payments)
  let creations = 0
  const gateway = new EfiPaymentGateway(
    mockClient({}),
    mockCobrancas({
      createPlan: async () => ({ data: { plan_id: 2758 } }),
      createOneStepSubscription: async () => {
        creations++
        return {
          code: 200,
          data: {
            subscription_id: 25328,
            status: 'active',
            plan: { id: 2758, interval: 1, repeats: null },
            charge: { id: 511842, status: 'waiting', parcel: 1, total: 9700 },
            first_execution: '30/11/2026',
            total: 9700,
            payment: 'credit_card',
          },
        }
      },
      detailCharge: async () => ({
        data: {
          charge_id: 511842,
          status: 'paid',
          total: 9700,
          items: [{ name: 'Assinatura', value: 9700, amount: 1 }],
          payment: { method: 'credit_card' },
          paid_at: '2026-12-02T12:00:00.000Z',
        },
      }),
      detailSubscription: async () => ({
        data: {
          subscription_id: 25328,
          status: 'active',
          plan: { plan_id: 2758, interval: 1 },
          history: [{ charge_id: 511842, status: 'paid', created_at: '2026-11-30 09:00:00' }],
        },
      }),
    }),
  )
  const creation = new CreateSubscriptionService(
    subscriptions,
    payments,
    new InMemorySubscriptionPlanRegistry(),
    gateway,
    new InMemoryIdempotencyStore(),
    { idempotencyTtlSeconds: 3600, idempotencyInFlightTtlSeconds: 120 },
    silentLogger,
  )
  const view = await creation.execute({
    consumerId: 'funnel',
    idempotencyKey: crypto.randomUUID(),
    requestHash: 'official-shape',
    amountInCents: 9700,
    intervalMonths: 1,
    card: { token: 'test-only', brand: 'visa', last4: '4242' },
    customer: {
      name: 'Pessoa de Teste',
      email: 'calendar@example.test',
      document: '52998224725',
      phone: '11999999999',
      birth: '1990-05-10',
      address: subscriptionInput.billingAddress,
    },
  })
  expect(view.firstPayment?.status).toBe('PAID')
  expect((await subscriptions.findById(view.id))?.billingOrigin?.identity).toMatchObject({
    chargeId: '511842',
    source: 'CREATE_RESPONSE',
  })
  const cycles = new HandleSubscriptionNotificationService(
    subscriptions,
    payments,
    gateway,
    new InMemoryWebhookInbox(),
    silentLogger,
    () => new Date('2026-12-02T15:00:00Z'),
  )
  await cycles.handleCycle({ subscriptionId: '25328', chargeId: '511842' })
  if (!view.firstPayment) throw new Error('Missing first payment fixture')
  const paid = await payments.findById(view.firstPayment.id)
  expect(paid?.paidAt?.toISOString()).toBe('2026-12-02T12:00:00.000Z')
  expect(paid?.cycleAccess).toEqual({
    version: 1,
    kind: 'VERIFIED_PERIOD',
    period: { startsAt: '2026-11-30T03:00:00.000Z', endsAt: '2026-12-31T03:00:00.000Z' },
  })
  expect(creations).toBe(1)
  expect(payments.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(1)
})

test('um GET de assinatura entrega leitura tolerante e projeção estrita independentes', async () => {
  let calls = 0
  let raw: unknown = {
    data: {
      subscription_id: 500,
      status: 'active',
      plan: { plan_id: 77, interval: 1 },
      history: [{ charge_id: 900, status: 'paid', created_at: '2027-02-28 09:00:00' }],
    },
  }
  const gateway = new EfiPaymentGateway(
    mockClient({}),
    mockCobrancas({
      detailSubscription: async () => {
        calls++
        return raw
      },
    }),
  )
  const source = await gateway.getSubscription('500')
  expect(calls).toBe(1)
  expect(source.providerSubscriptionId).toBe('500')
  expect(source.billingSource).toEqual({
    providerSubscriptionId: '500',
    providerPlanId: '77',
    intervalMonths: 1,
    charges: [{ chargeId: '900', createdAt: '2027-02-28T12:00:00.000Z' }],
  })
  raw = { data: { status: 'active' } }
  const incomplete = await gateway.getSubscription('500')
  expect(calls).toBe(2)
  expect(incomplete.providerSubscriptionId).toBe('500')
  expect(incomplete.billingSource).toBeUndefined()
})

test.each([
  400, 422, 429, 500,
])('ativação distingue recusa definitiva de resposta ambígua: HTTP %s', async (status) => {
  const gateway = new EfiPaymentGateway(
    mockClient({}),
    mockCobrancas({
      activateSubscription: async () => {
        throw new EfiGatewayError('provider', 'error', undefined, status)
      },
    }),
  )
  await expect(gateway.activateCardSubscription('42', subscriptionInput)).rejects.toBeInstanceOf(
    status === 400 || status === 422 ? SubscriptionActivationRejectedError : EfiGatewayError,
  )
})

test('primeira cobrança prepara sem token e atualização afeta itens, sem desconto recorrente', async () => {
  let prepared: unknown, activated: unknown, updated: unknown
  const gateway = new EfiPaymentGateway(
    mockClient({}),
    mockCobrancas({
      prepareSubscription: async (_id, body) => {
        prepared = body
        return { data: { subscription_id: 42, charges: [{ charge_id: 43 }] } }
      },
      activateSubscription: async (_id, payment) => {
        activated = payment
        return {
          data: {
            subscription_id: 42,
            status: 'active',
            charge: { charge_id: 43, status: 'paid' },
          },
        }
      },
      updateSubscriptionItems: async (_id, items) => {
        updated = items
        return {}
      },
    }),
  )
  expect(await gateway.prepareCardSubscription(subscriptionInput)).toEqual({
    providerSubscriptionId: '42',
    firstChargeId: '43',
  })
  expect(prepared).toMatchObject({ items: [{ value: 4850, amount: 1 }] })
  expect(JSON.stringify(prepared)).not.toContain('qa-token')
  await gateway.activateCardSubscription('42', subscriptionInput)
  expect(activated).toMatchObject({ credit_card: { payment_token: 'qa-token' } })
  expect(JSON.stringify(activated)).not.toContain('discount')
  await gateway.updateSubscriptionAmount('42', Money.fromCents(9700), 'Assinatura')
  expect(updated).toEqual([{ name: 'Assinatura', value: 9700, amount: 1 }])
})

describe('EfiPaymentGateway.createPixCharge', () => {
  test('cria a cobrança com txid determinístico e retorna copia-e-cola/QR', async () => {
    const gw = new EfiPaymentGateway(mockClient({}))
    const out = await gw.createPixCharge(input)
    expect(out.txid).toBe(TXID)
    expect(out.copiaECola).toBe('00020101-QR')
    expect(out.imagemQrcodeBase64).toBeDefined()
  })

  test('txid_duplicado (retry após resposta perdida) → busca a cobrança existente, sem duplicar', async () => {
    let putCalls = 0
    let detailCalls = 0
    const gw = new EfiPaymentGateway(
      mockClient({
        createCharge: (async () => {
          putCalls++
          throw new EfiGatewayError(
            'Campo txid informado já foi utilizado',
            'txid_duplicado',
            undefined,
            409,
          )
        }) as EfiClient['createCharge'],
        detailCharge: (async () => {
          detailCalls++
          return {
            txid: TXID,
            loc: { id: 1 },
            pixCopiaECola: '00020101-EXISTENTE',
            calendario: { expiracao: 3600 },
          }
        }) as EfiClient['detailCharge'],
      }),
    )

    const out = await gw.createPixCharge(input)
    expect(out.txid).toBe(TXID) // reusa o mesmo txid
    expect(putCalls).toBe(1)
    expect(detailCalls).toBe(1) // buscou a existente em vez de falhar
  })

  test('com customer → envia devedor {cpf, nome} (CPF = 11 dígitos, sem máscara)', async () => {
    let sentBody: Record<string, unknown> | undefined
    const gw = new EfiPaymentGateway(
      mockClient({
        createCharge: (async (_txid: string, body: Record<string, unknown>) => {
          sentBody = body
          return {
            txid: TXID,
            loc: { id: 1 },
            pixCopiaECola: '00020101-COPIA-E-COLA',
            calendario: { expiracao: 3600 },
          }
        }) as EfiClient['createCharge'],
      }),
    )
    await gw.createPixCharge({
      ...input,
      customer: { name: 'João da Silva', document: '529.982.247-25' },
    })
    expect(sentBody?.devedor).toEqual({ cpf: '52998224725', nome: 'João da Silva' })
  })

  test('com customer CNPJ (14 dígitos) → devedor usa a chave cnpj', async () => {
    let sentBody: Record<string, unknown> | undefined
    const gw = new EfiPaymentGateway(
      mockClient({
        createCharge: (async (_txid: string, body: Record<string, unknown>) => {
          sentBody = body
          return {
            txid: TXID,
            loc: { id: 1 },
            pixCopiaECola: '00020101-COPIA-E-COLA',
            calendario: { expiracao: 3600 },
          }
        }) as EfiClient['createCharge'],
      }),
    )
    await gw.createPixCharge({
      ...input,
      customer: { name: 'Empresa de Serviços SA', document: '12.345.678/0001-95' },
    })
    expect(sentBody?.devedor).toEqual({ cnpj: '12345678000195', nome: 'Empresa de Serviços SA' })
  })

  test('sem customer → body NÃO tem devedor (comportamento anterior preservado)', async () => {
    let sentBody: Record<string, unknown> | undefined
    const gw = new EfiPaymentGateway(
      mockClient({
        createCharge: (async (_txid: string, body: Record<string, unknown>) => {
          sentBody = body
          return {
            txid: TXID,
            loc: { id: 1 },
            pixCopiaECola: '00020101-COPIA-E-COLA',
            calendario: { expiracao: 3600 },
          }
        }) as EfiClient['createCharge'],
      }),
    )
    await gw.createPixCharge(input)
    expect(sentBody && 'devedor' in sentBody).toBe(false)
  })

  test('erro não relacionado a txid propaga', async () => {
    const gw = new EfiPaymentGateway(
      mockClient({
        createCharge: (async () => {
          throw new EfiGatewayError('Indisponível', 'erro_interno', undefined, 503)
        }) as EfiClient['createCharge'],
      }),
    )
    await expect(gw.createPixCharge(input)).rejects.toBeInstanceOf(EfiGatewayError)
  })

  test('cobrança sem copia-e-cola falha alto (não persiste sucesso sem código pagável)', async () => {
    const gw = new EfiPaymentGateway(
      mockClient({
        createCharge: (async () => ({
          txid: TXID,
          calendario: { expiracao: 3600 },
        })) as EfiClient['createCharge'],
        generateQrCode: (async () => ({})) as EfiClient['generateQrCode'],
      }),
    )
    await expect(gw.createPixCharge(input)).rejects.toBeInstanceOf(EfiGatewayError)
  })
})

function mockCobrancas(over: Partial<EfiCobrancasClient>): EfiCobrancasClient {
  return {
    createOneStepCharge: async () => ({
      data: { charge_id: 777, status: 'approved', total: 3700, installments: 3 },
    }),
    detailCharge: async () => ({ data: { charge_id: 777, status: 'approved', total: 3700 } }),
    getNotification: async () => ({}),
    cancelCharge: async () => ({}),
    ...over,
  } as unknown as EfiCobrancasClient
}

const cardInput = {
  paymentId: PAYMENT_ID,
  amount: Money.fromCents(3700),
  installments: 3,
  paymentToken: 'paytok-abc',
  customer: {
    name: 'João da Silva',
    cpf: '52998224725',
    email: 'joao@example.com',
    phone: '11999998888',
    birth: '1990-05-10',
  },
  billingAddress: {
    street: 'Rua A',
    number: '100',
    neighborhood: 'Centro',
    zipcode: '01001000',
    city: 'São Paulo',
    state: 'SP',
  },
  idempotencyKey: 'idem-card',
}

describe('EfiPaymentGateway.createCardCharge', () => {
  test('approved → PAID, retorna charge_id e parcelas', async () => {
    const gw = new EfiPaymentGateway(mockClient({}), mockCobrancas({}))
    const out = await gw.createCardCharge(cardInput)
    expect(out.providerPaymentId).toBe('777')
    expect(out.status).toBe('PAID')
    expect(out.installments).toBe(3)
    expect(out.totalInCents).toBe(3700n)
  })

  test('unpaid → FAILED', async () => {
    const gw = new EfiPaymentGateway(
      mockClient({}),
      mockCobrancas({
        createOneStepCharge: (async () => ({
          data: { charge_id: 1, status: 'unpaid', total: 3700 },
        })) as EfiCobrancasClient['createOneStepCharge'],
      }),
    )
    const out = await gw.createCardCharge(cardInput)
    expect(out.status).toBe('FAILED')
  })

  test('waiting → PENDING', async () => {
    const gw = new EfiPaymentGateway(
      mockClient({}),
      mockCobrancas({
        createOneStepCharge: (async () => ({
          data: { charge_id: 2, status: 'waiting', total: 3700 },
        })) as EfiCobrancasClient['createOneStepCharge'],
      }),
    )
    const out = await gw.createCardCharge(cardInput)
    expect(out.status).toBe('PENDING')
  })

  test('resposta sem charge_id falha alto', async () => {
    const gw = new EfiPaymentGateway(
      mockClient({}),
      mockCobrancas({
        createOneStepCharge: (async () => ({
          data: { status: 'approved', total: 3700 },
        })) as EfiCobrancasClient['createOneStepCharge'],
      }),
    )
    await expect(gw.createCardCharge(cardInput)).rejects.toBeInstanceOf(EfiGatewayError)
  })

  test('getPixCharge compara o valor PAGO (pix[].valor), não o cobrado', async () => {
    const gw = new EfiPaymentGateway(
      mockClient({
        detailCharge: (async () => ({
          txid: TXID,
          status: 'CONCLUIDA',
          valor: { original: '100.00' },
          // Exemplo da doc oficial: cob de 100.00 paga com 110.00 — o valor
          // efetivamente pago vem em pix[].valor.
          pix: [{ endToEndId: 'E2E1', valor: '110.00', horario: '2026-01-02T10:00:00Z' }],
        })) as EfiClient['detailCharge'],
      }),
    )
    const out = await gw.getPixCharge(TXID)
    expect(out.status).toBe('PAID')
    expect(out.amountInCents).toBe(11000n) // pago, não os 10000 cobrados
    expect(out.paidAt?.toISOString()).toBe('2026-01-02T10:00:00.000Z')
  })

  test('getPixCharge sem pagamento (pix[] vazio) cai no valor cobrado', async () => {
    const gw = new EfiPaymentGateway(
      mockClient({
        detailCharge: (async () => ({
          txid: TXID,
          status: 'ATIVA',
          valor: { original: '100.00' },
        })) as EfiClient['detailCharge'],
      }),
    )
    const out = await gw.getPixCharge(TXID)
    expect(out.status).toBe('PENDING')
    expect(out.amountInCents).toBe(10000n)
    expect(out.paidAt).toBeUndefined()
  })

  test('getCardCharge re-consulta e mapeia approved→PAID (cartão-aware)', async () => {
    const gw = new EfiPaymentGateway(mockClient({}), mockCobrancas({}))
    const out = await gw.getCardCharge('777')
    expect(out.status).toBe('PAID')
    expect(out.amountInCents).toBe(3700n)
  })

  test('EfiGatewayError não serializa o corpo da Efí (PII) em JSON.stringify', () => {
    const err = new EfiGatewayError(
      'Efí [teste]: validação',
      'documento_invalido',
      { violacoes: [{ propriedade: 'devedor.cpf', valor: '11122233344' }] },
      400,
    )
    expect(JSON.stringify(err)).not.toContain('11122233344') // PII não vaza em log acidental
    expect(err.cause).toMatchObject({ violacoes: expect.any(Array) }) // acessível p/ debug
    expect(err.providerCode).toBe('documento_invalido')
    expect(err.status).toBe(400)
  })

  test('sem cliente Cobranças configurado → erro claro', async () => {
    const gw = new EfiPaymentGateway(mockClient({}))
    await expect(gw.createCardCharge(cardInput)).rejects.toBeInstanceOf(EfiGatewayError)
  })

  test('notification GET validates its opaque token before the network and keeps parent identity candidates', async () => {
    let reads = 0
    const gateway = new EfiPaymentGateway(
      mockClient({}),
      mockCobrancas({
        getNotification: async () => {
          reads++
          return {
            code: 200,
            data: [
              { type: 'subscription', identifiers: { subscription_id: 81 }, custom_id: PAYMENT_ID },
            ],
          }
        },
      }),
    )
    for (const token of [
      '',
      '../charge/391',
      '%2e%2e',
      '.',
      'token?query=1',
      'line\ncontrol',
      'x'.repeat(257),
    ])
      await expect(gateway.getNotification(token)).rejects.toBeInstanceOf(
        ProviderCreationEvidenceError,
      )
    expect(reads).toBe(0)
    expect(
      (await gateway.getNotification('7dd52fed-3d0a-42c8-b3fb-fc24f1d75303')).subscriptions,
    ).toEqual([{ subscriptionId: '81', localReference: PAYMENT_ID }])
    expect(reads).toBe(1)
  })
})
