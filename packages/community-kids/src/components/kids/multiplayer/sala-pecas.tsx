'use client'

import { cn } from '@sistemazero/member-shell/lib/cn'
import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import { CircleHelp, LogOut } from 'lucide-react'
import { type ReactNode, useEffect, useId } from 'react'

/**
 * As peças comuns das telas da sala de jogo (MP-45 e MP-46, proposta aprovada em 23/12/2026): o topo
 * do Estúdio, o topo da sala (Ajuda e Sair da sala), o do convidado e a janela das pranchas. Tudo
 * fora do jogo da criança, com teclado, foco visível, alvos de pelo menos 44 px e sem animação
 * quando a pessoa pede menos movimento.
 */

/** Botão grande das janelas (52 px de altura). */
export const BOTAO =
  'inline-flex min-h-[3.25rem] items-center justify-center gap-2 whitespace-nowrap rounded-2xl border-2 border-border bg-card px-6 font-extrabold text-[1.06rem] text-foreground shadow-[0_4px_0_var(--border)] outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring active:translate-y-0.5 active:shadow-none disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:translate-y-0'
export const BOTAO_CTA = 'border-primary bg-primary text-primary-foreground'
export const BOTAO_PERIGO = 'border-(--sz-estado-erro)/40 text-(--sz-estado-erro)'

/**
 * O topo tem 64 px no computador e no tablet. No celular, o que não cabe numa linha desce para a
 * segunda (o apelido e o "Sair" do convidado, o "Ajuda" e o "Sair da sala" da sala), sem a página
 * rolar para o lado (MP-57: 396 px de conteúdo num celular de 375 px).
 */
const TOPO =
  'flex min-h-16 flex-none flex-wrap items-center gap-x-3 gap-y-1 bg-[var(--sz-kids-navy,#012c73)] px-6 py-2 text-white max-sm:px-4'
const BOTAO_TOPO =
  'inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 font-extrabold text-[0.94rem] outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white'

export function TopoEstudio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <header className={TOPO}>
      <strong className="font-black text-[1.19rem]">Estúdio</strong>
      <span className="font-bold text-white/70">{titulo}</span>
      <span className="flex-1" />
      {children}
    </header>
  )
}

export function TopoSala({
  jogo,
  onAjuda,
  onSair,
}: {
  jogo: string | null
  onAjuda: () => void
  onSair: () => void
}) {
  return (
    <TopoEstudio titulo={jogo ? `Sala de jogo · ${jogo}` : 'Sala de jogo'}>
      <button type="button" className={cn(BOTAO_TOPO, 'text-white/90')} onClick={onAjuda}>
        <CircleHelp className="size-5" aria-hidden />
        Ajuda
      </button>
      <button
        type="button"
        className={cn(BOTAO_TOPO, 'border-2 border-white/40 bg-white/10 text-white')}
        onClick={onSair}
      >
        <LogOut className="size-5" aria-hidden />
        Sair da sala
      </button>
    </TopoEstudio>
  )
}

export function TopoConvidado({ children }: { children?: ReactNode }) {
  return (
    <header className={TOPO}>
      <strong className="font-black text-[1.19rem]">Sistema Zero</strong>
      <span className="font-bold text-white/70">Convidado</span>
      <span className="flex-1" />
      {children}
    </header>
  )
}

/** A tela inteira de uma prancha: o topo e o miolo centrado. */
export function TelaDaSala({ topo, children }: { topo: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      {topo}
      <div className="grid flex-1 place-items-center p-6 sm:p-10">{children}</div>
    </div>
  )
}

/**
 * A janela das pranchas (ícone redondo, título, texto e botões), como diálogo de verdade: foco
 * preso dentro, Esc só onde `onEsc` existe, e o título nomeia o diálogo.
 */
export function JanelaDaSala({
  icone,
  cor = 'bg-primary text-primary-foreground',
  titulo,
  children,
  onEsc,
  modal = true,
  alerta = false,
  focar = false,
}: {
  icone: ReactNode
  cor?: string
  titulo: string
  children: ReactNode
  /** Esc fecha (só nas janelas que têm um "voltar" seguro). */
  onEsc?: () => void
  /** `false`: a janela é a própria página (o convite), sem prender o foco. */
  modal?: boolean
  /** Aviso que a pessoa não pediu (conexão, tempo): o leitor de tela anuncia na hora. */
  alerta?: boolean
  /**
   * MP-57: a janela-página que troca a tela depois de um toque (a recusa do pedido) recebe o foco ao
   * aparecer: o leitor de tela anuncia o título dela, em vez de ficar no botão que sumiu.
   */
  focar?: boolean
}) {
  const ref = useModalA11y<HTMLDivElement>({ open: modal, onClose: onEsc ?? (() => {}) })
  useEffect(() => {
    if (focar && !modal) ref.current?.focus()
  }, [focar, modal, ref])
  const tituloId = useId()
  const classe =
    'flex w-full max-w-[33.75rem] flex-col items-center gap-3.5 rounded-3xl border-2 border-border bg-card p-8 text-center text-card-foreground shadow-[0_6px_0_var(--border)] outline-none max-sm:p-6'
  const miolo = (
    <>
      <span className={cn('grid size-[4.5rem] place-items-center rounded-full', cor)}>{icone}</span>
      <h2 id={tituloId} className="font-black text-[1.75rem] leading-tight tracking-tight">
        {titulo}
      </h2>
      {children}
    </>
  )
  if (alerta)
    return (
      <div
        ref={ref}
        tabIndex={-1}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        className={classe}
      >
        {miolo}
      </div>
    )
  if (!modal)
    return (
      <div ref={ref} tabIndex={-1} role="region" aria-labelledby={tituloId} className={classe}>
        {miolo}
      </div>
    )
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby={tituloId}
      className={classe}
    >
      {miolo}
    </div>
  )
}

export function Frase({ children }: { children: ReactNode }) {
  return <p className="text-[1.19rem] leading-normal">{children}</p>
}

export function Apoio({ children }: { children: ReactNode }) {
  return <p className="text-[1rem] text-muted-foreground leading-normal">{children}</p>
}

export function Botoes({ children }: { children: ReactNode }) {
  return <div className="mt-1.5 flex flex-wrap justify-center gap-3">{children}</div>
}

/** O véu por cima da partida, com a janela no meio. */
export function Veu({ children }: { children: ReactNode }) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[rgba(15,26,51,0.55)] p-6"
      role="presentation"
    >
      {children}
    </div>
  )
}
