import type { SectionProgressView } from '@sistemazero/core/learning'
import { Check, Coins, Flame, Pencil, Route, Target, Trophy, Zap } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { knownTier, nextTier, prevTier, tierInfo } from '@/lib/league-info'
import { missionLabel } from '@/lib/mission-label'
import type { LeagueMeView, MissionView } from '@/lib/types'

/**
 * As peças do Explorador (7–8 anos), da proposta visual de 11/12/2026. Usam a base `fx-*` da Faísca
 * um passo menor e trazem o que o Explorador já tem e a Faísca não: XP, moedas, dias seguidos, liga
 * e missões, como na coluna da direita do Duolingo. Todo número vem com uma marca ao lado (o fogo,
 * a moeda, a barra), como o guia pede: marcas concretas antes de contadores.
 */

/** Os três números do topo: dias seguidos, moedas e XP. Cada um leva à página onde ele mora. */
export function ExploradorNumeros({
  dias,
  moedas,
  xp,
  mostrarDias,
}: {
  dias: number
  moedas: number | null
  xp: number
  /** Os pais podem esconder a sequência de dias (`parentShowsStreak`). */
  mostrarDias: boolean
}) {
  return (
    <ul className="m-0 flex list-none flex-wrap items-center gap-1 p-0">
      {mostrarDias ? (
        <li>
          <Link
            href="/perfil"
            prefetch={false}
            aria-label={`${dias} ${dias === 1 ? 'dia seguido' : 'dias seguidos'}`}
            className="flex min-h-11 items-center gap-2 rounded-2xl px-3 font-black text-[#e8590c] text-xl hover:bg-(--sz-surface-2)"
          >
            <Flame className="size-7" fill="currentColor" strokeWidth={1.5} aria-hidden />
            {dias}
          </Link>
        </li>
      ) : null}
      {moedas !== null ? (
        <li>
          <Link
            href="/perfil"
            prefetch={false}
            aria-label={`${moedas} moedas Zappy`}
            className="flex min-h-11 items-center gap-2 rounded-2xl px-3 font-black text-[#8a6100] text-xl hover:bg-(--sz-surface-2)"
          >
            <Coins className="size-7" strokeWidth={2} aria-hidden />
            {moedas}
          </Link>
        </li>
      ) : null}
      <li>
        <Link
          href="/perfil"
          prefetch={false}
          aria-label={`${xp} pontos de experiência`}
          className="flex min-h-11 items-center gap-2 rounded-2xl px-3 font-black text-(--sz-action) text-xl hover:bg-(--sz-surface-2)"
        >
          <Zap className="size-7" fill="currentColor" strokeWidth={1.5} aria-hidden />
          {xp} XP
        </Link>
      </li>
    </ul>
  )
}

/** Cartão branco com título e um link opcional no canto ("Ver tudo"). */
export function ExploradorCarta({
  titulo,
  link,
  children,
  className,
  plana = false,
}: {
  titulo: string
  link?: { href: string; texto: string }
  children: ReactNode
  className?: string
  plana?: boolean
}) {
  return (
    <section
      aria-label={titulo}
      className={cn(plana ? 'fx-carta-plana' : 'fx-carta', 'flex flex-col gap-4 p-5', className)}
    >
      <div className="flex items-center gap-3">
        <h2 className="sz-display text-2xl">{titulo}</h2>
        {link ? (
          <Link
            href={link.href}
            prefetch={false}
            className="ml-auto font-black text-(--sz-action) text-sm uppercase tracking-[0.06em]"
          >
            {link.texto}
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  )
}

const BARRA = ['#2fbf71', '#ffc02e', '#6e9bff'] as const

/** As missões do dia: a meta em palavras curtas, a barra e "a de b". */
export function MissoesCartao({ missoes }: { missoes: readonly MissionView[] }) {
  if (!missoes.length) return null
  return (
    <ExploradorCarta titulo="Missões do dia" link={{ href: '/perfil#missoes', texto: 'Ver tudo' }}>
      <ul className="m-0 flex list-none flex-col gap-4 p-0">
        {missoes.slice(0, 3).map((missao, index) => {
          const feita = missao.completed || missao.progress >= missao.target
          const parte = Math.min(missao.progress, missao.target)
          const pct = Math.max(4, Math.round((parte / Math.max(1, missao.target)) * 100))
          return (
            <li key={missao.slug} className="flex items-center gap-3">
              <span
                aria-hidden
                className={cn(
                  'grid size-11 shrink-0 place-items-center rounded-[0.875rem]',
                  feita ? 'bg-[#2fbf71] text-white' : 'bg-(--sz-yellow-surface) text-[#8a6100]',
                )}
              >
                {feita ? (
                  <Check className="size-6" strokeWidth={3} />
                ) : (
                  <Target className="size-6" />
                )}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-2">
                <span className="font-extrabold leading-tight">{missionLabel(missao)}</span>
                <span className="flex items-center gap-2.5">
                  <span
                    className="fx-barra flex-1"
                    role="img"
                    aria-label={`${parte} de ${missao.target}`}
                  >
                    <i
                      style={{
                        width: `${pct}%`,
                        ['--fx-cor' as string]: BARRA[index % BARRA.length],
                      }}
                    />
                  </span>
                  <b aria-hidden className="text-(--sz-ink-muted) text-sm">
                    {parte} de {missao.target}
                  </b>
                </span>
              </span>
            </li>
          )
        })}
      </ul>
    </ExploradorCarta>
  )
}

/** A liga: a divisão, a posição e quantos sobem. */
export function LigaCartao({
  liga,
  descida = false,
}: {
  liga: LeagueMeView | null
  /** O Construtor também lê quem desce (o guia: regras à vista). */
  descida?: boolean
}) {
  if (!liga || !knownTier(liga.tier)) return null
  const info = tierInfo(liga.tier)
  const acima = nextTier(liga.tier)
  // Na primeira divisão ninguém desce, mesmo que a semana marque os últimos.
  const desce = descida && prevTier(liga.tier) !== null ? liga.relegationCount : 0
  const amistosa = liga.promotionCount === 0 && desce === 0
  return (
    <ExploradorCarta
      titulo={`Liga ${info.labelPt}`}
      link={{ href: '/ranking#liga', texto: 'Ver liga' }}
    >
      <div className="flex items-center gap-4">
        <span
          aria-hidden
          className="grid size-16 shrink-0 place-items-center rounded-[1.25rem] text-white shadow-[inset_0_-5px_0_rgb(0_0_0/0.2)]"
          style={{ background: info.color }}
        >
          <Trophy className="size-8" />
        </span>
        <span className="flex flex-col">
          <b className="font-black text-xl">Você está em {liga.myPosition}º</b>
          <span className="font-bold text-(--sz-ink-muted)">
            {amistosa
              ? 'Semana tranquila.'
              : acima
                ? `Os ${liga.promotionCount} primeiros sobem.`
                : 'Esta é a liga mais alta.'}{' '}
            {desce > 0 ? `${desce === 1 ? 'O último desce.' : `Os ${desce} últimos descem.`} ` : ''}
            {/* A semana da liga fecha na virada de domingo para segunda (São Paulo). */}
            Termina no domingo.
          </span>
        </span>
      </div>
    </ExploradorCarta>
  )
}

const DIAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'] as const
const DIAS_NOME = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'] as const

/** A semana dos dias seguidos: um fogo aceso em cada dia com atividade. */
export function DiasCartao({
  dias,
  semana,
  hoje,
}: {
  dias: number
  semana: readonly boolean[] | undefined
  /** 0 = segunda … 6 = domingo (o dia civil de São Paulo). */
  hoje: number
}) {
  return (
    <ExploradorCarta titulo={dias === 1 ? '1 dia seguido' : `${dias} dias seguidos`}>
      {semana && semana.length === 7 ? (
        <ol className="m-0 flex list-none justify-between p-0">
          {DIAS.map((letra, index) => {
            const feito = semana[index] === true
            return (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: os sete dias fixos da semana
                key={index}
                className="flex flex-col items-center gap-1.5"
                aria-label={`${DIAS_NOME[index]}: ${feito ? 'feito' : 'ainda não'}`}
              >
                <span
                  aria-hidden
                  className={cn(
                    'grid size-10 place-items-center rounded-full',
                    feito ? 'bg-[#ff9600] text-white' : 'bg-(--sz-surface-2) text-[#b9c6d9]',
                    index === hoje && 'ring-[#ff9600] ring-[3px] ring-offset-2',
                  )}
                >
                  <Flame className="size-5" fill="currentColor" strokeWidth={1.5} />
                </span>
                <b aria-hidden className="text-(--sz-ink-muted) text-sm">
                  {letra}
                </b>
              </li>
            )
          })}
        </ol>
      ) : null}
      <p className="font-bold text-(--sz-ink-muted)">
        Faça uma parte por dia para manter o fogo aceso.
      </p>
    </ExploradorCarta>
  )
}

/**
 * O topo das páginas do Construtor (proposta visual de 11/12/2026): o título, a frase da página e,
 * à direita, os números. Sem o Ouvir: nesta faixa a criança já lê sozinha.
 */
export function ConstrutorTopo({
  titulo,
  frase,
  extra,
}: {
  titulo: string
  frase?: string
  extra?: ReactNode
}) {
  return (
    <header className="flex flex-wrap items-center gap-4">
      <div className="min-w-0 flex-[1_1_16rem]">
        <h1 className="sz-display text-4xl md:text-5xl">{titulo}</h1>
        {frase ? <p className="mt-1 font-bold text-(--sz-ink-muted) text-lg">{frase}</p> : null}
      </div>
      {extra}
    </header>
  )
}

/** Uma parte da aula como a criança vê: feita, a de agora ou depois. */
export interface ParteDaAula {
  titulo: string
  estado: 'feito' | 'agora' | 'depois'
}

/** As partes da aula a partir do progresso: as concluídas, a primeira aberta e o resto. */
export function partesDaAula(progress: SectionProgressView | null | undefined): ParteDaAula[] {
  const secoes = progress?.sections ?? []
  let agoraMarcado = false
  return secoes.map((secao) => {
    if (secao.status === 'completed') return { titulo: secao.title, estado: 'feito' }
    if (!agoraMarcado) {
      agoraMarcado = true
      return { titulo: secao.title, estado: 'agora' }
    }
    return { titulo: secao.title, estado: 'depois' }
  })
}

/**
 * As partes da aula como o plano do Construtor (proposta visual de 11/12/2026, prancha P1): Feito,
 * Fazendo e A fazer, uma linha por parte, para a criança ver o que já fez e o que falta.
 */
export function PlanoDasPartes({ partes }: { partes: readonly ParteDaAula[] }) {
  if (!partes.length) return null
  const rotulo = { feito: 'Feito', agora: 'Fazendo', depois: 'A fazer' } as const
  return (
    <ol aria-label="Seu plano nesta aula" className="m-0 flex list-none flex-col gap-1.5 p-0">
      {partes.map((parte, index) => (
        <li
          // biome-ignore lint/suspicious/noArrayIndexKey: a ordem das partes é fixa na aula
          key={index}
          aria-current={parte.estado === 'agora' ? 'step' : undefined}
          className={cn(
            'flex min-h-9 items-center gap-2.5 rounded-xl font-bold',
            parte.estado === 'agora' && 'bg-(--sz-over-action) px-2.5 text-(--sz-action)',
            parte.estado === 'depois' && 'text-(--sz-ink-muted)',
          )}
        >
          <span
            aria-hidden
            className={cn(
              'grid size-6 shrink-0 place-items-center rounded-lg',
              parte.estado === 'feito' && 'bg-[#2fbf71] text-white',
              parte.estado === 'agora' && 'bg-(--sz-action) text-white',
              parte.estado === 'depois' && 'shadow-[inset_0_0_0_2px_var(--sz-line)]',
            )}
          >
            {parte.estado === 'feito' ? (
              <Check className="size-4" strokeWidth={3} />
            ) : parte.estado === 'agora' ? (
              <Pencil className="size-3.5" strokeWidth={2.5} />
            ) : null}
          </span>
          <span className="min-w-0">
            {rotulo[parte.estado]}: {parte.titulo}
          </span>
        </li>
      ))}
    </ol>
  )
}

/** As bolinhas das partes da aula, com o nome embaixo. */
export function PartesDaAula({ partes }: { partes: readonly ParteDaAula[] }) {
  if (!partes.length) return null
  return (
    <ol aria-label="Partes da aula" className="m-0 flex list-none flex-wrap gap-4 p-0">
      {partes.map((parte, index) => (
        <li
          // biome-ignore lint/suspicious/noArrayIndexKey: a ordem das partes é fixa na aula
          key={index}
          className="flex w-16 flex-col items-center gap-1.5 text-center"
          aria-current={parte.estado === 'agora' ? 'step' : undefined}
        >
          <span
            aria-hidden
            className={cn(
              'grid size-11 place-items-center rounded-full font-black',
              parte.estado === 'feito' && 'bg-[#2fbf71] text-white shadow-[0_4px_0_#0b7a54]',
              parte.estado === 'agora' &&
                'bg-(--sz-action) text-white shadow-[0_4px_0_var(--sz-action-step)] ring-(--sz-over-action) ring-[5px]',
              parte.estado === 'depois' &&
                'bg-white text-(--sz-ink-muted) shadow-[inset_0_0_0_3px_var(--sz-line)]',
            )}
          >
            {parte.estado === 'feito' ? <Check className="size-6" strokeWidth={3} /> : index + 1}
          </span>
          <span
            className={cn(
              'line-clamp-2 font-extrabold text-sm leading-tight',
              parte.estado === 'agora' ? 'text-(--sz-action)' : 'text-(--sz-ink-muted)',
            )}
          >
            {parte.titulo}
          </span>
        </li>
      ))}
    </ol>
  )
}

const NUMERO = {
  dias: { Icone: Flame, cor: '#e8590c', fundo: '#ffe8d6', cheio: true },
  xp: { Icone: Zap, cor: '#1b5cf3', fundo: '#e2ebff', cheio: true },
  moedas: { Icone: Coins, cor: '#8a6100', fundo: '#fff3c4', cheio: false },
  trilhas: { Icone: Route, cor: '#0b7a54', fundo: '#dcf0e4', cheio: false },
} as const

/** Um número grande do percurso (Meu espaço do Explorador), com a marca ao lado. */
export function NumeroGrande({
  tipo,
  valor,
  rotulo,
}: {
  tipo: keyof typeof NUMERO
  valor: string
  rotulo: string
}) {
  const { Icone, cor, fundo, cheio } = NUMERO[tipo]
  return (
    <li className="fx-carta flex items-center gap-4 p-4 md:p-5">
      <span
        aria-hidden
        className="grid size-13 shrink-0 place-items-center rounded-2xl"
        style={{ background: fundo, color: cor }}
      >
        <Icone
          className="size-7"
          fill={cheio ? 'currentColor' : 'none'}
          strokeWidth={cheio ? 1.5 : 2}
        />
      </span>
      <span className="flex flex-col">
        <b className="sz-display text-3xl leading-none">{valor}</b>
        <span className="mt-1 font-extrabold text-(--sz-ink-muted) text-sm">{rotulo}</span>
      </span>
    </li>
  )
}
