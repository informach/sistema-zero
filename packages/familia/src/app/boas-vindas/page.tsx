import { sanitizeReferralCode } from '@sistemazero/core/referrals'
import { redirect } from 'next/navigation'
import { GuardarIndicacao } from '@/components/familia/guardar-indicacao'
import { boasVindasCurso } from '@/lib/entrada-curso'
import { loginHref, safeLoginNext } from '@/lib/login-next'
import { origemDaEdicao } from '@/lib/welcome-next'
import { isOwnAdultAccountSession } from '@/server/own-account'
import { readPublicIdentityReadonly } from '@/server/public-identity'
import { getSession } from '@/server/session'
import { BoasVindasTopo } from './boas-vindas-topo'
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
  searchParams: Promise<{ de?: string | string[]; next?: string | string[] }>
}) {
  // O retorno da entrada das portas (login e cadastro passam por aqui): quem já tem apelido, ou
  // quando o Auth não responde (o layout também deixa seguir), vai direto; quem não tem escolhe
  // antes e depois segue para lá.
  const params = await searchParams
  const next = safeLoginNext(params.next)
  const session = await getSession()
  if (!session) redirect(next ? loginHref(next) : '/login')
  if (!isOwnAdultAccountSession(session)) redirect(next ?? '/')
  const identity = await readPublicIdentityReadonly()
  if (next && (identity === null || identity.nickname !== null)) redirect(next)
  // Mesa da família, lote 7 (prancha `BoasVindas`): a barra marinha com a logo e o lembrete de que
  // tudo muda depois; o formulário mora no `WelcomeClient`.
  return (
    <div className="min-h-screen bg-background">
      <BoasVindasTopo />
      <main>
        {next?.startsWith('/conta/assinar?') && (
          <GuardarIndicacao
            viewerId={session.id}
            code={sanitizeReferralCode(new URLSearchParams(next.split('?')[1]).get('indicacao'))}
          />
        )}
        <WelcomeClient
          viewerId={session.id}
          firstName={session.firstName}
          lastName={session.lastName}
          identity={identity}
          origem={origemDaEdicao(params.de)}
          returnTo={next}
          curso={
            process.env.RAILWAY_ENVIRONMENT_NAME === 'staging' ||
            process.env.RAILWAY_ENVIRONMENT_NAME === 'production'
              ? boasVindasCurso(next)
              : null
          }
        />
      </main>
    </div>
  )
}
