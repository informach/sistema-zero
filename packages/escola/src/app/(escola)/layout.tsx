import { redirect } from 'next/navigation'
import { EscolaNoAccess } from '@/components/escola-no-access'
import { EscolaShell } from '@/components/escola-shell'
import { readEscolaAccess, readSchoolUnit } from '@/server/escola'

export const dynamic = 'force-dynamic'

/**
 * O portão da área logada (o proxy só confere se há cookie). Sem sessão vai para o login. Sessão
 * que não é do Escola, ou conta sem vínculo de equipe com uma escola, vê o motivo e o Sair, sem
 * voltar ao login (que mandaria de volta para cá). Com acesso, a casca com o menu da função.
 */
export default async function EscolaLayout({ children }: { children: React.ReactNode }) {
  const access = await readEscolaAccess()
  if (access.state === 'anonymous') redirect('/login')
  if (access.state === 'denied') return <EscolaNoAccess reason={access.reason} />
  const unit = await readSchoolUnit(access.link.institutionId)
  return (
    <EscolaShell
      staffRole={access.link.role}
      personName={access.user.firstName}
      unit={unit ? { name: unit.institution.name, unitName: unit.institution.unitName } : null}
    >
      {children}
    </EscolaShell>
  )
}
