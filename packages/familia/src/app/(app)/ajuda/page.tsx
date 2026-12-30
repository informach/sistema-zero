import { redirect } from 'next/navigation'
import { AjudaView } from '@/components/familia/ajuda/ajuda-view'
import { abertoDoEndereco } from '@/lib/ajuda'
import { readAjuda } from '@/server/ajuda'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Ajuda' }

/**
 * Ajuda (Mesa da família, lote 6, 16/12/2026): tudo lido em paralelo no servidor
 * (`server/ajuda.ts`), cada parte um `Read<T>`; a página só monta. `?fila=`, `?canal=privacidade`
 * e `?chamado=` abrem "Falar com a equipe" já no formulário ou no chamado (também sem JavaScript).
 */
export default async function AjudaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const session = await getSession()
  if (!session) redirect('/login')
  const [leitura, query] = await Promise.all([readAjuda(session), searchParams])
  return <AjudaView key={session.id} leitura={leitura} aberto={abertoDoEndereco(query)} />
}
