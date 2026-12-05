import 'server-only'
import type { SchoolUnitView } from '@sistemazero/core/institutions'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import type { EscolaSection } from '@/lib/escola-menu'
import { type EscolaAccess, readEscolaAccessFrom, sectionGate } from '@/lib/escola-session'
import { shell } from './shell'

/**
 * Quem está no app neste pedido (deduplicado entre o layout e a página pelo React), pela
 * verificação ESTRITA do access: token vencido não decide o portão (`readEscolaAccessFrom`).
 */
export const readEscolaAccess = cache(
  async (): Promise<EscolaAccess> => readEscolaAccessFrom(shell.session),
)

/**
 * A régua de cada página (`sectionGate`): sem sessão vai para o login com a área em `next`;
 * sessão recusada ou não confirmada devolve `null` (o layout já mostra a tela com o motivo); área
 * de outra função volta para a primeira tela do papel.
 */
export async function requireEscolaSection(section: EscolaSection) {
  const gate = sectionGate(await readEscolaAccess(), section)
  if (gate.kind === 'redirect') redirect(gate.to)
  return gate.kind === 'ok' ? gate.access : null
}

/**
 * A unidade para o cabeçalho do menu (nome da escola e da unidade), pela rota do espaço da escola
 * no serviço das escolas (`GET /institutions/space/:id/school`, E2). Leitura de Server Component:
 * sem renovar o token (o proxy já renovou). Falha ou serviço fora do ar: o menu sai sem o cartão
 * da unidade, e nada mais muda.
 */
export const readSchoolUnit = cache(
  async (institutionId: string): Promise<SchoolUnitView | null> => {
    try {
      const res = await shell.gateway.gatewayFetchReadonly<{ school?: SchoolUnitView }>(
        `/institutions/space/${encodeURIComponent(institutionId)}/school`,
      )
      return res.status === 200 && res.body?.school ? res.body.school : null
    } catch {
      return null
    }
  },
)
