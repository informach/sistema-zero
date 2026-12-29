import { getUserInitials } from '@sistemazero/member-shell/lib/user-display'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { RecadosView } from '@/components/familia/recados/recados-view'
import { readRecados } from '@/server/recados'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Recados' }

/**
 * Recados (Mesa da família, lote 6, 16/12/2026): a lista única (as conversas da pessoa e as das
 * crianças com a equipe) mora no layout, então abrir uma conversa troca só a coluna da direita.
 * Tudo lido em paralelo no servidor (`server/recados.ts`); cada fonte que falha avisa só a parte
 * dela. No celular é uma coisa por vez: a lista em `/recados`, a conversa no endereço dela.
 */
export default async function RecadosLayout({ children }: { children: ReactNode }) {
  const session = await getSession()
  if (!session) redirect('/login')
  const leitura = await readRecados(session)
  return (
    <RecadosView
      key={session.id}
      leitura={leitura}
      voce={getUserInitials(session.firstName, session.lastName, session.email).slice(0, 1)}
      viewerId={session.id}
    >
      {children}
    </RecadosView>
  )
}
