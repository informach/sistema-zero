import { SystemLogo } from '@sistemazero/ui/system-logo'
import { redirect } from 'next/navigation'
import { loginHref, safeLoginNext } from '@/lib/login-next'
import { isOwnAdultAccountSession } from '@/server/own-account'
import { readPublicIdentityReadonly } from '@/server/public-identity'
import { getSession } from '@/server/session'
import { WelcomeClient } from './welcome-client'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Boas-vindas', robots: { index: false } }

/**
 * Boas-vindas do adulto (proposta Família, 1.8; tela `telas/primeiro-acesso.jpg`): o nome do
 * certificado, o apelido público e a pergunta "para quem é", que só organiza o Início. Quem ainda
 * não tem apelido chega aqui pelo layout do app; quem já tem pode voltar de Minha família para
 * mudar a resposta. Sessão de suporte, perfil ou Kids não escolhe apelido por ninguém.
 */
export default async function BoasVindasPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>
}) {
  // O retorno da entrada das portas (login e cadastro passam por aqui): quem já tem apelido, ou
  // quando o Auth não responde (o layout também deixa seguir), vai direto; quem não tem escolhe
  // antes e depois segue para lá.
  const next = safeLoginNext((await searchParams).next)
  const session = await getSession()
  if (!session) redirect(next ? loginHref(next) : '/login')
  if (!isOwnAdultAccountSession(session)) redirect(next ?? '/')
  const identity = await readPublicIdentityReadonly()
  if (next && (identity === null || identity.nickname !== null)) redirect(next)
  return (
    <main className="min-h-screen bg-background">
      <header className="sz-page flex items-center justify-between gap-4 py-6">
        <SystemLogo system="familia" surface="claro" priority className="w-[10rem] sm:w-[12rem]" />
      </header>
      <WelcomeClient
        viewerId={session.id}
        firstName={session.firstName}
        lastName={session.lastName}
        identity={identity}
        returnTo={next}
      />
    </main>
  )
}
