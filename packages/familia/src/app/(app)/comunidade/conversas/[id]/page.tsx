import { notFound } from 'next/navigation'
import { PageBody } from '@/components/community/page'
import { ConversaView } from '@/components/familia/community/conversa'
import { ComunidadeConversas } from '@/components/familia/community/conversas'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { readConversa } from '@/server/comunidade'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Conversa · Comunidade' }

/**
 * Uma conversa da Comunidade na página própria (Mesa da família, lote 5, prancha Conversa). A que
 * não existe (ou de fora do fórum dos adultos) é o 404 da casa; com a Comunidade fechada, a tela
 * de fechada da lista.
 */
export default async function ConversaPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, session] = await Promise.all([params, getSession()])
  const dados = await readConversa(id)
  if (dados.estado === 'nao-existe') notFound()
  if (dados.estado === 'fechado')
    return <ComunidadeConversas dados={{ estado: 'fechado' }} viewerId={session?.id ?? ''} />
  if (dados.estado === 'falhou')
    return (
      <PageBody className="pt-7">
        <section className="sz-card p-6" aria-labelledby="conversa-falhou">
          <h1 id="conversa-falhou" className="sz-h3 mb-3">
            Conversa da Comunidade
          </h1>
          <NaoDeuParaLer>A conversa volta a aparecer quando a leitura der certo.</NaoDeuParaLer>
        </section>
      </PageBody>
    )
  return <ConversaView key={id} dados={dados} viewerId={session?.id ?? ''} />
}
