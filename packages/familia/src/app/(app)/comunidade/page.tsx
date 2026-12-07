import { CREATOR_CLUB_SLUGS } from '@sistemazero/core/creations'
import { SpaceViewClient } from '@/components/familia/community/space-view-client'
import { ComunidadeTabs } from '@/components/familia/comunidade-tabs'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Comunidade' }

/**
 * A Comunidade do Sistema Zero Família (proposta Família, 1.8, tela "Comunidade"): a página é o
 * próprio fórum dos adultos (`clube-dos-criadores-adulto` no Hub), com os quatro canais do seed,
 * os combinados e o caminho para a Ajuda. O acesso é do Hub ("Quem vê"); fechado, a tela diz isso.
 * Trilhas por faixa (U2): o Mural é a outra aba da Comunidade (`/comunidade/mural`); Tema do mês e
 * Ranking seguem nos endereços deles.
 */
export default async function ComunidadePage({
  searchParams,
}: {
  searchParams: Promise<{ canal?: string | string[] }>
}) {
  const [query, session] = await Promise.all([searchParams, getSession()])
  const initialChannel = typeof query.canal === 'string' ? query.canal : null
  return (
    <SpaceViewClient
      key={initialChannel ?? ''}
      slug={CREATOR_CLUB_SLUGS.adult}
      viewerId={session?.id ?? ''}
      initialChannel={initialChannel}
      embedded={{
        title: 'Comunidade',
        lead: 'Troque experiências com famílias que vivem desafios parecidos com os seus.',
        tabs: <ComunidadeTabs current="conversas" />,
      }}
    />
  )
}
