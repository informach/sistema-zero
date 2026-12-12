import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import type {
  LearnerTrackItemView,
  LearnerTracksView,
  LearnerTrackView,
} from '@sistemazero/core/band-tracks'
import type { MyCourseView } from '@sistemazero/member-shell/lib/types'
import { BookOpen, Check, Library, Route, Shapes, Star, Zap } from 'lucide-react'
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import {
  areaName,
  bandColor,
  bandName,
  challengeGroups,
  itemHref,
  trackAction,
} from '@/lib/band-tracks'
import { type BandVisual, jeitoDeProjeto } from '@/lib/band-visual'
import { cn } from '@/lib/cn'
import { areaColor } from '../band-tracks/track-parts'
import { corDa, type FaiscaParte } from '../faisca/faisca-parts'

/** A cor de cada cartão: um tom da paleta e o degrau mais escuro (a régua do `fx-bloco`). */
function cor(cor: string): CSSProperties {
  return {
    '--fx-cor': cor,
    '--fx-degrau': `color-mix(in oklab, ${cor} 70%, black)`,
  } as CSSProperties
}

/**
 * Um cartão do Aprender no jeito da faixa (redesenho por faixa de 11/12/2026). Na Faísca é o bloco
 * de cor com o desenho e o nome grande; no Explorador e no Construtor, o cartão branco com o
 * ladrilho da cor (ou a capa), o nome, a linha de apoio e a barra.
 */
export function FaixaCartao({
  visual,
  href,
  titulo,
  linha,
  icone,
  tom,
  parte,
  capa = null,
  feitos = null,
  feito = false,
}: {
  visual: BandVisual
  href: string | null
  titulo: string
  linha?: string | null
  icone: ReactNode
  /** A cor do cartão (a da área, da faixa, do desafio). */
  tom?: string
  /** Ou a cor de uma parte da plataforma. */
  parte?: FaiscaParte
  capa?: string | null
  feitos?: { done: number; total: number } | null
  feito?: boolean
}) {
  const estilo = parte ? corDa(parte) : cor(tom ?? '#1b5cf3')
  const barra = feitos ? (
    <span
      className={cn('fx-barra h-3', visual === 'faisca' ? 'bg-white/30' : 'bg-(--sz-ground-alt)')}
      role="img"
      aria-label={`${feitos.done} de ${feitos.total} feitos`}
    >
      <i
        style={{
          width: `${Math.max(4, Math.round((feitos.done / Math.max(1, feitos.total)) * 100))}%`,
          ['--fx-cor' as string]: visual === 'faisca' ? '#ffc02e' : '#2fbf71',
        }}
      />
    </span>
  ) : null
  const selo = feito ? (
    <span className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-[#2fbf71] text-white shadow-[0_3px_0_#0b7a54]">
      <Check className="size-5" strokeWidth={3} aria-hidden />
      <span className="sr-only">Feito</span>
    </span>
  ) : null
  const conteudo =
    visual === 'faisca' ? (
      <>
        {selo}
        <span
          className="fx-peca size-20 self-start rounded-[1.4rem]"
          style={{ color: 'var(--fx-cor)' }}
        >
          {icone}
        </span>
        <span className="sz-display text-3xl leading-tight [overflow-wrap:anywhere]">{titulo}</span>
        {linha ? <span className="font-extrabold text-lg opacity-95">{linha}</span> : null}
        {barra}
      </>
    ) : (
      <>
        {selo}
        {capa ? (
          <img
            src={capa}
            alt=""
            className={cn(
              'shrink-0 rounded-2xl bg-white object-cover',
              jeitoDeProjeto(visual) ? 'size-16' : 'size-20',
            )}
          />
        ) : (
          <span
            aria-hidden
            className={cn(
              'fx-ladrilho shrink-0',
              visual === 'inventor'
                ? 'fx-ladrilho--in'
                : visual === 'construtor'
                  ? 'fx-ladrilho--co'
                  : 'fx-ladrilho--ex',
            )}
            style={estilo}
          >
            {icone}
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span
            className={cn(
              'font-black leading-tight [overflow-wrap:anywhere]',
              jeitoDeProjeto(visual) ? 'text-lg' : 'text-xl',
            )}
          >
            {titulo}
          </span>
          {linha ? <span className="font-bold text-(--sz-ink-muted)">{linha}</span> : null}
          {barra}
        </span>
      </>
    )
  // No amarelo da ajuda o texto é escuro (o branco não passa no contraste).
  const tinta = parte === 'ajuda' ? ' text-(--sz-ink)!' : ''
  const classe =
    visual === 'faisca'
      ? `fx-bloco relative min-h-56 gap-3 p-6${tinta}`
      : 'fx-carta relative flex items-center gap-4 p-4 md:p-5'
  return href ? (
    <Link
      href={href}
      prefetch={false}
      className={classe}
      style={visual === 'faisca' ? estilo : undefined}
    >
      {conteudo}
    </Link>
  ) : (
    <div className={cn(classe, 'opacity-80')} style={visual === 'faisca' ? estilo : undefined}>
      {conteudo}
    </div>
  )
}

/** Uma seção do Aprender: o título no tamanho da faixa e a grade dos cartões. */
export function FaixaSecao({
  visual,
  id,
  titulo,
  frase,
  children,
}: {
  visual: BandVisual
  id: string
  titulo: string
  frase?: string
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id={id} className={cn('sz-display', visual === 'faisca' ? 'text-4xl' : 'text-3xl')}>
          {titulo}
        </h2>
        {frase ? <p className="font-bold text-(--sz-ink-muted) text-lg">{frase}</p> : null}
      </div>
      <div
        className={cn(
          'grid gap-5',
          visual === 'faisca' ? 'sm:grid-cols-2 xl:grid-cols-3' : 'md:grid-cols-2 xl:grid-cols-3',
        )}
      >
        {children}
      </div>
    </section>
  )
}

/**
 * O Aprender abaixo da trilha principal, no jeito da faixa (redesenho por faixa de 11/12/2026): as
 * outras trilhas da faixa, os desafios da faixa seguinte, o que é para todas as idades, as trilhas
 * para relembrar, os cursos fora das trilhas e as atividades. Quando a coluna da direita já mostra
 * os desafios e o relembrar (Explorador e Construtor com a trilha principal), eles não se repetem.
 */
export function AprenderDaFaixa({
  visual,
  view,
  catalog,
  outras,
  semTrilhaPrincipal,
  ladoMostraExtras,
  cursos,
  cursosFalharam,
}: {
  visual: BandVisual
  view: LearnerTracksView
  catalog: AgeBandsCatalog | null
  /** As trilhas da faixa fora da principal (vazio quando a coluna da direita já as lista). */
  outras: readonly LearnerTrackView[]
  semTrilhaPrincipal: boolean
  /** A coluna da direita já tem os desafios e o relembrar. */
  ladoMostraExtras: boolean
  cursos: readonly MyCourseView[]
  cursosFalharam: boolean
}) {
  const desafios = ladoMostraExtras ? [] : challengeGroups(view)
  const relembrar = ladoMostraExtras ? [] : view.review
  const faixaDosDesafios = view.challenges?.band ?? null
  const icone = (Icone: typeof Route) => (
    <Icone className={visual === 'faisca' ? 'size-10' : 'size-6'} strokeWidth={2.25} aria-hidden />
  )
  return (
    <div className="flex flex-col gap-10">
      {outras.length ? (
        <FaixaSecao
          visual={visual}
          id="faixa-trilhas"
          titulo={semTrilhaPrincipal ? 'Escolha uma trilha' : 'Mais trilhas da sua faixa'}
        >
          {outras.map((trilha) => (
            <FaixaCartao
              key={trilha.id}
              visual={visual}
              href={`/trilhas/${trilha.id}`}
              titulo={areaName(trilha.areaSlug, catalog) ?? trilha.name}
              linha={`${trilha.done} de ${trilha.total} · ${trackAction(trilha)}`}
              icone={icone(Route)}
              tom={areaColor(trilha.areaSlug)}
              feitos={{ done: trilha.done, total: trilha.total }}
              feito={trilha.total > 0 && trilha.done >= trilha.total}
            />
          ))}
        </FaixaSecao>
      ) : null}

      {desafios.length ? (
        <FaixaSecao
          visual={visual}
          id="faixa-desafios"
          titulo={visual === 'faisca' ? 'Quer ir além? Tem desafio!' : 'Para ir além'}
          frase={
            faixaDosDesafios
              ? `Desafios da faixa ${bandName(faixaDosDesafios, catalog)}. Faça quando quiser.`
              : 'Desafios para fazer quando quiser.'
          }
        >
          {desafios.map((grupo) => (
            <FaixaCartao
              key={grupo.trackId}
              visual={visual}
              href={`/trilhas/desafio?trilha=${grupo.trackId}`}
              titulo={areaName(grupo.areaSlug, catalog) ?? grupo.trackName}
              linha={grupo.items.length === 1 ? '1 desafio' : `${grupo.items.length} desafios`}
              icone={icone(Zap)}
              parte="ajuda"
            />
          ))}
        </FaixaSecao>
      ) : null}

      {view.allAges.length ? (
        <FaixaSecao visual={visual} id="faixa-todas-idades" titulo="Para todas as idades">
          {view.allAges.map((item: LearnerTrackItemView) => (
            <FaixaCartao
              key={`${item.kind}:${item.id}`}
              visual={visual}
              href={itemHref(item)}
              titulo={item.title}
              linha={item.kind === 'course' ? 'Curso' : 'Atividade'}
              icone={icone(item.kind === 'course' ? BookOpen : Shapes)}
              capa={item.coverImageUrl}
              tom="#0e7c86"
              feito={item.done}
            />
          ))}
        </FaixaSecao>
      ) : null}

      {relembrar.length ? (
        <FaixaSecao
          visual={visual}
          id="faixa-relembrar"
          titulo="Para relembrar"
          frase="Trilhas das faixas de antes. Abertas para rever quando quiser."
        >
          {relembrar.map((trilha) => (
            <FaixaCartao
              key={trilha.id}
              visual={visual}
              href={`/trilhas/${trilha.id}`}
              titulo={trilha.name}
              linha={`${trilha.done} de ${trilha.total}`}
              icone={icone(Star)}
              tom={trilha.ageBand ? bandColor(trilha.ageBand, catalog) : '#b98100'}
              feito={trilha.total > 0 && trilha.done >= trilha.total}
            />
          ))}
        </FaixaSecao>
      ) : null}

      {cursosFalharam ? (
        <p role="status" className="fx-carta-plana p-5 font-bold">
          Não conseguimos mostrar os outros cursos agora. Abra o Aprender de novo daqui a pouco.
        </p>
      ) : null}
      {cursos.length ? (
        <FaixaSecao
          visual={visual}
          id="faixa-cursos"
          titulo="Seus outros cursos"
          frase="Cursos que você tem e que não estão numa trilha."
        >
          {cursos.map((curso) => (
            <FaixaCartao
              key={curso.courseSlug}
              visual={visual}
              href={`/cursos/${encodeURIComponent(curso.courseSlug)}?de=inicio`}
              titulo={curso.title}
              linha={`${curso.progress.completedLessons} de ${curso.progress.totalLessons} aulas`}
              icone={icone(BookOpen)}
              capa={curso.coverImageUrl}
              tom="#1b5cf3"
              feitos={{
                done: curso.progress.completedLessons,
                total: curso.progress.totalLessons,
              }}
            />
          ))}
        </FaixaSecao>
      ) : null}

      <FaixaSecao
        visual={visual}
        id="faixa-atividades"
        titulo="Atividades"
        frase={
          visual === 'faisca'
            ? 'Jogos e desafios para fazer junto.'
            : 'Abra uma biblioteca ou continue o que começou.'
        }
      >
        <FaixaCartao
          visual={visual}
          href="/bibliotecas"
          titulo="Minhas bibliotecas"
          icone={icone(Library)}
          parte="estudio"
        />
        <FaixaCartao
          visual={visual}
          href="/atividades"
          titulo="Para fazer e continuar"
          icone={icone(Shapes)}
          parte="criar"
        />
      </FaixaSecao>
    </div>
  )
}
