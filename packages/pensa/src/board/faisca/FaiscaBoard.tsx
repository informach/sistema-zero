/**
 * O quadro da Faísca (canvas "Pensa Faísca", 15/12/2026): os cinco lugares fixos, uma coisa em
 * cada um. A criança põe uma figura pronta, uma ação (no Primeiro, Depois e No final) ou um
 * desenho, conta no balão e apaga com Desfazer. Tudo grava pelo `onChange` do quadro de sempre
 * (`usePensaBoard`: desfazer, versões, autosave e CAS).
 *
 * Vozes: o que a plataforma escreve (pergunta, nome, frase da ação) sai na voz do Zappy pelo
 * `adapter.renderPlatformListen`; o balão escrito pela criança vai com `textoLivre` (a voz do
 * aparelho, nunca um serviço de voz).
 */
import type { PensaBoardDocument } from '@sistemazero/core/pensa'
import { Fragment, type ReactNode, useEffect, useId, useRef, useState } from 'react'
import {
  ArrowLeftIcon,
  ChatIcon,
  PencilIcon,
  PlayIcon,
  PlusIcon,
  SparkleIcon,
  TrashIcon,
} from '../../components/icons'
import type { PensaHostAdapter } from '../../core/types'
import { ItemArt } from './FaiscaArt'
import { AddSheet, DrawSheet } from './FaiscaSheets'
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
  faiscaActionCaption,
  faiscaCaptionIsFree,
  faiscaItemName,
  faiscaNextSlot,
  setFaiscaCaption,
  setFaiscaItem,
} from './model'
import { StoryView } from './StoryView'

type Sheet = { kind: 'add' | 'draw'; slot: FaiscaSlotId } | null

export function FaiscaBoard({
  doc,
  view,
  onChange,
  blocked,
  readOnly,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  adapter,
  onDraftChange,
  onOpenFree,
  onOpenStudio,
}: {
  doc: PensaBoardDocument
  view: FaiscaBoardView
  onChange(doc: PensaBoardDocument): void
  blocked: boolean
  readOnly: boolean
  canUndo: boolean
  canRedo: boolean
  onUndo(): void
  onRedo(): void
  adapter: PensaHostAdapter
  onDraftChange(editing: boolean): void
  /** "Mais coisas, para um adulto": o quadro livre de sempre. */
  onOpenFree(): void
  /** "Fazer no Estúdio": guarda o quadro e abre a ideia no Estúdio (só com o host que sabe). */
  onOpenStudio?: () => Promise<void>
}) {
  const [selected, setSelected] = useState<FaiscaSlotId | null>(null)
  const [sheet, setSheet] = useState<Sheet>(null)
  const [balloon, setBalloon] = useState<FaiscaSlotId | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [story, setStory] = useState(false)
  const [studio, setStudio] = useState<'idle' | 'opening' | 'failed'>('idle')
  const storyButton = useRef<HTMLButtonElement | null>(null)
  const opener = useRef<HTMLElement | null>(null)
  const locked = blocked || readOnly || studio === 'opening'
  const who = view.items.quem
  const next = faiscaNextSlot(view)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 6000)
    return () => clearTimeout(timer)
  }, [toast])
  useEffect(() => {
    onDraftChange(balloon !== null)
  }, [balloon, onDraftChange])
  useEffect(() => () => onDraftChange(false), [onDraftChange])

  const listen = (textos: string[], rotulo: string, textoLivre = false) =>
    adapter.renderPlatformListen?.({ textos, rotulo, textoLivre }) ?? null

  function openSheet(kind: 'add' | 'draw', slot: FaiscaSlotId, from?: HTMLElement | null) {
    if (from) opener.current = from
    setSheet({ kind, slot })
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
  function erase(slot: FaiscaSlotId) {
    const name = faiscaItemName(view.items[slot], who) || 'o balão'
    onChange(clearFaiscaSlot(doc, view, slot))
    setSelected(null)
    setToast(`Apagou ${name}`)
  }

  async function openStudio() {
    if (!onOpenStudio || studio === 'opening') return
    setSelected(null)
    setStudio('opening')
    try {
      await onOpenStudio()
      setStudio('idle')
    } catch {
      setStudio('failed')
    }
  }

  const sheetSlot = sheet ? FAISCA_SLOT[sheet.slot] : null
  const filled = FAISCA_SLOTS.some((slot) => view.items[slot.id])
  const steps = FAISCA_SLOTS.filter((slot) => slot.kind === 'step')
  const slotProps = (slot: FaiscaSlotInfo) => ({
    slot,
    item: view.items[slot.id],
    who,
    locked,
    current: next?.id === slot.id,
    selected: selected === slot.id,
    editing: balloon === slot.id,
    adapter,
    listen,
    onAdd: (from: HTMLElement) => openSheet('add', slot.id, from),
    onSelect: () => setSelected(selected === slot.id ? null : slot.id),
    onSwap: (from: HTMLElement) => openSheet('add', slot.id, from),
    onTell: () => {
      setSelected(null)
      setBalloon(slot.id)
    },
    onErase: () => erase(slot.id),
    onCaption: (text: string) => {
      onChange(setFaiscaCaption(doc, view, slot.id, text))
      setBalloon(null)
    },
    onCancelCaption: () => setBalloon(null),
  })

  return (
    <div className="pz-fx">
      <div className="pz-fx__top">
        <label className="pz-fx__name">
          <span>Nome da ideia</span>
          <input
            className="pz-input"
            value={doc.title}
            maxLength={120}
            disabled={locked}
            onChange={(event) => onChange({ ...doc, title: event.target.value || 'Minha ideia' })}
          />
        </label>
        <div className="pz-fx__tools">
          <button
            type="button"
            className="pz-btn pz-btn--card"
            disabled={locked || balloon !== null || !canUndo}
            onClick={onUndo}
          >
            <ArrowLeftIcon />
            Desfazer
          </button>
          <button
            type="button"
            className="pz-btn pz-btn--card"
            disabled={locked || balloon !== null || !canRedo}
            onClick={onRedo}
          >
            <span className="pz-fx-flip">
              <ArrowLeftIcon />
            </span>
            Refazer
          </button>
          <button
            ref={storyButton}
            type="button"
            className="pz-btn pz-btn--action"
            disabled={balloon !== null || !filled}
            onClick={() => {
              setSelected(null)
              setStory(true)
            }}
          >
            <PlayIcon />
            Ver minha história
          </button>
          {onOpenStudio && !readOnly ? (
            <button
              type="button"
              className="pz-btn pz-btn--action"
              disabled={blocked || balloon !== null || !filled || studio === 'opening'}
              onClick={() => void openStudio()}
            >
              <SparkleIcon />
              {studio === 'opening' ? 'Abrindo o Estúdio…' : 'Fazer no Estúdio'}
            </button>
          ) : null}
        </div>
      </div>
      {studio === 'failed' ? (
        <p className="pz-note" role="alert">
          Não consegui abrir o Estúdio agora. Confira se a ideia foi guardada e tente de novo.
        </p>
      ) : null}

      <div className="pz-fx__zappy" role="status">
        {adapter.mascotImages?.happy ? (
          <img src={adapter.mascotImages.happy} alt="" width={64} height={64} />
        ) : null}
        <p className="pz-fx__bubble">
          {next ? next.ask : 'Sua ideia está completa. Que história legal!'}
        </p>
        {next ? listen([next.ask], 'Ouvir') : null}
      </div>

      <div className="pz-fx__grid">
        <div className="pz-fx__row pz-fx__row--who">
          <FaiscaSlot {...slotProps(FAISCA_SLOT.quem)} />
          <FaiscaSlot {...slotProps(FAISCA_SLOT.onde)} />
        </div>
        <ol className="pz-fx__row pz-fx__row--steps">
          {steps.map((slot, index) => (
            <Fragment key={slot.id}>
              {index ? (
                <li className="pz-fx__arrow" aria-hidden="true">
                  →
                </li>
              ) : null}
              <li className="pz-fx__step">
                <FaiscaSlot {...slotProps(slot)} />
              </li>
            </Fragment>
          ))}
        </ol>
      </div>

      <button type="button" className="pz-btn pz-btn--card pz-fx__adult" onClick={onOpenFree}>
        Mais coisas, para um adulto
      </button>

      {toast ? (
        <div className="pz-fx-toast" role="status">
          <span>{toast}</span>
          <button
            type="button"
            className="pz-btn pz-btn--card"
            disabled={locked || !canUndo}
            onClick={() => {
              onUndo()
              setToast(null)
            }}
          >
            Desfazer
          </button>
        </div>
      ) : null}

      <StoryView
        open={story}
        title={doc.title || 'Minha ideia'}
        view={view}
        returnFocusTo={storyButton}
        listen={listen}
        onClose={() => setStory(false)}
      />

      {sheetSlot ? (
        <>
          <AddSheet
            open={sheet?.kind === 'add'}
            slot={sheetSlot}
            who={who}
            returnFocusTo={opener}
            renderListen={(textos) => listen(textos, 'Ouvir')}
            onClose={() => setSheet(null)}
            onFigure={(figure) => put(sheetSlot.id, { figure })}
            onAction={(action) => put(sheetSlot.id, { action })}
            onDraw={() => setSheet({ kind: 'draw', slot: sheetSlot.id })}
          />
          <DrawSheet
            open={sheet?.kind === 'draw'}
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

function FaiscaSlot({
  slot,
  item,
  who,
  locked,
  current,
  selected,
  editing,
  adapter,
  listen,
  onAdd,
  onSelect,
  onSwap,
  onTell,
  onErase,
  onCaption,
  onCancelCaption,
}: {
  slot: FaiscaSlotInfo
  item: FaiscaItem | null
  who: FaiscaItem | null
  locked: boolean
  current: boolean
  selected: boolean
  editing: boolean
  adapter: PensaHostAdapter
  listen(textos: string[], rotulo: string, textoLivre?: boolean): ReactNode
  onAdd(from: HTMLElement): void
  onSelect(): void
  onSwap(from: HTMLElement): void
  onTell(): void
  onErase(): void
  onCaption(text: string): void
  onCancelCaption(): void
}) {
  const titleId = useId()
  const name = faiscaItemName(item, who)
  const hasArt = Boolean(item && (item.figure || item.action || item.strokes))
  const free = faiscaCaptionIsFree(item, who)
  return (
    <section
      className={`pz-fx-slot pz-fx-slot--${slot.kind}${current ? ' is-current' : ''}${item ? ' is-filled' : ''}`}
      aria-labelledby={titleId}
    >
      <header className="pz-fx-slot__head">
        {slot.num ? (
          <span className="pz-fx-slot__num" aria-hidden="true">
            {slot.num}
          </span>
        ) : null}
        <h3 id={titleId} className="pz-fx-slot__title">
          {slot.label}
        </h3>
        {listen([slot.ask], `Ouvir: ${slot.ask}`)}
      </header>

      {hasArt && item ? (
        <button
          type="button"
          className="pz-fx-slot__item"
          aria-pressed={selected}
          aria-label={`O que fazer com ${name}`}
          disabled={locked}
          onClick={onSelect}
        >
          <ItemArt item={item} who={who} />
        </button>
      ) : !item ? (
        <button
          type="button"
          className="pz-fx-slot__add"
          aria-label={`Pôr algo em ${slot.label}`}
          disabled={locked}
          onClick={(event) => onAdd(event.currentTarget)}
        >
          <PlusIcon size={40} strokeWidth={3} />
        </button>
      ) : null}

      {selected && item && !locked ? (
        <fieldset className="pz-fx-bar">
          <legend className="pz-sr-only">{`O que fazer com ${name}`}</legend>
          <button
            type="button"
            className="pz-btn pz-btn--card"
            onClick={(event) => onSwap(event.currentTarget)}
          >
            <PlusIcon />
            Trocar
          </button>
          <button type="button" className="pz-btn pz-btn--card" onClick={onTell}>
            <ChatIcon />
            Contar
          </button>
          <button type="button" className="pz-btn pz-btn--danger" onClick={onErase}>
            <TrashIcon />
            Apagar
          </button>
        </fieldset>
      ) : null}

      {editing ? (
        <Balloon
          slot={slot}
          initial={item?.caption ?? ''}
          adapter={adapter}
          onDone={onCaption}
          onCancel={onCancelCaption}
        />
      ) : item?.caption ? (
        <div className={`pz-fx-balloon${free ? ' is-free' : ''}`}>
          <p>{item.caption}</p>
          {listen([item.caption], `Ouvir: ${item.caption}`, free)}
          <button
            type="button"
            className="pz-btn pz-btn--card pz-fx-icon-btn"
            aria-label={`Mudar o que você contou: ${slot.label}`}
            disabled={locked}
            onClick={onTell}
          >
            <PencilIcon />
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="pz-fx-balloon pz-fx-balloon--empty"
          aria-label={`Contar o que acontece em ${slot.label}`}
          disabled={locked}
          onClick={onTell}
        >
          <ChatIcon />
          <span>{item ? 'O que acontece?' : slot.ask}</span>
        </button>
      )}
    </section>
  )
}

function Balloon({
  slot,
  initial,
  adapter,
  onDone,
  onCancel,
}: {
  slot: FaiscaSlotInfo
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
  return (
    <div className="pz-fx-balloon pz-fx-balloon--edit">
      <label htmlFor={id} className="pz-sr-only">
        {slot.ask}
      </label>
      <textarea
        ref={area}
        id={id}
        className="pz-input"
        rows={3}
        value={text}
        maxLength={FAISCA_CAPTION_MAX}
        placeholder="Fale ou peça a um adulto para escrever"
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            onCancel()
          }
        }}
      />
      <p className="pz-fx-balloon__sample">Exemplo: “{slot.sample}”</p>
      {listening ? (
        <p role="status" className="pz-muted">
          Ouvindo…
        </p>
      ) : null}
      <div className="pz-fx-balloon__actions">
        {adapter.renderVoiceInput?.({
          value: text,
          onChange: setText,
          onBusyChange: setListening,
          disabled: false,
          textareaId: id,
        })}
        <button type="button" className="pz-btn pz-btn--card" onClick={onCancel}>
          Voltar
        </button>
        <button
          type="button"
          className="pz-btn pz-btn--action"
          disabled={listening}
          onClick={() => onDone(text)}
        >
          Pronto
        </button>
      </div>
    </div>
  )
}
