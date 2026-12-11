import type { LearnerTrackItemView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import { kidsLearningGuidance } from '@sistemazero/core/kids-platform'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import {
  Blocks,
  Box,
  Check,
  ChevronRight,
  Flame,
  FlaskConical,
  GitCompareArrows,
  Lightbulb,
  Link2,
  Palette,
  Play,
  Route,
  Target,
  Trophy,
} from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { itemHref } from '@/lib/band-tracks'
import { cn } from '@/lib/cn'
import { fromTrack } from '@/lib/course-return'
import type { HomeAction, HomeCreation, homeModel } from '@/lib/home-model'
import { nextTier, tierInfo } from '@/lib/league-info'
import type { GamificationMeView, LeagueMeView } from '@/lib/types'
import type { ParteDaAula } from '../explorador/explorador-parts'
import { cenaComposta } from '../faisca/cena-art'
import { HomeRetry } from '../home/home-retry'
import { ArqFaixa, ArqStats } from './arquiteto-parts'
import { JaProgramou } from './ja-programou'
import type { JaProgramouResposta } from './ja-programou-resposta'

/** A aula de retomada lida no servidor: o nome, as partes e o objetivo da parte de agora. */
export interface ArqRetomada {
  aula: string | null
  partes: readonly ParteDaAula[]
  proxima: { titulo: string; objetivo: string | null } | null
}

/** "Minha semana": XP da semana e os dias ativos (seg a dom), com a liga quando à mostra. */
export interface ArqSemana {
  xpSemana: number | null
  dias: readonly boolean[] | undefined
  hoje: number
  mostrarDias: boolean
}

const DIAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']
const DIAS_NOME = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo']

/**
 * O Início do Arquiteto (13–14 anos, proposta visual de 11/12/2026, pranchas P1, P2 e T1).
 * Retomando: o herói com a aula, as partes e o objetivo da próxima parte; "Para retomar" (os
 * testes e as dúvidas que ficaram abertos); a trilha agora e as criações; ao lado, a semana com a
 * liga, a oficina de hoje e o desafio. Primeira vez: as ideias da trilha para desenvolver, a
 * pergunta "O que você já criou até aqui?" e a orientação da faixa.
 */
export function ArquitetoHome({
  greetName,
  bandName,
  model,
  creations,
  liveSlot,
  gamification,
  semana,
  liga,
  rankingShown,
  retomada,
  trilha,
  desafio,
  paraRetomar,
  viewerId,
  jaProgramou,
}: {
  greetName: string | null
  bandName: string
  model: ReturnType<typeof homeModel>
  creations: readonly HomeCreation[]
  liveSlot?: ReactNode
  gamification: GamificationMeView | null
  semana: ArqSemana | null
  liga: LeagueMeView | null
  rankingShown: boolean
  retomada: ArqRetomada
  trilha: LearnerTrackView | null
  desafio: LearnerTrackItemView | null
  /** Os testes que falharam e as dúvidas abertas (lidos à parte; vazio some). */
  paraRetomar?: ReactNode
  viewerId: string | null
  jaProgramou: JaProgramouResposta | undefined
}) {
  const ola = greetName ? `Olá, ${greetName}!` : 'Olá!'
  const { state, primary } = model
  const primeiraVez = state === 'start' || !primary
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end gap-4">
        <div className="flex min-w-0 flex-col gap-1.5">
          {primeiraVez ? (
            <span className="aq-rotulo text-(--sz-action)">Primeira vez por aqui</span>
          ) : null}
          <h1 className="sz-display text-[2.375rem] leading-tight">{ola}</h1>
          <p className="font-bold text-(--sz-ink-muted) text-[1.0625rem]">
            {primeiraVez
              ? 'Veja o que pode construir e comece por uma primeira versão possível.'
              : 'Retome suas decisões e seus testes.'}
          </p>
          <ArqFaixa band="arquiteto" nome={bandName} />
        </div>
        <ArqStats gamification={gamification} className="ml-auto" />
      </header>
      {model.hasReadFailure ? (
        <div role="status" className="aq-carta flex flex-col gap-3 p-5">
          <p className="font-bold text-lg">Algumas coisas não carregaram agora.</p>
          <HomeRetry />
        </div>
      ) : null}
      {primeiraVez ? (
        <>
          {liveSlot}
          <Ideias trilha={trilha} primary={primary} />
          {viewerId ? <JaProgramou viewerId={viewerId} resposta={jaProgramou} /> : null}
          <Orientacao />
        </>
      ) : (
        <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
          <div className="flex min-w-0 flex-1 flex-col gap-6">
            {primary ? <Heroi primary={primary} retomada={retomada} /> : null}
            {paraRetomar}
            {trilha ? <TrilhaAgora trilha={trilha} /> : null}
            <SuasCriacoes creations={creations} />
          </div>
          <aside
            aria-label="Sua semana"
            className="flex flex-col gap-5 xl:w-[21.25rem] xl:shrink-0"
          >
            {semana ? (
              <MinhaSemana
                semana={semana}
                liga={rankingShown ? liga : null}
                placar={rankingShown}
              />
            ) : null}
            {liveSlot}
            {desafio ? <QuerIrAlem desafio={desafio} /> : null}
          </aside>
        </div>
      )}
      <p className="font-bold text-(--sz-ink-muted) text-[0.9375rem] lg:hidden">
        Para criar no Estúdio, no Molda e no Pinta, o computador dá mais espaço. No tablet dá para
        continuar aulas, revisar e testar.
      </p>
    </div>
  )
}

function Heroi({ primary, retomada }: { primary: HomeAction; retomada: ArqRetomada }) {
  const arte =
    primary.coverImageUrl ??
    cenaComposta({
      fundo: 'noite',
      pecas: [
        { id: 'gato', x: 520, y: 430, escala: 2.2 },
        { id: 'estrela', x: 720, y: 330, escala: 1.5 },
      ],
    })
  const aula = primary.progress
    ? `Aula ${Math.min(primary.progress.completedLessons + 1, primary.progress.totalLessons)} de ${primary.progress.totalLessons}`
    : null
  const feitas = retomada.partes.filter((parte) => parte.estado === 'feito').length
  const total = retomada.partes.length
  const titulo = retomada.aula ?? primary.title
  const continuar = primary.kind === 'course' && primary.progress?.completedLessons
  return (
    <section
      aria-labelledby="aq-retomar"
      className="aq-carta flex flex-col overflow-hidden lg:flex-row"
    >
      <div className="h-60 shrink-0 bg-[#0f1a33] lg:h-auto lg:w-[18.75rem]">
        <img
          src={arte}
          alt=""
          className="size-full object-cover object-[50%_75%]"
          width={600}
          height={500}
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-5 md:p-6">
        <div className="flex flex-wrap gap-2">
          <span className="aq-etq bg-(--sz-over-action)! text-(--sz-action)! uppercase">
            {primary.kind === 'course' ? primary.title : 'Sua atividade'}
          </span>
          {aula ? <span className="aq-etq uppercase">{aula}</span> : null}
        </div>
        <h2 id="aq-retomar" className="sz-display text-[1.75rem] leading-tight">
          {titulo}
        </h2>
        {total ? (
          <div className="flex items-center gap-3">
            <span className="aq-barra" aria-hidden>
              <i style={{ width: `${Math.max(3, (feitas / total) * 100)}%` }} />
            </span>
            <b className="whitespace-nowrap text-(--sz-ink-muted) text-sm">
              {feitas} de {total} partes
            </b>
          </div>
        ) : null}
        {retomada.proxima ? (
          <p className="flex items-start gap-2.5 rounded-[0.875rem] bg-(--chao-alt) px-3.5 py-3 font-bold text-[0.9375rem]">
            <Target className="mt-0.5 size-5 shrink-0 text-(--sz-action)" aria-hidden />
            <span>
              <b className="font-black">Próxima parte: {retomada.proxima.titulo}.</b>
              {retomada.proxima.objetivo ? ` ${retomada.proxima.objetivo}` : null}
            </span>
          </p>
        ) : primary.description ? (
          <p className="font-bold text-(--sz-ink-muted)">{primary.description}</p>
        ) : null}
        <div className="mt-auto flex flex-wrap items-center gap-3 pt-1">
          <Link
            href={primary.href}
            prefetch={false}
            className="aq-botao aq-botao--verde w-full lg:w-auto"
          >
            <Play className="size-5" fill="currentColor" aria-hidden />
            {continuar ? 'Continuar' : 'Começar'}
          </Link>
          {primary.kind === 'course' ? (
            <Link
              href={primary.href.replace(/\/aulas\/.*$/, '')}
              prefetch={false}
              className="inline-flex min-h-11 items-center px-3 font-black text-(--sz-action)"
            >
              Ver o curso
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  )
}

/** Um item de "Para retomar": o teste que falhou (vermelho) ou a dúvida aberta (amarelo). */
export function ParaRetomarItem({
  href,
  tipo,
  titulo,
  detalhe,
}: {
  href: string
  tipo: 'teste' | 'duvida'
  titulo: string
  detalhe: string
}) {
  const teste = tipo === 'teste'
  return (
    <Link
      href={href}
      prefetch={false}
      className={cn('aq-lin', teste ? 'bg-[#fdecea]' : 'bg-[#fff7dd]')}
    >
      {teste ? (
        <FlaskConical className="size-5 shrink-0 text-[#b3261e]" aria-hidden />
      ) : (
        <Lightbulb className="size-5 shrink-0 text-[#b55a00]" aria-hidden />
      )}
      <span className="min-w-0 flex-1">
        <b className="block">{titulo}</b>
        <span className="font-bold text-(--sz-ink-muted) text-[0.84rem]">{detalhe}</span>
      </span>
      <ChevronRight className="size-5 shrink-0" aria-hidden />
    </Link>
  )
}

export function ParaRetomar({ children }: { children: ReactNode }) {
  return (
    <section aria-labelledby="aq-para-retomar" className="aq-carta flex flex-col gap-2.5 p-5">
      <h2 id="aq-para-retomar" className="sz-display text-[1.3125rem]">
        Para retomar
      </h2>
      {children}
    </section>
  )
}

function TituloCartao({ id, children, ver }: { id: string; children: ReactNode; ver?: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <h2 id={id} className="sz-display text-[1.3125rem]">
        {children}
      </h2>
      {ver ? <span className="ml-auto">{ver}</span> : null}
    </div>
  )
}

function Ver({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} prefetch={false} className="aq-ver">
      {children}
    </Link>
  )
}

function TrilhaAgora({ trilha }: { trilha: LearnerTrackView }) {
  const agora = trilha.items.findIndex((item) => !item.done)
  const inicio = Math.max(
    0,
    Math.min(agora < 0 ? trilha.items.length - 3 : agora - 1, trilha.items.length - 3),
  )
  const vistos = trilha.items.slice(inicio, inicio + 3)
  return (
    <section aria-labelledby="aq-trilha" className="aq-carta flex flex-col gap-3.5 p-5">
      <TituloCartao id="aq-trilha" ver={<Ver href={`/trilhas/${trilha.id}`}>Abrir a trilha</Ver>}>
        Sua trilha agora
      </TituloCartao>
      <div className="flex items-center gap-3.5">
        <span
          aria-hidden
          className="grid size-12 shrink-0 place-items-center rounded-[0.875rem] bg-[#0b7a54] text-white"
        >
          <Route className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-black text-[1.0625rem]">{trilha.name}</p>
          <div className="mt-1.5 flex items-center gap-2.5">
            <span className="aq-barra" aria-hidden>
              <i
                style={{
                  width: `${Math.max(3, (trilha.done / Math.max(1, trilha.total)) * 100)}%`,
                }}
              />
            </span>
            <b className="whitespace-nowrap text-(--sz-ink-muted) text-[0.8125rem]">
              {trilha.done} de {trilha.total}{' '}
              {trilha.items.every((item) => item.kind === 'course') ? 'cursos' : 'itens'}
            </b>
          </div>
        </div>
      </div>
      <ol className="m-0 grid list-none gap-2.5 p-0 md:grid-cols-3">
        {vistos.map((item) => {
          const atual = item === trilha.items[agora]
          const href = itemHref(item, fromTrack(trilha.id))
          const conteudo = (
            <>
              {item.done ? (
                <Check
                  className="size-[1.125rem] shrink-0 text-[#0b7a3e]"
                  strokeWidth={3}
                  aria-hidden
                />
              ) : atual ? (
                <Play
                  className="size-[1.125rem] shrink-0 text-(--sz-action)"
                  fill="currentColor"
                  aria-hidden
                />
              ) : (
                <GitCompareArrows
                  className="size-[1.125rem] shrink-0 text-(--sz-ink-muted)"
                  aria-hidden
                />
              )}
              <span
                className={cn(
                  'min-w-0 truncate font-extrabold text-sm',
                  !item.done && !atual && 'text-(--sz-ink-muted)',
                )}
              >
                {item.title}
              </span>
            </>
          )
          const classe = cn(
            'aq-lin',
            item.done
              ? 'bg-[#ddf0e5]'
              : atual
                ? 'bg-(--sz-over-action) shadow-[inset_0_0_0_2px_var(--sz-action)]'
                : 'bg-(--chao-alt)',
          )
          return (
            <li key={item.id} aria-current={atual ? 'step' : undefined}>
              {href ? (
                <Link href={href} prefetch={false} className={classe}>
                  {conteudo}
                </Link>
              ) : (
                <span className={classe}>{conteudo}</span>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

const FERRAMENTA = {
  'estudio-completo': { Icone: Blocks, cor: '#1b5cf3' },
  pinta: { Icone: Palette, cor: '#6d3bf5' },
  molda: { Icone: Box, cor: '#0e7c86' },
  pensa: { Icone: Lightbulb, cor: '#b55a00' },
} as const

function SuasCriacoes({ creations }: { creations: readonly HomeCreation[] }) {
  if (!creations.length) return null
  return (
    <section aria-labelledby="aq-criacoes" className="flex flex-col gap-3.5">
      <TituloCartao id="aq-criacoes" ver={<Ver href="/criar">Ver todas</Ver>}>
        Suas criações
      </TituloCartao>
      <ul className="m-0 grid list-none grid-cols-2 gap-4 p-0 md:grid-cols-4">
        {creations.slice(0, 4).map((creation) => {
          const ferramenta =
            creation.tool && creation.tool in FERRAMENTA
              ? FERRAMENTA[creation.tool as keyof typeof FERRAMENTA]
              : FERRAMENTA['estudio-completo']
          const { Icone, cor } = ferramenta
          return (
            <li key={`${creation.href}|${creation.title}`}>
              <Link href={creation.href} prefetch={false} className="flex flex-col gap-2">
                <span className="aq-carta relative block aspect-[22/13] overflow-hidden">
                  {creation.coverImageUrl ? (
                    <img
                      src={creation.coverImageUrl}
                      alt=""
                      className="size-full bg-white object-contain"
                    />
                  ) : (
                    <span className="grid size-full place-items-center bg-(--chao-alt)">
                      <Icone className="size-10" style={{ color: cor }} aria-hidden />
                    </span>
                  )}
                  <span
                    aria-hidden
                    className="absolute top-2.5 left-2.5 grid size-8 place-items-center rounded-[0.625rem] text-white"
                    style={{ background: cor }}
                  >
                    <Icone className="size-4" />
                  </span>
                </span>
                <span className="truncate px-1 font-extrabold">{creation.title}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function MinhaSemana({
  semana,
  liga,
  placar,
}: {
  semana: ArqSemana
  liga: LeagueMeView | null
  placar: boolean
}) {
  const ativos = semana.dias?.filter(Boolean).length ?? null
  const tier = liga ? tierInfo(liga.tier) : null
  const acima = liga ? nextTier(liga.tier) : null
  return (
    <section aria-labelledby="aq-semana" className="aq-carta flex flex-col gap-4 p-5">
      <TituloCartao id="aq-semana" ver={placar ? <Ver href="/ranking">Ver o placar</Ver> : null}>
        Minha semana
      </TituloCartao>
      <div className="flex gap-5">
        {semana.xpSemana !== null ? (
          <div className="aq-kpi">
            <b className="text-(--sz-action)">{semana.xpSemana.toLocaleString('pt-BR')}</b>
            <span>XP na semana</span>
          </div>
        ) : null}
        {semana.mostrarDias && ativos !== null ? (
          <div className="aq-kpi">
            <b className="text-[#e8590c]">{ativos}</b>
            <span>{ativos === 1 ? 'dia ativo' : 'dias ativos'}</span>
          </div>
        ) : null}
      </div>
      {semana.mostrarDias && semana.dias ? (
        <ol aria-label="Dias da semana" className="m-0 flex list-none justify-between p-0">
          {DIAS.map((dia, index) => {
            const feito = semana.dias?.[index] === true
            return (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: os sete dias são fixos
                key={index}
                className="flex flex-col items-center gap-1"
                aria-label={`${DIAS_NOME[index]}: ${feito ? 'ativo' : index > semana.hoje ? 'ainda não chegou' : 'sem atividade'}`}
              >
                <span
                  aria-hidden
                  className={cn(
                    'grid size-[1.875rem] place-items-center rounded-full',
                    feito ? 'bg-[#ff9600] text-white' : 'bg-(--chao-alt) text-[#b9c6d9]',
                    index === semana.hoje && !feito && 'shadow-[inset_0_0_0_2px_#ff9600]',
                  )}
                >
                  <Flame className="size-4" strokeWidth={2.25} />
                </span>
                <b aria-hidden className="text-(--sz-ink-muted) text-xs">
                  {dia}
                </b>
              </li>
            )
          })}
        </ol>
      ) : null}
      {liga && tier ? (
        <div className="flex items-center gap-3 rounded-[0.875rem] bg-[#fff7dd] p-3">
          <span
            aria-hidden
            className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#ffc02e] text-[#7a4a00] shadow-[inset_0_-4px_0_#b98100]"
          >
            <Trophy className="size-6" />
          </span>
          <div>
            <p className="font-black">
              Liga {tier.labelPt} · {liga.myPosition}º lugar
            </p>
            <p className="font-bold text-(--sz-ink-muted) text-sm">
              {acima && liga.promotionCount > 0
                ? `Os ${liga.promotionCount} primeiros sobem para ${tierInfo(acima).labelPt} no domingo.`
                : 'A liga fecha no domingo.'}
            </p>
          </div>
        </div>
      ) : null}
    </section>
  )
}

function QuerIrAlem({ desafio }: { desafio: LearnerTrackItemView }) {
  const temas = (desafio.pedagogicalClassifications ?? [])
    .filter((item) => item.ageBand === 'arquiteto' || item.ageBand === 'visionario')
    .map((item) => item.topic)
    .slice(0, 2)
  return (
    <section aria-labelledby="aq-desafio" className="aq-carta flex flex-col gap-3 p-5">
      <TituloCartao id="aq-desafio">Quer ir além?</TituloCartao>
      <p className="font-bold text-[0.9375rem]">
        Desafio: {desafio.title}
        {desafio.subtitle ? `. ${desafio.subtitle}` : ''}
      </p>
      <div className="flex flex-wrap gap-2">
        {temas.map((tema) => (
          <span key={tema} className="aq-etq">
            {tema}
          </span>
        ))}
        <span className="aq-etq">XP em dobro</span>
      </div>
      <Link href="/trilhas/desafio" prefetch={false} className="aq-botao aq-botao--branco">
        Ver o desafio
      </Link>
    </section>
  )
}

/** "Escolha uma ideia para desenvolver": os primeiros itens ainda não feitos da trilha. */
function Ideias({
  trilha,
  primary,
}: {
  trilha: LearnerTrackView | null
  primary: HomeAction | null
}) {
  const itens = (trilha?.items ?? []).filter((item) => !item.done).slice(0, 3)
  return (
    <section aria-labelledby="aq-ideias" className="flex flex-col gap-3.5">
      <h2 id="aq-ideias" className="sz-display text-[1.625rem]">
        Escolha uma ideia para desenvolver
      </h2>
      {itens.length ? (
        <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-3">
          {itens.map((item, index) => {
            const href = itemHref(item, trilha ? fromTrack(trilha.id) : undefined) ?? '/trilhas'
            const temas = (item.pedagogicalClassifications ?? [])
              .filter((c) => c.ageBand === 'arquiteto')
              .map((c) => c.topic)
              .slice(0, 2)
            return (
              <li key={item.id}>
                <Link
                  href={href}
                  prefetch={false}
                  className="aq-carta flex h-full flex-col overflow-hidden"
                >
                  <span className="block h-[9.375rem] bg-(--chao-alt)">
                    <img
                      src={
                        item.coverImageUrl ??
                        cenaComposta({
                          fundo: (['floresta', 'noite', 'praia'] as const)[index % 3] ?? 'praia',
                          pecas: [{ id: 'gato', x: 560, y: 440, escala: 2 }],
                        })
                      }
                      alt=""
                      className="size-full object-cover"
                    />
                  </span>
                  <span className="flex flex-1 flex-col gap-2.5 p-4">
                    <b className="sz-display text-[1.375rem] leading-tight">{item.title}</b>
                    {item.subtitle ? (
                      <span className="font-bold text-(--sz-ink-muted) text-[0.9375rem]">
                        {item.subtitle}
                      </span>
                    ) : null}
                    {temas.length ? (
                      <span className="mt-auto flex flex-wrap gap-1.5">
                        {temas.map((tema) => (
                          <span key={tema} className="aq-etq">
                            {tema}
                          </span>
                        ))}
                      </span>
                    ) : null}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      ) : (
        <Link
          href={primary?.href ?? '/trilhas'}
          prefetch={false}
          className="aq-botao aq-botao--verde w-fit"
        >
          <Play className="size-5" fill="currentColor" aria-hidden />
          {primary?.title ?? 'Abrir a trilha'}
        </Link>
      )}
    </section>
  )
}

const ORIENTACAO_ICONES = [
  { Icone: Link2, cor: '#1b5cf3' },
  { Icone: GitCompareArrows, cor: '#6d3bf5' },
  { Icone: FlaskConical, cor: '#0b7a54' },
]

/** A orientação da faixa com os três passos (o mesmo texto do `kidsLearningGuidance`). */
export function Orientacao({ compacta = false }: { compacta?: boolean }) {
  const guia = kidsLearningGuidance('arquiteto')
  return (
    <section
      aria-labelledby="aq-orientacao"
      className={cn('aq-carta flex flex-col gap-3', compacta ? 'px-4 py-3.5' : 'px-5 py-4.5')}
    >
      <div className="flex items-center gap-3">
        <h2 id="aq-orientacao" className="sz-display text-[1.1875rem]">
          {guia.title}
        </h2>
        <ZappyOuvirButton textos={[guia.title, ...guia.steps]} className="ml-auto" />
      </div>
      <ol className="m-0 grid list-none gap-4 p-0 md:grid-cols-3">
        {guia.steps.map((passo, index) => {
          const { Icone, cor } = ORIENTACAO_ICONES[index % 3] ?? ORIENTACAO_ICONES[0]!
          return (
            <li key={passo} className="flex items-start gap-2.5">
              <span
                aria-hidden
                className="grid size-[2.125rem] shrink-0 place-items-center rounded-[0.625rem] text-white"
                style={{ background: cor }}
              >
                <Icone className="size-[1.125rem]" />
              </span>
              <span className="font-bold text-[0.9375rem] leading-snug">{passo}</span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
