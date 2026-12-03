import { expect, test } from 'bun:test'
import * as Sentry from '@sentry/bun'
import type { Logger } from '@sistemazero/core/logging'
import { DrizzleQueryError } from 'drizzle-orm/errors'
import { databaseErrorForTelemetry } from '../../src/infrastructure/observability/database-error'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'

test('erro SQL inesperado não inclui comando nem parâmetros restritos nos logs HTTP', () => {
  const secret = 'DADO_RESTRITO_QA\n    at justificativa_privada_QA'
  const query = 'insert into private_notes (note) values ($1)'
  const error = new DrizzleQueryError(query, [secret], new Error(`Detalhe privado: ${secret}`))
  const events: unknown[] = []
  const logger: Logger = {
    debug() {},
    info() {},
    warn() {},
    error: (message, context) => {
      events.push({ message, context })
    },
  }
  const result = buildErrorResponse({ code: 'UNKNOWN', error, logger })
  expect(result).toMatchObject({ status: 500, body: { error: { code: 'INTERNAL_ERROR' } } })
  expect(JSON.stringify(result)).not.toContain('DADO_RESTRITO_QA')
  expect(JSON.stringify(events)).not.toContain('DADO_RESTRITO_QA')
  expect(JSON.stringify(events)).not.toContain('justificativa_privada_QA')
  expect(JSON.stringify(events)).not.toContain(query)
})

test('causa SQL em wrapper ou AggregateError não segue na exceção entregue ao SDK', () => {
  const query = new DrizzleQueryError('select private_QA', ['SEGREDO_QA'])
  const wrappers = [
    new Error('falha externa', { cause: query }),
    new AggregateError([query], 'falhas'),
  ]
  for (const wrapper of wrappers) {
    const safe = databaseErrorForTelemetry(wrapper)
    expect(safe).toBeInstanceOf(Error)
    if (!(safe instanceof Error)) throw new Error('Erro seguro ausente.')
    expect(safe.name).toBe('DatabaseError')
    expect(safe.cause).toBeUndefined()
    expect('errors' in safe).toBe(false)
    expect('query' in safe).toBe(false)
    expect('params' in safe).toBe(false)
    expect(JSON.stringify(safe)).not.toContain('SEGREDO_QA')
  }
})

test('stack divergente nunca vira fallback para cabeçalho privado', () => {
  const query = new DrizzleQueryError('select private_QA', ['SEGREDO_QA'])
  query.stack = 'cabeçalho diferente SEGREDO_QA\n    at cabecalho_privado_QA'
  const safe = databaseErrorForTelemetry(query)
  if (!(safe instanceof Error)) throw new Error('Erro seguro ausente.')
  expect(safe.stack?.includes('SEGREDO_QA')).toBe(false)
  expect(safe.stack?.includes('cabecalho_privado_QA')).toBe(false)
})

test('cadeia circular termina; exceções sem banco conservam identidade e diagnóstico', () => {
  const plain = new Error('Falha de exemplo')
  plain.cause = plain
  expect(databaseErrorForTelemetry(plain)).toBe(plain)
  expect(databaseErrorForTelemetry('falha')).toBe('falha')
  const query = new DrizzleQueryError('select private_QA', ['SEGREDO_QA'], plain)
  plain.cause = query
  const safe = databaseErrorForTelemetry(plain)
  expect(safe).not.toBe(plain)
  if (!(safe instanceof Error)) throw new Error('Erro seguro ausente.')
  expect(safe.cause).toBeUndefined()
})

test('SDK real serializa o erro HTTP sem comando, parâmetros ou causa privada', async () => {
  const sent: unknown[] = []
  const previousClient = Sentry.getClient()
  const client = new Sentry.NodeClient({
    dsn: 'https://public@example.invalid/1',
    transport: () => ({
      send: async (envelope) => {
        sent.push(envelope)
        return { statusCode: 200 }
      },
      flush: async () => true,
    }),
    integrations: [Sentry.linkedErrorsIntegration(), Sentry.extraErrorDataIntegration()],
    stackParser: Sentry.defaultStackParser,
    sendClientReports: false,
  })
  try {
    await Sentry.withScope(async (scope) => {
      scope.setClient(client)
      client.init()
      const error = new DrizzleQueryError(
        'select private_command_QA',
        ['SEGREDO_WIRE_QA'],
        new Error('CAUSA_PRIVADA_WIRE_QA'),
      )
      const logger: Logger = { debug() {}, info() {}, warn() {}, error() {} }
      buildErrorResponse({ code: 'UNKNOWN', error, logger })
      expect(await client.flush(3000)).toBe(true)
      const payload = JSON.stringify(sent)
      expect(sent.length).toBeGreaterThan(0)
      expect(payload).toContain('DatabaseError')
      expect(payload).not.toContain('SEGREDO_WIRE_QA')
      expect(payload).not.toContain('CAUSA_PRIVADA_WIRE_QA')
      expect(payload).not.toContain('private_command_QA')
    })
    expect(Sentry.getClient()).toBe(previousClient)
  } finally {
    await client.close(1000)
  }
})
