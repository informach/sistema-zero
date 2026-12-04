import { SystemLogo } from '@sistemazero/ui/system-logo'
import { redirect } from 'next/navigation'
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
export default async function BoasVindasPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!isOwnAdultAccountSession(session)) redirect('/')
  const identity = await readPublicIdentityReadonly()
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
      />
    </main>
  )
}
