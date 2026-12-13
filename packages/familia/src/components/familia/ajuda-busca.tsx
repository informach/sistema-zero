'use client'

import type { HelpCollectionView, HelpTutorialEntry } from '@sistemazero/core/help'
import { Search } from 'lucide-react'
import Form from 'next/form'
import Link from 'next/link'
import { useId, useState } from 'react'
import { HelpTutorialRows } from '@/components/community/help/help-presentation'
import { normalize } from '@/components/community/help-library'

const LIMITE = 8

/**
 * A busca da Ajuda (redesenho pelo perfil Realizador, 12/12/2026): "O que você quer fazer?" filtra
 * os passo a passo na própria página, pelo título, pelo resumo e pelas palavras de cada um. Sem o
 * JavaScript, o formulário continua levando ao Como fazer.
 */
export function AjudaBusca({
  tutorials,
  collections,
}: {
  tutorials: HelpTutorialEntry[]
  collections: HelpCollectionView[]
}) {
  const [query, setQuery] = useState('')
  const resultsId = useId()
  const needle = normalize(query.trim())
  const matches = needle
    ? tutorials.filter((item) =>
        normalize(`${item.title} ${item.summary} ${item.searchText}`).includes(needle),
      )
    : []
  return (
    <div className="flex flex-col gap-4">
      <Form
        action="/como-fazer"
        prefetch={false}
        role="search"
        className="mt-2 flex max-w-[46rem] flex-wrap items-center gap-2 rounded-[0.75rem] border border-border bg-card p-2 pl-4 focus-within:outline focus-within:outline-3 focus-within:outline-(--ring) focus-within:outline-offset-3"
      >
        <label className="flex min-h-[3rem] min-w-0 flex-[1_1_16rem] items-center gap-3">
          <Search className="size-5 flex-none text-muted-foreground" aria-hidden />
          <span className="sr-only">Buscar um passo a passo</span>
          <input
            type="search"
            name="q"
            maxLength={120}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-controls={resultsId}
            placeholder="O que você quer fazer? Ex.: renovar o aparelho do meu filho"
            className="min-h-[2.8rem] w-full min-w-0 border-0 bg-transparent text-[1.05rem] text-foreground outline-none placeholder:text-muted-foreground"
          />
        </label>
        <button type="submit" className="sz-btn min-h-[3rem] flex-[1_0_auto] sm:flex-none">
          Buscar no Como fazer
        </button>
      </Form>
      <div id={resultsId} aria-live="polite" className="max-w-[46rem]">
        {needle ? (
          matches.length ? (
            <div className="flex flex-col gap-3">
              <p className="m-0 text-muted-foreground text-sm">
                {matches.length === 1
                  ? '1 passo a passo encontrado'
                  : `${matches.length} passo a passo encontrados`}
              </p>
              <HelpTutorialRows tutorials={matches.slice(0, LIMITE)} collections={collections} />
              {matches.length > LIMITE ? (
                <Link
                  href={`/como-fazer?q=${encodeURIComponent(query.trim())}`}
                  prefetch={false}
                  className="sz-link self-start"
                >
                  Ver tudo no Como fazer
                </Link>
              ) : null}
            </div>
          ) : (
            <p className="m-0 text-muted-foreground text-sm">
              Nenhum passo a passo com essas palavras. Tente outras ou fale com a equipe aqui
              embaixo.
            </p>
          )
        ) : null}
      </div>
    </div>
  )
}
