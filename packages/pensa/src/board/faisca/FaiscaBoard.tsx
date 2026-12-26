/**
 * O quadro da Faísca, no desenho do canvas "Pensa Faísca" (15/12/2026): o cabeçalho do Pensa
 * (voltar, nome, "Guardado", desfazer, refazer e o "⋯" para um adulto), o Zappy perguntando o
 * próximo lugar e o cartão com os cinco lugares (Quem?, Onde? e os três passos de "O que
 * acontece?"). Cada lugar tem UMA coisa: figura pronta, ação, desenho ou desenho do Pinta, e um
 * balão escrito dentro do próprio lugar. Tocar na coisa abre a barra escura (Trocar, Contar,
 * Apagar); apagar mostra "Apagou … · Desfazer". Tudo grava pelo `onChange` do quadro de sempre
 * (`usePensaBoard`: desfazer, versões, autosave e CAS).
 *
 * Vozes: o que a plataforma escreve (pergunta, nome, frase da ação) sai na voz do Zappy pelo
 * `adapter.renderPlatformListen`; o balão escrito pela criança vai com `textoLivre` (a voz do
 * aparelho, nunca um serviço de voz).
 */
import type { PensaBoardDocument } from '@sistemazero/core/pensa'
import {
  Fragment,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { type PensaHostAdapter, PensaStudioOpenError } from '../../core/types'
import { ItemArt, MiniArt } from './FaiscaArt'
import {
  ESTUDIO_FALHA,
  FICAR_NO_PENSA,
  FxNaoVeio,
  FxPassagemIndo,
  PASSAGEM_INDO_ESTUDIO,
} from './FaiscaPassagem'
import { ActionsSheet, BridgeSheet, ChooseSheet, DrawSheet, FiguresSheet } from './FaiscaSheets'
import {
  ActionGlyph,
  FaiscaHeader,
  FX_PATHS,
  FxClose,
  FxDialog,
  FxIcon,
  FxMenu,
  FxNameDialog,
  FxPlay,
  FxSay,
  FxToast,
  SlotChip,
} from './FaiscaUi'
import {
  clearFaiscaSlot,
  FAISCA_CAPTION_MAX,
  FAISCA_SLOT,
  FAISCA_SLOTS,
  type FaiscaBoardView,
  type FaiscaItem,
  type FaiscaItemInput,
  type FaiscaSlotId,
  type FaiscaSlotInfo,
  faiscaAction,
  faiscaActionCaption,
  faiscaCaptionIsFree,
  faiscaItemHasArt,
  faiscaItemName,
  faiscaNextSlot,
  setFaiscaCaption,
  setFaiscaItem,
} from './model'
import { type FaiscaBoardListen, StoryView } from './StoryView'

type Sheet =
  | { kind: 'choose' | 'actions' | 'draw'; slot: FaiscaSlotId }
  | { kind: 'figures'; slot: FaiscaSlotId; source: 'prontas' | 'pinta' }
  | null

type Listen = (textos: string[], rotulo: string, textoLivre?: boolean) => ReactNode

export interface FaiscaVersion {
  revision: number
  updatedAt: string
}

/** O que o Zappy fala com a história completa. */
export const FAISCA_DONE_SAY =
  'Que história legal! Você pode ver a sua história, ou fazer ela no Estúdio.'

export function FaiscaBoard({
  doc,
  view,
  onChange,
  blocked,
  readOnly,
  saving,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  adapter,
  onDraftChange,
  onBack,
  backDisabled = false,
  onOpenFree,
  onDownload,
  onDelete,
  deleteKeeps = false,
  versions,
  linked = false,
  pintaApplied = false,
  onOpenStudio,
  onOpenPinta,
  listenBoard,
  notices,
}: {
  /** Os avisos do app (suporte, erro, recado): logo abaixo do cabeçalho. */
  notices?: ReactNode
  doc: PensaBoardDocument
  view: FaiscaBoardView
  onChange(doc: PensaBoardDocument): void
  blocked: boolean
  readOnly: boolean
  /** Há mudança ainda não guardada (o selo diz "Guardando…"). */
  saving: boolean
  canUndo: boolean
  canRedo: boolean
  onUndo(): void
  onRedo(): void
  adapter: PensaHostAdapter
  onDraftChange(editing: boolean): void
  /** "Voltar para Minhas ideias". */
  onBack?: () => void
  backDisabled?: boolean
  /** "Abrir o quadro livre", para um adulto: o mesmo documento no quadro de sempre. */
  onOpenFree(): void
  onDownload(): void
  /** "Apagar este quadro" (a confirmação é do `PensaBoardApp`). */
  onDelete?: () => void
  /** Tirar guarda por 30 dias, em vez de apagar de vez. */
  deleteKeeps?: boolean
  /** "Versões guardadas": a lista e o documento de cada versão. */
  versions?: {
    list(): Promise<readonly FaiscaVersion[]>
    read(revision: number): Promise<PensaBoardDocument>
  }
  /** A ideia já tem projeto no Estúdio deste aparelho: "Abrir no Estúdio" vai direto. */
  linked?: boolean
  /** A edição que acabou de chegar do Pinta ainda é a última do quadro. */
  pintaApplied?: boolean
  /** Guarda o quadro e abre a ideia no Estúdio (só com o host que sabe). */
  onOpenStudio?: () => Promise<void>
  onOpenPinta?: () => Promise<void>
  listenBoard?: FaiscaBoardListen | undefined
}) {
  const [selected, setSelected] = useState<FaiscaSlotId | null>(null)
  const [sheet, setSheet] = useState<Sheet>(null)
  const [balloon, setBalloon] = useState<FaiscaSlotId | null>(null)
  const [toast, setToast] = useState<{ message: string; item: FaiscaItem } | null>(null)
  const [story, setStory] = useState(false)
  const [bridge, setBridge] = useState(false)
  const [naming, setNaming] = useState(false)
  const [history, setHistory] = useState(false)
  const [studio, setStudio] = useState<'idle' | 'opening' | keyof typeof ESTUDIO_FALHA>('idle')
  const [pinta, setPinta] = useState<'idle' | 'opening' | 'failed'>('idle')
  const studioFailure = studio === 'idle' || studio === 'opening' ? null : ESTUDIO_FALHA[studio]
  const storyButton = useRef<HTMLButtonElement | null>(null)
  const studioButton = useRef<HTMLButtonElement | null>(null)
  const opener = useRef<HTMLElement | null>(null)
  const locked = blocked || readOnly || studio === 'opening' || pinta === 'opening'
  const who = view.items.quem
  const next = faiscaNextSlot(view)
  const complete = next === null
  // Uma gravação falha trava a edição do quadro, mas a nova tentativa precisa poder concluí-la.
  const canTryStudio =
    !readOnly &&
    (complete || linked) &&
    balloon === null &&
    studio !== 'opening' &&
    pinta !== 'opening'
  const canTryPinta =
    !readOnly &&
    Boolean(who?.strokes?.length || who?.image) &&
    balloon === null &&
    studio !== 'opening' &&
    pinta !== 'opening'
  const pintaDrawings = adapter.pintaDrawings
  const mascot = adapter.mascotImages
  const zappyTalk = mascot?.speaking ?? mascot?.happy
  const zappyParty = mascot?.celebrating ?? mascot?.happy
  const zappyThinking = mascot?.thinking ?? mascot?.happy

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 6000)
    return () => clearTimeout(timer)
  }, [toast])
  useEffect(() => {
    onDraftChange(balloon !== null)
  }, [balloon, onDraftChange])
  useEffect(() => () => onDraftChange(false), [onDraftChange])

  const listen: Listen = (textos, rotulo, textoLivre = false) =>
    adapter.renderPlatformListen?.({ textos, rotulo, textoLivre }) ?? null

  function openChoose(slot: FaiscaSlotId, from?: HTMLElement | null) {
    if (from) opener.current = from
    setBalloon(null)
    setSheet({ kind: 'choose', slot })
  }
  function put(slot: FaiscaSlotId, input: FaiscaItemInput) {
    const current = view.items[slot]
    // O balão escrito pela criança fica na troca; a frase que a plataforma montou sai junto.
    const keep = faiscaCaptionIsFree(current, who) ? (current?.caption ?? '') : ''
    const caption =
      input.caption ?? (input.action && !keep ? faiscaActionCaption(input.action, who) : keep)
    onChange(setFaiscaItem(doc, view, slot, { ...input, caption }).doc)
    setSheet(null)
    setSelected(null)
  }
  const putLatest = useRef(put)
  putLatest.current = put
  function erase(slot: FaiscaSlotId) {
    const item = view.items[slot]
    if (!item) return
    const name = faiscaItemName(item, who) || 'o balão'
    onChange(clearFaiscaSlot(doc, view, slot))
    setSelected(null)
    setBalloon(null)
    setToast({ message: `Apagou ${name}`, item })
  }

  async function openStudio() {
    if (!onOpenStudio || !canTryStudio) return
    setSelected(null)
    setStudio('opening')
    try {
      await onOpenStudio()
      setStudio('idle')
      setBridge(false)
    } catch (error) {
      setStudio(error instanceof PensaStudioOpenError ? error.reason : 'failed')
    }
  }

  async function openPinta() {
    if (!onOpenPinta || !canTryPinta) return
    setPinta('opening')
    try {
      await onOpenPinta()
      setPinta('idle')
    } catch {
      setPinta('failed')
    }
  }

  const sheetSlot = sheet ? FAISCA_SLOT[sheet.slot] : null
  const steps = FAISCA_SLOTS.filter((slot) => slot.kind === 'step')
  const showStudio = Boolean(onOpenStudio) && !readOnly && (complete || linked)
  const prompt = next ? next.ask : 'Que história legal!'
  const slotProps = (slot: FaiscaSlotInfo) => ({
    slot,
    item: view.items[slot.id],
    who,
    locked,
    next: next?.id === slot.id,
    selected: selected === slot.id,
    editing: balloon === slot.id,
    adapter,
    listen,
    listenBoard,
    onAdd: (from: HTMLElement) => openChoose(slot.id, from),
    onSelect: () => {
      setBalloon(null)
      setSelected(selected === slot.id ? null : slot.id)
    },
    onSwap: (from: HTMLElement) => openChoose(slot.id, from),
    onTell: () => {
      setSelected(slot.id)
      setBalloon(slot.id)
    },
    onErase: () => erase(slot.id),
    onPolish: slot.id === 'quem' && onOpenPinta && canTryPinta ? openPinta : undefined,
    onCaption: (text: string) => {
      onChange(setFaiscaCaption(doc, view, slot.id, text))
      setBalloon(null)
      setSelected(null)
    },
    onCancelCaption: () => {
      setBalloon(null)
      setSelected(null)
    },
  })

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: Esc tira a seleção do lugar; o foco está nos botões de dentro
    <div
      className="pz-fx pz-fx--board"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && selected && !balloon) setSelected(null)
      }}
    >
      <FaiscaHeader
        title={doc.title || 'Minha ideia'}
        {...(onBack
          ? {
              back: { label: 'Voltar para Minhas ideias', onClick: onBack, disabled: backDisabled },
            }
          : {})}
        actions={
          <>
            <span role="status" className={`pz-fx-saved${saving ? ' is-saving' : ''}`}>
              <FxIcon name={saving ? 'nuvem' : 'certo'} size={22} stroke={saving ? 2.4 : 3} />
              {saving ? 'Guardando…' : 'Guardado'}
            </span>
            <button
              type="button"
              className="pz-fx-sq pz-fx-sq--60"
              aria-label="Desfazer"
              disabled={locked || balloon !== null || !canUndo}
              onClick={() => {
                setSelected(null)
                setToast(null)
                onUndo()
              }}
            >
              <FxIcon name="desfazer" size={28} stroke={2.4} />
            </button>
            <button
              type="button"
              className="pz-fx-sq pz-fx-sq--60"
              aria-label="Refazer"
              disabled={locked || balloon !== null || !canRedo}
              onClick={() => {
                setSelected(null)
                onRedo()
              }}
            >
              <FxIcon name="refazer" size={28} stroke={2.4} />
            </button>
          </>
        }
        menu={
          <FxMenu
            label="Mais coisas, para um adulto"
            items={[
              ...(readOnly
                ? []
                : [
                    {
                      id: 'nome',
                      label: 'Mudar o nome',
                      icon: 'lapis' as const,
                      disabled: locked,
                      onSelect: () => setNaming(true),
                    },
                  ]),
              ...(versions
                ? [
                    {
                      id: 'versoes',
                      label: 'Versões guardadas',
                      icon: 'relogio' as const,
                      onSelect: () => setHistory(true),
                    },
                  ]
                : []),
              {
                id: 'baixar',
                label: 'Baixar uma cópia',
                icon: 'baixar',
                onSelect: onDownload,
              },
              {
                id: 'livre',
                label: 'Abrir o quadro livre',
                icon: 'quadro',
                disabled: balloon !== null,
                onSelect: onOpenFree,
              },
              ...(onDelete && !readOnly
                ? [
                    {
                      id: 'apagar',
                      label: deleteKeeps ? 'Tirar daqui' : 'Apagar este quadro',
                      icon: 'apagar' as const,
                      danger: !deleteKeeps,
                      disabled: locked,
                      onSelect: onDelete,
                    },
                  ]
                : []),
            ]}
          />
        }
      />
      {notices}

      <div className="pz-fx-zappy">
        {(complete ? zappyParty : zappyTalk) ? (
          <img className="pz-fx-zappy__img" src={complete ? zappyParty : zappyTalk} alt="" />
        ) : null}
        <div className="pz-fx-zappy__bubble">
          {next ? (
            <SlotChip slot={next} size={56} />
          ) : (
            <span className="pz-fx-chip pz-fx-chip--56 pz-fx-chip--done" aria-hidden="true">
              <FxIcon name="estrela" size={32} stroke={2.2} />
            </span>
          )}
          <p className="pz-fx-zappy__text" role="status">
            {prompt}
          </p>
          <FxSay size={64}>{listen([next ? next.ask : FAISCA_DONE_SAY], 'Ouvir a pergunta')}</FxSay>
        </div>
        {complete ? (
          <button
            ref={storyButton}
            type="button"
            className="pz-fx-cta pz-fx-cta--story"
            disabled={balloon !== null}
            onClick={() => {
              setSelected(null)
              setStory(true)
            }}
          >
            <FxPlay size={28} />
            Ver minha história
          </button>
        ) : null}
        {showStudio ? (
          <button
            ref={studioButton}
            type="button"
            className="pz-fx-cta pz-fx-cta--studio"
            disabled={blocked || !canTryStudio}
            onClick={() => {
              setSelected(null)
              if (linked) void openStudio()
              else {
                setStudio('idle')
                setBridge(true)
              }
            }}
          >
            <FxIcon name="estudio" size={28} stroke={2.3} />
            {studio === 'opening' && !bridge
              ? 'Abrindo o Estúdio…'
              : linked
                ? 'Abrir no Estúdio'
                : 'Fazer no Estúdio'}
          </button>
        ) : null}
      </div>
      {studio === 'opening' && !bridge ? (
        <FxPassagemIndo frase={PASSAGEM_INDO_ESTUDIO} de="ideia" para="estudio" />
      ) : null}
      {studioFailure && !bridge ? (
        <FxNaoVeio
          {...studioFailure}
          zappy={zappyThinking}
          listen={listen}
          onRetry={() => void openStudio()}
          retryDisabled={!canTryStudio}
          ficar={{ rotulo: FICAR_NO_PENSA, onClick: () => setStudio('idle') }}
        />
      ) : null}
      {pinta === 'opening' ? (
        <FxPassagemIndo frase="Levando seu desenho para o Pinta" de="ideia" para="pincel" />
      ) : null}
      {pinta === 'failed' ? (
        <FxNaoVeio
          titulo="Seu desenho ainda não foi guardado"
          detalhe="Seu desenho continua no quadro. Toque em Tentar de novo para abrir o Pinta."
          zappy={zappyThinking}
          listen={listen}
          onRetry={() => void openPinta()}
          retryDisabled={!canTryPinta}
          ficar={{ rotulo: FICAR_NO_PENSA, onClick: () => setPinta('idle') }}
        />
      ) : null}

      <section className="pz-fx-board" aria-label="Minha história">
        <div className="pz-fx-board__top">
          <FaiscaSlot {...slotProps(FAISCA_SLOT.quem)} />
          <FaiscaSlot {...slotProps(FAISCA_SLOT.onde)} />
        </div>
        <h2 className="pz-fx-board__title">
          <FxIcon name="livro" size={32} stroke={2.2} />O que acontece?
        </h2>
        <ol className="pz-fx-board__steps">
          {steps.map((slot, index) => (
            <Fragment key={slot.id}>
              {index ? (
                <li className="pz-fx-board__arrow" aria-hidden="true">
                  <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
                    <path
                      d="M4 20h26M22 10l10 10-10 10"
                      fill="none"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </li>
              ) : null}
              <li className="pz-fx-board__step">
                <FaiscaSlot {...slotProps(slot)} />
              </li>
            </Fragment>
          ))}
        </ol>
      </section>

      {toast ? (
        <FxToast
          message={toast.message}
          art={<MiniArt item={toast.item} />}
          undoDisabled={locked || !canUndo}
          onUndo={() => {
            onUndo()
            setToast(null)
          }}
        />
      ) : pintaApplied ? (
        <FxToast
          message="Seu desenho está em Quem?"
          icon="figura"
          undoDisabled={locked || !canUndo}
          onUndo={onUndo}
        />
      ) : null}

      <StoryView
        open={story}
        view={view}
        zappy={{ happy: mascot?.happy, party: zappyParty }}
        returnFocusTo={storyButton}
        listen={listen}
        listenBoard={listenBoard}
        onClose={() => setStory(false)}
      />
      {onOpenStudio ? (
        <BridgeSheet
          open={bridge}
          view={view}
          zappy={mascot?.happy}
          listen={listen}
          opening={studio === 'opening'}
          failure={studioFailure}
          hasPinta={Boolean(pintaDrawings)}
          zappyThinking={zappyThinking}
          onStay={() => setStudio('idle')}
          returnFocusTo={studioButton}
          onClose={() => setBridge(false)}
          onOpen={() => void openStudio()}
        />
      ) : null}
      <FxNameDialog
        open={naming}
        initial={doc.title || 'Minha ideia'}
        onClose={() => setNaming(false)}
        onSave={(title) => {
          onChange({ ...doc, title })
          setNaming(false)
        }}
      />
      {versions ? (
        <VersionsDialog
          open={history}
          versions={versions}
          disabled={locked || balloon !== null}
          onClose={() => setHistory(false)}
          onRestore={(restored) => {
            onChange(restored)
            setHistory(false)
            setSelected(null)
          }}
        />
      ) : null}

      {sheetSlot && sheet ? (
        <>
          <ChooseSheet
            open={sheet.kind === 'choose'}
            slot={sheetSlot}
            zappy={zappyTalk}
            listen={listen}
            hasPinta={Boolean(pintaDrawings)}
            returnFocusTo={opener}
            onClose={() => setSheet(null)}
            onActions={() => setSheet({ kind: 'actions', slot: sheetSlot.id })}
            onDraw={() => setSheet({ kind: 'draw', slot: sheetSlot.id })}
            onFigures={() => setSheet({ kind: 'figures', slot: sheetSlot.id, source: 'prontas' })}
            onPinta={() => setSheet({ kind: 'figures', slot: sheetSlot.id, source: 'pinta' })}
          />
          <FiguresSheet
            open={sheet.kind === 'figures'}
            slot={sheetSlot}
            source={sheet.kind === 'figures' ? sheet.source : 'prontas'}
            drawings={sheetSlot.kind === 'step' ? undefined : pintaDrawings}
            listen={listen}
            zappy={zappyThinking}
            returnFocusTo={opener}
            onSource={(source) => setSheet({ kind: 'figures', slot: sheetSlot.id, source })}
            onBack={() => setSheet({ kind: 'choose', slot: sheetSlot.id })}
            onClose={() => setSheet(null)}
            onFigure={(figure) => put(sheetSlot.id, { figure })}
            onPinta={async (id) => {
              if (!pintaDrawings) return
              const slot = sheetSlot.id
              const image = await pintaDrawings.image(
                id,
                new AbortController().signal,
                slot === 'quem' ? 'character' : 'scene',
              )
              // Depois da espera, o quadro de agora (uma gravação pode ter chegado).
              putLatest.current(slot, { image, source: id })
            }}
          />
          <ActionsSheet
            open={sheet.kind === 'actions'}
            slot={sheetSlot}
            who={who}
            listen={listen}
            returnFocusTo={opener}
            onBack={() => setSheet({ kind: 'choose', slot: sheetSlot.id })}
            onClose={() => setSheet(null)}
            onAction={(action) => put(sheetSlot.id, { action })}
          />
          <DrawSheet
            open={sheet.kind === 'draw'}
            slot={sheetSlot}
            zappy={zappyTalk}
            listen={listen}
            initial={view.items[sheetSlot.id]?.strokes ?? null}
            returnFocusTo={opener}
            onClose={() => setSheet(null)}
            onDone={(strokes) => put(sheetSlot.id, { strokes })}
          />
        </>
      ) : null}
    </div>
  )
}

/** As três dicas do passo vazio (pular, ficar feliz, ganhar estrela). */
const STEP_HINTS = ['pular', 'feliz', 'estrela'] as const

function FaiscaSlot({
  slot,
  item,
  who,
  locked,
  next,
  selected,
  editing,
  adapter,
  listen,
  listenBoard,
  onAdd,
  onSelect,
  onSwap,
  onTell,
  onErase,
  onPolish,
  onCaption,
  onCancelCaption,
}: {
  slot: FaiscaSlotInfo
  item: FaiscaItem | null
  who: FaiscaItem | null
  locked: boolean
  next: boolean
  selected: boolean
  editing: boolean
  adapter: PensaHostAdapter
  listen: Listen
  listenBoard?: FaiscaBoardListen | undefined
  onAdd(from: HTMLElement): void
  onSelect(): void
  onSwap(from: HTMLElement): void
  onTell(): void
  onErase(): void
  onPolish?: (() => void) | undefined
  onCaption(text: string): void
  onCancelCaption(): void
}) {
  const step = slot.kind === 'step'
  const name = faiscaItemName(item, who)
  const free = faiscaCaptionIsFree(item, who)
  const frame = `pz-fx-slot pz-fx-slot--${step ? 'step' : 'top'}${next ? ' is-next' : ''}${selected ? ' is-selected' : ''}${editing ? ' is-editing' : ''}`

  if (!item) {
    return (
      <section className={frame} aria-label={slot.label}>
        <button
          type="button"
          className="pz-fx-slot__add"
          aria-label={`Pôr algo em ${slot.label}`}
          disabled={locked}
          onClick={(event) => onAdd(event.currentTarget)}
        >
          {step ? (
            <>
              <span className="pz-fx-slot__line">
                <SlotChip slot={slot} size={48} />
                <span className="pz-fx-slot__label">{slot.label}</span>
              </span>
              <span className="pz-fx-slot__hints" aria-hidden="true">
                {STEP_HINTS.map((id) => {
                  const action = faiscaAction(id)
                  return action ? (
                    <span key={id} className="pz-fx-slot__hint">
                      <ActionGlyph action={action} size={26} />
                    </span>
                  ) : null
                })}
              </span>
            </>
          ) : (
            <>
              <SlotChip slot={slot} size={64} />
              <span className="pz-fx-slot__label">{slot.label}</span>
              <span className="pz-fx-slot__ghost" aria-hidden="true">
                <svg width="128" height="128" viewBox="0 0 24 24" aria-hidden="true">
                  {FX_PATHS[slot.id === 'quem' ? 'quem' : 'onde'].map((d) => (
                    <path key={d} d={d} />
                  ))}
                </svg>
              </span>
            </>
          )}
          <span className="pz-fx-plus" aria-hidden="true">
            <FxIcon name="mais" size={40} stroke={3.4} />
          </span>
        </button>
      </section>
    )
  }

  const art = faiscaItemHasArt(item)
  const itemButton = art ? (
    <button
      type="button"
      className="pz-fx-slot__item"
      aria-label={`${slot.label}: ${name}. Toque para mudar.`}
      aria-pressed={selected}
      disabled={locked}
      onClick={onSelect}
    >
      <span className="pz-fx-slot__fig">
        <ItemArt item={item} who={who} />
      </span>
    </button>
  ) : (
    <button
      type="button"
      className="pz-fx-slot__item pz-fx-slot__item--empty"
      aria-label={`Pôr uma figura em ${slot.label}`}
      disabled={locked}
      onClick={(event) => onAdd(event.currentTarget)}
    >
      <span className="pz-fx-plus pz-fx-plus--small" aria-hidden="true">
        <FxIcon name="mais" size={32} stroke={3.4} />
      </span>
    </button>
  )
  const caption = editing ? (
    <CaptionEditor
      step={step}
      initial={item.caption}
      adapter={adapter}
      onDone={onCaption}
      onCancel={onCancelCaption}
    />
  ) : item.caption ? (
    <div className="pz-fx-caption">
      <button
        type="button"
        className="pz-fx-caption__text"
        aria-label={`Mudar o que você contou: ${item.caption}`}
        disabled={locked}
        onClick={onTell}
      >
        {item.caption}
      </button>
      <FxSay size={44}>
        {(free ? listenBoard?.([item.nodeId], [item.caption], 'Ouvir o que você contou') : null) ??
          listen([item.caption], `Ouvir: ${item.caption}`, free)}
      </FxSay>
    </div>
  ) : (
    <button
      type="button"
      className="pz-fx-tell"
      aria-label={`Contar o que acontece em ${slot.label}`}
      disabled={locked}
      onClick={onTell}
    >
      <FxIcon name="microfone" size={step ? 22 : 24} stroke={2.4} />
      Contar
    </button>
  )

  return (
    <section className={frame} aria-label={slot.label}>
      {step ? (
        <div
          className={`pz-fx-slot__body pz-fx-slot__body--step${item.caption ? ' has-caption' : ''}`}
        >
          <span className="pz-fx-slot__line">
            <SlotChip slot={slot} size={38} />
            <span className="pz-fx-slot__label">{slot.label}</span>
          </span>
          {itemButton}
          {caption}
        </div>
      ) : (
        <div className="pz-fx-slot__body">
          <div className="pz-fx-slot__side">
            <span className="pz-fx-slot__line">
              <SlotChip slot={slot} size={44} />
              <span className="pz-fx-slot__label">{slot.label}</span>
            </span>
            {caption}
          </div>
          {itemButton}
        </div>
      )}
      {selected && !locked ? (
        <SlotToolbar
          step={step}
          name={name}
          onSwap={onSwap}
          onTell={onTell}
          onErase={onErase}
          onPolish={onPolish}
        />
      ) : null}
    </section>
  )
}

/** A barra escura do lugar tocado: Trocar, Contar e Apagar (setas andam entre os botões). */
function SlotToolbar({
  step,
  name,
  onSwap,
  onTell,
  onErase,
  onPolish,
}: {
  step: boolean
  name: string
  onSwap(from: HTMLElement): void
  onTell(): void
  onErase(): void
  onPolish?: (() => void) | undefined
}) {
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    const buttons = Array.from(event.currentTarget.querySelectorAll('button'))
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const move = event.key === 'ArrowRight' ? 1 : -1
    buttons[(index + move + buttons.length) % buttons.length]?.focus()
    event.preventDefault()
  }
  return (
    <div
      role="toolbar"
      aria-label={`O que fazer com ${name}`}
      className={`pz-fx-bar${step ? ' pz-fx-bar--step' : ''}${onPolish ? ' pz-fx-bar--with-pinta' : ''}`}
      onKeyDown={onKeyDown}
    >
      <button
        type="button"
        className="pz-fx-bar__btn"
        onClick={(event) => onSwap(event.currentTarget)}
      >
        <FxIcon name="trocar" size={22} stroke={2.4} />
        Trocar
      </button>
      {onPolish ? (
        <button
          type="button"
          className="pz-fx-bar__btn pz-fx-bar__btn--pinta"
          aria-label="Caprichar no Pinta"
          onClick={onPolish}
        >
          <FxIcon name="pincel" size={22} stroke={2.4} />
          Caprichar
        </button>
      ) : null}
      <button type="button" className="pz-fx-bar__btn" onClick={onTell}>
        <FxIcon name="microfone" size={22} stroke={2.4} />
        Contar
      </button>
      <button type="button" className="pz-fx-bar__btn is-danger" onClick={onErase}>
        <FxIcon name="apagar" size={22} stroke={2.4} />
        Apagar
      </button>
    </div>
  )
}

/** O balão aberto dentro do lugar: o texto, o "Falar" do host e o "Pronto". Esc desiste. */
function CaptionEditor({
  step,
  initial,
  adapter,
  onDone,
  onCancel,
}: {
  step: boolean
  initial: string
  adapter: PensaHostAdapter
  onDone(text: string): void
  onCancel(): void
}) {
  const [text, setText] = useState(initial)
  const [listening, setListening] = useState(false)
  const id = useId()
  const area = useRef<HTMLTextAreaElement | null>(null)
  useEffect(() => {
    area.current?.focus()
  }, [])
  const voice = adapter.renderVoiceInput?.({
    value: text,
    onChange: setText,
    onBusyChange: setListening,
    disabled: false,
    textareaId: id,
  })
  return (
    <div className="pz-fx-editor">
      <label htmlFor={id} className="pz-sr-only">
        O que você contou
      </label>
      <textarea
        ref={area}
        id={id}
        className="pz-fx-editor__field"
        rows={2}
        value={text}
        maxLength={FAISCA_CAPTION_MAX}
        placeholder={step ? 'Fale ou peça a um adulto' : 'Fale ou peça a um adulto para escrever'}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            onCancel()
          }
        }}
      />
      <div className="pz-fx-editor__actions">
        {voice ? (
          <span className={`pz-fx-mic${listening ? ' is-listening' : ''}`}>{voice}</span>
        ) : null}
        <button
          type="button"
          className="pz-fx-editor__done"
          disabled={listening}
          onClick={() => onDone(text)}
        >
          <FxIcon name="certo" size={22} stroke={3} />
          Pronto
        </button>
      </div>
    </div>
  )
}

/** "Versões guardadas", para um adulto: voltar a uma versão grava uma versão nova. */
function VersionsDialog({
  open,
  versions,
  disabled,
  onClose,
  onRestore,
}: {
  open: boolean
  versions: {
    list(): Promise<readonly FaiscaVersion[]>
    read(revision: number): Promise<PensaBoardDocument>
  }
  disabled: boolean
  onClose(): void
  onRestore(doc: PensaBoardDocument): void
}) {
  const titleId = useId()
  const [list, setList] = useState<readonly FaiscaVersion[] | 'loading' | 'failed'>('loading')
  const [busy, setBusy] = useState<number | null>(null)
  const [failed, setFailed] = useState(false)
  // A lista é lida ao abrir; o objeto de quem chama pode mudar a cada desenho da tela.
  const source = useRef(versions)
  source.current = versions
  useEffect(() => {
    if (!open) return
    let alive = true
    setList('loading')
    setFailed(false)
    source.current.list().then(
      (items) => {
        if (alive) setList(items)
      },
      () => {
        if (alive) setList('failed')
      },
    )
    return () => {
      alive = false
    }
  }, [open])
  async function restore(revision: number) {
    setBusy(revision)
    setFailed(false)
    try {
      onRestore(await source.current.read(revision))
    } catch {
      setFailed(true)
    } finally {
      setBusy(null)
    }
  }
  return (
    <FxDialog open={open} labelledBy={titleId} onClose={onClose} width="small">
      <div className="pz-fx-dialog__head">
        <h2 id={titleId} className="pz-fx-dialog__title pz-fx-dialog__title--34">
          Versões guardadas
        </h2>
        <FxClose onClick={onClose} />
      </div>
      <p className="pz-fx-versions__note">
        As últimas 20 gravações ficam aqui. Voltar a uma delas guarda uma versão nova.
      </p>
      {list === 'loading' ? (
        <p role="status">Abrindo as versões…</p>
      ) : list === 'failed' ? (
        <p className="pz-fx-alert" role="alert">
          As versões não abriram agora.
        </p>
      ) : list.length === 0 ? (
        <p>Ainda não há versões guardadas.</p>
      ) : (
        <ul className="pz-fx-versions">
          {list.map((version) => (
            <li key={version.revision} className="pz-fx-versions__row">
              <span>
                <strong>{`Versão ${version.revision}`}</strong>
                {` · ${new Date(version.updatedAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}`}
              </span>
              <button
                type="button"
                className="pz-fx-btn pz-fx-btn--white"
                disabled={disabled || busy !== null}
                onClick={() => void restore(version.revision)}
              >
                Voltar a esta versão
              </button>
            </li>
          ))}
        </ul>
      )}
      {failed ? (
        <p className="pz-fx-alert" role="alert">
          Esta versão não abriu agora.
        </p>
      ) : null}
    </FxDialog>
  )
}
