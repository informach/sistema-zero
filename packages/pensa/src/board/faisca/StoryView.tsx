/**
 * "Ver minha história" (canvas "Pensa Faísca", 15/12/2026): as páginas da ideia em ordem, uma por
 * vez (Começo, Primeiro, Depois e No final), com a figura grande e a frase. A frase é texto da
 * plataforma. O que a criança escreveu aparece à parte e o host pode narrar o quadro salvo.
 */
import { type ReactNode, type RefObject, useId, useState } from 'react'
import { ItemArt } from './FaiscaArt'
import { FxClose, FxDialog, FxIcon, FxSay } from './FaiscaUi'
import { type FaiscaBoardView, faiscaItemHasArt, faiscaItemName, faiscaStory } from './model'

export type FaiscaBoardListen = (nodeIds: string[], textos: string[], rotulo: string) => ReactNode

export function StoryView({
  open,
  view,
  zappy,
  returnFocusTo,
  listen,
  listenBoard,
  onClose,
}: {
  open: boolean
  view: FaiscaBoardView
  /** O Zappy feliz e o Zappy festejando (na última página). */
  zappy?: { happy?: string | undefined; party?: string | undefined }
  returnFocusTo?: RefObject<HTMLElement | null>
  listen(textos: string[], rotulo: string, textoLivre?: boolean): ReactNode
  listenBoard?: FaiscaBoardListen | undefined
  onClose(): void
}) {
  const titleId = useId()
  const pages = faiscaStory(view)
  const [index, setIndex] = useState(0)
  const at = Math.min(index, pages.length - 1)
  const page = pages[at]
  if (!page) return null
  const last = at === pages.length - 1
  const who = view.items.quem
  const title = who ? `A história d${faiscaItemName(who, null)}` : 'A minha história'
  const arts = page.slots.flatMap((slot) => {
    const item = view.items[slot]
    return item && faiscaItemHasArt(item) ? [{ slot, item }] : []
  })
  const captions = page.slots.flatMap((slot) => {
    const item = view.items[slot]
    return item?.caption.trim() ? [item] : []
  })
  const zappySrc = last ? (zappy?.party ?? zappy?.happy) : zappy?.happy
  function close() {
    setIndex(0)
    onClose()
  }
  return (
    <FxDialog
      open={open}
      labelledBy={titleId}
      onClose={close}
      returnFocusTo={returnFocusTo}
      width="story"
      tone="dark"
    >
      <div className="pz-fx-dialog__head">
        {zappySrc ? (
          <img className="pz-fx-zappy-img" src={zappySrc} alt="" width={72} height={72} />
        ) : null}
        <h2 id={titleId} className="pz-fx-dialog__title pz-fx-dialog__title--34">
          {title}
        </h2>
        <FxClose label="Voltar ao quadro" onClick={close} />
      </div>
      <ol className="pz-fx-dots" aria-label={`Página ${at + 1} de ${pages.length}`}>
        {pages.map((each, i) => (
          <li
            key={each.label}
            className={`pz-fx-dot${i === at ? ' is-now' : i < at ? ' is-past' : ''}`}
            aria-current={i === at ? 'step' : undefined}
          >
            <span className="pz-fx-dot__mark" aria-hidden="true">
              {i === 0 ? <FxIcon name="livro" size={20} stroke={2.4} /> : i}
            </span>
            {each.label}
          </li>
        ))}
      </ol>
      <section className="pz-fx-story" aria-live="polite" aria-label={page.label}>
        <div className="pz-fx-story__figs">
          {arts.map(({ slot, item }) => (
            <span key={slot} className="pz-fx-story__fig">
              <ItemArt item={item} who={who} big />
            </span>
          ))}
        </div>
        <p className="pz-fx-story__text">{page.text}</p>
        {page.freeText ? (
          <div className="pz-fx-story__free">
            <p>{page.freeText}</p>
            <FxSay size={44}>
              {listenBoard?.(
                captions.map((item) => item.nodeId),
                captions.map((item) => item.caption),
                'Ouvir o que você contou',
              ) ?? listen([page.freeText], 'Ouvir o que você contou', true)}
            </FxSay>
          </div>
        ) : null}
      </section>
      <div className="pz-fx-story__nav">
        <button
          type="button"
          className="pz-fx-btn pz-fx-btn--white pz-fx-btn--64"
          disabled={at === 0}
          onClick={() => setIndex(at - 1)}
        >
          <FxIcon name="chevron" size={26} stroke={2.6} />
          Voltar
        </button>
        <FxSay size={72}>{listen([page.text], 'Ouvir esta página')}</FxSay>
        {last ? (
          <button
            type="button"
            className="pz-fx-btn pz-fx-btn--blue pz-fx-btn--64"
            onClick={() => setIndex(0)}
          >
            Contar de novo
            <FxIcon name="denovo" size={26} stroke={2.6} />
          </button>
        ) : (
          <button
            type="button"
            className="pz-fx-btn pz-fx-btn--blue pz-fx-btn--64"
            onClick={() => setIndex(at + 1)}
          >
            Próximo
            <FxIcon name="seguir" size={26} stroke={2.6} />
          </button>
        )}
      </div>
    </FxDialog>
  )
}
