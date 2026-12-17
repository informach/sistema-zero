import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { ConfirmarPagina } from '@/components/familia/confirmar/confirmar-dialogo'
import { readAcao, safeConfirmNext } from '@/lib/confirmar'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { canViewParentArea } from '@/lib/parent-view-session'
import { getSession } from '@/server/session'

export const metadata: Metadata = { title: 'Confirmar que é você' }
export const dynamic = 'force-dynamic'

/**
 * Confirmar a identidade antes de uma ação sensível da área da família (o Auth pede login recente:
 * `PARENT_REAUTH_REQUIRED`). Desde o lote 7 da Mesa da família (17/12/2026) a confirmação abre como
 * diálogo por cima da tela (`useConfirmarQueEVoce`); esta página é a RESERVA (sem JavaScript, link
 * antigo ou aberto em outra aba), com o mesmo desenho: o cartão centrado. Renova a MESMA sessão, sem
 * sair da conta, e volta para onde a pessoa estava (`?next=`, só endereços da área da família).
 * `?acao=` diz o que foi pedido, pela lista fechada de `lib/confirmar.ts` (o resto vira a frase
 * geral); o nome da criança nunca vem no endereço.
 */
export default async function ConfirmIdentityPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; acao?: string }>
}) {
  const params = await searchParams
  const next = safeConfirmNext(params.next)
  const acao = readAcao(params.acao)
  const session = await getSession()
  if (!session) redirect('/login')
  if (!canViewParentArea(session) || session.act) redirect(FAMILIA_ROUTES.minhaFamilia)
  return <ConfirmarPagina acao={acao} next={next} />
}
