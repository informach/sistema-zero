import { describe, expect, test } from 'bun:test'
import { familyOrderCycleTick } from '../../src/server/family-order/cycle-runner'

describe('P1-05: filas de entrega e recuperação financeira independentes', () => {
  test('consulta canônica pendente não segura crédito/entrega nem sobrepõe a própria fila', async () => {
    const recovery = Promise.withResolvers<void>(),
      finished = Promise.withResolvers<void>()
    const rounds = [Promise.withResolvers<void>(), Promise.withResolvers<void>()]
    let deliveries = 0,
      credits = 0,
      lookups = 0
    const tick = familyOrderCycleTick(
      {
        runCycle: async () => {
          deliveries++
          return 1
        },
        runFinancialCycle: async () => {
          credits++
          return 1
        },
        runPaymentRecoveryCycle: async () => {
          lookups++
          await recovery.promise
          return 1
        },
      },
      (event) => {
        if (event === 'family_order.financial_cycle') rounds[credits - 1]?.resolve()
        if (event === 'family_order.payment_recovery_cycle') finished.resolve()
      },
    )
    try {
      tick()
      await rounds[0]?.promise
      tick()
      await rounds[1]?.promise
      expect(deliveries).toBe(2)
      expect(credits).toBe(2)
      expect(lookups).toBe(1)
    } finally {
      recovery.resolve()
      await finished.promise
    }
  })
  test('Payments pendente não bloqueia entregas novas nem cria retomadas sobrepostas', async () => {
    const credit = Promise.withResolvers<void>()
    const financialFinished = Promise.withResolvers<void>()
    const deliveries = [Promise.withResolvers<void>(), Promise.withResolvers<void>()]
    let delivered = 0
    let attempts = 0
    const tick = familyOrderCycleTick(
      {
        runPaymentRecoveryCycle: async () => 0,
        runCycle: async () => {
          deliveries[delivered]?.resolve()
          delivered++
          return 1
        },
        runFinancialCycle: async () => {
          attempts++
          await credit.promise
          return 1
        },
      },
      (event) => {
        if (event === 'family_order.financial_cycle') financialFinished.resolve()
      },
    )
    try {
      tick()
      await deliveries[0]?.promise
      expect(delivered).toBe(1)
      expect(attempts).toBe(1)
      tick()
      await deliveries[1]?.promise
      expect(delivered).toBe(2)
      expect(attempts).toBe(1)
    } finally {
      credit.resolve()
      await financialFinished.promise
    }
  })

  test('uma entrega pendente não impede o financeiro e cada fila conserva seu próprio controle', async () => {
    const delivery = Promise.withResolvers<void>()
    const deliveryFinished = Promise.withResolvers<void>()
    const finances = [Promise.withResolvers<void>(), Promise.withResolvers<void>()]
    let deliveries = 0
    let attempts = 0
    const tick = familyOrderCycleTick(
      {
        runPaymentRecoveryCycle: async () => 0,
        runCycle: async () => {
          deliveries++
          await delivery.promise
          return 1
        },
        runFinancialCycle: async () => {
          finances[attempts]?.resolve()
          attempts++
          return 1
        },
      },
      (event) => {
        if (event === 'family_order.cycle') deliveryFinished.resolve()
      },
    )
    try {
      tick()
      await finances[0]?.promise
      tick()
      await finances[1]?.promise
      expect(deliveries).toBe(1)
      expect(attempts).toBe(2)
    } finally {
      delivery.resolve()
      await deliveryFinished.promise
    }
  })

  test('erro financeiro é registrado e libera sua fila para a próxima rodada', async () => {
    const failed = Promise.withResolvers<void>()
    let attempts = 0
    let deliveries = 0
    const events: string[] = []
    const tick = familyOrderCycleTick(
      {
        runPaymentRecoveryCycle: async () => 0,
        runCycle: async () => {
          deliveries++
          return 1
        },
        runFinancialCycle: async () => {
          attempts++
          throw new Error('Payments indisponível.')
        },
      },
      (event) => {
        events.push(event)
        if (event === 'family_order.financial_cycle_error') failed.resolve()
      },
    )
    tick()
    await failed.promise
    tick()
    expect(attempts).toBe(2)
    expect(deliveries).toBe(2)
    expect(events).toContain('family_order.financial_cycle_error')
  })
})

describe('proposta Família: avisos do plano de 12 meses no mesmo relógio', () => {
  test('a fila extra roda com trava própria e o erro dela não para as outras', async () => {
    const notice = Promise.withResolvers<number>()
    const failed = Promise.withResolvers<void>()
    const logged = Promise.withResolvers<void>()
    const events: string[] = []
    let notices = 0,
      deliveries = 0
    const tick = familyOrderCycleTick(
      {
        runCycle: async () => {
          deliveries++
          return 0
        },
        runFinancialCycle: async () => 0,
        runPaymentRecoveryCycle: async () => 0,
      },
      (event) => {
        events.push(event)
        if (event === 'family_order.annual_notice_cycle') logged.resolve()
        if (event === 'family_order.annual_notice_cycle_error') failed.resolve()
      },
      [
        {
          event: 'family_order.annual_notice_cycle',
          run: () => {
            notices++
            return notices === 1 ? notice.promise : Promise.reject(new Error('Auth fora do ar'))
          },
        },
      ],
    )
    tick()
    tick()
    expect(notices).toBe(1)
    notice.resolve(2)
    await logged.promise
    tick()
    await failed.promise
    expect(notices).toBe(2)
    // O segundo toque chegou com a entrega ainda em curso; o terceiro roda mesmo com o erro do aviso.
    expect(deliveries).toBe(2)
    expect(events).toEqual([
      'family_order.annual_notice_cycle',
      'family_order.annual_notice_cycle_error',
    ])
  })
})
