/**
 * A festa do "Pronto!" (16/12/2026): a criação grande, o Zappy com a frase da festa e o Ouvir,
 * "Continuar" (volta à mesa) e "Minhas criações" (volta à galeria; a criação já foi guardada).
 */
import { type JSX, useEffect, useRef } from 'react'
import { FAISCA_SCENE_COPY } from '../../../../core/faiscaSceneCopy'
import type { MoldaPlatformListen } from '../../../appContext'
import { FaiscaIcon } from './FaiscaIcons'
import { FaiscaZappy } from './FaiscaZappy'

const copy = FAISCA_SCENE_COPY

export function FaiscaFesta({
  picture,
  submitted,
  listen,
  onContinue,
  onGallery,
  galleryLabel,
}: {
  /** A foto da criação (data URL) ou `null` quando o palco não pôde fotografar. */
  picture: string | null
  submitted: boolean
  listen?: MoldaPlatformListen
  onContinue(): void
  onGallery?: () => void
  /** O nome da galeria no botão (a Faísca diz "Meus modelos"); sem ele, o de sempre. */
  galleryLabel?: string
}): JSX.Element {
  const keep = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    keep.current?.focus()
  }, [])
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.party.title}
      className="mld-fx-festa"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          onContinue()
        }
      }}
    >
      <div className="mld-fx-festa__card">
        <div className="mld-fx-festa__picture">
          {picture ? (
            <img src={picture} alt={copy.party.picture} />
          ) : (
            <span role="img" aria-label={copy.party.picture} className="mld-fx-festa__model">
              <FaiscaIcon.model />
            </span>
          )}
        </div>
        <FaiscaZappy
          text={submitted ? copy.say.submitted : copy.say.party}
          listen={listen}
          className="mld-fx-zappy mld-fx-zappy--festa"
        />
        <div className="mld-fx-festa__actions">
          <button ref={keep} type="button" className="mld-fx-festa__keep" onClick={onContinue}>
            {copy.party.keep}
          </button>
          {onGallery ? (
            <button type="button" className="mld-fx-done" onClick={onGallery}>
              <FaiscaIcon.star />
              {galleryLabel ?? copy.party.gallery}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
