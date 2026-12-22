/**
 * As janelas do quadro da Faísca, no desenho do canvas "Pensa Faísca" (15/12/2026):
 * - "Escolher": o que pôr no lugar, em ladrilhos grandes ("O que faz", "Desenhar uma ideia", "Escolher
 *   figura" e "Do Pinta");
 * - "Figuras": as figuras prontas e os desenhos do Pinta, em abas;
 * - "Ações": as dez ações, cada uma com a figura do bloco igual do Estúdio;
 * - "Desenhar": a folha grande (a cor do traço não é guardada: o documento não tem cor);
 * - a ponte com o Estúdio ("Vamos dar vida à sua ideia no Estúdio?").
 *
 * Todas no `FxDialog` (`useDialogFocus`: o foco entra, o Tab fica preso, Esc fecha e o foco volta a
 * quem abriu).
 */
import { svgDataUrl } from '@sistemazero/core/cena-art'
import { CENA_DEFAULT_SCENE_ID, CENA_FALLBACK_ACTOR_ID } from '@sistemazero/core/cena-art/defaults'
import {
  FAISCA_DESCRIBED_ACTOR_ART,
  faiscaSketchSprite,
  strokePath,
} from '@sistemazero/core/pensa/faisca'
import {
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import type { PensaPintaDrawing, PensaPintaDrawings } from '../../core/types'
import { FigureArt, ItemArt } from './FaiscaArt'
import {
  DESENHO_NAO_VEIO,
  DESENHOS_NAO_VIERAM,
  FICAR_NO_PENSA,
  FxNaoVeio,
  FxPassagemIndo,
  HISTORIA_CONTINUA,
  PASSAGEM_INDO_ESTUDIO,
} from './FaiscaPassagem'
import {
  ActionGlyph,
  actionInk,
  FxBackPill,
  FxClose,
  FxDialog,
  FxIcon,
  FxSay,
  SlotChip,
} from './FaiscaUi'
import {
  FAISCA_ACTIONS,
  FAISCA_CHARACTERS,
  FAISCA_DRAW_MAX_POINTS,
  FAISCA_DRAW_MAX_STROKES,
  FAISCA_DRAWERS,
  FAISCA_PLACES,
  FAISCA_SLOTS,
  type FaiscaBoardView,
  type FaiscaItem,
  type FaiscaPoint,
  type FaiscaSlotInfo,
  faiscaAction,
  faiscaActionCaption,
  faiscaActionsTitle,
  faiscaFigure,
  faiscaItemHasArt,
  faiscaItemName,
  simplifyStroke,
} from './model'

type Listen = (textos: string[], rotulo: string, textoLivre?: boolean) => ReactNode

function Zappy({ src, size }: { src?: string | undefined; size: number }) {
  if (!src) return null
  return <img className="pz-fx-zappy-img" src={src} alt="" width={size} height={size} />
}

// ── Escolher ─────────────────────────────────────────────────────────────────────────────────

/** "Quem vai brincar?": o que pôr no lugar. Os passos têm "O que faz"; Quem e Onde, "Do Pinta". */
export function ChooseSheet({
  open,
  slot,
  zappy,
  listen,
  hasPinta,
  returnFocusTo,
  onClose,
  onActions,
  onDraw,
  onFigures,
  onPinta,
}: {
  open: boolean
  slot: FaiscaSlotInfo
  zappy?: string | undefined
  listen: Listen
  hasPinta: boolean
  returnFocusTo?: RefObject<HTMLElement | null>
  onClose(): void
  onActions(): void
  onDraw(): void
  onFigures(): void
  onPinta(): void
}) {
  const titleId = useId()
  const step = slot.kind === 'step'
  const sample = slot.kind === 'place' ? ['lagoa', 'praia'] : ['sapo', 'gato']
  return (
    <FxDialog
      open={open}
      labelledBy={titleId}
      onClose={onClose}
      returnFocusTo={returnFocusTo}
      width="choose"
    >
      <span className="pz-fx-dialog__corner">
        <FxClose onClick={onClose} />
      </span>
      <div className="pz-fx-dialog__head pz-fx-dialog__head--ask">
        <Zappy src={zappy} size={92} />
        <SlotChip slot={slot} size={56} />
        <h2 id={titleId} className="pz-fx-dialog__title pz-fx-dialog__title--40">
          {slot.ask}
        </h2>
        <FxSay size={64}>{listen([slot.ask], 'Ouvir a pergunta')}</FxSay>
      </div>
      <div className="pz-fx-tiles">
        {step ? (
          <button type="button" className="pz-fx-tile pz-fx-tile--acts" onClick={onActions}>
            <span className="pz-fx-tile__acts" aria-hidden="true">
              {(['pular', 'feliz', 'som'] as const).map((id) => {
                const action = faiscaAction(id)
                return action ? (
                  <span
                    key={id}
                    className={`pz-fx-tile__act pz-fx-tile__act--${id}`}
                    style={actionInk(action)}
                  >
                    <ActionGlyph action={action} size={46} />
                  </span>
                ) : null
              })}
            </span>
            <span className="pz-fx-tile__label">O que faz</span>
          </button>
        ) : null}
        <button type="button" className="pz-fx-tile pz-fx-tile--draw" onClick={onDraw}>
          <svg
            width="140"
            height="140"
            viewBox="0 0 120 120"
            aria-hidden="true"
            className="pz-fx-tile__pencil"
          >
            <path
              className="pz-fx-pencil__curve"
              d="M14 96q22-20 40 0t40-4"
              strokeWidth="7"
              fill="none"
              strokeLinecap="round"
            />
            <g transform="rotate(40 70 46)">
              <rect className="pz-fx-pencil__body" x="56" y="6" width="28" height="74" rx="6" />
              <rect className="pz-fx-pencil__eraser" x="56" y="6" width="28" height="16" rx="6" />
              <rect className="pz-fx-pencil__band" x="56" y="20" width="28" height="6" />
              <path className="pz-fx-pencil__wood" d="M56 80l14 22 14-22z" />
              <path className="pz-fx-pencil__lead" d="M66 96l4 6 4-6z" />
            </g>
          </svg>
          <span className="pz-fx-tile__label">Desenhar uma ideia</span>
        </button>
        <button type="button" className="pz-fx-tile pz-fx-tile--figs" onClick={onFigures}>
          <span className="pz-fx-tile__figs" aria-hidden="true">
            {sample.map((id) => {
              const figure = faiscaFigure(id)
              return figure ? (
                <img key={id} src={svgDataUrl(figure.svg)} alt="" draggable={false} />
              ) : null
            })}
          </span>
          <span className="pz-fx-tile__label">Escolher figura</span>
        </button>
        {!step && hasPinta ? (
          <button type="button" className="pz-fx-tile pz-fx-tile--pinta" onClick={onPinta}>
            <span className="pz-fx-tile__pinta" aria-hidden="true">
              <span className="pz-fx-tile__paper">
                <FxIcon name="figura" size={64} stroke={1.8} />
              </span>
              <span className="pz-fx-tile__brush">
                <FxIcon name="pincel" size={30} stroke={2.2} />
              </span>
            </span>
            <span className="pz-fx-tile__label">Do Pinta</span>
          </button>
        ) : null}
      </div>
    </FxDialog>
  )
}

// ── Figuras ──────────────────────────────────────────────────────────────────────────────────

export function FiguresSheet({
  open,
  slot,
  source,
  drawings,
  listen,
  zappy,
  returnFocusTo,
  onSource,
  onBack,
  onClose,
  onFigure,
  onPinta,
}: {
  open: boolean
  slot: FaiscaSlotInfo
  source: 'prontas' | 'pinta'
  drawings?: PensaPintaDrawings | undefined
  listen: Listen
  /** O Zappy pensando, na falha dos desenhos. */
  zappy?: string | undefined
  returnFocusTo?: RefObject<HTMLElement | null>
  onSource(source: 'prontas' | 'pinta'): void
  onBack(): void
  onClose(): void
  onFigure(id: string): void
  /** Põe o desenho do Pinta no lugar; lança quando não consegue. */
  onPinta(id: string): Promise<void>
}) {
  const titleId = useId()
  const pinta = source === 'pinta' && drawings ? drawings : null
  const title = pinta ? 'Meus desenhos do Pinta' : slot.pick
  const figures = slot.kind === 'place' ? FAISCA_PLACES : FAISCA_CHARACTERS
  return (
    <FxDialog
      open={open}
      labelledBy={titleId}
      onClose={onClose}
      returnFocusTo={returnFocusTo}
      width="figures"
    >
      <div className="pz-fx-dialog__head">
        <FxBackPill onClick={onBack} />
        <h2 id={titleId} className="pz-fx-dialog__title pz-fx-dialog__title--34">
          {title}
        </h2>
        <FxSay size={60}>{listen([title], 'Ouvir')}</FxSay>
        <FxClose onClick={onClose} />
      </div>
      {drawings ? (
        <fieldset className="pz-fx-tabs">
          <legend className="pz-sr-only">De onde vem a figura</legend>
          <button
            type="button"
            className="pz-fx-tab"
            aria-pressed={!pinta}
            onClick={() => onSource('prontas')}
          >
            <FxIcon name="figura" size={24} stroke={2.2} />
            Figuras prontas
          </button>
          <button
            type="button"
            className="pz-fx-tab"
            aria-pressed={pinta !== null}
            onClick={() => onSource('pinta')}
          >
            <FxIcon name="pincel" size={24} stroke={2.2} />
            Meus desenhos do Pinta
          </button>
        </fieldset>
      ) : null}
      {pinta ? (
        <PintaPicker drawings={pinta} onPick={onPinta} zappy={zappy} listen={listen} />
      ) : (
        <div className="pz-fx-figs">
          {figures.map((figure) => (
            <button
              key={figure.id}
              type="button"
              className="pz-fx-fig"
              onClick={() => onFigure(figure.id)}
            >
              <FigureArt figure={figure} className="pz-fx-fig__img" />
              <span className="pz-fx-fig__name">{figure.name}</span>
            </button>
          ))}
        </div>
      )}
    </FxDialog>
  )
}

type PintaList =
  | { state: 'loading' }
  | { state: 'failed' }
  | { state: 'ready'; items: readonly PensaPintaDrawing[] }

/**
 * "Meus desenhos do Pinta" ("Minhas criações" da proposta). O nome do desenho é da criança:
 * aparece escrito e nunca vai à voz do Zappy.
 */
function PintaPicker({
  drawings,
  onPick,
  zappy,
  listen,
}: {
  drawings: PensaPintaDrawings
  onPick(id: string): Promise<void>
  zappy?: string | undefined
  listen: Listen
}) {
  const [list, setList] = useState<PintaList>({ state: 'loading' })
  const [busy, setBusy] = useState<string | null>(null)
  // O id do desenho que não entrou: o "Tentar de novo" põe o mesmo.
  const [failed, setFailed] = useState<string | null>(null)
  const [tentativa, setTentativa] = useState(0)
  useEffect(() => {
    void tentativa
    const controller = new AbortController()
    setList({ state: 'loading' })
    drawings.list(controller.signal).then(
      (items) => {
        if (!controller.signal.aborted) setList({ state: 'ready', items })
      },
      () => {
        if (!controller.signal.aborted) setList({ state: 'failed' })
      },
    )
    return () => controller.abort()
  }, [drawings, tentativa])

  async function pick(id: string) {
    if (busy) return
    setBusy(id)
    setFailed(null)
    try {
      await onPick(id)
    } catch {
      setFailed(id)
    } finally {
      setBusy(null)
    }
  }

  const note = (text: string, status = false) => (
    <p className="pz-fx-figs__note" role={status ? 'status' : undefined}>
      <FxIcon name="pincel" size={44} stroke={2} />
      {text}
    </p>
  )
  return (
    <section aria-label="Meus desenhos" aria-busy={list.state === 'loading'}>
      <div className="pz-fx-figs">
        {list.state === 'ready'
          ? list.items.map((drawing) => (
              <button
                key={drawing.id}
                type="button"
                className="pz-fx-fig"
                disabled={busy !== null}
                aria-busy={busy === drawing.id}
                onClick={() => pick(drawing.id)}
              >
                <img
                  className="pz-fx-art__img pz-fx-fig__img pz-fx-art__pinta"
                  src={drawing.thumb}
                  alt=""
                  draggable={false}
                />
                <span className="pz-fx-fig__name">{drawing.name || 'Desenho sem nome'}</span>
              </button>
            ))
          : null}
        {list.state === 'loading'
          ? note('Abrindo seus desenhos…')
          : list.state === 'failed'
            ? null
            : list.items.length === 0
              ? note('Você ainda não tem desenhos no Pinta.')
              : note('Os desenhos que você guarda no Pinta aparecem aqui.')}
      </div>
      {list.state === 'failed' ? (
        <FxNaoVeio
          titulo={DESENHOS_NAO_VIERAM}
          detalhe={HISTORIA_CONTINUA}
          zappy={zappy}
          listen={listen}
          onRetry={() => setTentativa((n) => n + 1)}
        />
      ) : null}
      {failed ? (
        <FxNaoVeio
          titulo={DESENHO_NAO_VEIO}
          detalhe={HISTORIA_CONTINUA}
          zappy={zappy}
          listen={listen}
          onRetry={() => {
            if (failed) void pick(failed)
          }}
        />
      ) : null}
    </section>
  )
}

// ── Ações ────────────────────────────────────────────────────────────────────────────────────

export function ActionsSheet({
  open,
  slot,
  who,
  listen,
  returnFocusTo,
  onBack,
  onClose,
  onAction,
}: {
  open: boolean
  slot: FaiscaSlotInfo
  who: FaiscaItem | null
  listen: Listen
  returnFocusTo?: RefObject<HTMLElement | null>
  onBack(): void
  onClose(): void
  onAction(id: string): void
}) {
  const titleId = useId()
  const title = faiscaActionsTitle(slot.id, who)
  const whoArt = who && faiscaItemHasArt(who) ? who : null
  return (
    <FxDialog
      open={open}
      labelledBy={titleId}
      onClose={onClose}
      returnFocusTo={returnFocusTo}
      width="actions"
    >
      <div className="pz-fx-dialog__head">
        <FxBackPill onClick={onBack} />
        {whoArt ? (
          <span className="pz-fx-acts__who" aria-hidden="true">
            <ItemArt item={whoArt} who={null} />
          </span>
        ) : null}
        <h2 id={titleId} className="pz-fx-dialog__title pz-fx-dialog__title--36">
          {title}
        </h2>
        <FxSay size={60}>{listen([title], 'Ouvir a pergunta')}</FxSay>
        <FxClose onClick={onClose} />
      </div>
      <div className="pz-fx-acts">
        {FAISCA_ACTIONS.map((action) => (
          <button
            key={action.id}
            type="button"
            className="pz-fx-act"
            style={actionInk(action)}
            onClick={() => onAction(action.id)}
          >
            <span className="pz-fx-act__ink">
              <ActionGlyph action={action} size={60} />
            </span>
            <span className="pz-fx-act__label">{action.label}</span>
          </button>
        ))}
      </div>
      <p className="pz-fx-acts__foot">
        <FxIcon name="som" size={24} stroke={2.2} />
        {`Ao tocar, o Zappy fala a frase. Exemplo: “${faiscaActionCaption('pular', who)}”. Cada figura é a do bloco igual no Estúdio.`}
      </p>
    </FxDialog>
  )
}

// ── Desenhar ─────────────────────────────────────────────────────────────────────────────────

const DRAW_W = 640
const DRAW_H = 400

export function DrawSheet({
  open,
  slot,
  zappy,
  listen,
  initial,
  onDone,
  onClose,
  returnFocusTo,
}: {
  open: boolean
  slot: FaiscaSlotInfo
  zappy?: string | undefined
  listen: Listen
  initial: FaiscaPoint[][] | null
  onDone(strokes: FaiscaPoint[][]): void
  onClose(): void
  returnFocusTo?: RefObject<HTMLElement | null>
}) {
  const titleId = useId()
  const ask = slot.ask.charAt(0).toLowerCase() + slot.ask.slice(1)
  const title = `Desenhe: ${ask}`
  return (
    <FxDialog
      open={open}
      labelledBy={titleId}
      onClose={onClose}
      returnFocusTo={returnFocusTo}
      width="draw"
    >
      <div className="pz-fx-dialog__head">
        <Zappy src={zappy} size={68} />
        <SlotChip slot={slot} size={52} />
        <h2 id={titleId} className="pz-fx-dialog__title pz-fx-dialog__title--32">
          {title}
        </h2>
        <FxSay size={60}>{listen([title], 'Ouvir')}</FxSay>
        <FxClose label="Fechar sem guardar" onClick={onClose} />
      </div>
      {open ? <DrawPad initial={initial} onDone={onDone} /> : null}
    </FxDialog>
  )
}

function DrawPad({
  initial,
  onDone,
}: {
  initial: FaiscaPoint[][] | null
  onDone(strokes: FaiscaPoint[][]): void
}) {
  const [strokes, setStrokes] = useState<FaiscaPoint[][]>(() => initial ?? [])
  const [live, setLive] = useState<FaiscaPoint[] | null>(null)
  const pad = useRef<SVGSVGElement | null>(null)
  const full = strokes.length >= FAISCA_DRAW_MAX_STROKES
  function point(event: PointerEvent): FaiscaPoint {
    const rect = pad.current?.getBoundingClientRect()
    // A folha mantém o formato (`meet`): a conta usa a escala menor e centraliza.
    const scale =
      rect?.width && rect.height ? Math.min(rect.width / DRAW_W, rect.height / DRAW_H) : 1
    const offX = rect?.width ? (rect.width - DRAW_W * scale) / 2 : 0
    const offY = rect?.height ? (rect.height - DRAW_H * scale) / 2 : 0
    return {
      x: Math.max(0, Math.min(DRAW_W, (event.clientX - (rect?.left ?? 0) - offX) / scale)),
      y: Math.max(0, Math.min(DRAW_H, (event.clientY - (rect?.top ?? 0) - offY) / scale)),
    }
  }
  function end() {
    if (live?.length)
      setStrokes((all) => [...all, simplifyStroke(live)].slice(0, FAISCA_DRAW_MAX_STROKES))
    setLive(null)
  }
  return (
    <>
      <div className="pz-fx-draw">
        <div className="pz-fx-draw__tools">
          <button
            type="button"
            className="pz-fx-draw__tool"
            disabled={!strokes.length}
            onClick={() => setStrokes(strokes.slice(0, -1))}
          >
            <FxIcon name="desfazer" size={22} stroke={2.4} />
            Desfazer
          </button>
          <button
            type="button"
            className="pz-fx-draw__tool"
            disabled={!strokes.length}
            onClick={() => setStrokes([])}
          >
            <FxIcon name="borracha" size={22} stroke={2.2} />
            Limpar
          </button>
        </div>
        <svg
          ref={pad}
          className="pz-fx-draw__pad"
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
              strokeWidth={10}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </svg>
      </div>
      {full ? (
        <p role="status" className="pz-fx-alert">
          A folha está cheia de traços.
        </p>
      ) : null}
      <div className="pz-fx-dialog__foot">
        <button
          type="button"
          className="pz-fx-btn pz-fx-btn--blue pz-fx-btn--66"
          disabled={!strokes.length}
          onClick={() => onDone(strokes)}
        >
          <FxIcon name="certo" size={30} stroke={3} />
          Pronto
        </button>
      </div>
    </>
  )
}

// ── A ponte com o Estúdio ────────────────────────────────────────────────────────────────────

export const BRIDGE_TITLE = 'Vamos dar vida à sua ideia no Estúdio?'

export function BridgeSheet({
  open,
  view,
  zappy,
  listen,
  opening,
  failure,
  hasPinta,
  zappyThinking,
  returnFocusTo,
  onClose,
  onOpen,
  onStay,
}: {
  open: boolean
  view: FaiscaBoardView
  zappy?: string | undefined
  listen: Listen
  opening: boolean
  failure: { titulo: string; detalhe: string } | null
  hasPinta: boolean
  zappyThinking?: string | undefined
  returnFocusTo?: RefObject<HTMLElement | null>
  onClose(): void
  onOpen(): void
  /** "Ficar no Pensa" depois da falha: fecha a ponte e limpa a falha. */
  onStay?(): void
}) {
  const titleId = useId()
  if (!open) return null
  const who = view.items.quem
  const where = view.items.onde
  const place = faiscaFigure(where?.figure ?? null) ?? faiscaFigure(CENA_DEFAULT_SCENE_ID)
  const whoFigure = faiscaFigure(who ? who.figure : CENA_FALLBACK_ACTOR_ID)
  const hasDrawing = Boolean(who?.image || who?.strokes)
  const actorName = hasDrawing
    ? 'seu desenho'
    : whoFigure
      ? `${whoFigure.article} ${whoFigure.name}`
      : 'seu personagem'
  const actorArt =
    who?.image ??
    (who?.strokes
      ? faiscaSketchSprite(who.strokes)
      : whoFigure
        ? svgDataUrl(whoFigure.svg)
        : FAISCA_DESCRIBED_ACTOR_ART)
  const placeName = where?.image ? 'no seu cenário' : place ? `n${place.article} ${place.name}` : ''
  const preview = `${actorName} ${placeName}`.trim()
  const drawingHint = hasDrawing || where?.image ? 'Seu desenho vai junto para o palco novo.' : ''
  const sceneHint = where?.strokes
    ? hasPinta
      ? 'O rascunho do cenário fica no Pensa. Para usar um cenário seu no jogo, escolha um em Do Pinta.'
      : 'O rascunho do cenário fica no Pensa.'
    : ''
  const hint = [drawingHint, sceneHint].filter(Boolean).join(' ')
  const said =
    `${BRIDGE_TITLE} O palco começa com ${preview}. Você coloca os blocos. ${hint}`.trim()
  return (
    <FxDialog
      open={open}
      labelledBy={titleId}
      onClose={onClose}
      returnFocusTo={returnFocusTo}
      width="bridge"
      tone="dark"
    >
      <div className="pz-fx-dialog__head">
        <Zappy src={zappy} size={80} />
        <h2 id={titleId} className="pz-fx-dialog__title pz-fx-dialog__title--36">
          {BRIDGE_TITLE}
        </h2>
        <FxSay size={60}>{listen([said], 'Ouvir')}</FxSay>
        <FxClose onClick={onClose} />
      </div>
      <div className="pz-fx-bridge">
        <div className="pz-fx-bridge__stage-col">
          <p className="pz-fx-bridge__lead">
            <span className="pz-fx-bridge__chip pz-fx-bridge__chip--stage" aria-hidden="true">
              <FxIcon name="palco" size={26} stroke={2.2} />
            </span>
            O palco já vem pronto
          </p>
          <div
            className="pz-fx-bridge__stage"
            role="img"
            aria-label={`O palco começa com ${preview}`}
          >
            {place ? (
              <img
                className="pz-fx-bridge__place"
                src={where?.image ?? svgDataUrl(place.svg)}
                alt=""
              />
            ) : null}
            <img className="pz-fx-bridge__who" src={actorArt} alt="" />
          </div>
          {hint ? <p className="pz-fx-bridge__lead">{hint}</p> : null}
        </div>
        <div className="pz-fx-bridge__steps">
          <p className="pz-fx-bridge__lead">
            <span className="pz-fx-bridge__chip pz-fx-bridge__chip--blocks" aria-hidden="true">
              <FxIcon name="estudio" size={26} stroke={2.2} />
            </span>
            Você põe os blocos
          </p>
          {FAISCA_SLOTS.filter((slot) => slot.kind === 'step').map((slot) => {
            const item = view.items[slot.id]
            const action = faiscaAction(item?.action ?? null)
            return (
              <div key={slot.id} className="pz-fx-bridge__row">
                <span className="pz-fx-bridge__num" aria-hidden="true">
                  {slot.num}
                </span>
                <span className="pz-fx-bridge__fig" aria-hidden="true">
                  {item && faiscaItemHasArt(item) ? <ItemArt item={item} who={who} /> : null}
                </span>
                <span className="pz-fx-bridge__caption">
                  {item ? item.caption || faiscaItemName(item, who) : 'Ainda vazio'}
                </span>
                <FxIcon name="seguir" size={28} stroke={2.6} className="pz-fx-bridge__arrow" />
                {action ? (
                  <span
                    className="pz-fx-bridge__block"
                    role="img"
                    aria-label={`Bloco ${action.label}, na gaveta ${FAISCA_DRAWERS[action.drawer].name}`}
                    style={actionInk(action)}
                  >
                    <ActionGlyph action={action} size={38} />
                  </span>
                ) : (
                  <span
                    className="pz-fx-bridge__block is-empty"
                    role="img"
                    aria-label="Você escolhe o bloco no Estúdio"
                  >
                    <FxIcon name="estudio" size={28} stroke={2.2} />
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>
      {opening ? <FxPassagemIndo frase={PASSAGEM_INDO_ESTUDIO} de="ideia" para="estudio" /> : null}
      {failure ? (
        <FxNaoVeio
          {...failure}
          zappy={zappyThinking}
          listen={listen}
          onRetry={onOpen}
          ficar={{
            rotulo: FICAR_NO_PENSA,
            onClick: () => {
              onStay?.()
              onClose()
            },
          }}
        />
      ) : (
        <div className="pz-fx-dialog__foot">
          <button
            type="button"
            className="pz-fx-btn pz-fx-btn--white pz-fx-btn--64"
            onClick={onClose}
          >
            Agora não
          </button>
          <button
            type="button"
            className="pz-fx-btn pz-fx-btn--studio pz-fx-btn--68"
            disabled={opening}
            onClick={onOpen}
          >
            <FxIcon name="estudio" size={30} stroke={2.3} />
            {opening ? 'Abrindo o Estúdio…' : 'Abrir no Estúdio'}
          </button>
        </div>
      )}
    </FxDialog>
  )
}
