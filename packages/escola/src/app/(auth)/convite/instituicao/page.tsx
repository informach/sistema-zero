import { InviteView } from '@/components/screens/convite-screen'
import { isInvitationToken, lookupInvitation } from '@/server/invite'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Aceitar o convite' }

/**
 * G1 Aceitar o convite. O link do e-mail traz o token; a consulta vai à borda com o token no corpo
 * (nunca no caminho). Pública: quem aceita ainda não tem vínculo com a escola.
 */
export default async function ConvitePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>
}) {
  const { token } = await searchParams
  if (typeof token !== 'string' || !isInvitationToken(token))
    return <InviteView state={{ kind: 'not_found' }} />
  const found = await lookupInvitation(token)
  return (
    <InviteView
      state={found.kind === 'ok' ? { kind: 'ok', token, invitation: found.invitation } : found}
    />
  )
}
