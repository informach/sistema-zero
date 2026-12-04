import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { PageBand, PageBody } from '@/components/community/page'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { canViewParentArea } from '@/lib/parent-view-session'
import { getSession } from '@/server/session'
import { ConfirmIdentityForm } from './confirm-form'
import { safeConfirmNext } from './confirm-next'

export const metadata: Metadata = { title: 'Confirmar que é você' }
export const dynamic = 'force-dynamic'

/**
 * Confirmar a identidade antes de uma ação sensível da área dos pais (o Auth pede login recente:
 * `PARENT_REAUTH_REQUIRED`). Renova a MESMA sessão, sem sair da conta, e volta para onde a pessoa
 * estava (`?next=`, só endereços da área da família).
 */
export default async function ConfirmIdentityPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const params = await searchParams
  const next = safeConfirmNext(params.next)
  const session = await getSession()
  if (!session) redirect('/login')
  if (!canViewParentArea(session) || session.act) redirect(FAMILIA_ROUTES.minhaFamilia)
  return (
    <>
      <PageBand
        compact
        kicker="Minha família"
        title="Confirme que é você"
        lead="Para mexer nos dados e nos acessos das crianças, pedimos a sua senha ou um código enviado ao seu e-mail. Você continua na sua conta."
        back={{ href: next, label: 'Voltar' }}
      />
      <PageBody>
        <div className="sz-card mx-auto w-full max-w-xl p-6 md:p-8">
          <ConfirmIdentityForm next={next} />
        </div>
      </PageBody>
    </>
  )
}
