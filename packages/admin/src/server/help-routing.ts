import 'server-only'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { HelpQueueSummarySchema, HelpRouteStaffViewSchema } from '@sistemazero/core/support-routing'
import { NextResponse } from 'next/server'
import { gatewayFetch } from '@/server/gateway'

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'cache-control': 'private, no-store' } })
}
const unavailable = () =>
  reply({ error: { code: 'HELP_ROUTING_UNAVAILABLE', message: 'Não deu para ler agora.' } }, 503)
const forbidden = (status: number) =>
  reply({ error: { code: 'FORBIDDEN', message: 'Sem acesso.' } }, status)

/**
 * P1-14: origem, destino e histórico do roteamento de um recado (equipe). A resposta é remontada
 * pelo contrato do Core: nunca leva o texto do pedido.
 */
export async function getHelpRoute(id: string) {
  if (!IdentityUuidSchema.safeParse(id).success)
    return reply({ error: { code: 'VALIDATION_ERROR', message: 'Recado inválido.' } }, 400)
  const result = await gatewayFetch(`/members/admin/teacher-threads/${id}/route`)
  if (result.status === 401 || result.status === 403) return forbidden(result.status)
  if (result.status !== 200) return unavailable()
  const parsed = HelpRouteStaffViewSchema.safeParse(result.body)
  return parsed.success ? reply(parsed.data) : unavailable()
}

/** P1-14: resumo da fila de ajuda, só com contagens e idades (sem texto, perfil ou família). */
export async function getHelpQueueSummary() {
  const result = await gatewayFetch('/members/admin/help-routing/summary')
  if (result.status === 401 || result.status === 403) return forbidden(result.status)
  if (result.status !== 200) return unavailable()
  const parsed = HelpQueueSummarySchema.safeParse(result.body)
  return parsed.success ? reply(parsed.data) : unavailable()
}
