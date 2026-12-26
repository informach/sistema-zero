import { expect, mock, test } from 'bun:test'
import { reportWhatsAppStatus } from '../../src/infrastructure/observability/whatsapp-status'

function fixture(connected: number, due = 1) {
  const logger = { info: mock(), warn: mock() }
  const metrics = {
    getWhatsAppInstances: async () => ({ registered: 2, enabled: 1, connected }),
    getMetrics: mock(async () => ({
      whatsappDue: due,
      whatsappOldestDueAgeSeconds: due ? 80 : null,
    })),
  }
  return { logger, metrics }
}

test('com conexão e gateway configurado dispensa leitura da fila', async () => {
  const { logger, metrics } = fixture(1)
  await reportWhatsAppStatus(metrics, logger, true)
  expect(metrics.getMetrics).not.toHaveBeenCalled()
  expect(logger.warn).not.toHaveBeenCalled()
  expect(logger.info).toHaveBeenCalledWith('whatsapp.connected', {
    configured: true,
    registered: 2,
    enabled: 1,
    connected: 1,
  })
})

for (const configured of [false, true]) {
  test(`fila vencida sem canal alerta com totais, gateway configurado = ${configured}`, async () => {
    const connected = configured ? 0 : 1
    const { logger, metrics } = fixture(connected)
    await reportWhatsAppStatus(metrics, logger, configured)
    expect(logger.warn).toHaveBeenCalledWith('whatsapp.queue.blocked', {
      configured,
      registered: 2,
      enabled: 1,
      connected,
      whatsappDue: 1,
      whatsappOldestDueAgeSeconds: 80,
    })
  })
}

test('sem pendência não dispara alarme', async () => {
  const { logger, metrics } = fixture(0, 0)
  await reportWhatsAppStatus(metrics, logger, true)
  expect(logger.warn).not.toHaveBeenCalled()
})

test('erro do banco não interrompe o serviço e não vaza o erro', async () => {
  const { logger, metrics } = fixture(0)
  metrics.getWhatsAppInstances = async () => {
    throw Error('privado')
  }
  await reportWhatsAppStatus(metrics, logger, true)
  expect(logger.warn.mock.calls).toEqual([['whatsapp.status.failed']])
})

test('restrição por destino exige staging e número completo válido', async () => {
  const { loadEnv } = await import('../../src/infrastructure/config/env')
  const input = {
    DATABASE_URL: 'postgres://localhost/db_test',
    WA_TEST_RECIPIENT: '5511999999999',
    RAILWAY_ENVIRONMENT_NAME: 'staging',
  }
  expect(loadEnv(input).WA_TEST_RECIPIENT).toBe(input.WA_TEST_RECIPIENT)
  for (const name of [undefined, 'production'])
    expect(() => loadEnv({ ...input, RAILWAY_ENVIRONMENT_NAME: name })).toThrow('apenas em staging')
  for (const number of ['', '9999', 'errado'])
    expect(() => loadEnv({ ...input, WA_TEST_RECIPIENT: number })).toThrow('WA_TEST_RECIPIENT')
})
