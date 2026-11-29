import type { Metadata } from 'next'
import { AuthAside, AuthSplitShell } from '@/components/community/auth-split-shell'
import type { InvitationRead } from '@/lib/institution-invitation'
import { readInvitation } from '@/server/institution-invitation'
import { isOwnAdultAccountSession } from '@/server/own-account'
import { getSession } from '@/server/session'
import { InvitationAcceptance, type InvitationViewer } from './invitation-acceptance'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Convite | Comunidade Sistema Zero',
  robots: { index: false, follow: false },
}

/**
 * O convite para trabalhar numa instituição (Famílias e Escolas, lote 11), aberto pelo link do
 * e-mail. Pública (fora dos prefixos protegidos do `proxy.ts`): quem ainda não entrou vê o convite
 * e escolhe entrar ou criar a conta; quem entrou aceita, se o e-mail for o do convite.
 */
export default async function InstitutionInvitationPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>
}) {
  const { token: raw } = await searchParams
  const token = typeof raw === 'string' ? raw : ''
  const [session, read] = await Promise.all([
    getSession(),
    token ? readInvitation(token) : Promise.resolve<InvitationRead | null>(null),
  ])
  // Para a tela, só o e-mail e o tipo de sessão: o resto da sessão não sai do servidor.
  const viewer: InvitationViewer | null = session
    ? { email: session.email, own: isOwnAdultAccountSession(session) }
    : null
  return (
    <AuthSplitShell
      aside={
        <AuthAside
          label="Como funciona o convite"
          kicker="Convite"
          title="Um espaço só da sua instituição"
          lead="Cada instituição tem o seu espaço no Sistema Zero, que as outras não enxergam."
          items={[
            { title: 'Entre', text: 'com a conta que você já tem, ou crie uma.' },
            { title: 'Aceite', text: 'com o e-mail que recebeu o convite.' },
            {
              title: 'Pronto.',
              text: 'O convite fica registrado na sua conta, e o espaço aparece quando abrir.',
            },
          ]}
        />
      }
    >
      <InvitationAcceptance token={token} read={read} viewer={viewer} />
    </AuthSplitShell>
  )
}
