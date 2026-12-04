import 'server-only'
import { metricsExclusionAccountIdsSchema } from '@sistemazero/core/business-metrics'
import {
  LEARNING_INDICATORS_MAX_EXCLUSIONS,
  type LearningIndicators,
  learningIndicatorsSchema,
} from '@sistemazero/core/learning-indicators'
import type { Paginated, UserView } from '@/lib/types'
import { listMetricsExclusions } from './business-metrics'
import { type GatewayResponse, gatewayFetch } from './gateway'
import { listUsers } from './users'

/** Quantas contas de teste marcadas só pelo e-mail o BFF procura no Auth em uma leitura. */
const MAX_EMAIL_LOOKUPS = 50

const unavailable = (message: string) => ({
  status: 503,
  body: { error: { code: 'EXCLUSIONS_UNAVAILABLE', message } },
})

/** A conta do Auth com exatamente este e-mail; `undefined` se a busca falhou. */
async function accountByEmail(email: string): Promise<string | null | undefined> {
  const result: GatewayResponse<Paginated<UserView>> = await listUsers({ q: email, limit: 10 })
  if (result.status >= 400 || !Array.isArray(result.body?.items)) return undefined
  const found = result.body.items.find((user) => user.email.toLowerCase() === email.toLowerCase())
  return found ? found.id : null
}

/**
 * As contas de teste como ids de conta: as marcadas pela conta e as marcadas só pelo e-mail
 * (procuradas no Auth). Sem conseguir conferir todas, devolve o motivo.
 */
export async function testAccountIds(): Promise<{ ids: string[] } | { error: string }> {
  const exclusions = await listMetricsExclusions()
  if (exclusions.status >= 400)
    return { error: 'Não conseguimos conferir as contas de teste agora. Tente de novo.' }
  const rows = (
    exclusions.body as { exclusions: { accountUserId: string | null; email: string | null }[] }
  ).exclusions
  const ids = new Set(rows.flatMap((row) => (row.accountUserId ? [row.accountUserId] : [])))
  const emailsOnly = [
    ...new Set(
      rows.flatMap((row) => (!row.accountUserId && row.email ? [row.email.toLowerCase()] : [])),
    ),
  ]
  if (emailsOnly.length > MAX_EMAIL_LOOKUPS)
    return { error: 'Há contas de teste demais marcadas só pelo e-mail para esta leitura.' }
  const found = await Promise.all(emailsOnly.map(accountByEmail))
  if (found.some((id) => id === undefined))
    return { error: 'Não conseguimos conferir as contas de teste agora. Tente de novo.' }
  for (const id of found) if (id) ids.add(id)
  if (ids.size > LEARNING_INDICATORS_MAX_EXCLUSIONS)
    return { error: 'Há contas de teste demais para esta leitura. Fale com a equipe técnica.' }
  return { ids: [...ids] }
}

/**
 * As contas de teste para a leitura do professor (Lote 16): só os ids, pela rota estreita do
 * Payments. As marcadas só pelo e-mail não entram (procurar no Auth é da equipe); a tela avisa.
 */
export async function teachingTestAccountIds(): Promise<{ ids: string[] } | { error: string }> {
  const result = await gatewayFetch('/payments/admin/metrics-exclusions/account-ids')
  const parsed =
    result.status < 400 ? metricsExclusionAccountIdsSchema.safeParse(result.body) : null
  if (!parsed?.success)
    return { error: 'Não conseguimos conferir as contas de teste agora. Tente de novo.' }
  if (parsed.data.accountUserIds.length > LEARNING_INDICATORS_MAX_EXCLUSIONS)
    return { error: 'Há contas de teste demais para esta leitura. Fale com a equipe técnica.' }
  return { ids: parsed.data.accountUserIds }
}

/**
 * Os indicadores de aprendizagem do Members (melhoria do admin, Lote 13), sem as contas de teste:
 * a lista vem do Payments (as marcadas só pelo e-mail são procuradas no Auth) e segue junto. Sem
 * conferir a lista inteira, a leitura não sai (o uso das contas de teste contaria como de
 * famílias).
 */
export async function getLearningIndicators(
  input: { from: Date; to: Date },
  /** A lista já conferida (quem lê duas janelas confere uma vez só). */
  resolved?: { ids: string[] } | { error: string },
): Promise<GatewayResponse<LearningIndicators | unknown>> {
  const accounts = resolved ?? (await testAccountIds())
  if ('error' in accounts) return unavailable(accounts.error)
  const result = await gatewayFetch('/members/admin/indicators/learning', {
    query: {
      from: input.from.toISOString(),
      to: input.to.toISOString(),
      ...(accounts.ids.length ? { excludeAccountIds: accounts.ids.join(',') } : {}),
    },
  })
  if (result.status >= 400) return result
  const parsed = learningIndicatorsSchema.safeParse(result.body)
  return parsed.success
    ? { status: 200, body: parsed.data }
    : {
        status: 502,
        body: {
          error: {
            code: 'UPSTREAM_CONTRACT',
            message: 'Os indicadores de aprendizagem vieram fora do contrato.',
          },
        },
      }
}
