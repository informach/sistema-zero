import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { familyAnnualNoticeDue } from '@sistemazero/core/family-commerce'
import type { GatewayClient, SendMessageInput } from '../../src/lib/gateway-client'
import {
  type AnnualNoticeCandidate,
  type AnnualNoticeClaim,
  type AnnualNoticeDeps,
  createAnnualRenewalNotices,
  gatewayAnnualNoticeRecipients,
} from '../../src/server/family-order/annual-notices'

// Proposta Família, "Plano de 12 meses": aviso 30 e 7 dias antes do fim, com novo aceite.
const END = '2027-01-15T15:00:00.000Z'
const ACCOUNT = '00000000-0000-4000-8000-0000000000aa'
const candidate = (overrides: Partial<AnnualNoticeCandidate> = {}): AnnualNoticeCandidate => ({
  orderId: '00000000-0000-4000-8000-000000000001',
  componentId: '00000000-0000-4000-8000-000000000002',
  accountId: ACCOUNT,
  periodEnd: END,
  sentDays: [],
  ...overrides,
})

function harness(
  rows: AnnualNoticeCandidate[],
  options: {
    delivered?: boolean
    current?: (claim: AnnualNoticeClaim, at: Date) => Promise<boolean>
  } = {},
) {
  let now = new Date('2026-12-16T13:00:00.000Z') // 10 h em São Paulo, D-30
  const sent: Array<{ input: SendMessageInput; key: string }> = []
  const recorded: unknown[] = []
  const logs: string[] = []
  const queries: Array<{ now: Date; until: Date; limit: number }> = []
  const deps: AnnualNoticeDeps = {
    store: {
      async candidates(input) {
        queries.push(input)
        return rows
      },
      async claim(input) {
        queries.push(input)
        return rows.flatMap((row) => {
          const noticeDays = familyAnnualNoticeDue({
            periodEnd: row.periodEnd,
            now: input.now,
            sent: row.sentDays,
          })
          return noticeDays === null
            ? []
            : [
                {
                  ...row,
                  noticeDays,
                  leaseToken: randomUUID(),
                  leaseUntil: new Date(input.now.getTime() + input.leaseMs).toISOString(),
                  attempt: 1,
                },
              ]
        })
      },
      async current(claim, at) {
        return options.current ? options.current(claim, at) : true
      },
      async finish(claim: AnnualNoticeClaim, input) {
        if (input.outcome === 'sent')
          recorded.push({
            orderId: claim.orderId,
            componentId: claim.componentId,
            noticeDays: claim.noticeDays,
            periodEnd: claim.periodEnd,
            sentAt: input.at,
          })
        return true
      },
    },
    async recipients(ids) {
      return new Map(
        ids
          .filter((id) => id === ACCOUNT)
          .map((id) => [id, { email: 'a@example.invalid', firstName: 'Ana' }]),
      )
    },
    async send(input, key) {
      sent.push({ input, key })
      return options.delivered ?? true
    },
    accountUrl: 'https://familia.example.invalid/conta',
    clock: () => now,
    log: (message) => logs.push(message),
  }
  return {
    run: createAnnualRenewalNotices(deps),
    sent,
    recorded,
    logs,
    queries,
    at(iso: string) {
      now = new Date(iso)
    },
  }
}

describe('avisos do plano de 12 meses', () => {
  test('manda o aviso de 30 dias para quem comprou, com a data do fim e a conta', async () => {
    const h = harness([candidate()])
    expect(await h.run()).toBe(1)
    expect(h.queries[0]?.until.toISOString()).toBe('2027-01-16T13:00:00.000Z')
    expect(h.sent).toEqual([
      {
        key: `annual-renewal:${candidate().orderId}:${candidate().componentId}:30`,
        input: {
          channel: 'email',
          templateKey: 'family-annual-renewal-notice',
          recipient: { name: 'Ana', email: 'a@example.invalid' },
          variables: {
            nome: 'Ana',
            dias: '30',
            data: '15/01/2027',
            link: 'https://familia.example.invalid/conta',
          },
        },
      },
    ])
    expect(h.recorded).toEqual([
      {
        orderId: candidate().orderId,
        componentId: candidate().componentId,
        noticeDays: 30,
        periodEnd: END,
        sentAt: new Date('2026-12-16T13:00:00.000Z'),
      },
    ])
  })

  test('FAM-37: fonte atual falha sem enviar, sem ausência fictícia nem ACK', async () => {
    const h = harness([candidate()], {
      current: async () => {
        throw new Error('Fonte SQL indisponível')
      },
    })
    const error = await h.run().then(
      () => null,
      (error: unknown) => error,
    )
    expect(error instanceof Error && error.message).toBe('Fonte SQL indisponível')
    expect(h.sent).toHaveLength(0)
    expect(h.recorded).toHaveLength(0)
  })

  test('FAM-37: lease que vence na rechecagem e retrocesso do relógio impedem send', async () => {
    for (const after of ['2026-12-16T13:05:00.000Z', '2026-12-16T12:59:59.000Z']) {
      const h: ReturnType<typeof harness> = harness([candidate()], {
        current: async () => {
          h.at(after)
          return true
        },
      })
      expect(await h.run()).toBe(0)
      expect(h.sent).toHaveLength(0)
      expect(h.recorded).toHaveLength(0)
      expect(h.logs).toEqual(['family_order.annual_notice_lease_expired'])
    }
  })

  test('só sai das 8 h às 21 h de São Paulo e no máximo uma volta a cada 10 minutos', async () => {
    const h = harness([candidate()])
    h.at('2026-12-16T10:30:00.000Z') // 7h30 em São Paulo
    expect(await h.run()).toBe(0)
    h.at('2026-12-17T00:30:00.000Z') // 21h30
    expect(await h.run()).toBe(0)
    expect(h.queries).toHaveLength(0)
    h.at('2026-12-17T11:00:00.000Z')
    expect(await h.run()).toBe(1)
    h.at('2026-12-17T11:05:00.000Z')
    expect(await h.run()).toBe(0)
    expect(h.queries).toHaveLength(1)
  })

  test('aviso já enviado ou ainda não devido não sai; o de 7 dias vem depois do de 30', async () => {
    const h = harness([candidate({ sentDays: [30] })])
    expect(await h.run()).toBe(0)
    expect(h.sent).toEqual([])
    h.at('2027-01-08T13:00:00.000Z')
    expect(await h.run()).toBe(1)
    expect(h.sent[0]?.key.endsWith(':7')).toBe(true)
    expect(h.sent[0]?.input.variables?.dias).toBe('7')
  })

  test('sem contato ou com envio recusado não registra, e tenta de novo na volta seguinte', async () => {
    const lost = harness([candidate({ accountId: '00000000-0000-4000-8000-0000000000bb' })])
    expect(await lost.run()).toBe(0)
    expect(lost.sent).toEqual([])
    expect(lost.logs).toEqual(['family_order.annual_notice_without_recipient'])
    const refused = harness([candidate()], { delivered: false })
    expect(await refused.run()).toBe(0)
    expect(refused.recorded).toEqual([])
    expect(refused.logs).toEqual(['family_order.annual_notice_not_sent'])
    refused.at('2026-12-16T13:10:00.000Z')
    expect(await refused.run()).toBe(0)
    expect(refused.sent).toHaveLength(2)
  })
})

describe('contatos pelo Auth', () => {
  test('lê em lotes de 100, ignora contato ilegível e cumprimenta a família sem primeiro nome', async () => {
    const calls: Array<{ path: string; body: unknown }> = []
    const gateway = {
      async postSigned(path: string, body: { ids: string[] }) {
        calls.push({ path, body })
        return {
          status: 200,
          body: {
            users: body.ids.map((id, index) =>
              index === 0
                ? { id, email: 'sem-arroba', firstName: 'X' }
                : { id, email: `${index}@example.invalid`, firstName: index === 1 ? ' ' : 'Bia' },
            ),
          },
        }
      },
    } as unknown as GatewayClient
    const ids = Array.from({ length: 150 }, (_, i) => `id-${i}`)
    const found = await gatewayAnnualNoticeRecipients(gateway)(ids)
    expect(calls.map((call) => call.path)).toEqual([
      '/auth/internal/users/emails',
      '/auth/internal/users/emails',
    ])
    expect(calls.map((call) => (call.body as { ids: string[] }).ids.length)).toEqual([100, 50])
    expect(found.has('id-0')).toBe(false)
    expect(found.get('id-1')).toEqual({ email: '1@example.invalid', firstName: 'família' })
    expect(found.get('id-2')?.firstName).toBe('Bia')
    expect(found.size).toBe(148)
  })

  test('falha do Auth interrompe a volta em vez de fingir que ninguém comprou', async () => {
    const gateway = {
      async postSigned() {
        return { status: 503, body: null }
      },
    } as unknown as GatewayClient
    await expect(gatewayAnnualNoticeRecipients(gateway)(['a'])).rejects.toThrow()
  })
})
