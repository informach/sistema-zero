'use client'

import {
  type ActivitySuggestionCursor,
  type GuardianActivitySuggestion,
  GuardianActivitySuggestionListSchema,
  GuardianActivitySuggestionSchema,
} from '@sistemazero/core/activity-guidance'
import {
  cataloguePageQuery,
  useCataloguePage,
} from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { libraryFetch } from '@/components/familia/learn/libraries/library-fetch'
import { suggestionDayLabel, suggestionProgressLabel } from '@/lib/activity-libraries'
import { bibliotecasDaCriancaHref } from '@/lib/familia-routes'
import { autoriaDaSugestao } from '@/lib/minha-familia'

export type CriancaDasSugestoes = { id: string; name: string }

const suggestionKey = (item: GuardianActivitySuggestion) => item.suggestionId

/**
 * "Sugestões de biblioteca" em Fazer junto (Mesa da família, lote 3, prancha FazerJunto): as
 * sugestões abertas de cada criança, com quem sugeriu ("Sugerida por <nome>" só quando o nome
 * vem do Members), o andamento e "Retirar sugestão". As mesmas rotas das Bibliotecas
 * (`/api/familia/children/<id>/bibliotecas/sugestoes`); sugerir uma atividade nova é nas
 * Bibliotecas da criança.
 */
export function SugestoesDeBiblioteca({
  kids,
  viewerId,
}: {
  kids: readonly CriancaDasSugestoes[]
  viewerId: string
}) {
  const [escolhida, setEscolhida] = useState(kids[0]?.id ?? '')
  const crianca = kids.find((kid) => kid.id === escolhida) ?? kids[0]
  if (!crianca) return <p className="text-muted-foreground">Nenhuma criança para sugerir agora.</p>
  return (
    <div className="flex flex-col gap-4">
      {kids.length > 1 ? (
        <div role="group" aria-label="Sugestões de qual criança" className="flex flex-wrap gap-2">
          {kids.map((kid) => (
            <button
              key={kid.id}
              type="button"
              className="sz-filtro"
              aria-pressed={kid.id === crianca.id}
              onClick={() => setEscolhida(kid.id)}
            >
              {kid.name}
            </button>
          ))}
        </div>
      ) : null}
      <ListaDeSugestoes key={`${viewerId}:${crianca.id}`} crianca={crianca} viewerId={viewerId} />
    </div>
  )
}

function ListaDeSugestoes({
  crianca,
  viewerId,
}: {
  crianca: CriancaDasSugestoes
  viewerId: string
}) {
  const base = `/api/familia/children/${encodeURIComponent(crianca.id)}/bibliotecas`
  const [mensagem, setMensagem] = useState<{ tom: 'erro' | 'ok'; texto: string } | null>(null)
  const [ocupado, setOcupado] = useState<string | null>(null)
  const vivo = useRef(true)
  useEffect(() => {
    vivo.current = true
    return () => {
      vivo.current = false
    }
  }, [])
  const carregar = useCallback(
    async (cursor: ActivitySuggestionCursor | null, signal: AbortSignal) => {
      const result = await libraryFetch(
        `${base}/sugestoes?${cataloguePageQuery(cursor)}`,
        GuardianActivitySuggestionListSchema,
        { viewerId, signal },
      )
      return { items: result.suggestions, hasMore: result.hasMore, nextCursor: result.nextCursor }
    },
    [base, viewerId],
  )
  const pagina = useCataloguePage<GuardianActivitySuggestion, undefined, ActivitySuggestionCursor>(
    `${viewerId}:${crianca.id}`,
    carregar,
    suggestionKey,
  )
  const sugestoes = pagina.page?.items ?? null

  async function retirar(sugestao: GuardianActivitySuggestion) {
    setOcupado(sugestao.suggestionId)
    setMensagem(null)
    try {
      await libraryFetch(
        `${base}/sugestoes/${sugestao.suggestionId}/retirar`,
        GuardianActivitySuggestionSchema,
        { method: 'POST', viewerId, body: { operationId: crypto.randomUUID() } },
      )
      if (!vivo.current) return
      setMensagem({ tom: 'ok', texto: 'Sugestão retirada.' })
      await pagina.reload()
    } catch (error) {
      if (vivo.current)
        setMensagem({ tom: 'erro', texto: error instanceof Error ? error.message : String(error) })
    } finally {
      if (vivo.current) setOcupado(null)
    }
  }

  return (
    <section
      aria-labelledby={`sugestoes-${crianca.id}`}
      className="sz-flat flex flex-col gap-3 p-4"
    >
      <h3 id={`sugestoes-${crianca.id}`} className="sz-h3">
        Sugestões para {crianca.name}
      </h3>
      {mensagem ? (
        <p role={mensagem.tom === 'erro' ? 'alert' : 'status'} className="text-[0.9rem]">
          {mensagem.texto}
        </p>
      ) : null}
      {pagina.error ? (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert">Não deu para ler agora.</p>
          <button
            type="button"
            className="sz-btn-outline min-h-11 px-4 text-[0.85rem]"
            onClick={() => void pagina.reload()}
          >
            Tentar de novo
          </button>
        </div>
      ) : sugestoes === null ? (
        <p role="status" className="text-muted-foreground">
          Lendo as sugestões…
        </p>
      ) : sugestoes.length === 0 && !pagina.page?.hasMore ? (
        <p className="text-muted-foreground">Nenhuma sugestão aberta para {crianca.name}.</p>
      ) : (
        <ul className="flex list-none flex-col p-0">
          {sugestoes.map((sugestao) => (
            <li
              key={sugestao.suggestionId}
              className="flex flex-wrap items-center justify-between gap-3 border-border border-t py-3 first:border-t-0"
            >
              <div className="flex min-w-0 flex-1 basis-56 flex-col gap-0.5">
                <b className="[overflow-wrap:anywhere]">{sugestao.activityTitle}</b>
                <span className="text-[0.85rem] text-muted-foreground">
                  {autoriaDaSugestao(sugestao)} em {suggestionDayLabel(sugestao.suggestedAt)} ·{' '}
                  {suggestionProgressLabel(sugestao.progress)}
                </span>
              </div>
              {sugestao.progress === 'completed' ? (
                <span className="sz-tag sz-tag-ok">Feita</span>
              ) : (
                <button
                  type="button"
                  className="sz-btn-quiet min-h-11 px-4 text-[0.85rem]"
                  disabled={ocupado !== null}
                  onClick={() => void retirar(sugestao)}
                >
                  Retirar sugestão
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {pagina.page?.hasMore ? (
        <button
          type="button"
          className="sz-btn-outline min-h-11 px-4 text-[0.85rem] self-start"
          disabled={pagina.loading}
          onClick={() => void pagina.more()}
        >
          Ver mais sugestões
        </button>
      ) : null}
      <Link
        href={bibliotecasDaCriancaHref(crianca.id)}
        prefetch={false}
        className="inline-flex min-h-11 items-center self-start font-bold text-(--link) hover:underline"
      >
        Sugerir uma atividade para {crianca.name}
      </Link>
    </section>
  )
}
