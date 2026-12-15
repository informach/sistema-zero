/**
 * "Ver minha história" (canvas "Pensa Faísca", quadro Contar): as páginas da ideia em ordem, uma
 * por vez, com a figura, a ação e a frase. A frase é texto da plataforma (voz do Zappy pelo
 * `renderPlatformListen`); o que a criança escreveu aparece à parte e vai com `textoLivre` (a voz
 * do aparelho).
 */
import { type ReactNode, type RefObject, useState } from 'react'
import { ArrowLeftIcon } from '../../components/icons'
import { ItemArt } from './FaiscaArt'
import { Sheet } from './FaiscaSheets'
import { type FaiscaBoardView, faiscaStory } from './model'

export function StoryView({
  open,
  title,
  view,
  returnFocusTo,
  listen,
  onClose,
}: {
  open: boolean
  title: string
  view: FaiscaBoardView
  returnFocusTo?: RefObject<HTMLElement | null>
  listen(textos: string[], rotulo: string, textoLivre?: boolean): ReactNode
  onClose(): void
}) {
  const pages = faiscaStory(view)
  const [index, setIndex] = useState(0)
  const at = Math.min(index, pages.length - 1)
  const page = pages[at]
  if (!page) return null
  const last = at === pages.length - 1
  const who = view.items.quem
  const arts = page.slots
    .map((slot) => ({ slot, item: view.items[slot] }))
    .filter((entry) => entry.item && (entry.item.figure || entry.item.action || entry.item.strokes))
  return (
    <Sheet
      open={open}
      title={title}
      wide
      returnFocusTo={returnFocusTo}
      onClose={() => {
        setIndex(0)
        onClose()
      }}
    >
      <div className="pz-fx-story">
        <p className="pz-fx-story__count">{`Página ${at + 1} de ${pages.length}`}</p>
        <section className="pz-fx-story__page" aria-live="polite" aria-label={page.label}>
          <h3 className="pz-fx-story__label">{page.label}</h3>
          {arts.length ? (
            <div className="pz-fx-story__art">
              {arts.map(({ slot, item }) =>
                item ? (
                  <span key={slot} className="pz-fx-story__figure">
                    <ItemArt item={item} who={who} />
                  </span>
                ) : null,
              )}
            </div>
          ) : null}
          <div className="pz-fx-story__line">
            <p>{page.text}</p>
            {listen([page.text], 'Ouvir esta página')}
          </div>
          {page.freeText ? (
            <div className="pz-fx-balloon is-free pz-fx-story__free">
              <p>{page.freeText}</p>
              {listen([page.freeText], 'Ouvir o que você contou', true)}
            </div>
          ) : null}
        </section>
        <div className="pz-fx-story__nav">
          <button
            type="button"
            className="pz-btn pz-btn--card"
            disabled={at === 0}
            onClick={() => setIndex(at - 1)}
          >
            <ArrowLeftIcon />
            Página anterior
          </button>
          {last ? (
            <button type="button" className="pz-btn pz-btn--action" onClick={() => setIndex(0)}>
              Começar de novo
            </button>
          ) : (
            <button
              type="button"
              className="pz-btn pz-btn--action"
              onClick={() => setIndex(at + 1)}
            >
              Próxima página
              <span className="pz-fx-flip">
                <ArrowLeftIcon />
              </span>
            </button>
          )}
        </div>
      </div>
    </Sheet>
  )
}
