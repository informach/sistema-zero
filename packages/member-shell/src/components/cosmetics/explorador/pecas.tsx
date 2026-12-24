'use client'

import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import {
  ArrowLeft,
  ArrowRight,
  CloudCheck,
  CloudOff,
  Coins,
  Loader2,
  type LucideIcon,
  X,
} from 'lucide-react'
import { type CSSProperties, type ReactNode, useId } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '../../../lib/cn'
import { ZappyStill } from '../../lesson-ui/mascot'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'

/**
 * As peças do quarto e do personagem do Explorador (7–8 anos, proposta de 24/12/2026, página "Meu
 * espaço"): a janela com a figura, o Ouvir e no máximo dois botões, os botões de categoria e o
 * cartão de peça. Só o Explorador usa: as outras faixas e a comunidade da família continuam nos
 * desenhos delas. As classes `fx-*` vêm de `@sistemazero/ui/faixa-faisca.css`.
 */
export const COR_EXPLORADOR = {
  azul: ['#1b5cf3', '#1343b8'],
  verde: ['#0b7a54', '#005639'],
  roxo: ['#6d3bf5', '#4b22c9'],
  rosa: ['#c8246f', '#8f1a50'],
  laranja: ['#b55a00', '#7a3c00'],
  turquesa: ['#0e7c86', '#0a5a62'],
  amarelo: ['#ffc02e', '#b98100'],
  cinza: ['#6b7890', '#4b566b'],
} as const
export type CorDoExplorador = keyof typeof COR_EXPLORADOR

export function pinta(cor: CorDoExplorador): CSSProperties {
  const [base, degrau] = COR_EXPLORADOR[cor]
  return { '--fx-cor': base, '--fx-degrau': degrau } as CSSProperties
}

/** O quadradinho da cor com o ícone (no amarelo, tinta escura). */
export function LadrilhoDaCor({
  icone: Icone,
  cor,
  className = 'size-12',
}: {
  icone: LucideIcon
  cor: CorDoExplorador
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid shrink-0 place-items-center rounded-2xl bg-(--fx-cor) text-white shadow-[inset_0_-4px_0_rgb(0_0_0/0.18)] [&>svg]:size-[54%]',
        cor === 'amarelo' && 'text-(--sz-ink)',
        className,
      )}
      style={pinta(cor)}
    >
      <Icone strokeWidth={2.4} />
    </span>
  )
}

export function BotaoDoExplorador({
  cor,
  icone: Icone,
  children,
  className,
  ...resto
}: {
  /** Sem cor: o botão branco. */
  cor?: CorDoExplorador
  icone?: LucideIcon
  children: ReactNode
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...resto}
      className={cn(
        'fx-botao fx-botao--ex disabled:opacity-55',
        !cor && 'fx-botao--branco text-(--sz-ink)',
        cor === 'amarelo' && 'fx-botao--amarelo',
        className,
      )}
      style={cor && cor !== 'amarelo' ? pinta(cor) : undefined}
    >
      {Icone ? <Icone className="size-6 shrink-0" strokeWidth={2.6} aria-hidden /> : null}
      <span className="min-w-0">{children}</span>
    </button>
  )
}

/**
 * A janela do Explorador: a figura (o Zappy, um ladrilho ou uma foto), o título, a frase, o Ouvir e
 * o X; embaixo o conteúdo e os botões. `frases` é o que o Ouvir lê (só frases da plataforma: um
 * nome escrito pela criança nunca entra). Abre no `body`: o quarto e o personagem são telas presas.
 */
export function JanelaDoExplorador({
  aberta,
  onFechar,
  titulo,
  texto,
  frases,
  pose,
  figura,
  children,
  acoes,
  largura = 'max-w-[46rem]',
  semFechar = false,
}: {
  aberta: boolean
  onFechar: () => void
  titulo: string
  texto?: string | null | undefined
  frases?: readonly string[] | undefined
  pose?: 'happy' | 'celebrating' | 'thinking' | 'sleeping' | 'speaking'
  figura?: ReactNode
  children?: ReactNode
  acoes?: ReactNode
  largura?: string
  semFechar?: boolean
}) {
  const id = useId()
  const ref = useModalA11y<HTMLDivElement>({ open: aberta, onClose: onFechar })
  if (!aberta || typeof document === 'undefined') return null
  return createPortal(
    <div
      role="presentation"
      onClick={onFechar}
      className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto bg-[#26324c]/72 p-4 sm:items-center"
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-titulo`}
        aria-describedby={texto ? `${id}-texto` : undefined}
        onClick={(evento) => evento.stopPropagation()}
        className={cn(
          'my-auto flex w-full flex-col gap-5 rounded-[2rem] bg-card p-5 text-(--sz-ink) shadow-[0_6px_0_#26324c] outline-none md:p-8',
          largura,
        )}
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 sm:flex-nowrap">
          {figura ?? <ZappyStill expression={pose ?? 'speaking'} className="size-20 md:size-30" />}
          <div className="order-last flex min-w-0 basis-full flex-col gap-1.5 sm:order-none sm:flex-1 sm:basis-0">
            <h2 id={`${id}-titulo`} className="sz-display m-0 text-3xl leading-tight md:text-4xl">
              {titulo}
            </h2>
            {texto ? (
              <p id={`${id}-texto`} className="m-0 font-extrabold text-lg leading-snug md:text-xl">
                {texto}
              </p>
            ) : null}
          </div>
          <span className="ml-auto flex shrink-0 items-center gap-3">
            <ZappyOuvirButton
              textos={frases ?? [titulo, texto ?? '']}
              rotulo="Ouvir"
              compacto
              className="fx-ouvir"
            />
            {semFechar ? null : (
              <button
                type="button"
                aria-label="Fechar"
                onClick={onFechar}
                className="grid size-13 place-items-center rounded-2xl bg-(--sz-surface-2)"
              >
                <X className="size-7" strokeWidth={3} aria-hidden />
              </button>
            )}
          </span>
        </div>
        {children}
        {acoes ? <div className="flex flex-wrap gap-3.5">{acoes}</div> : null}
      </div>
    </div>,
    document.body,
  )
}

/** As moedas que a criança tem, no alto do painel. */
export function MoedasDoPainel({ saldo, semLimite }: { saldo: number; semLimite: boolean }) {
  return (
    <span className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#fff3c4] px-4 font-black text-[#5b3a00] text-xl tabular-nums">
      <Coins className="size-6" strokeWidth={2.6} aria-hidden />
      <span className="sr-only">Suas moedas: </span>
      {semLimite ? '∞' : saldo.toLocaleString('pt-BR')}
    </span>
  )
}

/** Os botões grandes com figura: as categorias do quarto e as partes do personagem. */
export function CategoriasDoPainel<Id extends string>({
  rotulo,
  itens,
  escolhido,
  onEscolher,
  cor,
  colunas,
}: {
  rotulo: string
  itens: readonly { id: Id; nome: string; icone: LucideIcon }[]
  escolhido: Id
  onEscolher: (id: Id) => void
  cor: CorDoExplorador
  colunas: 4 | 5
}) {
  return (
    <div
      role="group"
      aria-label={rotulo}
      className={cn('grid gap-2', colunas === 5 ? 'grid-cols-5' : 'grid-cols-4')}
    >
      {itens.map(({ id, nome, icone: Icone }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === escolhido}
          onClick={() => onEscolher(id)}
          style={pinta(cor)}
          className="flex min-h-18 min-w-0 flex-col items-center justify-center gap-1.5 rounded-[1.125rem] bg-(--sz-surface-2) px-0.5 py-2 font-black text-(--sz-ink) text-sm leading-tight aria-pressed:bg-(--fx-cor) aria-pressed:text-white md:text-base"
        >
          <Icone className="size-7" strokeWidth={2.4} aria-hidden />
          <span className="max-w-full">{nome}</span>
        </button>
      ))}
    </div>
  )
}

/** O cartão de uma peça: a figura, e embaixo "Usando", "É seu" ou o preço em moedas. */
export function PecaDoPainel({
  nome,
  marcada,
  preco,
  situacao,
  onClick,
  children,
  mostrarNome = false,
  desligada = false,
}: {
  nome: string
  marcada: boolean
  /** O preço, só da peça que ainda não é da criança. */
  preco?: number | null | undefined
  situacao: string
  onClick: () => void
  children: ReactNode
  mostrarNome?: boolean
  desligada?: boolean
}) {
  const rotulo = preco ? `${preco} moedas` : situacao
  return (
    <button
      type="button"
      aria-pressed={marcada}
      aria-label={`${nome}, ${rotulo}`}
      disabled={desligada}
      onClick={onClick}
      className="flex w-full min-w-0 flex-col items-stretch gap-1 rounded-[1.375rem] bg-card p-2.5 text-(--sz-ink) shadow-[0_0_0_2px_var(--sz-line)] disabled:opacity-60 aria-pressed:bg-[#fffaea] aria-pressed:shadow-[0_0_0_4px_var(--sz-yellow)]"
    >
      <span className="grid h-24 place-items-center overflow-hidden">{children}</span>
      {mostrarNome ? (
        <span className="line-clamp-2 font-black text-base leading-tight">{nome}</span>
      ) : null}
      {preco ? (
        <span className="flex items-center justify-center gap-1.5 font-black text-[1.0625rem]">
          <Coins className="size-5 text-[#8a5a00]" strokeWidth={2.6} aria-hidden />
          {preco}
        </span>
      ) : (
        <span className="font-black text-(--sz-ink-muted) text-base">{situacao}</span>
      )}
    </button>
  )
}

/** O alto do palco: a volta, o nome da tela e o Ouvir, por cima do quarto ou do personagem. */
export function TopoDoPalco({
  titulo,
  voltar,
  onVoltar,
  frases,
  fundo = false,
}: {
  titulo: string
  voltar: string
  onVoltar: () => void
  frases: readonly string[]
  /** O título ganha fundo branco (o quarto à noite é escuro). */
  fundo?: boolean
}) {
  return (
    <div className="pointer-events-none absolute top-3 left-3 z-10 flex max-w-[calc(100%-1.5rem)] items-center gap-3 md:top-7 md:left-7 md:max-w-[calc(100%-3.5rem)] [&>*]:pointer-events-auto">
      <button
        type="button"
        aria-label={voltar}
        onClick={onVoltar}
        className="grid size-13 shrink-0 place-items-center rounded-[1.0625rem] bg-card text-(--sz-ink) shadow-[0_0_0_2px_var(--sz-line),0_4px_0_2px_var(--sz-card-step)]"
      >
        <ArrowLeft className="size-7" strokeWidth={3} aria-hidden />
      </button>
      <h1
        className={cn(
          'sz-display m-0 min-w-0 text-2xl text-(--sz-ink) md:text-3xl lg:text-[2.5rem]',
          fundo && 'rounded-2xl bg-card px-4 py-1',
        )}
      >
        {titulo}
      </h1>
      <ZappyOuvirButton textos={frases} rotulo="Ouvir" compacto className="fx-ouvir shrink-0" />
    </div>
  )
}

/** O selo do que está guardado, no alto do painel. */
export function SeloDoGuardado({
  estado,
  onTentar,
}: {
  estado: 'idle' | 'saving' | 'saved' | 'error'
  onTentar(): void
}) {
  if (estado === 'error')
    return (
      <button
        type="button"
        onClick={onTentar}
        className="ml-auto inline-flex min-h-12 items-center gap-2 rounded-2xl px-2 font-black text-[#a3281c] text-lg"
      >
        <CloudOff className="size-6" strokeWidth={2.6} aria-hidden /> Não guardou
      </button>
    )
  const gravando = estado === 'saving'
  return (
    <span
      role="status"
      className={cn(
        'ml-auto inline-flex min-h-12 items-center gap-2 font-black text-lg',
        gravando ? 'text-(--sz-ink-muted)' : 'text-[#005639]',
      )}
    >
      {gravando ? (
        <Loader2 className="size-6 motion-safe:animate-spin" strokeWidth={2.6} aria-hidden />
      ) : (
        <CloudCheck className="size-6" strokeWidth={2.6} aria-hidden />
      )}
      {gravando ? 'Guardando' : 'Guardado'}
    </span>
  )
}

/** As moedas de agora e as que sobram (ou o preço, quando faltam). */
export function ContaDasMoedas({ saldo, preco }: { saldo: number; preco: number }) {
  const depois = saldo - preco
  const valor = (n: number) => (
    <span className="sz-display flex items-center gap-2.5 text-[1.875rem] tabular-nums">
      <Coins className="size-8" strokeWidth={2.6} aria-hidden />
      {n}
    </span>
  )
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-[1.375rem] bg-[#fff3c4] p-4 text-[#5b3a00]">
      {valor(saldo)}
      <ArrowRight className="size-8" strokeWidth={3} aria-hidden />
      {valor(depois < 0 ? preco : depois)}
      <span className="font-black text-[1.1875rem]">
        {depois < 0 ? `Custa ${preco}` : `Você fica com ${depois}`}
      </span>
    </div>
  )
}
