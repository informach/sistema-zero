import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { ArrowLeft, ChevronRight, Flame, Heart, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { FaiscaApoios } from '../../faisca/faisca-apoios'
import type { FaiscaParte } from '../../faisca/faisca-parts'
import { FAISCA_FAMILY_WATCH_TEXT } from '../../family-watch-notice'
import { Ladrilho, OuvirRedondo } from '../pagina'

/**
 * As peças do Meu espaço, da liga, da ajuda e das oficinas do Explorador (proposta de 24/12/2026,
 * páginas 13 e 14). Partem de `explorador/pagina.tsx`; aqui fica só o que estas telas repetem: a
 * volta em quadrado ao lado do título, a porta, a pílula e a semana de fogos.
 */

/** O quadrado branco com a seta, ao lado do título. O nome acessível diz para onde volta. */
export function VoltarQuadrado({ href, rotulo }: { href: string; rotulo: string }) {
  return (
    <Link
      href={href}
      prefetch={false}
      aria-label={rotulo}
      className="grid size-13.5 shrink-0 place-items-center rounded-[1.0625rem] bg-card text-(--sz-ink) shadow-[0_0_0_2px_var(--sz-line),0_4px_0_2px_var(--sz-card-step)]"
    >
      <ArrowLeft className="size-7" strokeWidth={3} aria-hidden />
    </Link>
  )
}

/** O alto das telas de dentro: a volta, o título, o Ouvir e, à direita, o que a tela puser. */
export function EspacoTopo({
  titulo,
  fala,
  voltar,
  direita,
  semApoios = false,
}: {
  titulo: string
  /** Só frases da plataforma: um nome escrito pela criança não entra no Ouvir. */
  fala: readonly string[]
  voltar?: { href: string; rotulo: string }
  direita?: ReactNode
  semApoios?: boolean
}) {
  return (
    <header className="flex flex-wrap items-center gap-x-3.5 gap-y-3">
      {voltar ? <VoltarQuadrado {...voltar} /> : null}
      <h1
        data-explorador-titulo
        className={cn(
          'sz-display min-w-0 text-4xl [overflow-wrap:anywhere] md:text-5xl',
          // No celular o título fica com a linha toda; o Ouvir e os Apoios descem.
          voltar ? 'max-md:basis-[calc(100%-5rem)]' : 'max-md:basis-full',
        )}
      >
        {titulo}
      </h1>
      <ZappyOuvirButton textos={fala} className="fx-ouvir min-h-13 px-5" />
      <div className="ml-auto flex flex-wrap items-center justify-end gap-2.5">
        {direita}
        {semApoios ? null : <FaiscaApoios compactoNoCelular />}
      </div>
    </header>
  )
}

/** Uma porta do Meu espaço: o ladrilho, o nome, o número que interessa e a seta. */
export function Porta({
  href,
  icone,
  cor,
  titulo,
  frase,
}: {
  href: string
  icone: LucideIcon
  cor: FaiscaParte | `#${string}`
  titulo: string
  frase: ReactNode
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="fx-carta flex h-full min-w-0 items-center gap-4 px-4 py-4 md:px-5 md:py-[1.125rem]"
    >
      <Ladrilho icone={icone} cor={cor} className="size-14 md:size-15.5" />
      <span className="min-w-0 flex-1">
        <span className="sz-display block text-2xl leading-tight">{titulo}</span>
        <span className="block font-extrabold text-(--sz-ink-muted) text-lg">{frase}</span>
      </span>
      <ChevronRight className="size-7 shrink-0" strokeWidth={3} aria-hidden />
    </Link>
  )
}

export function Pilula({
  icone: Icone,
  children,
  className,
}: {
  icone: LucideIcon
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex min-h-9 items-center gap-2 rounded-full bg-white px-4 py-1 font-black text-(--sz-ink)',
        className,
      )}
    >
      <Icone className="size-5 shrink-0" strokeWidth={2.4} aria-hidden />
      {children}
    </span>
  )
}

const DIAS = [
  ['S', 'segunda'],
  ['T', 'terça'],
  ['Q', 'quarta'],
  ['Q', 'quinta'],
  ['S', 'sexta'],
  ['S', 'sábado'],
  ['D', 'domingo'],
] as const

/** A semana de segunda a domingo, com o fogo nos dias em que a criança fez alguma coisa. */
export function SemanaDeFogos({ dias }: { dias: readonly boolean[] }) {
  return (
    <ol aria-label="A sua semana" className="m-0 grid list-none grid-cols-7 gap-1.5 p-0">
      {DIAS.map(([letra, nome], indice) => (
        <li
          key={nome}
          className="flex flex-col items-center gap-1.5 font-black text-(--sz-ink-muted)"
        >
          <span
            aria-hidden
            className={cn(
              'grid aspect-square w-full max-w-13 place-items-center rounded-full',
              dias[indice] ? 'bg-(--sz-yellow) text-[#8a3a00]' : 'bg-(--sz-ground-alt)',
            )}
          >
            {dias[indice] ? <Flame className="size-[52%]" strokeWidth={2.2} /> : null}
          </span>
          <span aria-hidden>{letra}</span>
          <span className="sr-only">{`${nome}: ${dias[indice] ? 'fogo aceso' : 'sem fogo'}`}</span>
        </li>
      ))}
    </ol>
  )
}

/** "Sua família vê o que você faz aqui": a faixa verde do fim. */
export function AvisoDaFamilia() {
  return (
    <aside
      aria-label="Sua família acompanha"
      className="flex items-center gap-4 rounded-3xl bg-[#dcf0e4] px-4 py-4 text-[#00442d] md:px-5.5"
    >
      <Ladrilho icone={Heart} cor="aprender" className="size-11.5" />
      <p className="m-0 min-w-0 flex-1 font-extrabold text-lg leading-snug">
        {FAISCA_FAMILY_WATCH_TEXT}
      </p>
      <OuvirRedondo textos={[FAISCA_FAMILY_WATCH_TEXT]} rotulo="Ouvir o recado" />
    </aside>
  )
}

/** Uma figura no lugar do Zappy, dentro do `ExploradorRecado`. */
export function FiguraDoRecado({
  icone,
  cor,
}: {
  icone: LucideIcon
  cor: FaiscaParte | `#${string}`
}) {
  return (
    <span className="grid place-items-center">
      <Ladrilho
        icone={icone}
        cor={cor}
        className="size-32 rounded-[2.5rem] md:size-50 md:rounded-[4rem]"
      />
    </span>
  )
}

/** "12 de dezembro", do dia civil (`2027-01-10`) ou do instante inteiro. */
export function dataPorExtenso(iso: string | null | undefined): string {
  if (!iso) return ''
  const dia = iso.length === 10 ? `${iso}T12:00:00-03:00` : iso
  const data = new Date(dia)
  return Number.isNaN(data.getTime())
    ? ''
    : new Intl.DateTimeFormat('pt-BR', {
        day: 'numeric',
        month: 'long',
        timeZone: 'America/Sao_Paulo',
      }).format(data)
}
