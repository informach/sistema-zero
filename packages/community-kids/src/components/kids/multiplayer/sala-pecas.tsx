'use client'

import { cn } from '@sistemazero/member-shell/lib/cn'
import { Botao, classeDaJanela, MioloDaJanela } from '@sistemazero/ui/kids'
import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import { CircleHelp, LogOut } from 'lucide-react'
import { type ReactNode, useId, useLayoutEffect } from 'react'

/**
 * As peças comuns das telas da sala de jogo (MP-45 e MP-46, proposta aprovada em 23/12/2026): o topo
 * do Estúdio, o topo da sala (Ajuda e Sair da sala), o do convidado e a janela das pranchas. Tudo
 * fora do jogo da criança, com teclado, foco visível, alvos de pelo menos 44 px e sem animação
 * quando a pessoa pede menos movimento.
 */

/**
 * O topo tem 64 px no computador e no tablet. No celular, o que não cabe numa linha desce para a
 * segunda (o apelido e o "Sair" do convidado, o "Ajuda" e o "Sair da sala" da sala), sem a página
 * rolar para o lado (MP-57: 396 px de conteúdo num celular de 375 px).
 */
const TOPO =
  'flex min-h-16 flex-none flex-wrap items-center gap-x-3 gap-y-1 bg-[var(--sz-kids-navy,var(--kz-noite))] px-6 py-2 text-white max-sm:px-4'
export function TopoEstudio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <header className={TOPO}>
      <strong className="font-black text-[1.19rem]">Estúdio</strong>
      <span className="min-w-0 wrap-anywhere font-bold text-white/70">{titulo}</span>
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
      <div className="ml-auto flex items-stretch gap-3">
        <Botao papel="outro" icone={CircleHelp} emPeNoCelular onClick={onAjuda}>
          Ajuda
        </Botao>
        <Botao papel="outro" icone={LogOut} emPeNoCelular="Sair" onClick={onSair}>
          Sair da sala
        </Botao>
      </div>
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
      {/* A coluna respeita o espaço entre as margens mesmo se a janela usar a largura da tela. */}
      <div className="grid flex-1 grid-cols-1 place-items-center p-6 sm:p-10">{children}</div>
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
  useLayoutEffect(() => {
    if (focar && !modal) ref.current?.focus()
  }, [focar, modal, ref])
  const tituloId = useId()
  const classe = classeDaJanela('comum', 'max-w-full min-w-0')
  const miolo = (
    <MioloDaJanela
      id={tituloId}
      titulo={titulo}
      figuraEhZappy={false}
      figura={
        <span className={cn('grid size-(--fx-zappy) place-items-center rounded-full', cor)}>
          {icone}
        </span>
      }
    >
      {children}
    </MioloDaJanela>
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
  // O convite é a própria página. Se o cartão também rolar, o gesto para nele
  // e as últimas ações podem ficar abaixo da dobra mesmo no fim da rolagem.
  if (!modal)
    return (
      <div
        ref={ref}
        tabIndex={-1}
        role="region"
        aria-labelledby={tituloId}
        className={cn(classe, 'max-h-none overscroll-auto')}
      >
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
  return <p className="kz-janela__frase">{children}</p>
}

export function Apoio({ children }: { children: ReactNode }) {
  return <p className="kz-apoio text-muted-foreground">{children}</p>
}

export function Botoes({ children }: { children: ReactNode }) {
  return <div className="kz-acoes">{children}</div>
}

/** O véu por cima da partida, com a janela no meio. */
export function Veu({ children }: { children: ReactNode }) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-(--kz-janela-veu) p-3.5"
      role="presentation"
    >
      {children}
    </div>
  )
}
