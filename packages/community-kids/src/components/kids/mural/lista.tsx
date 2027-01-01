'use client'

import { EsqueletoDeCriacoes } from '@sistemazero/member-shell/components/estados/esqueletos-de-lista'
import { Abas, Filtro, Grade } from '@sistemazero/member-shell/components/kids'
import { muralOrigins } from '@sistemazero/member-shell/components/mural-origin'
import type { HubThreadView } from '@/lib/types'
import { FimDaLista } from '../convivio/fim-da-lista'
import type { EstadoDoEspaco } from '../convivio/tipos'
import { useCrianca, useFaixa, useJovem } from '../moldura/faixa'
import { NaoAbriu } from '../moldura/nao-abriu'
import { Parte } from '../moldura/parte'
import { muralSortsFor } from '../mural-sort'
import { CartaoDoMural } from './cartao'

/**
 * Os jogos do Mural. A Faísca vê uma lista só; no Explorador entram a ordem e o tema do mês; do
 * Construtor em diante, também "Quem criou" e, no Arquiteto com turma, "Minha turma".
 */
const DO_EXPLORADOR = [
  { id: 'recent', nome: 'Novos' },
  { id: 'plays', nome: 'Mais jogados' },
] as const
const QUEM_CRIOU = muralOrigins.map(({ value, label }) => ({ id: value, nome: label }))
const VAZIO_DE = {
  all: 'A sua turma ainda não mostrou jogos.',
  team: 'Ainda não há jogos da equipe aqui.',
  community: 'Ainda não há jogos da comunidade aqui.',
} as const
const PARA_JOGAR = 'Jogos para jogar'

export function JogosParaJogar({ estado }: { estado: EstadoDoEspaco }) {
  const { feed } = estado
  const faixa = useFaixa()
  const crianca = useCrianca()
  if (faixa === 'faisca')
    return feed.state === 'unavailable' ? (
      <NaoAbriu
        daPagina
        titulo="O Mural não veio agora"
        frase="Seus jogos continuam guardados."
        saida="jogos"
        tentarDeNovo={feed.onRetry}
      />
    ) : (
      <section aria-label={PARA_JOGAR} className="flex flex-col gap-(--fx-vao)">
        <Lista estado={estado} jogos={feed.threads} />
      </section>
    )

  const { challenge } = feed
  const doTema = !challenge
    ? []
    : feed.challengeThreads.length > 0
      ? feed.challengeThreads
      : feed.threads.filter((item) => item.challengeKey === challenge.key)
  const outros = feed.threads.filter((item) => !challenge || item.challengeKey !== challenge.key)
  return (
    <>
      {challenge && doTema.length > 0 && feed.state === 'ready' ? (
        <Parte
          id="mural-tema"
          titulo={`Tema do mês: ${challenge.title}`}
          ouvir={crianca ? [`Tema do mês: ${challenge.title}.`] : null}
        >
          <Cartoes estado={estado} jogos={doTema} />
        </Parte>
      ) : null}
      <Parte
        id="mural-jogos"
        titulo={PARA_JOGAR}
        ouvir={crianca ? [`${PARA_JOGAR}.`, 'Toque num jogo para abrir.'] : null}
      >
        {crianca ? (
          <Abas
            rotulo="Ordem dos jogos"
            abas={DO_EXPLORADOR}
            aberta={feed.sort === 'plays' ? 'plays' : 'recent'}
            onAbrir={feed.onSortChange}
            className="self-start"
          />
        ) : (
          <Filtros feed={feed} />
        )}
        {feed.state === 'unavailable' ? (
          <NaoAbriu
            titulo="Os jogos não vieram agora"
            frase="Seus jogos continuam guardados."
            saida="jogos"
            tentarDeNovo={feed.onRetry}
          />
        ) : (
          <Lista estado={estado} jogos={outros} />
        )}
      </Parte>
    </>
  )
}

function Filtros({ feed }: { feed: EstadoDoEspaco['feed'] }) {
  return (
    <div className="kz-ordem-mural flex flex-wrap items-center justify-between gap-3">
      <Filtro
        rotulo="Ordem dos jogos"
        opcoes={muralSortsFor(feed.turma).map(({ value, label }) => ({ id: value, nome: label }))}
        aberta={feed.sort}
        onAbrir={feed.onSortChange}
      />
      <div className="flex flex-wrap items-center gap-3">
        <b aria-hidden>Quem criou</b>
        <Filtro
          rotulo="Quem criou"
          opcoes={QUEM_CRIOU}
          aberta={feed.origin}
          onAbrir={feed.onOriginChange}
        />
      </div>
    </div>
  )
}

function Lista({ estado, jogos }: { estado: EstadoDoEspaco; jogos: readonly HubThreadView[] }) {
  const { feed } = estado
  if (feed.state === 'loading') return <EsqueletoDeCriacoes frase="Buscando os jogos" />
  return (
    <>
      {feed.threads.length === 0 ? (
        <p role="status" className="kz-apoio m-0 py-(--fx-vao) text-center">
          {feed.threadsHasMore
            ? 'Toque em Ver mais para procurar outros jogos.'
            : VAZIO_DE[feed.origin]}
        </p>
      ) : (
        <Cartoes estado={estado} jogos={jogos} />
      )}
      <FimDaLista
        ha={feed.threadsHasMore}
        buscando={feed.loadingMoreThreads}
        onMais={feed.onLoadMoreThreads}
      />
    </>
  )
}

function Cartoes({ estado, jogos }: { estado: EstadoDoEspaco; jogos: readonly HubThreadView[] }) {
  const { context, discussion, feed } = estado
  return (
    <Grade colunas={useJovem() ? 4 : 3}>
      {jogos.map((thread) => (
        <li key={thread.id}>
          <CartaoDoMural
            thread={thread}
            viewerId={context.viewerId}
            onAbrir={() => feed.onOpenThread(thread)}
            onReagir={discussion.onReact}
          />
        </li>
      ))}
    </Grade>
  )
}
