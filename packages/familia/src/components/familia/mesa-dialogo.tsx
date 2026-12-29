'use client'

import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import { X } from 'lucide-react'
import { type CSSProperties, type ReactNode, useId } from 'react'
import { cn } from '@/lib/cn'

/**
 * O diálogo da mesa (Mesa da família, lote 3: pranchas EntregarAparelho, CriancaAparelhos e
 * PedidoMural): o cartão de cantos de 24 px sobre o véu marinho, o cabeçalho com a bolinha da
 * criança e o título grande, o corpo e as ações no pé. A gestão de foco é a do `Dialog` do `ui`
 * (`useModalA11y`: foca o cartão, prende o Tab, fecha no Esc e devolve o foco ao gatilho).
 *
 * `tinted` pinta o cabeçalho no tom da criança (`--parte-suave`), como a prancha CriancaAparelhos;
 * sem ele, o cabeçalho fica no branco do cartão (EntregarAparelho).
 */
export function MesaDialogo({
  open,
  onClose,
  title,
  icon,
  tinted = false,
  wide = false,
  closeLabel = 'Fechar',
  children,
  footer,
  className,
  style,
}: {
  open: boolean
  onClose: () => void
  title: string
  /** A bolinha da criança (ou outro sinal) ao lado do título. */
  icon?: ReactNode
  tinted?: boolean
  /** 620 px (o diálogo com passos); o padrão é 560 px. */
  wide?: boolean
  closeLabel?: string
  children: ReactNode
  footer?: ReactNode
  className?: string
  /** O tom da criança (`useChildTone`): o véu fica fora da árvore da página. */
  style?: CSSProperties
}) {
  const cardRef = useModalA11y<HTMLDivElement>({ open, onClose })
  const titleId = useId()
  if (!open) return null
  return (
    <div
      className="sz-overlay fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[color-mix(in_oklab,var(--topo)_50%,transparent)] p-4 sm:items-center"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={cardRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        style={style}
        onClick={(event) => event.stopPropagation()}
        className={cn(
          'sz-modal sz-crianca relative my-8 flex max-h-[calc(100dvh-4rem)] w-full flex-col overflow-hidden rounded-[24px] bg-card text-card-foreground shadow-[0_24px_60px_rgb(0_0_0/0.25)] outline-none',
          wide ? 'max-w-[34.5rem]' : 'max-w-[31rem]',
          className,
        )}
      >
        <div
          className={cn(
            'flex shrink-0 items-center gap-3.5 py-5 pr-16 pl-6 max-sm:pl-4',
            tinted ? 'bg-(--parte-suave)' : 'pb-1.5',
          )}
        >
          {icon}
          <h2 id={titleId} className="sz-h2 min-w-0 [overflow-wrap:anywhere]">
            {title}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-xl text-muted-foreground hover:bg-(--chao-2) hover:text-foreground"
        >
          <X className="size-5" aria-hidden />
        </button>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5 max-sm:px-4">{children}</div>
        {footer ? (
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-border border-t px-6 pt-4 pb-5 max-sm:px-4">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  )
}
