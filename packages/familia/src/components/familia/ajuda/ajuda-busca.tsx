'use client'

import {
  type HelpCollectionView,
  helpTutorialKindOf,
  normalizeHelpText,
  searchHelpTutorials,
} from '@sistemazero/core/help'
import { BookOpen, CircleHelp, Search } from 'lucide-react'
import Form from 'next/form'
import Link from 'next/link'
import { useId, useState } from 'react'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { type AjudaLeitura, contagemDaBusca, rotuloDoResultado } from '@/lib/ajuda'
import { respostasDaAjuda } from './respostas'

const LIMITE = 6
const IGNORAR = new Set(
  'como de do da meu minha na no para os as com uma um em onde posso que'.split(' '),
)
export interface BuscaDaAjuda {
  tutoriais: AjudaLeitura['tutoriais']
  colecoes: readonly HelpCollectionView[]
  comCriancas: boolean
}

export function AjudaBusca({
  tutoriais,
  colecoes,
  comCriancas,
  esperando,
}: BuscaDaAjuda & { esperando: boolean }) {
  const [query, setQuery] = useState('')
  const inputId = useId()
  const resultsId = useId()
  const buscando = !!query.trim()
  const guias = tutoriais.state === 'ok' ? tutoriais.value : []
  const termos =
    normalizeHelpText(query)
      .split(' ')
      .filter((t) => t.length > 1 && !IGNORAR.has(t))
      .join(' ') || query
  const hits = buscando ? searchHelpTutorials(guias, query, guias.length) : []
  const grupo = comCriancas ? 'com-crianca' : 'sem-crianca'
  const diretas = buscando
    ? searchHelpTutorials(respostasDaAjuda, termos, respostasDaAjuda.length).map((hit) => hit.entry)
    : respostasDaAjuda.filter((item) => !item.destaque || item.destaque === grupo)
  const total = hits.length + diretas.length
  return (
    <>
      <section
        aria-labelledby="ajuda-titulo"
        className="sz-palco flex flex-col gap-4 rounded-[22px] p-5 md:px-8 md:py-7"
      >
        <div className="flex flex-col gap-1">
          <span className="sz-kicker">Ajuda</span>
          <h1 id="ajuda-titulo" className="sz-h1">
            O que você quer resolver?
          </h1>
          <p className="m-0 text-(--texto-claro-2)">
            {comCriancas
              ? 'Busque por uma aula, uma ferramenta ou um ajuste no Kids.'
              : 'Encontre seu curso, retome uma criação ou confira uma compra.'}
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Form
            action="/como-fazer"
            onSubmit={(event) => {
              if (buscando) {
                event.preventDefault()
                document.getElementById(resultsId)?.focus()
              }
            }}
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
              placeholder="Curso, cobrança, jogo…"
              className="min-h-11 min-w-0 flex-1 border-0 bg-transparent font-bold text-(--pen-tinta) text-[1.05rem] outline-none max-[359px]:text-[0.9rem] placeholder:font-semibold placeholder:text-(--pen-tinta-suave)"
            />
            <span
              aria-live="polite"
              className="max-sm:sr-only flex-none whitespace-nowrap text-[0.85rem] text-(--pen-tinta-suave)"
            >
              {buscando ? contagemDaBusca(total) : ''}
            </span>
          </Form>
        </div>
        <nav className="flex flex-wrap gap-x-5 gap-y-1" aria-label="Atendimento">
          <a
            href="#falar"
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-white px-4 font-extrabold text-(--topo)"
          >
            Falar com a equipe
          </a>
          <a
            href="#chamados"
            className="inline-flex min-h-11 items-center gap-2 font-bold text-white underline underline-offset-4"
          >
            {esperando ? (
              <span aria-hidden className="size-3 shrink-0 rounded-full bg-(--estrela)" />
            ) : null}
            {esperando ? 'Ver chamados pendentes' : 'Seus chamados'}
          </a>
          {colecoes.some((item) => item.publishedCount > 0) ? (
            <a
              className="inline-flex min-h-11 items-center font-bold text-white underline underline-offset-4"
              href="#ajuda-destaque"
            >
              Ver guias
            </a>
          ) : null}
        </nav>
      </section>
      <section
        tabIndex={-1}
        id={resultsId}
        aria-label="Respostas e guias"
        className="flex scroll-mt-24 flex-col gap-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="sz-h2">{buscando ? contagemDaBusca(total) : 'Dúvidas frequentes'}</h2>
          {buscando ? (
            <button
              type="button"
              className="sz-link min-h-11"
              onClick={() => {
                setQuery('')
                document.getElementById(inputId)?.focus()
              }}
            >
              Limpar busca
            </button>
          ) : null}
        </div>
        {diretas.length ? (
          <div className="grid items-start gap-3 md:grid-cols-2">
            {diretas.map((item) => (
              <details
                key={item.title}
                className="sz-card-sm rounded-2xl bg-card px-4 open:border-(--parte-aprender)"
              >
                <summary className="cursor-pointer py-4 font-extrabold text-[0.96rem]">
                  {item.title}
                </summary>
                <p className="text-[0.94rem]">{item.summary}</p>
                <div className="flex flex-wrap gap-x-4 pt-1 pb-2">
                  {item.links.map(([label, href]) => (
                    <a key={href} href={href} className="sz-link inline-flex min-h-11 items-center">
                      {label}
                    </a>
                  ))}
                </div>
              </details>
            ))}
          </div>
        ) : null}
        {tutoriais.state !== 'ok' ? (
          <NaoDeuParaLer parte="os guias">
            Você ainda pode consultar as dúvidas frequentes e falar com a equipe.
          </NaoDeuParaLer>
        ) : null}
        <div className="flex flex-col gap-2">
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
              Ver os {hits.length} guias no Como fazer
            </Link>
          ) : null}
          {buscando && !total ? (
            <div className="sz-card p-5">
              <p>
                Tente uma palavra mais curta, como “aula” ou “compra”. Se preferir, conte o que
                aconteceu.
              </p>
              <a href="#falar" className="sz-link inline-flex min-h-11 items-center">
                Escolher assunto do chamado
              </a>
            </div>
          ) : null}
        </div>
      </section>
    </>
  )
}
