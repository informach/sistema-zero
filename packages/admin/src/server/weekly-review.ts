import 'server-only'
import type { BusinessStats } from '@sistemazero/core/business-metrics'
import type { LearningIndicators } from '@sistemazero/core/learning-indicators'
import {
  isWeekStart,
  shiftWeek,
  type TeamHoursView,
  type TeamSettingsView,
  type WeeklyReviewView,
  type WeeklySignals,
  weeklyAgreementViewSchema,
  weeklyLearningViewSchema,
  weeklyReviewViewSchema,
} from '@sistemazero/core/team-operations'
import type { z } from 'zod'
import { activeFamilies, currentMonthSaoPaulo, familyCost, queueHealth } from '@/lib/indicators'
import { getBusinessReport } from './business-metrics'
import { loadCaixa } from './caixa'
import { type GatewayResponse, gatewayFetch } from './gateway'
import { getLearningIndicators, testAccountIds } from './learning-indicators'
import { getAiUsageStats } from './members'
import { getTeamHours, getTeamSettings } from './team'

const NOT_FOUND = {
  status: 404,
  body: { error: { code: 'NOT_FOUND', message: 'Semana não encontrada.' } },
} as const
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function project(
  response: Promise<GatewayResponse<unknown>>,
  schema: z.ZodType,
): Promise<GatewayResponse<unknown>> {
  const result = await response
  if (result.status >= 400) return result
  const parsed = schema.safeParse(result.body)
  return parsed.success
    ? { status: result.status, body: parsed.data }
    : {
        status: 502,
        body: {
          error: {
            code: 'UPSTREAM_CONTRACT',
            message: 'A revisão da semana veio fora do contrato.',
          },
        },
      }
}

export function getWeeklyReview(week: string) {
  if (!isWeekStart(week)) return Promise.resolve(NOT_FOUND)
  return project(gatewayFetch(`/helpdesk/team/weekly-reviews/${week}`), weeklyReviewViewSchema)
}

export function addWeeklyAgreement(week: string, body: unknown) {
  if (!isWeekStart(week)) return Promise.resolve(NOT_FOUND)
  return project(
    gatewayFetch(`/helpdesk/team/weekly-reviews/${week}/agreements`, { method: 'POST', body }),
    weeklyAgreementViewSchema,
  )
}

export function addWeeklyLearning(week: string, body: unknown) {
  if (!isWeekStart(week)) return Promise.resolve(NOT_FOUND)
  return project(
    gatewayFetch(`/helpdesk/team/weekly-reviews/${week}/learnings`, { method: 'POST', body }),
    weeklyLearningViewSchema,
  )
}

export function setWeeklyAgreementState(id: string, body: unknown) {
  if (!UUID.test(id)) return Promise.resolve({ ...NOT_FOUND })
  return project(
    gatewayFetch(`/helpdesk/team/weekly-agreements/${id}`, { method: 'PATCH', body }),
    weeklyAgreementViewSchema,
  )
}

/** O início da semana (segunda, 00h em São Paulo) e o fim lido (o domingo seguinte ou agora). */
function weekWindow(week: string, now: Date): { from: Date; to: Date } {
  const from = new Date(`${week}T00:00:00-03:00`)
  const end = new Date(`${shiftWeek(week, 1)}T00:00:00-03:00`)
  return { from, to: new Date(Math.min(end.getTime(), now.getTime())) }
}

function ok<T>(result: PromiseSettledResult<GatewayResponse<unknown>>): T | null {
  return result.status === 'fulfilled' && result.value.status < 400
    ? (result.value.body as T)
    : null
}

/**
 * Os sinais da semana, lidos agora: negócio e perguntas da própria semana, a ativação e o uso das
 * crianças dos últimos 30 dias, as filas e o custo de IA na hora da leitura. As filas são lidas
 * sempre sem os casos protegidos, para o número não mudar com quem fecha a semana. A leitura que
 * não responde, ou responde pela metade, deixa o sinal `null` e entra em `missing`; nada é
 * inventado.
 */
export async function readWeekSignals(
  week: string,
  now: Date = new Date(),
): Promise<WeeklySignals> {
  const window = weekWindow(week, now)
  // As contas de teste são conferidas uma vez e valem para as duas janelas de aprendizagem.
  const accounts = await testAccountIds()
  const [business, weekLearning, monthLearning, caixa, usage, settings, hours] =
    await Promise.allSettled([
      getBusinessReport(window),
      getLearningIndicators(window, accounts),
      getLearningIndicators(
        { from: new Date(window.to.getTime() - 30 * 86_400_000), to: window.to },
        accounts,
      ),
      loadCaixa({
        audience: null,
        canReadProtected: false,
        helpdeskAppUrl: null,
        now,
        countOnly: true,
      }).then((body) => ({ status: 200, body }) as GatewayResponse<unknown>),
      'error' in accounts
        ? Promise.resolve({ status: 503, body: null })
        : getAiUsageStats(currentMonthSaoPaulo(now), accounts.ids),
      getTeamSettings(),
      getTeamHours(week),
    ])
  const missing: string[] = []
  const report = ok<{ stats: BusinessStats; catalogPartial: boolean }>(business)
  const stats = report?.stats ?? null
  // Sem o catálogo, os planos pagos à vista contam como avulso: famílias e receita saem baixas.
  const familiesKnown = stats !== null && report?.catalogPartial === false
  if (!familiesKnown) missing.push('negócio')
  const learningWeek = ok<LearningIndicators>(weekLearning)
  const learningMonth = ok<LearningIndicators>(monthLearning)
  if (!learningWeek || !learningMonth) missing.push('aprendizagem')
  const loaded =
    caixa.status === 'fulfilled'
      ? (caixa.value.body as Awaited<ReturnType<typeof loadCaixa>>)
      : null
  // A Caixa não falha inteira: a fonte que não responde conta zero e marca a fila como parcial.
  const queues = loaded && !loaded.totalPartial ? loaded : null
  if (!queues) missing.push('filas')
  const families = stats && familiesKnown ? activeFamilies(stats) : null
  const studioCosts = ok<{ studioCosts?: Parameters<typeof familyCost>[0]['studioCosts'] }>(
    usage,
  )?.studioCosts
  const rate = ok<TeamSettingsView>(settings)?.usdBrlRateCents ?? null
  const cost =
    families && studioCosts && rate !== null
      ? familyCost({ studioCosts, families: families.families, rateCents: rate })
      : null
  if (cost?.state !== 'ok') missing.push('custo')
  // Semana sem nenhum registro não é "0 h": fica sem número.
  const hoursWeek = ok<TeamHoursView>(hours)?.weeks.find((row) => row.weekStart === week)
  const teamHours = hoursWeek?.complete ? hoursWeek.hours : null
  if (teamHours === null) missing.push('horas')
  const health = queues ? queueHealth(queues.queues, queues.items) : null
  const topics = (learningWeek?.questionTopics ?? []).slice(0, 5)
  return {
    activeFamilies: families?.families ?? null,
    monthlyRevenueCents: families?.monthlyCents ?? null,
    exits: stats?.exits.total ?? null,
    openRecoveryCases: stats?.charges.openRecoveryCases ?? null,
    parentActivationRate: learningMonth?.parentActivation.rate ?? null,
    childMinutes: learningMonth?.weeklyUsage.find((row) => row.weekStart === week)?.minutes ?? null,
    questions: learningWeek?.questionsAsked ?? null,
    waitingItems: queues ? queues.total : null,
    overdueItems: health ? health.reduce((sum, row) => sum + row.overdue, 0) : null,
    familyCostCents: cost?.state === 'ok' ? Math.round(cost.perFamilyBrl * 100) : null,
    teamHours,
    topics: topics.map((topic) => ({
      groupId: topic.groupId,
      subject: topic.subject.slice(0, 200),
      lessonTitle: topic.lessonTitle.slice(0, 300),
      questions: topic.questions,
    })),
    missing,
  }
}

export interface WeeklySignalsPage {
  /** Os sinais lidos agora, enquanto a semana está aberta (`null` se fechada). */
  live: WeeklySignals | null
  /** Os sinais congelados da semana anterior, para "o que mudou" (`null` se ela não fechou). */
  previous: WeeklySignals | null
  previousClosed: boolean
}

/**
 * Os sinais da tela, separados da semana: combinados e aprendizados recarregam só a semana, e os
 * sinais (que leem negócio, aprendizagem, filas e custo) são lidos ao abrir e ao fechar.
 */
export async function getWeeklySignalsPage(
  week: string,
): Promise<GatewayResponse<WeeklySignalsPage | unknown>> {
  const result = await getWeeklyReview(week)
  if (result.status >= 400) return result
  const review = result.body as WeeklyReviewView
  const [live, previous] = await Promise.all([
    review.state === 'aberta' ? readWeekSignals(week) : Promise.resolve(null),
    getWeeklyReview(shiftWeek(week, -1)),
  ])
  const previousReview = previous.status < 400 ? (previous.body as WeeklyReviewView) : null
  return {
    status: 200,
    body: {
      live,
      previous: previousReview?.signals ?? null,
      previousClosed: previousReview?.state === 'fechada',
    } satisfies WeeklySignalsPage,
  }
}

/** Fecha a semana com os sinais lidos agora pelo BFF (a tela não manda os números). */
export async function closeWeeklyReview(week: string) {
  if (!isWeekStart(week)) return NOT_FOUND
  const signals = await readWeekSignals(week)
  return project(
    gatewayFetch(`/helpdesk/team/weekly-reviews/${week}/close`, {
      method: 'POST',
      body: { signals },
      signAsAdminBff: true,
    }),
    weeklyReviewViewSchema,
  )
}
