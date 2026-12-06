import {
  PLAN_CHANGE_EXPIRES_AFTER_DAYS,
  PLAN_CHANGE_REMINDER_AFTER_DAYS,
} from '@sistemazero/core/family-plan'
import { CODE_PLAN_PRODUCT_SKU } from '@sistemazero/core/family-tier'
import { saoPauloDayKey } from '@sistemazero/core/time'
import type { Database } from '../db/client'
import { createFunnelRepo, type FunnelRepo } from '../db/repo'
import { type GatewayClient, PLAN_CHANGE_CANCEL_TIMEOUT_MS } from '../lib/gateway-client'
import { formatarPreco, readCommunityMonthlyCents } from './community-price'
import {
  addDays,
  cancelOldAndRecord,
  formatPlanDay,
  makeCompletePlanChanges,
  OLD_CANCEL_RETRY_WINDOW_MS,
  planDisplayName,
} from './family-plan'
import { splitName } from './fulfillment'
import {
  createPlanChangeStore,
  type PlanChangeRow,
  type PlanChangeStore,
} from './member-commerce-store'

/**
 * O ciclo da troca de plano (29/11/2026, Famílias e Escolas, lote 15; contrato
 * `docs/familias-e-escolas/contratos/lote-15-planos.md`, seção 4.2). Roda a cada 10 min em cada
 * réplica: reivindica as linhas com trabalho (`FOR UPDATE SKIP LOCKED` + `lease_until`, numa
 * transação CURTA) e faz as chamadas HTTP fora dela. Seguro com várias réplicas.
 *
 * O que ele faz, por linha:
 * - `scheduling` parado há mais de 2 min (o pedido caiu no meio): repete o cancelamento e põe em
 *   `scheduled`;
 * - `old_cancel` `pending` ou `requested` (no pedido guardado, ou na troca na hora já concluída):
 *   repete o cancelamento com espera crescente; depois de 48 h, `failed` e erro alertável
 *   `funnel.plan_change.old_cancel_failed`;
 * - `paying` parado: confere a compra nova. Paga e concedida → conclui; pagamento encerrado (ou mais
 *   de 26 h sem confirmar) → devolve a `scheduled` (ou fecha como `canceled`, se era na hora);
 * - `scheduled` no dia (a partir das 8 h de São Paulo): o e-mail `plan-change-ready` e, 2 dias
 *   depois, o lembrete;
 * - o pedido guardado sem compra vence 30 dias depois do dia.
 */

type Log = (event: string, meta?: Record<string, unknown>) => void

export const PLAN_CHANGE_CYCLE_INTERVAL_MS = 10 * 60_000
const FIRST_RUN_DELAY_MS = 90_000
/** A reivindicação de uma volta do ciclo (o cancelamento pode levar até 35 s). */
const LEASE_MS = 5 * 60_000
const SCHEDULING_STALE_MS = 2 * 60_000
/** A compra nova parada há mais que isto é conferida no payments. */
const PAYING_CHECK_MS = 30 * 60_000
/** Sem confirmar em 26 h (o payments desfaz a assinatura nova em 24 h): a troca é devolvida. */
export const PAYING_GIVE_UP_MS = 26 * 60 * 60_000
const CLAIM_LIMIT = 50
/** As manhãs: o e-mail da troca pronta sai a partir das 8 h de São Paulo. */
const EMAIL_HOUR = 8

const SAO_PAULO_HOUR = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Sao_Paulo',
  hour: '2-digit',
  hourCycle: 'h23',
})

/** A hora (0 a 23) agora em São Paulo. */
export function saoPauloHour(now: Date): number {
  const hour = SAO_PAULO_HOUR.formatToParts(now).find((part) => part.type === 'hour')?.value
  return Number(hour ?? '0') % 24
}

export interface PlanChangeCycleDeps {
  planChanges: PlanChangeStore
  repo: Pick<FunnelRepo, 'getLead'>
  gateway: GatewayClient
  /** O app Kids: endereço antigo da tela Planos, quando falta o Família. */
  kidsCommunityUrl: string
  /** O app Família (`COMMUNITY_URL`): o link do e-mail leva à Conta › Compras dele. */
  familiaUrl?: string
  log?: Log
  /** Falha de dinheiro: erro alertável (acerto 3). Sem ele, vai ao `log`. */
  alert?: Log
}

export interface PlanChangeCycleReport {
  claimed: number
  expired: number
  emails: number
}

const TERMINAL_PAYMENT = ['FAILED', 'EXPIRED', 'CANCELED', 'REFUNDED']

/** Uma volta do ciclo (exportada para o teste, com o relógio na mão). */
export async function runPlanChangeCycle(
  deps: PlanChangeCycleDeps,
  now: Date = new Date(),
): Promise<PlanChangeCycleReport> {
  const today = saoPauloDayKey(now)
  const expired = await deps.planChanges.expireScheduled(
    addDays(today, -PLAN_CHANGE_EXPIRES_AFTER_DAYS),
    now,
  )
  if (expired > 0) deps.log?.('funnel.plan_change.expired', { count: expired })
  const emailsDue = saoPauloHour(now) >= EMAIL_HOUR
  const rows = await deps.planChanges.claimForCycle({
    now,
    today,
    emailsDue,
    leaseMs: LEASE_MS,
    schedulingStaleMs: SCHEDULING_STALE_MS,
    payingStaleMs: PAYING_CHECK_MS,
    limit: CLAIM_LIMIT,
  })
  const store = { planChanges: deps.planChanges }
  const shared = { gateway: deps.gateway, store, log: deps.log, alert: deps.alert }
  let communityCents: number | null | undefined
  let emails = 0
  for (const claimed of rows) {
    let row: PlanChangeRow | null = claimed
    try {
      // 1. O pedido que caiu no meio: repete o cancelamento (ou só fecha o `scheduling`).
      if (row.status === 'scheduling') {
        row =
          row.oldCancel === 'pending' || row.oldCancel === 'requested'
            ? await cancelOldAndRecord(shared, row, now, {
                status: 'scheduled',
                failedStatus: 'canceled',
              })
            : await deps.planChanges.transition(
                row.id,
                { status: ['scheduling'] },
                { status: 'scheduled' },
              )
      } else if (
        row.fromSubscriptionId &&
        (row.oldCancel === 'pending' || row.oldCancel === 'requested') &&
        (row.mode === 'scheduled' || row.status === 'completed')
      ) {
        // 2. O cancelamento da antiga a repetir, por até 48 h.
        const since = (row.completedAt ?? row.createdAt).getTime()
        if (now.getTime() - since > OLD_CANCEL_RETRY_WINDOW_MS) {
          ;(deps.alert ?? deps.log)?.('funnel.plan_change.old_cancel_failed', {
            changeId: row.id,
            accountId: row.accountId,
            subscriptionId: row.fromSubscriptionId,
            attempts: row.cancelAttempts,
            reason: 'retry-window',
          })
          row = await deps.planChanges.transition(
            row.id,
            { oldCancel: [row.oldCancel] },
            { oldCancel: 'failed', leaseUntil: null },
          )
        } else row = await cancelOldAndRecord(shared, row, now)
      }
      // 3. A compra nova parada.
      if (row?.status === 'paying') row = await checkPaying(deps, row, now)
      // 4. O e-mail da troca pronta e o lembrete.
      if (row?.status === 'scheduled' && emailsDue && row.availableOn && row.availableOn <= today) {
        const reminder = row.notifiedAt !== null
        const due = reminder
          ? row.remindedAt === null &&
            addDays(saoPauloDayKey(row.notifiedAt ?? now), PLAN_CHANGE_REMINDER_AFTER_DAYS) <= today
          : true
        if (due) {
          if (row.toSku !== CODE_PLAN_PRODUCT_SKU && communityCents === undefined)
            communityCents = await readCommunityMonthlyCents(deps.gateway, deps.log)
          const sent = await sendReady(deps, row, reminder, communityCents ?? null, today)
          if (sent) {
            emails++
            row = await deps.planChanges.transition(
              row.id,
              { status: ['scheduled'] },
              reminder ? { remindedAt: now } : { notifiedAt: now },
            )
          }
        }
      }
      // A reivindicação sai (a espera do cancelamento, quando há, já está gravada).
      if (row && row.leaseUntil?.getTime() === claimed.leaseUntil?.getTime())
        await deps.planChanges.transition(row.id, {}, { leaseUntil: null })
    } catch (error) {
      deps.log?.('funnel.plan_change.cycle_row_error', {
        changeId: claimed.id,
        error: error instanceof Error ? error.name : 'unknown',
      })
    }
  }
  return { claimed: rows.length, expired, emails }
}

/**
 * A compra nova (`paying`) parada: paga e concedida → conclui a troca (o `afterGrant` não chegou a
 * rodar); pagamento encerrado, ou sem pagamento e mais de 26 h, ou mais de 26 h sem confirmar →
 * devolve (o `new_lead_id` fica: o pagamento atrasado ainda conclui pelo `afterGrant`).
 */
async function checkPaying(
  deps: PlanChangeCycleDeps,
  row: PlanChangeRow,
  now: Date,
): Promise<PlanChangeRow | null> {
  const stale = now.getTime() - row.updatedAt.getTime() > PAYING_GIVE_UP_MS
  const lead = row.newLeadId ? await deps.repo.getLead(row.newLeadId) : null
  if (lead?.paidAt && lead.membersGrantedAt) {
    await makeCompletePlanChanges({
      gateway: deps.gateway,
      store: { planChanges: deps.planChanges },
      log: deps.log,
      alert: deps.alert,
      now: () => now,
      // Fora de requisição: o prazo cheio.
      cancelTimeoutMs: PLAN_CHANGE_CANCEL_TIMEOUT_MS,
    })(lead)
    return null
  }
  if (lead?.paidAt) return row
  let release = stale
  if (lead?.paymentId) {
    const payment = await deps.gateway.getPayment(lead.paymentId)
    const status = (payment.body as { status?: unknown } | null)?.status
    if (payment.status === 200 && typeof status === 'string' && TERMINAL_PAYMENT.includes(status))
      release = true
    else if (payment.status === 200 && status === 'PAID') release = false
  }
  if (!release || !row.newLeadId) return row
  await deps.planChanges.releasePaying(row.newLeadId)
  deps.log?.('funnel.plan_change.paying_released', {
    changeId: row.id,
    accountId: row.accountId,
    mode: row.mode,
    stale,
  })
  return null
}

/** O e-mail `plan-change-ready` (seção 9.5), idempotente por troca e envio. */
async function sendReady(
  deps: PlanChangeCycleDeps,
  row: PlanChangeRow,
  reminder: boolean,
  communityCents: number | null,
  today: string,
): Promise<boolean> {
  const { firstName } = splitName(row.contactName)
  // A troca de plano mora na Conta do Família (corte da área dos pais, fase 2).
  const link = deps.familiaUrl
    ? new URL('/conta/compras', deps.familiaUrl).href
    : new URL(
        `/login/responsavel?next=${encodeURIComponent('/pais/conta/planos')}`,
        deps.kidsCommunityUrl,
      ).href
  const result = await deps.gateway.sendMessage(
    {
      channel: 'email',
      templateKey: 'plan-change-ready',
      recipient: { name: firstName, email: row.contactEmail },
      variables: {
        nome: firstName,
        plano: planDisplayName(row.toSku, communityCents, formatarPreco),
        data: row.availableOn ? formatPlanDay(row.availableOn, today) : '',
        link,
      },
    },
    `plan-change-ready:${row.id}:${reminder ? 2 : 1}`,
  )
  const ok = result.status >= 200 && result.status < 300
  deps.log?.(ok ? 'funnel.plan_change.ready_sent' : 'funnel.plan_change.ready_not_sent', {
    changeId: row.id,
    reminder,
    status: result.status,
  })
  return ok
}

let started = false
let running = false

/**
 * Liga o ciclo uma vez por processo (como a retenção, `db/retention.ts`): primeira volta fora do
 * caminho do boot, depois a cada 10 min, timers com `unref`. Uma volta não começa enquanto a
 * anterior roda. Erro é registrado e NUNCA derruba o servidor.
 */
export function startPlanChangeCycle(
  db: Database,
  deps: Omit<PlanChangeCycleDeps, 'planChanges' | 'repo'>,
  log?: Log,
): void {
  if (started) return
  started = true
  const cycle: PlanChangeCycleDeps = {
    ...deps,
    log: deps.log ?? log,
    planChanges: createPlanChangeStore(db),
    repo: createFunnelRepo(db),
  }
  const run = async () => {
    if (running) return
    running = true
    try {
      const report = await runPlanChangeCycle(cycle)
      if (report.claimed > 0 || report.expired > 0) log?.('funnel.plan_change.cycle', { ...report })
    } catch (error) {
      log?.('funnel.plan_change.cycle_error', {
        message: error instanceof Error ? error.message : String(error),
      })
    } finally {
      running = false
    }
  }
  setTimeout(run, FIRST_RUN_DELAY_MS).unref?.()
  setInterval(run, PLAN_CHANGE_CYCLE_INTERVAL_MS).unref?.()
}
