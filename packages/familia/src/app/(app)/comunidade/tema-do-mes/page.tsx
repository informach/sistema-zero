import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import { TemaDoMesView } from '@/components/familia/comunidade/tema-do-mes/tema-do-mes-view'
import { readTemaDoMes } from '@/server/criar'
import { isTeamAccount } from '@/server/own-account'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Tema do mês' }

/**
 * O Tema do mês (Mesa da família, lote 5, prancha TemaDoMes), antes `/desafios` (que responde 308
 * para cá). A leitura é do `server/criar.ts` (`readTemaDoMes`); a tela, a `TemaDoMesView`.
 */
export default async function TemaDoMesPage() {
  const [tema, session] = await Promise.all([readTemaDoMes(), getSession().catch(() => null)])
  return (
    <TemaDoMesView
      tema={tema}
      equipe={isTeamAccount(session)}
      viewerId={session?.id ?? ''}
      readOnly={Boolean(session && isReadonlyImpersonation(session))}
    />
  )
}
