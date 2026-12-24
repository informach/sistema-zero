import type { AgeBand } from '@sistemazero/core/age-bands'
import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import type { LearnerTracksView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import { kidsLearningGuidance } from '@sistemazero/core/kids-platform'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import {
  Check,
  ChevronDown,
  ChevronRight,
  Cpu,
  FlaskConical,
  Gamepad2,
  HeartHandshake,
  type LucideIcon,
  Palette,
  Play,
  Route,
  Sigma,
  Sparkles,
  SpellCheck,
  Trophy,
  Zap,
} from 'lucide-react'
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import {
  type AprenderDesafio,
  aprenderDesafios,
  aprenderTrilhas,
  areaName,
  bandName,
  etapasFalada,
  etapasLine,
  itemHref,
  proximaEtapa,
  trackAction,
} from '@/lib/band-tracks'
import { type BandVisual, jeitoDeProjeto, jeitoPequeno, tamanhoFx } from '@/lib/band-visual'
import { cn } from '@/lib/cn'
import { fromTrack } from '@/lib/course-return'
import { areaColor } from '../band-tracks/track-parts'
import { AprenderExplorador } from '../explorador/explorador-aprender'
import { cenaComposta } from '../faisca/cena-art'
import { AprenderFaisca } from '../faisca/faisca-aprender'
import { corDa, type FaiscaParte } from '../faisca/faisca-parts'
import type { ParaFazerLook } from '../para-fazer/para-fazer'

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
  baixo = false,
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
  /** Sem a altura mínima, na altura do conteúdo (os atalhos do Meu espaço, 12/12). */
  baixo?: boolean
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
      ? `fx-bloco relative ${baixo ? '' : 'min-h-56 '}gap-3 p-6${tinta}`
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

const AREA_ICONE: Readonly<Record<string, LucideIcon>> = {
  'criacao-de-jogos': Gamepad2,
  computacao: Cpu,
  matematica: Sigma,
  'lingua-portuguesa': SpellCheck,
  ciencias: FlaskConical,
  arte: Palette,
  'emocoes-e-convivencia': HeartHandshake,
}

/** O ícone de cada área (o da prancha); área nova cai no brilho. */
export function areaIcone(slug: string | null): LucideIcon {
  return (slug && AREA_ICONE[slug]) || Sparkles
}

/**
 * As peças do Aprender em cada família de desenho (Marco C, C1): `fx-*` da Faísca ao Inventor,
 * `aq-*` no Arquiteto e as peças comuns do Kids (que o `visionario.css`/`realizador.css` vestem)
 * no Visionário e no Realizador. A mesma régua do "Para fazer".
 */
function pecas(look: ParaFazerLook) {
  if (look.kind === 'faixa') {
    const tam = tamanhoFx(look.visual)
    const base = `fx-botao${tam ? ` fx-botao--${tam}` : ''} w-fit`
    return {
      carta: 'fx-carta',
      botao: base,
      botaoBranco: `${base} fx-botao--branco`,
      secao: cn('sz-display', look.visual === 'faisca' ? 'text-4xl' : 'text-3xl'),
      nome: cn('font-black leading-tight', look.visual === 'faisca' ? 'text-2xl' : 'text-xl'),
      ouvir: jeitoPequeno(look.visual),
    }
  }
  if (look.kind === 'arquiteto')
    return {
      carta: 'aq-carta',
      botao: 'aq-botao w-fit',
      botaoBranco: 'aq-botao aq-botao--branco w-fit',
      secao: 'sz-display text-[1.3125rem]',
      nome: 'font-black text-[1.0625rem] leading-tight',
      ouvir: false,
    }
  return {
    carta: 'kids-carta rounded-[1.25rem]',
    botao: 'sz-btn-gradient inline-flex min-h-11 w-fit items-center gap-2 px-5 text-base',
    botaoBranco:
      'sz-btn-gradient sz-btn-contorno inline-flex min-h-11 w-fit items-center gap-2 px-5 text-base',
    secao: 'sz-display text-[1.3125rem]',
    nome: 'font-black text-[1.0625rem] leading-tight',
    ouvir: false,
  }
}

/** O link do botão: "Continuar" vai direto à próxima etapa; o resto abre a trilha (o mapa). */
function hrefDoBotao(track: LearnerTrackView): string {
  const proximo = track.items.find((item) => !item.done) ?? null
  return (
    (trackAction(track) === 'Continuar' && proximo
      ? itemHref(proximo, fromTrack(track.id))
      : null) ?? `/trilhas/${track.id}`
  )
}

/** A capa da trilha: a do próximo item por fazer; sem ela, a primeira capa que a trilha tiver. */
export function capaDaTrilha(track: Pick<LearnerTrackView, 'items'>): string | null {
  const proximo = track.items.find((item) => !item.done)
  return (
    proximo?.coverImageUrl ?? track.items.find((item) => item.coverImageUrl)?.coverImageUrl ?? null
  )
}

function Barra({
  done,
  total,
  cor = '#2fbf71',
  fundo = '#dde5f0',
}: {
  done: number
  total: number
  cor?: string
  fundo?: string
}) {
  const percent = total > 0 ? Math.round((done / total) * 100) : 0
  return (
    <span
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={Math.max(total, 1)}
      aria-valuenow={Math.min(done, Math.max(total, 1))}
      aria-label={etapasLine(done, total)}
      className="block h-3 min-w-16 flex-1 overflow-hidden rounded-full"
      style={{ background: fundo }}
    >
      <i
        className="block h-full rounded-full"
        style={{ width: `${Math.max(4, percent)}%`, background: cor }}
      />
    </span>
  )
}

/** O cartão de uma trilha da lista (Marco C, C1): área, nome, barra, próxima etapa e o botão. */
function TrilhaCartao({
  track,
  catalog,
  look,
}: {
  track: LearnerTrackView
  catalog: AgeBandsCatalog | null
  look: ParaFazerLook
}) {
  const p = pecas(look)
  const Icone = areaIcone(track.areaSlug)
  const area = areaName(track.areaSlug, catalog)
  const acao = trackAction(track)
  const proxima = proximaEtapa(track)
  if (look.kind === 'faixa') {
    // Da Faísca ao Inventor (14/12/2026): a capa em cima, o nome, a frase, a barra e o botão azul.
    const capa = capaDaTrilha(track)
    const tom = areaColor(track.areaSlug)
    return (
      <li className={cn(p.carta, 'flex flex-col overflow-hidden')}>
        <div
          className="relative h-40 shrink-0"
          style={{ background: `color-mix(in oklab, ${tom} 14%, white)` }}
        >
          {capa ? (
            <img src={capa} alt="" className="size-full object-contain p-3" />
          ) : (
            <span aria-hidden className="grid size-full place-items-center" style={{ color: tom }}>
              <Icone className="size-16" strokeWidth={2} />
            </span>
          )}
          {p.ouvir ? (
            <ZappyOuvirButton
              textos={[track.name, etapasFalada(track.done, track.total), proxima ?? '']}
              className="fx-ouvir absolute top-3 right-3"
            />
          ) : null}
        </div>
        <div className="flex flex-1 flex-col gap-3 p-5">
          <div className="flex min-w-0 flex-col gap-1">
            <Link
              href={`/trilhas/${track.id}`}
              prefetch={false}
              className="sz-display text-2xl leading-tight [overflow-wrap:anywhere]"
            >
              {track.name}
            </Link>
            {track.objective ? (
              <p className="m-0 line-clamp-1 font-bold text-(--sz-ink-muted)">{track.objective}</p>
            ) : null}
          </div>
          <div className="flex items-center gap-3">
            <Barra done={track.done} total={track.total} />
            <b className="whitespace-nowrap text-(--sz-ink-muted) text-sm">
              {etapasLine(track.done, track.total)}
            </b>
          </div>
          <Link
            href={hrefDoBotao(track)}
            prefetch={false}
            className={cn(p.botao, 'mt-auto w-full')}
            style={corDa('inicio')}
          >
            <Play className="size-5" fill="currentColor" aria-hidden />
            {acao}
          </Link>
        </div>
      </li>
    )
  }
  return (
    <li className={cn(p.carta, 'flex flex-col gap-3 p-5')}>
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="grid size-12 shrink-0 place-items-center rounded-xl text-white"
          style={{ background: areaColor(track.areaSlug) }}
        >
          <Icone className="size-6" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          {area ? (
            <span
              className="font-black text-xs uppercase tracking-[0.08em]"
              style={{ color: areaColor(track.areaSlug) }}
            >
              {area}
            </span>
          ) : null}
          <Link href={`/trilhas/${track.id}`} prefetch={false} className={p.nome}>
            {track.name}
          </Link>
        </div>
        {p.ouvir ? (
          <ZappyOuvirButton
            textos={[track.name, etapasFalada(track.done, track.total), proxima ?? '']}
            className="fx-ouvir shrink-0"
          />
        ) : null}
      </div>
      <div className="flex items-center gap-3">
        <Barra done={track.done} total={track.total} />
        <b className="whitespace-nowrap text-(--sz-ink-muted) text-sm">
          {etapasLine(track.done, track.total)}
        </b>
      </div>
      {proxima ? <p className="m-0 font-bold text-(--sz-ink-muted)">{proxima}</p> : null}
      <Link
        href={hrefDoBotao(track)}
        prefetch={false}
        className={cn('mt-auto', acao === 'Continuar' ? p.botao : p.botaoBranco)}
      >
        {acao === 'Continuar' ? <Play className="size-5" fill="currentColor" aria-hidden /> : null}
        {acao}
      </Link>
    </li>
  )
}

/** A trilha em andamento, maior, no começo da lista (o bloco verde até o Inventor; com a arte depois). */
function TrilhaDestaque({
  track,
  catalog,
  look,
  adulto,
}: {
  track: LearnerTrackView
  catalog: AgeBandsCatalog | null
  look: ParaFazerLook
  adulto: boolean
}) {
  const p = pecas(look)
  const Icone = areaIcone(track.areaSlug)
  const area = areaName(track.areaSlug, catalog)
  const acao = trackAction(track)
  const proxima = proximaEtapa(track)
  if (look.kind === 'faixa') {
    // O banner verde (14/12/2026): o nome da trilha em cima, a próxima etapa grande, a barra, o
    // botão branco e, à direita, a capa da próxima etapa.
    const proximo = track.items.find((item) => !item.done) ?? null
    const capa = capaDaTrilha(track)
    return (
      <li
        className="relative flex flex-col-reverse overflow-hidden rounded-[1.875rem] text-white md:col-span-full md:flex-row"
        style={{
          ...corDa('aprender'),
          background: 'var(--fx-cor)',
          boxShadow: '0 8px 0 var(--fx-degrau)',
        }}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-3 p-6 md:p-8">
          <div className="flex items-center gap-3 pr-28 md:pr-0">
            <span
              aria-hidden
              className="fx-peca size-12 shrink-0 rounded-[1rem]"
              style={{ color: 'var(--fx-cor)' }}
            >
              <Icone className="size-6" strokeWidth={2.25} />
            </span>
            <Link
              href={`/trilhas/${track.id}`}
              prefetch={false}
              className="font-black text-sm uppercase tracking-[0.1em] opacity-95 [overflow-wrap:anywhere]"
            >
              {track.name}
            </Link>
          </div>
          <span className="sz-display text-3xl leading-tight [overflow-wrap:anywhere] md:text-4xl">
            {proximo?.title ?? track.name}
          </span>
          <div className="flex max-w-[34rem] items-center gap-3">
            <Barra
              done={track.done}
              total={track.total}
              cor="#ffc02e"
              fundo="rgb(255 255 255 / 0.3)"
            />
            <b className="whitespace-nowrap">{etapasLine(track.done, track.total)}</b>
          </div>
          <Link
            href={hrefDoBotao(track)}
            prefetch={false}
            className={cn(p.botaoBranco, 'mt-1 text-(--fx-cor)!')}
          >
            <Play className="size-6" fill="currentColor" aria-hidden />
            {acao}
          </Link>
        </div>
        {capa ? (
          <div className="h-44 shrink-0 bg-white/15 md:h-auto md:w-[40%] md:max-w-[26rem]">
            <img src={capa} alt="" className="size-full object-cover" />
          </div>
        ) : null}
        {p.ouvir ? (
          <ZappyOuvirButton
            textos={[
              track.name,
              proximo?.title ?? '',
              etapasFalada(track.done, track.total),
              proxima ?? '',
            ]}
            className="fx-ouvir absolute top-4 right-4"
          />
        ) : null}
      </li>
    )
  }
  return (
    <li
      className={cn(p.carta, 'flex flex-col-reverse overflow-hidden md:col-span-full lg:flex-row')}
    >
      <div className="h-40 shrink-0 lg:h-auto lg:w-[17.5rem]">
        <img
          src={cenaComposta({
            fundo: 'floresta',
            // O Visionário e o Realizador não têm mascote nas páginas: só a estrela.
            pecas:
              look.kind === 'arquiteto'
                ? [
                    { id: 'gato', x: 470, y: 430, escala: 2.2 },
                    { id: 'estrela', x: 820, y: 330, escala: 1.5 },
                  ]
                : [{ id: 'estrela', x: 820, y: 330, escala: adulto ? 1.3 : 1.5 }],
          })}
          alt=""
          className="size-full object-cover object-[50%_70%]"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2.5 p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-black text-(--sz-ink-muted) text-xs uppercase tracking-[0.08em]">
            {acao === 'Continuar' ? 'Em andamento' : 'Sua trilha'}
          </span>
          {area ? (
            <span
              className={
                look.kind === 'arquiteto'
                  ? 'aq-etq'
                  : 'rounded-lg bg-(--sz-ground-alt) px-2.5 py-0.5 font-extrabold text-(--sz-ink-muted) text-[0.8125rem]'
              }
            >
              {area}
            </span>
          ) : null}
        </div>
        <Link
          href={`/trilhas/${track.id}`}
          prefetch={false}
          className="sz-display text-[1.75rem] leading-tight"
        >
          {track.name}
        </Link>
        <div className="flex max-w-[34rem] items-center gap-3">
          <Barra done={track.done} total={track.total} />
          <b className="whitespace-nowrap text-(--sz-ink-muted) text-sm">
            {etapasLine(track.done, track.total)}
          </b>
        </div>
        {proxima ? <p className="m-0 font-bold text-(--sz-ink-muted)">{proxima}</p> : null}
        <Link
          href={hrefDoBotao(track)}
          prefetch={false}
          className={cn(
            'mt-1',
            look.kind === 'arquiteto' ? 'aq-botao aq-botao--verde w-fit' : p.botao,
          )}
        >
          <Play className="size-5" fill="currentColor" aria-hidden />
          {acao}
        </Link>
      </div>
    </li>
  )
}

/** O desafio da faixa seguinte, o último cartão: selo dourado, "XP em dobro" e o andamento. */
function DesafioCartao({
  desafio,
  catalog,
  look,
}: {
  desafio: AprenderDesafio
  catalog: AgeBandsCatalog | null
  look: ParaFazerLook
}) {
  const p = pecas(look)
  const area = areaName(desafio.areaSlug, catalog)
  const acao = desafio.done > 0 ? 'Continuar' : 'Começar'
  return (
    <li
      className={cn(p.carta, 'flex flex-col gap-3 bg-[#fffaf0]! p-5')}
      style={{ boxShadow: '0 0 0 2px #f2c14e, 0 5px 0 2px #e0a526' }}
    >
      <div className="flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-(--sz-kids-amarelo,#ffc02e) px-3 py-1 font-extrabold text-[#3d2a00] text-sm">
          <Trophy className="size-4" aria-hidden />
          Desafio · faixa {bandName(desafio.band, catalog)}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff1c2] px-3 py-1 font-extrabold text-[#6b4a00] text-sm">
          <Zap className="size-4" aria-hidden />
          XP em dobro
        </span>
      </div>
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="grid size-12 shrink-0 place-items-center rounded-xl bg-(--sz-kids-amarelo,#ffc02e) text-[#3d2a00]"
        >
          <Trophy className="size-6" />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          {area ? (
            <span className="font-black text-[#8a5a00] text-xs uppercase tracking-[0.08em]">
              {area}
            </span>
          ) : null}
          <Link
            href={`/trilhas/desafio?trilha=${desafio.trackId}`}
            prefetch={false}
            className={p.nome}
          >
            {desafio.trackName}
          </Link>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Barra done={desafio.done} total={desafio.total} cor="#e0a526" />
        <b className="whitespace-nowrap text-[#6b4a00] text-sm">
          {etapasLine(desafio.done, desafio.total)}
        </b>
      </div>
      {desafio.proxima ? <p className="m-0 font-bold text-[#5c4300]">{desafio.proxima}</p> : null}
      <Link
        href={`/trilhas/desafio?trilha=${desafio.trackId}`}
        prefetch={false}
        className={cn('mt-auto text-[#3d2a00]!', p.botao)}
        style={
          look.kind === 'faixa'
            ? corDa('ajuda')
            : { background: '#ffc02e', boxShadow: '0 4px 0 #b98100' }
        }
      >
        <Play className="size-5" fill="currentColor" aria-hidden />
        {acao}
      </Link>
    </li>
  )
}

/** Uma linha compacta clicável (Para relembrar). */
function LinhaCompacta({
  href,
  icone,
  titulo,
  faixa,
  feitos,
}: {
  href: string | null
  icone: ReactNode
  titulo: string
  faixa?: string | null
  feitos?: { done: number; total: number } | null
}) {
  const corpo = (
    <>
      <span aria-hidden className="shrink-0 text-(--sz-ink-muted)">
        {icone}
      </span>
      <span className="min-w-0 flex-1 font-extrabold [overflow-wrap:anywhere]">{titulo}</span>
      {faixa ? (
        <span className="hidden shrink-0 font-bold text-(--sz-ink-muted) text-sm sm:inline">
          {faixa}
        </span>
      ) : null}
      {feitos ? (
        <span className="flex w-44 shrink-0 items-center gap-2 max-sm:w-28">
          <Barra done={feitos.done} total={feitos.total} cor="#8a97b1" />
          <b className="whitespace-nowrap text-(--sz-ink-muted) text-xs">
            {feitos.done} de {feitos.total}
          </b>
        </span>
      ) : null}
      {href ? <ChevronRight className="size-5 shrink-0" aria-hidden /> : null}
    </>
  )
  const classe =
    'flex min-h-12 items-center gap-3 border-(--sz-line) border-t px-4 py-2.5 first:border-t-0'
  return (
    <li className="border-(--sz-line) border-t first:border-t-0">
      {href ? (
        <Link href={href} prefetch={false} className={cn(classe, 'border-t-0 hover:bg-white/60')}>
          {corpo}
        </Link>
      ) : (
        <div className={cn(classe, 'border-t-0')}>{corpo}</div>
      )}
    </li>
  )
}

function Lista({
  id,
  titulo,
  frase,
  look,
  children,
}: {
  id: string
  titulo: string
  frase?: string
  look: ParaFazerLook
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h2 id={id} className={pecas(look).secao}>
        {titulo}
      </h2>
      {frase ? <p className="m-0 font-bold text-(--sz-ink-muted) text-sm">{frase}</p> : null}
      <ul className="m-0 list-none overflow-hidden rounded-2xl bg-(--sz-ground-alt,#eef1f8) p-0">
        {children}
      </ul>
    </section>
  )
}

/**
 * "Como aprender" como faixa curta que pode ser recolhida, abaixo do título (Marco C, C1): o título
 * da faixa, os três passos e "Ver exemplos e pedir ajuda". Só nas faixas que têm (do Arquiteto em
 * diante); aberta por padrão, "Recolher" fecha.
 */
export function ComoAprender({ band, look }: { band: AgeBand | null; look: ParaFazerLook }) {
  const guia = kidsLearningGuidance(band)
  return (
    <details open className={cn(pecas(look).carta, 'group px-5 py-4')}>
      <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-black text-(--sz-ink-muted) text-xs uppercase tracking-[0.08em]">
            Como aprender
          </span>
          <span className="font-extrabold">{guia.title}</span>
        </span>
        <span className="inline-flex items-center gap-1 font-bold text-(--sz-ink-muted) text-sm">
          <span className="group-open:hidden">Mostrar</span>
          <span className="hidden group-open:inline">Recolher</span>
          <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
        </span>
      </summary>
      <div className="mt-3 flex flex-col gap-3">
        <ol className="m-0 grid list-none gap-4 p-0 md:grid-cols-3">
          {guia.steps.map((passo, index) => (
            <li key={passo} className="flex items-start gap-2.5">
              <span
                aria-hidden
                className="grid size-7 shrink-0 place-items-center rounded-full bg-[#e8eeff] font-black text-(--sz-action) text-sm"
              >
                {index + 1}
              </span>
              <span className="font-bold text-[0.9375rem] leading-snug">{passo}</span>
            </li>
          ))}
        </ol>
        <Link
          href="/como-fazer"
          prefetch={false}
          className="inline-flex min-h-11 w-fit items-center font-extrabold text-(--sz-action) text-sm"
        >
          Ver exemplos e pedir ajuda
        </Link>
      </div>
    </details>
  )
}

/**
 * O Aprender numa coluna só, nas 7 faixas (Marco C, C1; pranchas XX-1): o "Para fazer" (que vem
 * pronto da página), as trilhas da faixa numa lista (a em andamento primeiro e maior, o desafio da
 * faixa seguinte por último) e "Para relembrar" no fim. Curso só aparece dentro de trilha: não há
 * lista de cursos soltos nem de "todas as idades" (os cursos antigos da Jornada estão numa trilha
 * livre, em `view.free`). Sem liga, sem missões, sem mapa e sem "Caminho/Lista": o mapa fica na
 * página da trilha.
 */
export function AprenderLista({
  look,
  band,
  view,
  catalog,
  paraFazer,
}: {
  look: ParaFazerLook
  /** A faixa de apresentação (o Realizador não tem desafio nem mascote). */
  band: AgeBand | null
  view: LearnerTracksView
  catalog: AgeBandsCatalog | null
  /** O destaque "Para fazer" (`ParaFazerDestaque`), ou nada. */
  paraFazer?: ReactNode
}) {
  // A Faísca tem a página própria (canvas "Aprender da Faísca", 15/12/2026).
  if (look.kind === 'faixa' && look.visual === 'faisca')
    return <AprenderFaisca view={view} catalog={catalog} pedidos={paraFazer} />
  // O Explorador também (proposta de 24/12/2026).
  if (look.kind === 'faixa' && look.visual === 'explorador')
    return <AprenderExplorador view={view} catalog={catalog} pedidos={paraFazer} />
  const p = pecas(look)
  const adulto = band === 'realizador'
  const { destaque, demais } = aprenderTrilhas(view)
  const desafios = aprenderDesafios(view, band)
  const faixa = view.band.band
  const pequena = look.kind === 'faixa' && jeitoPequeno(look.visual)
  const tituloTrilhas = pequena
    ? 'Suas trilhas'
    : faixa
      ? `Trilhas da faixa ${bandName(faixa, catalog)}`
      : 'Trilhas'
  if (look.kind === 'faixa' && (destaque || desafios.length)) {
    // Da Faísca ao Inventor (14/12/2026): o banner da trilha em andamento sozinho, em cima, e as
    // outras em "Outras trilhas".
    const outras = demais.length + desafios.length > 0
    return (
      <div className="flex flex-col gap-8">
        {paraFazer}
        {destaque ? (
          <ul aria-label="Sua trilha agora" className="m-0 list-none p-0">
            <TrilhaDestaque track={destaque} catalog={catalog} look={look} adulto={adulto} />
          </ul>
        ) : null}
        {outras ? (
          <section aria-labelledby="aprender-trilhas" className="flex flex-col gap-4">
            <h2 id="aprender-trilhas" className={p.secao}>
              {destaque ? 'Outras trilhas' : tituloTrilhas}
            </h2>
            <ul
              className={cn(
                'm-0 grid list-none gap-5 p-0 md:grid-cols-2',
                look.visual === 'faisca' ? null : 'xl:grid-cols-3',
              )}
            >
              {demais.map((track) => (
                <TrilhaCartao key={track.id} track={track} catalog={catalog} look={look} />
              ))}
              {desafios.map((desafio) => (
                <DesafioCartao
                  key={desafio.trackId}
                  desafio={desafio}
                  catalog={catalog}
                  look={look}
                />
              ))}
            </ul>
          </section>
        ) : null}
        <ParaRelembrar view={view} catalog={catalog} look={look} />
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-8">
      {paraFazer}
      {destaque || desafios.length ? (
        <section aria-labelledby="aprender-trilhas" className="flex flex-col gap-4">
          <h2 id="aprender-trilhas" className={p.secao}>
            {tituloTrilhas}
          </h2>
          <ul className="m-0 grid list-none gap-5 p-0 md:grid-cols-2 xl:grid-cols-3">
            {destaque ? (
              <TrilhaDestaque track={destaque} catalog={catalog} look={look} adulto={adulto} />
            ) : null}
            {demais.map((track) => (
              <TrilhaCartao key={track.id} track={track} catalog={catalog} look={look} />
            ))}
            {desafios.map((desafio) => (
              <DesafioCartao
                key={desafio.trackId}
                desafio={desafio}
                catalog={catalog}
                look={look}
              />
            ))}
          </ul>
        </section>
      ) : (
        <p role="status" className={cn(p.carta, 'm-0 p-5 font-bold')}>
          Ainda não há trilhas para esta faixa. Elas aparecem aqui assim que a equipe publicar.
        </p>
      )}

      <ParaRelembrar view={view} catalog={catalog} look={look} />
    </div>
  )
}

function ParaRelembrar({
  view,
  catalog,
  look,
}: {
  view: LearnerTracksView
  catalog: AgeBandsCatalog | null
  look: ParaFazerLook
}) {
  if (!view.review.length) return null
  return (
    <Lista
      id="aprender-relembrar"
      titulo="Para relembrar"
      frase="Trilhas das faixas de antes. Abertas para rever quando quiser."
      look={look}
    >
      {view.review.map((track) => (
        <LinhaCompacta
          key={track.id}
          href={`/trilhas/${track.id}`}
          icone={<Route className="size-5" />}
          titulo={track.name}
          faixa={track.ageBand ? `Faixa ${bandName(track.ageBand, catalog)}` : null}
          feitos={{ done: track.done, total: track.total }}
        />
      ))}
    </Lista>
  )
}
