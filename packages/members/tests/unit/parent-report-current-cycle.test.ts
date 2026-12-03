/** Synthetic purpose/facts/Messaging ports, real orchestration, source capture and command builder. */
import { expect, test } from 'bun:test'
import type {
  ParentReportAcceptanceCommand,
  ParentReportAcceptanceReceipt,
  ParentReportAcceptRequest,
  ParentReportIntentLocator,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import {
  parentReportIntentKey,
  parentReportWeekBounds,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import { SendCurrentParentReportsService } from '../../src/application/parent-report/send-current-parent-reports.service'
import { ParentReportAcceptanceFailure } from '../../src/domain/ports/parent-report-acceptance.port'
import { silentLogger } from '../fakes/in-memory'
import {
  REPORT_AT,
  REPORT_WEEK,
  reportAuthorization,
  reportChild,
  reportFacts,
  reportReceipt,
  reportRecipient,
} from '../support/parent-report-current-fixture'

function fixture(sizes = [1]) {
  let now = REPORT_AT,
    pageSize = 100,
    mode: 'normal' | 'ack_lost' | 'conflict' | 'unknown' = 'normal'
  const groups = sizes
      .map((size) => {
        const recipient = reportRecipient(),
          children = Array.from({ length: size }, () => reportChild()).sort((a, b) =>
            a.identity.profileId.localeCompare(b.identity.profileId),
          )
        return {
          recipient,
          children,
          facts: children.map((child) => reportFacts(child.identity.profileId)),
        }
      })
      .sort((a, b) => a.recipient.accountId.localeCompare(b.recipient.accountId)),
    receipts = new Map<string, ParentReportAcceptanceReceipt>(),
    requests: ParentReportAcceptRequest[] = [],
    disabled = new Set<string>(),
    broken = new Set<string>(),
    logs: unknown[] = []
  let reads = 0,
    authorityCalls = 0
  const source = new SendCurrentParentReportsService({
    clock: () => new Date(now),
    options: { dow: 5, hour: 17, batchLimit: 2, kidsUrl: 'https://kids.example.invalid' },
    logger: {
      ...silentLogger,
      warn: (...args) => {
        logs.push(args)
      },
      info: (...args) => {
        logs.push(args)
      },
    },
    authority: {
      candidates: async (query) => {
        const all = groups.flatMap((group) =>
            group.children.map((child) => ({
              guardianId: group.recipient.accountId,
              profileId: child.identity.profileId,
            })),
          ),
          after = query.after,
          remaining = after
            ? all.filter(
                (pair) =>
                  `${pair.guardianId}:${pair.profileId}` > `${after.guardianId}:${after.profileId}`,
              )
            : all,
          candidates = remaining.slice(0, Math.min(query.limit, pageSize))
        return {
          candidates,
          nextCursor: remaining.length > candidates.length ? (candidates.at(-1) ?? null) : null,
        }
      },
      authorize: async (request) => {
        authorityCalls++
        if (broken.has(request.guardianId)) throw new Error('protected child text')
        const group = groups.find((value) => value.recipient.accountId === request.guardianId)
        if (!group) throw new Error('Unknown synthetic guardian')
        return reportAuthorization(
          request,
          group.recipient,
          group.children.filter((child) => request.profileIds.includes(child.identity.profileId)),
        )
      },
    },
    facts: {
      read: async (scope, input) => {
        scope.assertCurrent()
        reads++
        expect(input.observedAt).toBe(scope.request.window.checkedAt)
        const group = groups.find(
          (value) => value.recipient.accountId === scope.recipient.accountId,
        )
        if (!group) throw new Error('Synthetic group absent')
        return {
          disabled: disabled.has(group.recipient.accountId),
          facts: disabled.has(group.recipient.accountId) ? [] : group.facts,
        }
      },
    },
    acceptance: {
      status: async (locator) =>
        receipts.get(parentReportIntentKey(locator)) ?? {
          state: 'not_found',
          admissionExpiresAt: parentReportWeekBounds(locator.weekKey).to,
        },
      accept: async (input) => {
        requests.push(structuredClone(input))
        if (mode === 'unknown') throw new ParentReportAcceptanceFailure('unavailable')
        const command: ParentReportAcceptanceCommand =
            mode === 'conflict'
              ? {
                  ...input.command,
                  variables: {
                    ...input.command.variables,
                    resumo: 'Outro snapshot autorizado venceu primeiro.',
                  },
                }
              : input.command,
          receipt = reportReceipt(command, now)
        receipts.set(parentReportIntentKey(command), receipt)
        if (mode === 'ack_lost') throw new ParentReportAcceptanceFailure('unavailable')
        if (mode === 'conflict') throw new ParentReportAcceptanceFailure('conflict')
        return receipt
      },
    },
  })
  return {
    source,
    groups,
    receipts,
    requests,
    disabled,
    broken,
    logs,
    counts: () => ({ reads, authorityCalls }),
    time: (at: number) => {
      now = at
    },
    pageSize: (size: number) => {
      pageSize = size
    },
    mode: (value: typeof mode) => {
      mode = value
    },
  }
}
const locator = (f: ReturnType<typeof fixture>): ParentReportIntentLocator => ({
  guardian: {
    accountId: f.groups[0].recipient.accountId,
    generationCreatedAt: f.groups[0].recipient.generationCreatedAt,
  },
  weekKey: REPORT_WEEK,
})

test('candidato vem de guarda, não atividade/compra; aceite não é sent e calendário SP só semana corrente', async () => {
  const f = fixture()
  f.time(Date.parse('2026-12-04T19:59:00Z'))
  expect((await f.source.runCycle()).accepted).toBe(0)
  f.time(REPORT_AT)
  const result = await f.source.runCycle()
  expect(result).toEqual({ accepted: 1, recovered: 0, skipped: 0, pending: 0, failed: 0 })
  expect(Object.hasOwn(result, 'sent')).toBe(false)
  expect(f.requests[0].command.report.observedAt).toBe(f.requests[0].window.checkedAt)
  expect(f.requests[0].command.report.from).toBe(parentReportWeekBounds(REPORT_WEEK).from)
  expect((await f.source.runCycle()).skipped).toBe(1)
  expect(f.requests).toHaveLength(1)
  f.time(Date.parse('2026-12-07T04:00:00Z'))
  expect((await f.source.runCycle()).accepted).toBe(0)
})
test('grupo cruza páginas sem truncar e varredura passa200 guardiões apesar de erro no primeiro', async () => {
  const split = fixture([6])
  split.pageSize(2)
  expect((await split.source.runCycle()).accepted).toBe(1)
  expect(split.requests[0].command.children).toHaveLength(6)
  const many = fixture(Array.from({ length: 205 }, () => 1))
  many.broken.add(many.groups[0].recipient.accountId)
  const result = await many.source.runCycle()
  expect(result.accepted).toBe(204)
  expect(result.failed).toBe(1)
  expect(many.requests.at(-1)?.command.guardian.accountId).toBe(
    many.groups.at(-1)?.recipient.accountId,
  )
})
test('grupo excedente não envia100 primeiros; opt-out é recusa explícita sem resumo', async () => {
  const overflow = fixture([101, 1])
  const result = await overflow.source.runCycle()
  expect(result.pending).toBe(1)
  expect(result.accepted).toBe(1)
  expect(overflow.requests[0].command.children).toHaveLength(1)
  const disabled = fixture()
  disabled.disabled.add(disabled.groups[0].recipient.accountId)
  expect((await disabled.source.runCycle()).skipped).toBe(1)
  expect(disabled.requests).toHaveLength(0)
})
test('ACK perdido e409 reconhecem vencedor por mesmo locator sem comparar hash perdedor ou reenviar', async () => {
  for (const mode of ['ack_lost', 'conflict'] as const) {
    const f = fixture()
    f.mode(mode)
    expect((await f.source.runCycle()).recovered).toBe(1)
    expect(f.receipts.has(parentReportIntentKey(locator(f)))).toBe(true)
    expect((await f.source.runCycle()).skipped).toBe(1)
    expect(f.requests).toHaveLength(1)
  }
})
test('not_found após UNKNOWN permite candidato novo ao primeiro aceite, nunca altera mensagem aceita', async () => {
  const f = fixture()
  f.mode('unknown')
  expect((await f.source.runCycle()).pending).toBe(1)
  f.groups[0].facts[0].week.lessonsCompleted = 1
  f.time(REPORT_AT + 10000)
  f.mode('normal')
  expect((await f.source.runCycle()).accepted).toBe(1)
  expect(f.requests).toHaveLength(2)
  expect(parentReportIntentKey(f.requests[0].command)).toBe(
    parentReportIntentKey(f.requests[1].command),
  )
  expect(f.requests[0].command.report.observedAt).not.toBe(f.requests[1].command.report.observedAt)
  expect(f.requests[0].command.variables.resumo).not.toBe(f.requests[1].command.variables.resumo)
  const winner = f.receipts.get(parentReportIntentKey(locator(f)))
  f.groups[0].facts[0].week.lessonsCompleted = 999
  expect((await f.source.runCycle()).skipped).toBe(1)
  expect(f.receipts.get(parentReportIntentKey(locator(f)))).toEqual(winner)
  expect(f.requests).toHaveLength(2)
})
test('dados faltantes ou fonte indisponível não produzem zero nem log protegido', async () => {
  const f = fixture()
  f.groups[0].facts.length = 0
  expect((await f.source.runCycle()).failed).toBe(1)
  expect(f.requests).toHaveLength(0)
  f.broken.add(f.groups[0].recipient.accountId)
  await f.source.runCycle()
  expect(JSON.stringify(f.logs)).not.toContain('protected child text')
  expect(JSON.stringify(f.logs)).not.toContain('current-parent@example')
})
