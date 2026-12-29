import { ComunidadeConversas } from '@/components/familia/community/conversas'
import { filtroDaConversa } from '@/lib/comunidade'
import { readConversas } from '@/server/comunidade'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Comunidade' }

const um = (value: string | string[] | undefined) => (typeof value === 'string' ? value : null)

/**
 * A Comunidade do Sistema Zero Família (Mesa da família, lote 5, prancha Comunidade): o fórum dos
 * adultos (`clube-dos-criadores-adulto` no Hub) lido no servidor (`server/comunidade.ts`), com os
 * quatro canais do seed, os filtros, os combinados e a Ajuda. `?canal=` abre o canal, `?filtro=`
 * (`sem-resposta` ou `minhas`) filtra e `?nova=1` abre a conversa nova. Cada conversa mora em
 * `/comunidade/conversas/<id>`.
 */
export default async function ComunidadePage({
  searchParams,
}: {
  searchParams: Promise<{
    de?: string | string[]
    canal?: string | string[]
    filtro?: string | string[]
    nova?: string | string[]
  }>
}) {
  const [query, session] = await Promise.all([searchParams, getSession()])
  const filtro = filtroDaConversa(um(query.filtro))
  const dados = await readConversas({ canal: um(query.canal), filtro })
  return (
    <ComunidadeConversas
      dados={dados}
      origem={um(query.de)}
      viewerId={session?.id ?? ''}
      nova={um(query.nova) === '1'}
    />
  )
}
