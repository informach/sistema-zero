import { CustomerHelpdeskPortal } from '@sistemazero/member-shell/components/customer-helpdesk-portal'
import type { CustomerTicketPage } from '@sistemazero/member-shell/lib/customer-helpdesk'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { canViewParentArea, isParentSupportView } from '@/lib/parent-view-session'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell'
import { ParentShell } from '../../_components/parent-shell'

export const dynamic = 'force-dynamic'

/**
 * O Atendimento da família, dentro da área dos pais. O perfil da criança nunca alcança os
 * chamados da conta, nem quando conhece a URL: os BFFs `/api/helpdesk/portal/*` repetem a mesma
 * fronteira (`requireParentGateAccountOnly`).
 */
const CHANNELS = ['financial', 'privacy', 'safety'] as const

export default async function AtendimentoPage({
  searchParams,
}: {
  searchParams: Promise<{ canal?: string }>
}) {
  const session = await getSession()
  // P1-14: atalho de canal próprio (cobrança, privacidade ou denúncia) vindo da Ajuda.
  const canal = (await searchParams).canal
  const initialPurpose = CHANNELS.find((item) => item === canal) ?? 'support'
  if (!session || !canViewParentArea(session)) redirect('/login/responsavel')
  // O portal é exclusivo da própria conta. A equipe consulta os chamados pelo Admin.
  if (isParentSupportView(session))
    return (
      <ParentShell active="ajuda" parentName={session.firstName}>
        <section className="space-y-4">
          <h1 className="sz-display text-3xl">Atendimento</h1>
          <p>
            Para consultar os chamados desta conta, abra o Helpdesk no Admin. O atendimento por aqui
            fica disponível quando o próprio responsável entra na conta.
          </p>
          <Link
            href="/pais/ajuda"
            className="inline-flex min-h-11 items-center font-bold underline"
          >
            Voltar à Ajuda
          </Link>
        </section>
      </ParentShell>
    )
  const response = await shell.gateway.gatewayFetchReadonly<CustomerTicketPage>(
    '/helpdesk/portal/tickets',
    { query: { limit: 50 } },
  )
  const initialPage =
    response.status === 200 && response.body
      ? response.body
      : { items: [], total: 0, hasMore: false, nextCursor: null }
  return (
    <ParentShell active="ajuda" parentName={session.firstName}>
      <Link
        href="/pais/ajuda"
        className="-mb-6 inline-flex min-h-11 items-center gap-2 self-start font-bold text-muted-foreground text-sm hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Ajuda
      </Link>
      <CustomerHelpdeskPortal
        initialPage={initialPage}
        initialLoadFailed={response.status !== 200}
        parentAreaHref="/pais"
        initialPurpose={initialPurpose}
      />
    </ParentShell>
  )
}
