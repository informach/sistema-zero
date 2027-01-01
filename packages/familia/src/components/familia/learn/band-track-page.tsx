'use client'

import type {
  LearnerTrackItemView,
  LearnerTracksView,
  LearnerTrackView,
} from '@sistemazero/core/band-tracks'
import { TrailBadgeArt } from '@sistemazero/ui/trail-badge'
import { Check } from 'lucide-react'
import Link from 'next/link'
import {
  Barra,
  BOTAO_PEQUENO,
  PontoDoCurso,
} from '@/components/familia/aprender/cursos/aprender-blocos'
import { useBandNames } from '@/components/familia/band-names-provider'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import {
  andamentoDaTrilha,
  ESTADO_DO_PASSO,
  type EstadoDoPasso,
  estadoDoPasso,
  linhasDoPasso,
  outrasTrilhas,
  passoAtual,
  percentual,
  tomDaTrilha,
} from '@/lib/aprender-cursos'
import { cn } from '@/lib/cn'
import { lockedCourseLink } from '@/lib/continuity'
import { cursoHref, FAMILIA_ROUTES, trilhaHref } from '@/lib/familia-routes'

/** O caminho "Aprender › Trilhas" acima do cabeçalho (prancha Trilha). */
function Caminho({ atual }: { atual: string }) {
  return (
    <nav
      aria-label="Caminho"
      className="flex flex-wrap items-center gap-2 font-bold text-[0.85rem] text-muted-foreground"
    >
      <Link
        href={FAMILIA_ROUTES.aprender}
        prefetch={false}
        className="inline-flex min-h-11 items-center text-(--link) hover:underline"
      >
        Aprender
      </Link>
      <span aria-hidden>›</span>
      <span aria-current="page">{atual}</span>
    </nav>
  )
}

type Passo = {
  item: LearnerTrackItemView
  estado: EstadoDoPasso
  atual: boolean
  href: string | null
  acao: string
  travado: boolean
}

function passoDe(
  item: LearnerTrackItemView,
  index: number,
  atual: number,
  locked: ReadonlySet<string>,
): Passo {
  const estado = estadoDoPasso(item, index, atual)
  const travado = item.kind === 'course' && locked.has(item.id)
  if (item.kind === 'activity')
    return {
      item,
      estado,
      atual: index === atual,
      href: FAMILIA_ROUTES.bibliotecas,
      acao: 'Ver na Biblioteca',
      travado: false,
    }
  const href = item.slug
    ? travado
      ? lockedCourseLink({ courseSlug: item.slug }).href
      : cursoHref(item.slug)
    : null
  const acao = travado
    ? 'Ver o pacote'
    : estado === 'feito'
      ? 'Ver de novo'
      : estado === 'em-andamento'
        ? 'Continuar'
        : 'Começar'
  return { item, estado, atual: index === atual, href, acao, travado }
}

const TAG_DO_ESTADO: Record<EstadoDoPasso, string> = {
  feito: 'sz-tag-ok',
  'em-andamento': 'sz-tag-azul',
  'a-seguir': 'sz-tag-azul',
  'a-fazer': '',
}

/**
 * Uma trilha por dentro (Mesa da família, lote 4, prancha Trilha): o caminho "Aprender › Trilhas",
 * o cabeçalho na cor da área com o selo da faixa, "Sugerida, não obrigatória" e "Seu andamento"
 * com "Continuar a trilha"; "O caminho sugerido" com selos, com o estado de cada passo por extenso
 * (Feito, Em andamento, A seguir, A fazer), misturando cursos e atividades da Biblioteca; ao lado,
 * "Como usar esta trilha" e "Outras trilhas". O curso que a conta não tem leva ao pacote.
 */
export function BandTrackPage({
  track,
  outras,
  locked,
}: {
  track: LearnerTrackView
  /** As trilhas do adulto ("Outras trilhas"); `null` quando a leitura falhou. */
  outras: LearnerTracksView | null
  /** Os cursos da trilha fora do acesso da conta. */
  locked: readonly string[]
}) {
  const names = useBandNames()
  const todas = outras ? [...outras.official, ...outras.free] : []
  const posicao = todas.findIndex((item) => item.id === track.id)
  const tom = tomDaTrilha(track.areaSlug, posicao >= 0 ? posicao : 0)
  const atual = passoAtual(track.items)
  const travados = new Set(locked)
  const passos = track.items.map((item, index) => passoDe(item, index, atual, travados))
  const continuar = atual >= 0 ? passos[atual] : null
  const temAtividade = track.items.some((item) => item.kind === 'activity')
  const vizinhas = outrasTrilhas(outras, track.id)

  return (
    <div className="sz-page flex flex-col gap-6 pt-6 pb-16 md:pt-8">
      <Caminho atual="Trilhas" />
      <header
        className={cn(
          'sz-band-tone grid items-end gap-7 md:grid-cols-[minmax(0,1fr)_17rem]',
          `sz-parte-${tom}`,
        )}
      >
        <div className="flex min-w-0 flex-col gap-2.5">
          <div className="flex flex-wrap gap-2">
            <span className="sz-tag bg-(--parte) text-(--pen-cartao)">
              {track.ageBand === null
                ? 'Para todas as idades'
                : `Faixa ${names.label(track.ageBand)}`}
            </span>
          </div>
          <h1 className="sz-h1 break-words max-sm:text-[clamp(1.5rem,8.4vw,2rem)]">{track.name}</h1>
          {track.objective ? <p className="sz-lead">{track.objective}</p> : null}
          <p className="text-[1rem]">Sugerida, não obrigatória. Pule o que você já sabe.</p>
        </div>
        <div className="sz-card flex flex-col gap-2 p-5 shadow-none">
          <span className="sz-kicker text-muted-foreground">Seu andamento</span>
          <b className="font-extrabold text-[1.22rem]">{andamentoDaTrilha(track)}</b>
          <Barra
            percent={percentual(track.done, track.total)}
            label={`Andamento da trilha ${track.name}`}
          />
          {continuar?.href ? (
            <Link href={continuar.href} prefetch={false} className="sz-btn mt-1.5">
              Continuar a trilha
            </Link>
          ) : atual < 0 ? (
            <span className="sz-tag sz-tag-ok mt-1.5 self-start">
              <Check aria-hidden />
              Trilha feita
            </span>
          ) : null}
        </div>
      </header>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_17.8rem]">
        <section aria-labelledby="caminho-sugerido" className="flex min-w-0 flex-col gap-3">
          <h2 id="caminho-sugerido" className="sz-h2">
            O caminho sugerido
          </h2>
          <ol className="m-0 flex list-none flex-col gap-3 p-0">
            {passos.map((passo) => {
              const { kicker, linha } = linhasDoPasso(passo.item)
              const feito = passo.estado === 'feito'
              return (
                <li
                  key={`${passo.item.kind}:${passo.item.id}`}
                  aria-current={passo.atual ? 'step' : undefined}
                  className={cn(
                    'sz-card flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-[1.1rem] max-md:px-4',
                    passo.atual &&
                      'border-(--parte-aprender) shadow-[0_0_0_2px_var(--parte-aprender-suave)]',
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'relative grid size-12 shrink-0 place-items-center rounded-full',
                      feito
                        ? 'bg-(--ok)'
                        : passo.atual
                          ? 'border-2 border-(--parte-aprender) bg-(--parte-aprender)'
                          : 'border-2 border-(--linha-forte) bg-card text-muted-foreground',
                    )}
                  >
                    <span className="grid size-10 place-items-center overflow-hidden rounded-full bg-white">
                      <TrailBadgeArt item={passo.item} />
                    </span>
                    {feito ? (
                      <Check className="absolute right-0 bottom-0 size-4 rounded-full bg-(--ok) text-white" />
                    ) : null}
                  </span>
                  <span className="flex min-w-0 flex-[1_1_14rem] flex-col gap-0.5">
                    <span className="font-bold text-[0.85rem] text-muted-foreground">{kicker}</span>
                    <b className="font-extrabold text-[1.05rem] [overflow-wrap:anywhere]">
                      {passo.item.title}
                    </b>
                    {linha ? (
                      <span className="text-[0.85rem] text-muted-foreground">{linha}</span>
                    ) : null}
                  </span>
                  <span className="flex flex-wrap items-center gap-3 max-md:w-full max-md:justify-between">
                    <span className={cn('sz-tag', TAG_DO_ESTADO[passo.estado])}>
                      {feito ? <Check aria-hidden /> : null}
                      {ESTADO_DO_PASSO[passo.estado]}
                    </span>
                    {passo.href ? (
                      <Link
                        href={passo.href}
                        prefetch={false}
                        className={cn(
                          feito
                            ? 'sz-btn-quiet'
                            : passo.atual && !passo.travado
                              ? 'sz-btn'
                              : 'sz-btn-outline',
                          BOTAO_PEQUENO,
                        )}
                      >
                        {passo.acao}
                        <span className="sr-only">: {passo.item.title}</span>
                      </Link>
                    ) : null}
                  </span>
                </li>
              )
            })}
          </ol>
        </section>
        <aside className="flex min-w-0 flex-col gap-4">
          <section aria-labelledby="como-usar" className="sz-card flex flex-col gap-2.5 p-5">
            <h3 id="como-usar" className="sz-h3">
              Como usar esta trilha
            </h3>
            {[
              'A ordem é uma sugestão. Comece por qualquer passo.',
              'O que você já fez em outro lugar conta aqui.',
              ...(temAtividade
                ? [
                    'As atividades da Biblioteca são para fazer junto com a criança, quando fizer sentido.',
                  ]
                : []),
            ].map((frase) => (
              <p key={frase} className="flex items-start gap-2.5 text-[0.85rem]">
                <Check className="mt-0.5 size-[1.1rem] shrink-0 text-(--ok)" aria-hidden />
                <span>{frase}</span>
              </p>
            ))}
          </section>
          {vizinhas.length ? (
            <section aria-labelledby="outras-trilhas" className="sz-card flex flex-col gap-1 p-5">
              <h3 id="outras-trilhas" className="sz-h3 mb-1.5">
                Outras trilhas
              </h3>
              {vizinhas.map((trilha) => (
                <Link
                  key={trilha.id}
                  href={trilhaHref(trilha.id)}
                  prefetch={false}
                  className="flex min-h-11 items-center gap-2.5 font-bold text-(--link)"
                >
                  <PontoDoCurso tom={trilha.tom} className="size-3" />
                  {trilha.name}
                </Link>
              ))}
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  )
}

/** A trilha que não deu para ler: o caminho de volta e "Tentar de novo", sem fingir trilha vazia. */
export function TrilhaQueFalhou() {
  return (
    <div className="sz-page flex flex-col gap-6 pt-6 pb-16 md:pt-8">
      <Caminho atual="Trilhas" />
      <section role="status" className="sz-card p-6">
        <h1 className="sz-h2 mb-3">Trilha</h1>
        <NaoDeuParaLer>O seu andamento continua guardado.</NaoDeuParaLer>
      </section>
    </div>
  )
}
