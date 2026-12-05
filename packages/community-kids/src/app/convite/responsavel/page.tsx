import { AuthSplitShell } from '@/components/kids/auth-split-shell'
import { FamiliaAccountRedirect } from '@/components/kids/familia-handoff'

export const dynamic = 'force-dynamic'

/**
 * O aceite do convite de responsável mora no Família (proposta Família #32, fase 1). O código do
 * convite vem no fragmento (`#token=`), que não chega ao servidor: o navegador o mantém no
 * redirecionamento e a página do Família o lê de lá.
 */
export default async function GuardianInvitationMovedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <AuthSplitShell>
      <FamiliaAccountRedirect path="/convite/responsavel" query={await searchParams} />
    </AuthSplitShell>
  )
}
