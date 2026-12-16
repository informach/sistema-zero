'use client'

import {
  type HelpCollectionView,
  type HelpTutorialEntry,
  helpTutorialKindOf,
  searchHelpTutorials,
} from '@sistemazero/core/help'
import { BookOpen, CircleHelp, Search } from 'lucide-react'
import Form from 'next/form'
import Link from 'next/link'
import { useId, useState } from 'react'
import { contagemDaBusca, rotuloDoResultado } from '@/lib/ajuda'

/** Quantos resultados a Ajuda mostra; o resto fica no Como fazer. */
const LIMITE = 6

/**
 * A busca no topo marinho da Ajuda (Mesa da família, lote 6): filtra enquanto a pessoa escreve,
 * pela mesma régua do Como fazer (`searchHelpTutorials`), com a contagem dentro da caixa. Cada
 * resultado diz se é um passo a passo ou uma pergunta, e de que coleção. Sem o JavaScript, o
 * formulário leva ao Como fazer.
 */
export function AjudaBusca({
  tutoriais,
  colecoes,
}: {
  tutoriais: readonly HelpTutorialEntry[]
  colecoes: readonly HelpCollectionView[]
}) {
  const [query, setQuery] = useState('')
  const inputId = useId()
  const resultsId = useId()
  const hits = query.trim() ? searchHelpTutorials(tutoriais, query, tutoriais.length) : []
  return (
    <div className="flex flex-col gap-2.5">
      <Form
        action="/como-fazer"
        prefetch={false}
        role="search"
        className="flex min-h-[3.75rem] items-center gap-3 rounded-2xl bg-(--pen-cartao) px-4 text-(--pen-tinta) focus-within:outline-3 focus-within:outline-(--estrela) focus-within:outline-offset-2"
      >
        <label htmlFor={inputId} className="sr-only">
          Buscar na ajuda
        </label>
        <Search aria-hidden className="size-5 flex-none text-(--pen-tinta-suave)" />
        <input
          id={inputId}
          type="search"
          name="q"
          maxLength={120}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-controls={resultsId}
          autoComplete="off"
          placeholder="O que você quer fazer? Ex.: limite de tempo"
          className="min-h-11 min-w-0 flex-1 border-0 bg-transparent font-bold text-(--pen-tinta) text-[1.05rem] outline-none placeholder:font-semibold placeholder:text-(--pen-tinta-suave)"
        />
        <span
          aria-live="polite"
          className="flex-none whitespace-nowrap text-[0.85rem] text-(--pen-tinta-suave)"
        >
          {query.trim() ? contagemDaBusca(hits.length) : ''}
        </span>
      </Form>
      <div id={resultsId} className="flex flex-col gap-2">
        {hits.slice(0, LIMITE).map(({ entry }) => {
          const pergunta = helpTutorialKindOf(entry) === 'pergunta'
          return (
            <Link
              key={entry.id}
              href={`/como-fazer/${encodeURIComponent(entry.slug)}`}
              prefetch={false}
              className="grid grid-cols-[2.2rem_minmax(0,1fr)] items-center gap-3 rounded-[14px] border border-(--linha-forte) bg-(--pen-cartao) px-3.5 py-3 text-(--pen-tinta) no-underline hover:bg-(--chao)"
            >
              <span className="sz-ico sz-parte-conta">
                {pergunta ? <CircleHelp aria-hidden /> : <BookOpen aria-hidden />}
              </span>
              <span className="flex min-w-0 flex-col">
                <b className="break-words">{entry.title}</b>
                <span className="text-[0.85rem] text-(--pen-tinta-suave)">
                  {rotuloDoResultado(entry, colecoes)}
                </span>
              </span>
            </Link>
          )
        })}
        {hits.length > LIMITE ? (
          <Link
            href={`/como-fazer?q=${encodeURIComponent(query.trim())}`}
            prefetch={false}
            className="-my-2 inline-block self-start py-3 font-bold text-(--link) underline-offset-4 hover:underline"
          >
            Ver os {hits.length} resultados no Como fazer
          </Link>
        ) : null}
        {query.trim() && hits.length === 0 ? (
          <p className="m-0 text-(--texto-claro-2) text-[0.9rem]">
            Nada com essas palavras. Tente outras, ou fale com a equipe aqui embaixo.
          </p>
        ) : null}
      </div>
    </div>
  )
}
