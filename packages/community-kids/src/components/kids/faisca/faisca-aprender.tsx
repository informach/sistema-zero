import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import type { LearnerTracksView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import {
  Check,
  Cpu,
  FlaskConical,
  Gamepad2,
  type LucideIcon,
  Map as MapaIcone,
  Palette,
  Play,
  Pointer,
  Smile,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react'
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import {
  type AprenderDesafio,
  aprenderDesafios,
  areaName,
  etapasFalada,
  itemHref,
  mainTrack,
  trackAction,
} from '@/lib/band-tracks'
import { cn } from '@/lib/cn'
import { fromTrack } from '@/lib/course-return'
import { KidsMascot } from '../mascot'
import { cenaComposta } from './cena-art'
import { corDa, FaiscaBotao } from './faisca-parts'

/**
 * O Aprender da Faísca (canvas "Aprender da Faísca: análise e redesenho", 15/12/2026): a trilha
 * em andamento no alto, num herói verde com o Zappy, as bolinhas do caminho e UM botão amarelo;
 * depois os pedidos da escola e da família (vêm prontos da página), as outras trilhas em blocos
 * de cor e o desafio no fim. Sem "Para relembrar" (é a primeira faixa) e sem "faixa"/"XP" no
 * desafio. A partir do `lg` é o desenho do computador; abaixo, o do celular.
 */

/** As cores das áreas na Faísca: nenhuma repete o verde do Aprender nem outra área. */
const AREA_FAISCA: Readonly<Record<string, string>> = {
  'criacao-de-jogos': '#1b5cf3',
  computacao: '#4338ca',
  matematica: '#0e7c86',
  'lingua-portuguesa': '#a65d00',
  ciencias: '#b42318',
  arte: '#6b3fd1',
  'emocoes-e-convivencia': '#c8246f',
}

/** A cor da área na Faísca (todas passam AA com texto branco). */
export function corDaAreaFaisca(slug: string | null): string {
  return (slug && AREA_FAISCA[slug]) || '#1b5cf3'
}

function corDoBloco(cor: string): CSSProperties {
  return {
    '--fx-cor': cor,
    '--fx-degrau': `color-mix(in oklab, ${cor} 70%, black)`,
  } as CSSProperties
}

const ICONE_DA_AREA: Readonly<Record<string, LucideIcon>> = {
  'criacao-de-jogos': Gamepad2,
  computacao: Cpu,
  ciencias: FlaskConical,
  arte: Palette,
  'emocoes-e-convivencia': Smile,
}

/** O desenho da área na peça branca: 1-2-3 na Matemática, "Aa" no Português, o ícone nas outras. */
function DesenhoDaArea({ slug, tamanho }: { slug: string | null; tamanho: 'g' | 'p' }) {
  if (slug === 'matematica')
    return (
      <svg viewBox="0 0 96 64" aria-hidden className={tamanho === 'g' ? 'h-16 w-24' : 'h-10 w-14'}>
        <rect x="2" y="16" width="28" height="28" rx="7" fill="#ffc02e" />
        <rect x="34" y="16" width="28" height="28" rx="7" fill="#1b5cf3" />
        <rect x="66" y="16" width="28" height="28" rx="7" fill="#c8246f" />
        <text x="16" y="37" textAnchor="middle" fontWeight="800" fontSize="20" fill="#3d2a00">
          1
        </text>
        <text x="48" y="37" textAnchor="middle" fontWeight="800" fontSize="20" fill="#fff">
          2
        </text>
        <text x="80" y="37" textAnchor="middle" fontWeight="800" fontSize="20" fill="#fff">
          3
        </text>
      </svg>
    )
  if (slug === 'lingua-portuguesa')
    return (
      <span
        aria-hidden
        className={cn('sz-display leading-none', tamanho === 'g' ? 'text-[3.875rem]' : 'text-4xl')}
      >
        Aa
      </span>
    )
  const Icone = (slug && ICONE_DA_AREA[slug]) || Sparkles
  return (
    <Icone
      aria-hidden
      className={tamanho === 'g' ? 'size-[4.375rem]' : 'size-11'}
      strokeWidth={2.2}
    />
  )
}

/** O desenho pequeno da área (o selo do herói, na peça branca). */
function IconeDaArea({ slug }: { slug: string | null }) {
  if (slug === 'matematica')
    return (
      <svg viewBox="0 0 96 64" aria-hidden className="h-4 w-6 lg:h-5 lg:w-7">
        <rect x="2" y="16" width="28" height="28" rx="7" fill="#ffc02e" />
        <rect x="34" y="16" width="28" height="28" rx="7" fill="#1b5cf3" />
        <rect x="66" y="16" width="28" height="28" rx="7" fill="#c8246f" />
      </svg>
    )
  if (slug === 'lingua-portuguesa')
    return (
      <span aria-hidden className="sz-display text-base leading-none lg:text-lg">
        Aa
      </span>
    )
  const Icone = (slug && ICONE_DA_AREA[slug]) || Sparkles
  return <Icone aria-hidden className="size-5 lg:size-6" strokeWidth={2.4} />
}

/**
 * A trilha do herói: a em andamento; senão a principal que falta; senão a primeira que falta;
 * com tudo feito, a primeira (o herói comemora).
 */
export function trilhaDoHeroi(view: LearnerTracksView): LearnerTrackView | null {
  const todas = [...view.official, ...view.free]
  const falta = (track: LearnerTrackView) => track.total > 0 && track.done < track.total
  const principal = mainTrack(view)
  return (
    todas.find((track) => track.done > 0 && falta(track)) ??
    (principal && falta(principal) ? principal : null) ??
    todas.find(falta) ??
    todas[0] ??
    null
  )
}

/** As outras trilhas: as que faltam primeiro, as terminadas no fim. */
export function outrasTrilhas(
  view: LearnerTracksView,
  heroi: LearnerTrackView | null,
): LearnerTrackView[] {
  const outras = [...view.official, ...view.free].filter((track) => track.id !== heroi?.id)
  const feita = (track: LearnerTrackView) => track.total > 0 && track.done >= track.total
  return [...outras.filter((track) => !feita(track)), ...outras.filter(feita)]
}

/** A frase do Zappy no herói, pela situação da trilha. */
export function falaDoHeroi(track: LearnerTrackView): string {
  const acao = trackAction(track)
  if (acao === 'Rever') return 'Você terminou a trilha!'
  return acao === 'Continuar' ? 'Vamos continuar a trilha?' : 'Vamos começar?'
}

/** As bolinhas que aparecem: todas até 8; numa trilha maior, 7 em volta da etapa atual. */
export function bolinhasVisiveis(done: number, total: number): number[] {
  const todas = Array.from({ length: total }, (_, index) => index)
  if (total <= 8) return todas
  const inicio = Math.min(Math.max(0, done - 2), total - 7)
  return todas.slice(inicio, inicio + 7)
}

function OuvirRedondo({ textos, rotulo }: { textos: readonly string[]; rotulo: string }) {
  return <ZappyOuvirButton textos={textos} rotulo={rotulo} compacto className="fx-ouvir" />
}

/** As bolinhas do caminho, como no mapa da trilha: feitas, a atual e as que faltam. */
function Caminho({ track }: { track: LearnerTrackView }) {
  const atual = track.done < track.total ? track.done : -1
  const visiveis = bolinhasVisiveis(track.done, track.total)
  return (
    <ol
      role="img"
      aria-label={etapasFalada(track.done, track.total)}
      className="m-0 flex list-none items-center justify-between gap-1 p-0 lg:justify-start lg:gap-2"
    >
      {visiveis.map((index, posicao) => {
        const feita = index < track.done
        const ultima = index === track.total - 1
        const ligacao =
          posicao > 0 ? (
            <span
              aria-hidden
              className={cn(
                'hidden h-[5px] w-[18px] rounded-[3px] lg:block',
                index <= track.done ? 'bg-white/50' : 'bg-white/30',
              )}
            />
          ) : null
        const bolinha =
          index === atual ? (
            <span className="grid size-[3.125rem] place-items-center rounded-full bg-(--sz-action) text-white shadow-[0_0_0_4px_#fff,0_5px_0_4px_#005639] lg:size-[3.75rem] lg:shadow-[0_0_0_5px_#fff,0_6px_0_5px_#005639]">
              <Play className="size-[22px] lg:size-[26px]" fill="currentColor" aria-hidden />
            </span>
          ) : feita ? (
            <span className="grid size-[2.375rem] place-items-center rounded-full bg-(--sz-yellow) text-[#5c3b00] shadow-[0_3px_0_#b98100] lg:size-[2.875rem] lg:shadow-[0_4px_0_#b98100]">
              <Check className="size-5 lg:size-6" strokeWidth={3.4} aria-hidden />
            </span>
          ) : ultima ? (
            <span className="grid size-[2.375rem] place-items-center rounded-full bg-white/20 text-[#ffe08a] lg:size-[2.875rem]">
              <Star className="size-5 lg:size-6" fill="currentColor" aria-hidden />
            </span>
          ) : (
            <span className="grid size-[2.375rem] place-items-center rounded-full bg-white/20 font-black text-[1.0625rem] lg:size-[2.875rem] lg:text-xl">
              {index + 1}
            </span>
          )
        return (
          <li key={track.items[index]?.id ?? index} className="contents">
            {ligacao}
            {bolinha}
          </li>
        )
      })}
    </ol>
  )
}

/** O herói verde: a trilha de agora, com o Zappy, o caminho e o botão amarelo. */
function TrilhaHeroi({
  track,
  catalog,
}: {
  track: LearnerTrackView
  catalog: AgeBandsCatalog | null
}) {
  const acao = trackAction(track)
  const proximo = track.items.find((item) => !item.done) ?? null
  const titulo = proximo?.title ?? track.name
  const area = areaName(track.areaSlug, catalog) ?? track.name
  const fala = falaDoHeroi(track)
  const continuar =
    (acao !== 'Rever' && proximo ? itemHref(proximo, fromTrack(track.id)) : null) ??
    `/trilhas/${track.id}`
  const capa =
    proximo?.coverImageUrl ??
    track.items.find((item) => item.coverImageUrl)?.coverImageUrl ??
    cenaComposta({
      fundo: 'praia',
      pecas: [
        { id: 'peixe', x: 600, y: 420, escala: 1.8 },
        { id: 'estrela', x: 900, y: 330, escala: 1.4 },
      ],
    })
  const ouvir = [fala, titulo, etapasFalada(track.done, track.total)]
  const pose = acao === 'Rever' ? 'celebrating' : 'speaking'
  return (
    <section
      aria-labelledby="faisca-sua-trilha"
      className="fx-hero flex flex-col rounded-[1.75rem] shadow-[0_7px_0_var(--fx-degrau)] lg:min-h-[26.875rem] lg:flex-row lg:rounded-[2.25rem] lg:shadow-[0_8px_0_var(--fx-degrau)]"
      style={corDa('aprender')}
    >
      {/* A capa: em cima no celular, com a pílula do Zappy; à direita (40%) no computador. */}
      <div className="relative h-[10.625rem] shrink-0 lg:order-2 lg:h-auto lg:w-2/5">
        <img src={capa} alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute bottom-3 left-3 flex max-w-[calc(100%-1.5rem)] items-center gap-1.5 rounded-full bg-white py-1 pr-1.5 pl-1 text-(--sz-ink) shadow-[0_4px_0_rgb(0_0_0/0.18)] lg:hidden">
          <KidsMascot expression={pose} className="size-11 shrink-0" />
          <p className="m-0 min-w-0 font-black text-base leading-tight">{fala}</p>
          <ZappyOuvirButton
            textos={ouvir}
            rotulo="Ouvir o Zappy"
            compacto
            className="fx-ouvir size-11!"
          />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 px-[1.125rem] pt-4 pb-5 lg:order-1 lg:gap-[1.125rem] lg:p-9 lg:pt-8">
        <div className="hidden items-center gap-2.5 lg:flex">
          <KidsMascot expression={pose} className="size-[5.25rem] shrink-0" />
          <div className="flex min-w-0 items-center gap-3.5 rounded-[1.625rem] bg-white py-2.5 pr-2.5 pl-[1.375rem] text-(--sz-ink)">
            <p className="m-0 min-w-0 font-black text-2xl leading-tight">{fala}</p>
            <ZappyOuvirButton textos={ouvir} rotulo="Ouvir o Zappy" compacto className="fx-ouvir" />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          {area !== titulo ? (
            <p className="m-0 flex items-center gap-2 font-extrabold text-[1.0625rem] lg:gap-2.5 lg:text-[1.375rem]">
              <span
                aria-hidden
                className="fx-peca size-8 shrink-0 rounded-[0.625rem] text-(--fx-cor) lg:size-10 lg:rounded-xl"
              >
                <IconeDaArea slug={track.areaSlug} />
              </span>
              <span className="min-w-0 break-words hyphens-auto">{area}</span>
            </p>
          ) : null}
          <h2
            id="faisca-sua-trilha"
            className="sz-display fx-sombra m-0 text-[2.375rem] leading-[1.05] break-words hyphens-auto lg:text-[3.375rem]"
          >
            {titulo}
          </h2>
        </div>
        {track.total > 0 ? <Caminho track={track} /> : null}
        <div className="mt-1 flex flex-col gap-3 lg:mt-1.5 lg:flex-row lg:flex-wrap lg:items-center lg:gap-[1.125rem]">
          <FaiscaBotao
            href={continuar}
            amarelo
            grande
            className="w-full text-[1.625rem]! lg:w-auto lg:text-[1.875rem]!"
            icone={<Play className="size-[26px] lg:size-[30px]" fill="currentColor" aria-hidden />}
          >
            {acao}
          </FaiscaBotao>
          <Link
            href={`/trilhas/${track.id}`}
            prefetch={false}
            className="inline-flex min-h-14 items-center justify-center gap-2.5 rounded-[1.125rem] bg-white/[0.14] px-6 font-black text-[1.1875rem] text-white shadow-[inset_0_0_0_3px_rgb(255_255_255/0.55)] lg:min-h-16 lg:rounded-[1.25rem] lg:text-[1.3125rem]"
          >
            <MapaIcone className="size-[22px] lg:size-[26px]" strokeWidth={2.4} aria-hidden />
            Ver o caminho
          </Link>
        </div>
      </div>
    </section>
  )
}

/** As bolinhas de uma trilha da lista (até 8; numa maior, a barra amarela). */
function Bolinhas({ track }: { track: LearnerTrackView }) {
  const falada = etapasFalada(track.done, track.total)
  if (track.total > 8)
    return (
      <span
        role="img"
        aria-label={falada}
        className="block h-3.5 w-full max-w-[12rem] overflow-hidden rounded-full bg-white/30 lg:h-5"
      >
        <i
          className="block h-full rounded-full bg-(--sz-yellow)"
          style={{ width: `${Math.max(6, Math.round((track.done / track.total) * 100))}%` }}
        />
      </span>
    )
  return (
    <span role="img" aria-label={falada} className="flex flex-wrap gap-1.5 lg:gap-2">
      {Array.from({ length: track.total }, (_, index) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: posição fixa da bolinha
          key={index}
          className={cn(
            'size-3.5 rounded-full lg:size-5',
            index < track.done
              ? 'bg-(--sz-yellow) shadow-[0_2px_0_#b98100] lg:shadow-[0_3px_0_#b98100]'
              : 'bg-white/30',
          )}
        />
      ))}
    </span>
  )
}

/** A mãozinha de entrar (só no computador). */
function Mao({ cor, branca }: { cor: string; branca?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        'hidden size-14 shrink-0 place-items-center self-end rounded-[1.125rem] bg-white @lg:grid',
        branca
          ? 'shadow-[0_0_0_2px_var(--sz-line),0_4px_0_2px_var(--sz-card-step)]'
          : 'shadow-[0_5px_0_rgb(0_0_0/0.22)]',
      )}
      style={{ color: cor }}
    >
      <Pointer className="size-7" strokeWidth={2.3} />
    </span>
  )
}

/** Uma trilha de "Mais trilhas": o bloco de cor inteiro é o link para o mapa dela. */
function TrilhaBloco({ track }: { track: LearnerTrackView }) {
  const cor = corDaAreaFaisca(track.areaSlug)
  const feita = track.total > 0 && track.done >= track.total
  return (
    <li className="@container flex">
      <Link
        href={`/trilhas/${track.id}`}
        prefetch={false}
        aria-label={`${track.name}. ${etapasFalada(track.done, track.total)}`}
        className={cn(
          'fx-bloco w-full min-h-[11.625rem] gap-2.5 rounded-3xl p-4 @max-[10rem]:px-2.5 @lg:min-h-[12.5rem] @sm:flex-row @sm:items-center @lg:gap-6 @lg:rounded-[1.875rem] @lg:p-6',
          feita &&
            'bg-white! text-(--sz-ink)! shadow-[0_0_0_3px_#f2c14e,0_6px_0_3px_#e0a526]! @lg:shadow-[0_0_0_3px_#f2c14e,0_8px_0_3px_#e0a526]!',
        )}
        style={corDoBloco(cor)}
      >
        <span
          className="fx-peca size-[4.5rem] shrink-0 rounded-[1.25rem] @lg:size-32 @lg:rounded-[1.875rem]"
          style={
            feita
              ? { background: cor, color: '#fff', boxShadow: '0 6px 0 var(--fx-degrau)' }
              : { color: cor }
          }
        >
          <span className="@lg:hidden">
            <DesenhoDaArea slug={track.areaSlug} tamanho="p" />
          </span>
          <span className="hidden @lg:contents">
            <DesenhoDaArea slug={track.areaSlug} tamanho="g" />
          </span>
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-2.5 @lg:gap-3.5">
          <span className="sz-display text-[1.4375rem] leading-[1.05] break-words hyphens-auto @max-[10rem]:text-[1.1875rem] @lg:text-[2.125rem]">
            {track.name}
          </span>
          {feita ? (
            <span className="mt-auto inline-flex min-h-8 w-fit items-center whitespace-nowrap gap-1.5 rounded-full bg-(--sz-yellow) pr-3 pl-2 font-black text-[#3d2a00] text-[0.9375rem] @max-[10rem]:px-1.5 @lg:mt-0 @lg:min-h-10 @lg:gap-2 @lg:pr-4 @lg:pl-2.5 @lg:text-[1.1875rem]">
              <Star className="size-[18px] @lg:size-[22px]" fill="currentColor" aria-hidden />
              <span className="@lg:hidden">Terminou!</span>
              <span className="hidden @lg:inline">Você terminou!</span>
            </span>
          ) : (
            <span className="mt-auto @lg:mt-0">
              <Bolinhas track={track} />
            </span>
          )}
        </span>
        <Mao cor={cor} branca={feita} />
      </Link>
    </li>
  )
}

/** O desafio da faixa seguinte: o bloco amarelo do fim, sem falar de faixa nem de XP. */
function Desafio({ desafio }: { desafio: AprenderDesafio }) {
  const frase = `${desafio.trackName}: um desafio dos maiores.`
  return (
    <section
      aria-labelledby={`faisca-desafio-${desafio.trackId}`}
      className="flex flex-col gap-3.5 rounded-[1.625rem] bg-(--sz-yellow) p-[1.125rem] text-(--sz-ink) shadow-[0_7px_0_#b98100] lg:min-h-[11.875rem] lg:flex-row lg:items-center lg:gap-7 lg:rounded-[2rem] lg:px-8 lg:py-6 lg:shadow-[0_8px_0_#b98100]"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3 lg:gap-7">
        <KidsMascot
          expression="celebrating"
          className="size-[4.75rem] shrink-0 lg:size-[8.125rem]"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 lg:gap-1.5">
          <h2
            id={`faisca-desafio-${desafio.trackId}`}
            className="sz-display m-0 flex items-center gap-3 text-[1.625rem] leading-[1.1] lg:text-[2.375rem]"
          >
            <Trophy
              className="hidden size-[34px] shrink-0 lg:block"
              strokeWidth={2.3}
              aria-hidden
            />
            Quer um desafio?
          </h2>
          <p className="m-0 font-extrabold text-[#3d2a00] text-[1.0625rem] leading-snug break-words hyphens-auto lg:text-2xl">
            {frase}
          </p>
        </div>
        <OuvirRedondo textos={['Quer um desafio?', frase]} rotulo="Ouvir o desafio" />
      </div>
      <Link
        href={`/trilhas/desafio?trilha=${desafio.trackId}`}
        prefetch={false}
        className="inline-flex min-h-[3.75rem] shrink-0 items-center justify-center rounded-[1.25rem] bg-(--sz-ink) px-[1.875rem] font-black text-[1.3125rem] text-white shadow-[0_5px_0_#000] lg:min-h-[4.5rem] lg:rounded-[1.375rem] lg:text-2xl lg:shadow-[0_6px_0_#000]"
      >
        {desafio.done > 0 ? 'Continuar' : 'Tentar'}
      </Link>
    </section>
  )
}

/** Sem nenhuma trilha: o Zappy dormindo no lugar do herói, e o caminho para o Criar. */
function SemTrilhas() {
  return (
    <section
      aria-labelledby="faisca-sem-trilhas"
      className="fx-hero flex flex-col items-start gap-5 p-6 lg:flex-row lg:items-center lg:p-9"
      style={corDa('aprender')}
    >
      <KidsMascot expression="sleeping" className="size-28 shrink-0 lg:size-36" />
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="faisca-sem-trilhas" className="sz-display fx-sombra m-0 text-4xl lg:text-5xl">
            Logo chegam trilhas novas
          </h2>
          <OuvirRedondo
            textos={['Logo chegam trilhas novas.', 'Enquanto isso, vamos criar?']}
            rotulo="Ouvir o Zappy"
          />
        </div>
        <FaiscaBotao href="/criar" amarelo className="w-full lg:w-fit">
          Vamos criar?
        </FaiscaBotao>
      </div>
    </section>
  )
}

/** A página Aprender da Faísca, na ordem do canvas. */
export function AprenderFaisca({
  view,
  catalog,
  pedidos,
}: {
  view: LearnerTracksView
  catalog: AgeBandsCatalog | null
  /** "Pedidos para você" (`ParaFazerDestaque` no jeito da Faísca), ou nada. */
  pedidos?: ReactNode
}) {
  const heroi = trilhaDoHeroi(view)
  const outras = outrasTrilhas(view, heroi)
  const desafios = aprenderDesafios(view, 'faisca')
  return (
    <div className="flex flex-col gap-7 lg:gap-11">
      {heroi ? <TrilhaHeroi track={heroi} catalog={catalog} /> : <SemTrilhas />}
      {pedidos}
      {outras.length ? (
        <section
          aria-labelledby="faisca-mais-trilhas"
          className="flex flex-col gap-3 lg:gap-[1.125rem]"
        >
          <div className="flex items-center gap-2.5 lg:gap-3.5">
            <h2
              id="faisca-mais-trilhas"
              className="sz-display m-0 text-[1.75rem] leading-[1.1] lg:text-[2.375rem]"
            >
              Mais trilhas
            </h2>
            <OuvirRedondo
              textos={['Mais trilhas.', ...outras.map((track) => track.name)]}
              rotulo="Ouvir as trilhas"
            />
          </div>
          <ul className="m-0 grid list-none grid-cols-2 gap-3.5 p-0 lg:gap-[1.625rem]">
            {outras.map((track) => (
              <TrilhaBloco key={track.id} track={track} />
            ))}
          </ul>
        </section>
      ) : null}
      {desafios.map((desafio) => (
        <Desafio key={desafio.trackId} desafio={desafio} />
      ))}
    </div>
  )
}
