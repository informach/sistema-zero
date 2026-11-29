import { AREA_TEXTS } from '@sistemazero/core/institutions'
import { learnerIdentity } from '@sistemazero/member-shell/lib/learner-identity'
import { Building2 } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { StatusScreen } from '@/components/community/status-screen'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/**
 * A área das instituições na comunidade adulta (Famílias e Escolas, lote 19, seção 3.2): fora do
 * grupo `(app)`, com moldura própria. Sem sessão, o login volta para cá. Com uma sessão que não é a
 * conta adulta ativa (perfil, Kids, conta inativa), o recado fica aqui (revisão do lote 19): mandar
 * ao login faria o login devolver para cá, sem fim.
 */
export default async function InstitutionAreaLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession()
  if (!session) redirect('/login?voltar=%2Finstituicao')
  if (!learnerIdentity(session, 'adult')) {
    return (
      <StatusScreen icon={Building2} title={AREA_TEXTS.noAreaTitle} text={AREA_TEXTS.noAreaText}>
        <Link href="/" className="sz-btn">
          {AREA_TEXTS.noAreaBack}
        </Link>
      </StatusScreen>
    )
  }
  return children
}
