/**
 * As peças comuns das telas da Faísca, no desenho do canvas "Pensa Faísca" (15/12/2026): os ícones
 * de traço (grade 24), a figura da ação (a MESMA do bloco da Cena Viva), o "Ouvir" redondo, o "⋯"
 * para um adulto, o cabeçalho e a janela. As cores moram no `pensa.css` (`.pz-fx*`), nunca aqui.
 */

import { CENA_ICONS } from '@sistemazero/core/cena-art/icons'
import { CreatorPresentationControls } from '@sistemazero/ui/creator-presentation-controls'
import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { useDialogFocus } from '../../components/dialogFocus'
import { HostMenuButton, usePensaHostChrome } from '../../components/hostChrome'
import { FAISCA_DRAWERS, type FaiscaAction, type FaiscaSlotInfo } from './model'

/** Os traços do canvas (viewBox 24). */
export const FX_PATHS = {
  voltar: ['M19 12H5M11 6l-6 6 6 6'],
  chevron: ['M15 6l-6 6 6 6'],
  ideia: [
    'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z',
  ],
  quem: ['M8 8a4 4 0 1 0 8 0a4 4 0 1 0 -8 0', 'M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7'],
  onde: ['M2 20l6-8 4 5 3-3 7 6z', 'M15 6.5a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0'],
  livro: ['M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1z', 'M12 6v14'],
  pincel: ['M18 3l3 3-9 9-3-3z', 'M9 12c-3 0-5 2-5 5 0 1.5-1 2.5-2 3 4 0 8-1 9-5'],
  lapis: ['M4 20l1-4 11-11 3 3-11 11z', 'M14 7l3 3'],
  estrela: ['M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z'],
  estudio: ['M4 4h6v2a2 2 0 0 0 4 0V4h6v6h-2a2 2 0 0 0 0 4h2v6H4z'],
  palco: ['M3 5h18v13H3z', 'M3 5l3 4M21 5l-3 4', 'M8 21h8'],
  mais: ['M12 4v16M4 12h16'],
  fechar: ['M6 6l12 12M18 6L6 18'],
  certo: ['M5 12l5 5L20 7'],
  nuvem: ['M7 18a5 5 0 0 1-.6-10A6 6 0 0 1 18 9a4.5 4.5 0 0 1-1 9z'],
  desfazer: ['M9 14L4 9l5-5', 'M4 9h10a6 6 0 0 1 0 12h-3'],
  refazer: ['M15 14l5-5-5-5', 'M20 9H10a6 6 0 0 0 0 12h3'],
  trocar: ['M4 7h13l-3-3M20 17H7l3 3'],
  apagar: ['M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13'],
  pasta: ['M3 7V5h6l2 2h10v12H3z', 'M3 10h18'],
  baixar: ['M12 4v11M7 10l5 5 5-5M4 20h16'],
  enviar: ['M12 15V4M7 9l5-5 5 5M4 20h16'],
  copia: ['M8 8h12v12H8z', 'M16 4H4v12'],
  relogio: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 'M12 7v5l3 2'],
  ajuda: [
    'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0',
    'M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01',
  ],
  figura: ['M3 5h18v14H3z', 'M3 16l5-5 4 4 3-3 6 6', 'M15 9a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0'],
  borracha: ['M3 16l9.5-9.5 5.5 5.5L12.5 17.5z', 'M12.5 17.5H21M7.5 11l5.5 5.5'],
  seguir: ['M5 12h14M13 6l6 6-6 6'],
  denovo: ['M4 12a8 8 0 1 0 2.5-5.8', 'M4 4v4h4'],
  som: ['M4 9v6h4l5 4V5L8 9z', 'M16.5 8.5a5 5 0 0 1 0 7'],
  quadro: ['M4 4h16v16H4z', 'M4 10h16M10 4v16'],
  procurar: ['M4 11a7 7 0 1 0 14 0a7 7 0 1 0 -14 0', 'M21 21l-4.3-4.3'],
  microfone: [
    'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z',
    'M5 11a7 7 0 0 0 14 0M12 18v3',
  ],
} as const
export type FxIconName = keyof typeof FX_PATHS

export function FxIcon({
  name,
  size = 24,
  stroke = 2.3,
  className,
}: {
  name: FxIconName
  size?: number
  stroke?: number
  className?: string
}) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {FX_PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}

/** O "⋯" cheio e o triângulo do "Ver minha história" (preenchidos, não traço). */
export function FxDots({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="12" r="2.4" />
      <circle cx="12" cy="12" r="2.4" />
      <circle cx="19" cy="12" r="2.4" />
    </svg>
  )
}
export function FxPlay({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 4l13 8-13 8z" />
    </svg>
  )
}

/**
 * A figura da ação: o ícone do bloco da Cena Viva (traço branco), pintado na cor que o lugar pede
 * pela máscara (`currentColor`). Assim o mesmo desenho serve no círculo colorido e na dica clara.
 */
export function ActionGlyph({ action, size }: { action: FaiscaAction; size: number }) {
  const url = `url("${CENA_ICONS[action.icon]}")`
  return (
    <span
      className="pz-fx-glyph"
      aria-hidden="true"
      style={{ width: size, height: size, maskImage: url, WebkitMaskImage: url }}
    />
  )
}

/** A cor da gaveta da ação, para o CSS (`--fx-ink`). */
export function actionInk(action: FaiscaAction): CSSProperties {
  return { '--fx-ink': FAISCA_DRAWERS[action.drawer].colour } as CSSProperties
}

/** Os tamanhos do selo do lugar no canvas (lado em px). */
export type FxChipSize = 30 | 38 | 40 | 44 | 48 | 52 | 56 | 64

/** O selo do lugar: o número do passo ou o ícone de Quem e Onde, na cor do lugar. */
export function SlotChip({
  slot,
  size,
  className = '',
}: {
  slot: FaiscaSlotInfo
  size: FxChipSize
  className?: string
}) {
  const tone = slot.id === 'quem' ? 'quem' : slot.id === 'onde' ? 'onde' : 'step'
  return (
    <span
      className={`pz-fx-chip pz-fx-chip--${size} pz-fx-chip--${tone} ${className}`}
      aria-hidden="true"
    >
      {slot.num ?? (
        <FxIcon
          name={slot.id === 'quem' ? 'quem' : 'onde'}
          size={Math.round(size * 0.57)}
          stroke={2.2}
        />
      )}
    </span>
  )
}

/**
 * O "Ouvir" redondo do canvas. O botão é do host (`renderPlatformListen`, voz do Zappy ou do
 * aparelho); aqui só a moldura que o veste no tamanho pedido. Sem o host, nada aparece.
 */
export function FxSay({
  size,
  children,
}: {
  size: 44 | 48 | 56 | 60 | 64 | 72
  children: ReactNode
}) {
  if (!children) return null
  return <span className={`pz-fx-say pz-fx-say--${size}`}>{children}</span>
}

export interface FxMenuItem {
  id: string
  label: string
  icon: FxIconName
  danger?: boolean
  disabled?: boolean
  onSelect(): void
}

/**
 * O "⋯" para um adulto: o botão quadrado e a folha "Para um adulto". Menu de verdade (setas, Home,
 * End, Esc e o foco de volta ao botão), como o `CareMenu`.
 */
export function FxMenu({
  label,
  items,
  disabled = false,
  place = 'below',
  size = 60,
  trigger = 'square',
}: {
  label: string
  items: readonly FxMenuItem[]
  disabled?: boolean
  /** `above`: a folha abre por cima do botão (o "⋯" do cartão da galeria). */
  place?: 'below' | 'above'
  size?: 60
  /**
   * O desenho do botão: o quadrado de 60 do canvas (`square`, o quadro), o quadrado das faixas do
   * cabeçalho (`tool`, o mesmo do Estúdio) ou o redondo do cartão da galeria (`round`).
   */
  trigger?: 'square' | 'tool' | 'round'
}) {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const menuId = useId()
  useEffect(() => {
    if (!open) return
    menu.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus()
    function outside(event: PointerEvent) {
      const target = event.target as Node
      if (!menu.current?.contains(target) && !button.current?.contains(target)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])
  function close(focus = true) {
    setOpen(false)
    if (focus) button.current?.focus()
  }
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const entries = Array.from(
      menu.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? [],
    )
    const index = entries.indexOf(document.activeElement as HTMLButtonElement)
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      entries[(index + step + entries.length) % entries.length]?.focus()
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      ;(event.key === 'Home' ? entries[0] : entries.at(-1))?.focus()
    } else if (event.key === 'Tab') close(false)
  }
  return (
    <div className="pz-fx-menu-wrap">
      <button
        ref={button}
        type="button"
        className={
          trigger === 'tool'
            ? 'sz-tool-icon-btn'
            : trigger === 'round'
              ? 'pz-fx-more'
              : `pz-fx-sq pz-fx-sq--${size}`
        }
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        disabled={disabled}
        onClick={() => setOpen(!open)}
      >
        <FxDots />
      </button>
      {open ? (
        <div
          ref={menu}
          id={menuId}
          role="menu"
          aria-label={label}
          className={`pz-fx-menu pz-fx-menu--${place}`}
          onKeyDown={onKeyDown}
        >
          <span className="pz-fx-menu__title" aria-hidden="true">
            Para um adulto
          </span>
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              className={`pz-fx-menu__item${item.danger ? ' is-danger' : ''}`}
              disabled={item.disabled}
              onClick={() => {
                // O foco volta ao botão ANTES da ação: a janela que ela abre devolve o foco a ele.
                close()
                item.onSelect()
              }}
            >
              <FxIcon name={item.icon} size={22} stroke={2.2} />
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function isPlainClick(event: MouseEvent) {
  return (
    event.button === 0 &&
    !event.defaultPrevented &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  )
}

/**
 * O cabeçalho das telas da Faísca: [menu do host] voltar, o ladrilho âmbar do Pensa, o título e,
 * à direita, o que a tela pedir, os apoios da apresentação e o "⋯" para um adulto. O voltar é o
 * do host na galeria (um link de verdade) e o do Pensa no quadro.
 */
export function FaiscaHeader({
  title,
  back,
  afterTitle,
  actions,
  menu,
}: {
  title: string
  /** Sem `back`, o voltar do host (se houver). */
  back?: { label: string; onClick(): void; disabled?: boolean }
  afterTitle?: ReactNode
  actions?: ReactNode
  menu: ReactNode
}) {
  const chrome = usePensaHostChrome()
  const hostBack = chrome?.back
  return (
    <header className="pz-fx-head">
      {chrome?.menu ? <HostMenuButton menu={chrome.menu} /> : null}
      {back ? (
        <button
          type="button"
          className="pz-fx-sq pz-fx-sq--60"
          aria-label={back.label}
          disabled={back.disabled}
          onClick={back.onClick}
        >
          <FxIcon name="voltar" size={28} stroke={2.4} />
        </button>
      ) : hostBack ? (
        <a
          href={hostBack.href}
          className="pz-fx-sq pz-fx-sq--60"
          aria-label={hostBack.label}
          onClick={(event) => {
            if (!isPlainClick(event)) return
            event.preventDefault()
            hostBack.onNavigate()
          }}
        >
          <FxIcon name="voltar" size={28} stroke={2.4} />
        </a>
      ) : null}
      <span className="pz-fx-head__mark" aria-hidden="true">
        <FxIcon name="ideia" size={32} stroke={2.2} />
      </span>
      <h1 className="pz-fx-head__title">{title}</h1>
      {afterTitle}
      <span className="pz-fx-head__space" />
      {actions}
      <CreatorPresentationControls lado="fim" />
      {menu}
    </header>
  )
}

/** A janela da Faísca: o véu escuro e o cartão branco grande, com o foco preso dentro. */
export function FxDialog({
  open,
  label,
  labelledBy,
  onClose,
  returnFocusTo,
  width,
  tone = 'plain',
  children,
}: {
  open: boolean
  label?: string
  labelledBy?: string
  onClose(): void
  returnFocusTo?: RefObject<HTMLElement | null>
  width: 'choose' | 'figures' | 'actions' | 'draw' | 'story' | 'bridge' | 'small'
  tone?: 'plain' | 'dark'
  children: ReactNode
}) {
  const card = useRef<HTMLDivElement | null>(null)
  useDialogFocus({ open, cardRef: card, busy: false, onClose, returnFocusTo })
  if (!open) return null
  return (
    <div className={`pz-fx-scrim${tone === 'dark' ? ' pz-fx-scrim--dark' : ''}`}>
      <div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-label={labelledBy ? undefined : label}
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={`pz-fx-dialog pz-fx-dialog--${width}`}
      >
        {children}
      </div>
    </div>
  )
}

/** O fechar redondo das janelas. */
export function FxClose({ label = 'Fechar', onClick }: { label?: string; onClick(): void }) {
  return (
    <button type="button" className="pz-fx-close" aria-label={label} onClick={onClick}>
      <FxIcon name="fechar" size={26} stroke={2.6} />
    </button>
  )
}

/** O "Voltar" em pílula das janelas de escolher. */
export function FxBackPill({ onClick }: { onClick(): void }) {
  return (
    <button type="button" className="pz-fx-backpill" onClick={onClick}>
      <FxIcon name="chevron" size={24} stroke={2.6} />
      Voltar
    </button>
  )
}

/** "Apagou o peixe · Desfazer": a pílula escura com a figura do que saiu. */
export function FxToast({
  message,
  art,
  icon = 'apagar',
  undoDisabled = false,
  onUndo,
}: {
  message: string
  art?: ReactNode
  icon?: FxIconName
  undoDisabled?: boolean
  onUndo(): void
}) {
  return (
    <div className="pz-fx-toast" role="status">
      {art ? (
        <span className="pz-fx-toast__art" aria-hidden="true">
          {art}
        </span>
      ) : null}
      <FxIcon name={icon} size={24} stroke={2.4} className="pz-fx-toast__bin" />
      <span className="pz-fx-toast__text">{message}</span>
      <button type="button" className="pz-fx-toast__undo" disabled={undoDisabled} onClick={onUndo}>
        <FxIcon name="desfazer" size={22} stroke={2.6} />
        Desfazer
      </button>
    </div>
  )
}

/** "Mudar o nome", para um adulto: o campo e o "Guardar". */
export function FxNameDialog({
  open,
  initial,
  onClose,
  onSave,
  returnFocusTo,
}: {
  open: boolean
  initial: string
  onClose(): void
  onSave(name: string): void
  returnFocusTo?: RefObject<HTMLElement | null>
}) {
  const titleId = useId()
  return (
    <FxDialog
      open={open}
      labelledBy={titleId}
      onClose={onClose}
      returnFocusTo={returnFocusTo}
      width="small"
    >
      {open ? (
        <NameForm titleId={titleId} initial={initial} onClose={onClose} onSave={onSave} />
      ) : null}
    </FxDialog>
  )
}

function NameForm({
  titleId,
  initial,
  onClose,
  onSave,
}: {
  titleId: string
  initial: string
  onClose(): void
  onSave(name: string): void
}) {
  const [name, setName] = useState(initial)
  const fieldId = useId()
  const clean = name.trim()
  return (
    <form
      className="pz-fx-name"
      onSubmit={(event) => {
        event.preventDefault()
        if (clean) onSave(clean.slice(0, 120))
      }}
    >
      <div className="pz-fx-dialog__head">
        <h2 id={titleId} className="pz-fx-dialog__title">
          Mudar o nome
        </h2>
        <FxClose onClick={onClose} />
      </div>
      <label htmlFor={fieldId} className="pz-fx-name__label">
        Nome da ideia
      </label>
      <input
        id={fieldId}
        className="pz-fx-name__input"
        value={name}
        maxLength={120}
        onChange={(event) => setName(event.target.value)}
      />
      <div className="pz-fx-dialog__foot">
        <button type="button" className="pz-fx-btn pz-fx-btn--white" onClick={onClose}>
          Agora não
        </button>
        <button type="submit" className="pz-fx-btn pz-fx-btn--blue" disabled={!clean}>
          <FxIcon name="certo" size={26} stroke={3} />
          Guardar
        </button>
      </div>
    </form>
  )
}
