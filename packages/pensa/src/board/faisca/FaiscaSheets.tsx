/**
 * As janelas do quadro da Faísca: "Pôr algo" (figuras prontas, ações por gaveta e Desenhar) e a
 * folha de desenhar. As duas no padrão das janelas do Pensa (`pz-scrim`, `useDialogFocus`: o foco
 * entra, o Tab fica preso, Esc fecha e o foco volta a quem abriu).
 */
import { type ReactNode, type RefObject, useId, useRef, useState } from 'react'
import { useDialogFocus } from '../../components/dialogFocus'
import { CloseIcon, PencilIcon } from '../../components/icons'
import { ActionArt, FigureArt, strokePath } from './FaiscaArt'
import {
  FAISCA_ACTIONS,
  FAISCA_CHARACTERS,
  FAISCA_DRAW_MAX_POINTS,
  FAISCA_DRAW_MAX_STROKES,
  FAISCA_DRAWERS,
  FAISCA_PLACES,
  type FaiscaDrawer,
  type FaiscaItem,
  type FaiscaPoint,
  type FaiscaSlotInfo,
  faiscaActionsTitle,
  simplifyStroke,
} from './model'

export function Sheet({
  open,
  title,
  onClose,
  returnFocusTo,
  wide = false,
  children,
  listen,
}: {
  open: boolean
  title: string
  onClose(): void
  returnFocusTo?: RefObject<HTMLElement | null>
  wide?: boolean
  children: ReactNode
  listen?: ReactNode
}) {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const titleId = useId()
  useDialogFocus({ open, cardRef, busy: false, onClose, returnFocusTo })
  if (!open) return null
  return (
    <div className="pz-scrim pz-fx-scrim">
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`pz-dialog pz-fx-sheet${wide ? ' pz-fx-sheet--wide' : ''}`}
      >
        <div className="pz-fx-sheet__head">
          <h2 id={titleId} className="pz-title pz-title--md">
            {title}
          </h2>
          {listen}
          <button
            type="button"
            className="pz-btn pz-btn--card pz-fx-icon-btn"
            aria-label="Voltar"
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

const DRAWER_ORDER: FaiscaDrawer[] = ['mover', 'jeito', 'som', 'cena']

export function AddSheet({
  open,
  slot,
  who,
  onFigure,
  onAction,
  onDraw,
  onClose,
  returnFocusTo,
  renderListen,
}: {
  open: boolean
  slot: FaiscaSlotInfo
  who: FaiscaItem | null
  onFigure(id: string): void
  onAction(id: string): void
  onDraw(): void
  onClose(): void
  returnFocusTo?: RefObject<HTMLElement | null>
  renderListen?(textos: string[]): ReactNode
}) {
  const step = slot.kind === 'step'
  const title = step ? faiscaActionsTitle(slot.id, who) : slot.pick
  const figures = slot.kind === 'place' ? FAISCA_PLACES : FAISCA_CHARACTERS
  return (
    <Sheet
      open={open}
      title={title}
      onClose={onClose}
      returnFocusTo={returnFocusTo}
      wide
      listen={renderListen?.([title])}
    >
      {step ? (
        <section className="pz-fx-pick" aria-label="O que faz">
          <h3 className="pz-fx-pick__title">O que faz</h3>
          {DRAWER_ORDER.map((drawer) => (
            <div key={drawer} className="pz-fx-pick__row">
              {FAISCA_ACTIONS.filter((action) => action.drawer === drawer).map((action) => (
                <button
                  key={action.id}
                  type="button"
                  className="pz-fx-choice pz-fx-choice--action"
                  style={{ '--pz-fx-drawer': FAISCA_DRAWERS[drawer].colour } as React.CSSProperties}
                  onClick={() => onAction(action.id)}
                >
                  <ActionArt action={action} size={48} />
                  <span>{action.label}</span>
                </button>
              ))}
            </div>
          ))}
        </section>
      ) : null}
      <section className="pz-fx-pick" aria-label="Figuras prontas">
        <h3 className="pz-fx-pick__title">{step ? 'Ou escolha uma figura' : 'Figuras prontas'}</h3>
        <div className="pz-fx-pick__grid">
          {figures.map((figure) => (
            <button
              key={figure.id}
              type="button"
              className="pz-fx-choice"
              onClick={() => onFigure(figure.id)}
            >
              <FigureArt figure={figure} size={figure.kind === 'place' ? 88 : 64} />
              <span>{figure.name}</span>
            </button>
          ))}
        </div>
      </section>
      <button type="button" className="pz-btn pz-btn--action pz-fx-draw-btn" onClick={onDraw}>
        <PencilIcon />
        Desenhar
      </button>
    </Sheet>
  )
}

const DRAW_W = 400
const DRAW_H = 300

export function DrawSheet({
  open,
  initial,
  onDone,
  onClose,
  returnFocusTo,
}: {
  open: boolean
  initial: FaiscaPoint[][] | null
  onDone(strokes: FaiscaPoint[][]): void
  onClose(): void
  returnFocusTo?: RefObject<HTMLElement | null>
}) {
  return (
    <Sheet open={open} title="Desenhar" onClose={onClose} returnFocusTo={returnFocusTo}>
      {open ? <DrawPad initial={initial} onDone={onDone} onClose={onClose} /> : null}
    </Sheet>
  )
}

function DrawPad({
  initial,
  onDone,
  onClose,
}: {
  initial: FaiscaPoint[][] | null
  onDone(strokes: FaiscaPoint[][]): void
  onClose(): void
}) {
  const [strokes, setStrokes] = useState<FaiscaPoint[][]>(() => initial ?? [])
  const [live, setLive] = useState<FaiscaPoint[] | null>(null)
  const pad = useRef<SVGSVGElement | null>(null)
  const full = strokes.length >= FAISCA_DRAW_MAX_STROKES
  function point(event: React.PointerEvent): FaiscaPoint {
    const rect = pad.current?.getBoundingClientRect()
    const sx = rect?.width ? DRAW_W / rect.width : 1
    const sy = rect?.height ? DRAW_H / rect.height : 1
    return {
      x: Math.max(0, Math.min(DRAW_W, (event.clientX - (rect?.left ?? 0)) * sx)),
      y: Math.max(0, Math.min(DRAW_H, (event.clientY - (rect?.top ?? 0)) * sy)),
    }
  }
  function end() {
    if (live?.length)
      setStrokes((all) => [...all, simplifyStroke(live)].slice(0, FAISCA_DRAW_MAX_STROKES))
    setLive(null)
  }
  return (
    <>
      <svg
        ref={pad}
        className="pz-fx-pad"
        viewBox={`0 0 ${DRAW_W} ${DRAW_H}`}
        role="img"
        aria-label="Folha para desenhar"
        onPointerDown={(event) => {
          if (full) return
          event.currentTarget.setPointerCapture?.(event.pointerId)
          setLive([point(event)])
        }}
        onPointerMove={(event) => {
          if (!live || live.length >= FAISCA_DRAW_MAX_POINTS * 4) return
          setLive([...live, point(event)])
        }}
        onPointerUp={end}
        onPointerCancel={end}
      >
        {[...strokes, ...(live ? [live] : [])].map((stroke, i) => (
          <path
            // biome-ignore lint/suspicious/noArrayIndexKey: os traços só crescem no fim
            key={i}
            d={strokePath(stroke)}
            fill="none"
            stroke="currentColor"
            strokeWidth={6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
      {full ? (
        <p role="status" className="pz-note">
          A folha está cheia de traços.
        </p>
      ) : null}
      <div className="pz-dialog__actions">
        <button
          type="button"
          className="pz-btn pz-btn--card"
          disabled={!strokes.length}
          onClick={() => setStrokes(strokes.slice(0, -1))}
        >
          Desfazer traço
        </button>
        <button
          type="button"
          className="pz-btn pz-btn--card"
          disabled={!strokes.length}
          onClick={() => setStrokes([])}
        >
          Limpar
        </button>
        <button type="button" className="pz-btn pz-btn--card" onClick={onClose}>
          Fechar sem guardar
        </button>
        <button
          type="button"
          className="pz-btn pz-btn--action"
          disabled={!strokes.length}
          onClick={() => onDone(strokes)}
        >
          Pronto
        </button>
      </div>
    </>
  )
}
