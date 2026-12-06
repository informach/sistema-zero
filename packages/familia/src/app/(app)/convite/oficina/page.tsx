import { redirect } from 'next/navigation'
import { PageBand, PageBody } from '@/components/community/page'
import { GroupInvitationClient } from '@/components/familia/parents/group-invitation-client'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { canViewParentArea } from '@/lib/parent-view-session'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Convite para uma oficina' }

/**
 * O convite de um lugar na turma exclusiva (proposta Família, Etapa 4, decisão preservada 9). O
 * link traz o convite no fragmento (`#…`), que nunca chega ao servidor nem aos registros; a tela
 * lê, mostra a oficina e os encontros, e o responsável escolhe a própria criança.
 */
export default async function WorkshopInvitationPage() {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect('/login')
  return (
    <>
      <PageBand
        back={{ href: FAMILIA_ROUTES.oficinasDaFamilia, label: 'Oficinas ao vivo' }}
        title="Convite para uma oficina"
        lead="Uma família convidou a sua criança para a turma dela."
      />
      <PageBody>
        <GroupInvitationClient viewerId={session.id} />
      </PageBody>
    </>
  )
}
