import { Janela, type PropsDaJanela, usePecasDoKids } from '@sistemazero/ui/kids'
import type { JSX } from 'react'
import { type ReactNode, useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useStudioPortalContainer } from '../studio/portal-container'
import { useStudioSheets } from '../studio/sheet-context'
import { StudioThemeScope } from '../studio/theme'
import { Button } from './Button'
import { cn } from './cn'

export interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  /** O pé que só fecha: no Kids quem fecha é o X da janela, e este botão não aparece. */
  closeLabel?: string
  /** Fora do Kids: a largura da janela. */
  className?: string
  /** No Kids: o que a peça do design system pede (largura, frase, figura, ouvir). */
  kids?: Pick<
    PropsDaJanela,
    'aEsquerda' | 'largura' | 'frase' | 'figura' | 'figuraEhZappy' | 'ouvir' | 'presa'
  >
}

/** Uma janela do Estúdio. No Kids é a `Janela` do design system. */
export function Modal(props: ModalProps): JSX.Element | null {
  const kids = usePecasDoKids()
  if (!props.open) return null
  return kids ? <JanelaDoKids {...props} /> : <JanelaDoEstudio {...props} />
}

function JanelaDoKids({ title, onClose, children, footer, kids }: ModalProps): JSX.Element {
  const portalContainer = useStudioPortalContainer()
  return createPortal(
    <StudioThemeScope>
      {/* Fora da raiz do Estúdio (portal), as folhas do Kids precisam da marca de novo. */}
      <div data-sz-kids="" className="contents">
        <Janela titulo={title} onFechar={onClose} soPede acoes={footer} largura="larga" {...kids}>
          {children}
        </Janela>
      </div>
    </StudioThemeScope>,
    portalContainer ?? document.body,
  )
}

function JanelaDoEstudio({
  open,
  onClose,
  title,
  children,
  footer,
  closeLabel,
  className,
}: ModalProps): JSX.Element {
  const pe =
    footer ??
    (closeLabel ? (
      <Button variant="ghost" size="sm" onClick={onClose}>
        {closeLabel}
      </Button>
    ) : null)
  const titleId = useId()
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const portalContainer = useStudioPortalContainer()
  // No Pro do celular a janela vira folha que sobe de baixo (o mesmo `<dialog>`, só a forma).
  const sheet = useStudioSheets()

  useEffect(() => {
    if (!open) return
    const dialog = dialogRef.current
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (dialog && !dialog.open) dialog.showModal()

    const firstFocusable = dialog?.querySelector<HTMLElement>(
      ['button', '[href]', 'input', 'select', 'textarea', '[tabindex]:not([tabindex="-1"])'].join(
        ',',
      ),
    )
    ;(firstFocusable ?? dialog)?.focus()

    return () => {
      if (dialog?.open) dialog.close()
      previouslyFocused?.focus()
    }
  }, [open])

  // Portala para fora do root do <Studio> — o StudioThemeScope reaplica o
  // [data-sz-theme] para os tokens de cor valerem dentro do modal.
  return createPortal(
    <StudioThemeScope>
      <dialog
        ref={dialogRef}
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        data-sz-sheet={sheet ? '' : undefined}
        className={cn(
          'fixed inset-0 z-50 m-0 flex h-full max-h-none w-full max-w-none justify-center border-0 bg-black/60 text-inherit backdrop:bg-transparent backdrop-blur-sm',
          sheet ? 'items-end p-0' : 'items-center p-4',
        )}
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose()
        }}
        onCancel={(e) => {
          // Modal ANINHADO (TileConfigDialog, Trazer do Pinta): o `cancel` do
          // dialog de cima borbulha pela árvore REACT (portal propaga pelo
          // componente, não pelo DOM) — sem o guard, um Esc fechava OS DOIS.
          if (e.target !== e.currentTarget) return
          e.preventDefault()
          onClose()
        }}
      >
        {/* max-h + corpo rolável: conteúdo comprido (ex.: extensões) rola por
            dentro com header/footer fixos — antes transbordava e cortava. */}
        <div
          className={
            // Na folha o `className` de quem chama (larguras de janela) não vale: ela é a tela toda.
            sheet
              ? 'sz-sheet sz-sheet--dialog'
              : cn(
                  'flex max-h-[85vh] w-full max-w-[640px] min-w-[320px] flex-col rounded-2xl border-2 border-sz-border bg-sz-panel shadow-2xl',
                  className,
                )
          }
          role="document"
        >
          <header
            id={titleId}
            className="shrink-0 border-b border-sz-border px-5 py-3.5 text-sm font-semibold text-sz-fg"
          >
            {title}
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 text-sm text-sz-fg-soft">
            {children}
          </div>
          {pe && (
            <footer className="flex shrink-0 justify-end gap-2 border-t border-sz-border px-5 py-3.5">
              {pe}
            </footer>
          )}
        </div>
      </dialog>
    </StudioThemeScope>,
    portalContainer ?? document.body,
  )
}
