import Link from 'next/link'
import { redirect } from 'next/navigation'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { ConversaDaCrianca } from '@/components/familia/recados/conversa-da-crianca'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { readConversaDaCrianca } from '@/server/recados'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/**
 * A conversa de uma criança com a equipe, só para ler (Mesa da família, lote 6). A lista fica no
 * layout de `/recados`; a guarda (`communicate`) é a da rota da criança.
 */
export default async function ConversaDaCriancaPage({
  params,
}: {
  params: Promise<{ childId: string; conversaId: string }>
}) {
  const session = await getSession()
  if (!session) redirect('/login')
  const { childId, conversaId } = await params
  const lida = await readConversaDaCrianca(session, childId, conversaId)
  if (lida.state === 'ok')
    return (
      <ConversaDaCrianca
        key={`${lida.crianca.id}:${conversaId}`}
        crianca={lida.crianca}
        inicial={lida.conversa}
      />
    )
  return (
    <div className="sz-card flex flex-col items-start gap-3 px-6 py-8">
      {lida.state === 'falhou' ? (
        <NaoDeuParaLer>A conversa não veio agora.</NaoDeuParaLer>
      ) : (
        <>
          <p className="m-0 font-bold">Conversa não encontrada.</p>
          <p className="m-0 text-muted-foreground">
            Ela pode ser de uma criança que esta conta não acompanha nos recados.
          </p>
        </>
      )}
      <Link href={FAMILIA_ROUTES.recados} prefetch={false} className="sz-btn-outline min-h-11">
        Ver todos os recados
      </Link>
    </div>
  )
}
