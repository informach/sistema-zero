import { type JSX, lazy, Suspense, useLayoutEffect, useRef } from 'react'
import { cn } from '#ui'
import { speechAvailable } from '../../core/deviceSpeech'
import { useStudioConfig } from '../../studio/config'
import { ArrumacaoExplorador } from './ArrumacaoExplorador'
import { cap, type Figure, mostrarNaBandeja, programs, say, useArrumacao } from './useArrumacao'

// A gaveta do Pinta e do Molda só baixa quando a criança a abre.
const CenaTrazer = lazy(() => import('./CenaTrazer').then((m) => ({ default: m.CenaTrazer })))

/**
 * A arrumação do palco da Cena Viva no ESTÚDIO (L2 da proposta do canvas da Faísca, 15/12/2026),
 * embaixo da prévia: era a fileira de dentro do jogo. No Explorador, `ArrumacaoExplorador`.
 */
export function CenaArrumacao(): JSX.Element | null {
  return useStudioConfig().explorador ? <ArrumacaoExplorador /> : <ArrumacaoDeSempre />
}

/**
 * A da Faísca e das faixas sem jeito. Duas fileiras com ícone e voz (A4): Personagens (quem está em
 * cena, o escolhido marcado, e o + que abre a bandeja dos prontos antes do Pinta ou do Molda, F4) e
 * Cenários (só no palco 2D); ao lado, o cartão do escolhido (F3) com o nome, "Ouvir" e "Tirar da
 * cena". Na Faísca, figura e voz, sem texto para ler (o nome no cartão é para o adulto).
 */
function ArrumacaoDeSempre(): JSX.Element | null {
  const { faisca } = useStudioConfig()
  const card = useRef<HTMLDivElement>(null)
  const reveal = faisca ? mostrarNaBandeja : undefined
  const words = !faisca
  const arrumacao = useArrumacao(() => reveal?.(card.current))
  // O cartão pode mudar de altura ao trocar de camada ou trazer um cenário.
  const layerCount = arrumacao?.layerCount ?? 0
  const sceneSelected = arrumacao?.sceneSelected ?? false
  const inicio = arrumacao?.inicio
  useLayoutEffect(() => {
    if (layerCount > 1 || (sceneSelected && card.current?.dataset.szCenaEscolhido === inicio)) {
      reveal?.(card.current)
    }
  }, [layerCount, sceneSelected, inicio, reveal])
  if (!arrumacao) return null
  const {
    jeito,
    readOnly,
    table,
    cast,
    chosen,
    chosenFigure,
    offstage,
    full,
    visibleScenes,
    hiddenScenes,
    scene,
    canRemove,
    canLayer,
    onTop,
    usage,
    asking,
    trayOpen,
    sceneTrayOpen,
    comGaveta,
    choose,
    chooseScene,
    place,
    remove,
    askRemove,
    removeScene,
    restoreScene,
    toggleTray,
    toggleSceneTray,
    bringArt,
    bringScene,
    changeLayer,
    showBlocks,
    ancorar,
    gaveta,
  } = arrumacao

  return (
    <section
      className={cn(
        'sz-cena-arrumacao',
        jeito && `sz-cena-arrumacao--faixa sz-cena-arrumacao--${jeito}`,
        cast.length >= 4 && 'sz-cena-arrumacao--cheio',
        cast.length >= 9 && 'sz-cena-arrumacao--lotado',
      )}
      aria-label="Arrumar o palco"
      data-sz-cena-arrumacao=""
      ref={ancorar}
    >
      <div className="sz-cena-arrumacao__rows">
        <div className="sz-cena-row">
          <RowHead label="Personagens" />
          <div className="sz-cena-row__items">
            {cast.map((figure) => (
              <Thumb
                key={figure.value}
                figure={figure}
                pressed={figure.value === chosen}
                disabled={readOnly}
                words={words}
                onPress={() => choose(figure)}
              />
            ))}
            {!readOnly ? (
              <button
                type="button"
                className={cn('sz-cena-thumb sz-cena-thumb--add', trayOpen && 'is-open')}
                aria-label="Pôr um personagem"
                aria-expanded={trayOpen}
                disabled={full}
                onClick={toggleTray}
              >
                <PlusIcon />
              </button>
            ) : null}
          </div>
        </div>
        {trayOpen && !readOnly ? (
          <fieldset ref={reveal} className="sz-cena-tray" aria-label="Quem vai entrar">
            {offstage.map((figure) => (
              <Thumb
                key={figure.value}
                figure={figure}
                words={words}
                onPress={() => place(figure)}
              />
            ))}
            <button
              type="button"
              className="sz-cena-thumb sz-cena-thumb--bring"
              aria-label={
                table ? 'Trazer do Molda' : comGaveta ? 'Trazer do Pinta' : 'Desenhar no Pinta'
              }
              onClick={bringArt}
            >
              <span aria-hidden="true" className="text-3xl">
                {table ? '🧊' : '🎨'}
              </span>
              {words ? (
                <span className="sz-cena-thumb__word">{table ? 'Molda' : 'Pinta'}</span>
              ) : null}
            </button>
          </fieldset>
        ) : null}
        {!table ? (
          <div className="sz-cena-row sz-cena-row--cenas">
            <RowHead label="Cenários" />
            <div className="sz-cena-row__items">
              {visibleScenes.map((figure) => (
                <span key={figure.value} className="sz-cena-scene">
                  <Thumb
                    figure={figure}
                    pressed={figure.value === inicio}
                    words={words}
                    wide
                    disabled={readOnly}
                    onPress={() => chooseScene(figure)}
                  />
                  {!jeito && !readOnly && figure.value === inicio && visibleScenes.length > 1 ? (
                    <button
                      type="button"
                      className="sz-cena-scene__out"
                      aria-label={`Tirar o cenário ${figure.label}`}
                      data-sz-cena-tirar-cenario={figure.value}
                      onClick={() => removeScene(figure)}
                    >
                      <TrashIcon />
                    </button>
                  ) : null}
                </span>
              ))}
              {!readOnly ? (
                <button
                  type="button"
                  className={cn(
                    'sz-cena-thumb sz-cena-thumb--add sz-cena-thumb--wide',
                    sceneTrayOpen && 'is-open',
                  )}
                  aria-label="Trazer um cenário"
                  {...(hiddenScenes.length > 0 ? { 'aria-expanded': sceneTrayOpen } : {})}
                  data-sz-cena-trazer-cenario=""
                  onClick={toggleSceneTray}
                >
                  <PlusIcon />
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
        {!table && sceneTrayOpen && !readOnly && hiddenScenes.length > 0 ? (
          <fieldset ref={reveal} className="sz-cena-tray" aria-label="Qual cenário">
            {hiddenScenes.map((figure) => (
              <Thumb
                key={figure.value}
                figure={figure}
                words={words}
                wide
                onPress={() => restoreScene(figure)}
              />
            ))}
            <button
              type="button"
              className="sz-cena-thumb sz-cena-thumb--bring sz-cena-thumb--wide"
              aria-label={comGaveta ? 'Trazer do Pinta' : 'Trazer um cenário do Pinta'}
              onClick={bringScene}
            >
              <span aria-hidden="true" className="text-3xl">
                🎨
              </span>
              {words ? <span className="sz-cena-thumb__word">Pinta</span> : null}
            </button>
          </fieldset>
        ) : null}
      </div>
      {chosenFigure ? (
        <div ref={card} className="sz-cena-card" data-sz-cena-escolhido={chosenFigure.value}>
          <div className="sz-cena-card__figure">
            {chosenFigure.src ? <img src={chosenFigure.src} alt="" /> : null}
          </div>
          <div className="sz-cena-card__body">
            <p className="sz-cena-card__name">{chosenFigure.label}</p>
            <div className="sz-cena-card__actions">
              {speechAvailable() ? (
                <button
                  type="button"
                  className={cn('sz-cena-btn sz-cena-btn--ouvir', !words && 'sz-cena-btn--redondo')}
                  aria-label={`Ouvir: ${chosenFigure.label}`}
                  onClick={() => say(chosenFigure.label, chosenFigure.value)}
                >
                  <SpeakerIcon />
                  {words ? <span>Ouvir</span> : null}
                </button>
              ) : null}
              {canLayer ? (
                <button
                  type="button"
                  className="sz-cena-btn sz-cena-btn--camada"
                  aria-label={
                    onTop
                      ? `Pôr ${chosenFigure.label} atrás`
                      : `Pôr ${chosenFigure.label} na frente`
                  }
                  onClick={() => changeLayer(chosenFigure)}
                >
                  <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
                    <rect
                      x="2"
                      y="2"
                      width="14"
                      height="14"
                      rx="3"
                      fill={onTop ? '#ffc533' : '#61759b'}
                      stroke="white"
                      strokeWidth="2"
                    />
                    <rect
                      x="8"
                      y="8"
                      width="14"
                      height="14"
                      rx="3"
                      fill={onTop ? '#61759b' : '#ffc533'}
                      stroke="white"
                      strokeWidth="2"
                    />
                  </svg>
                  <span>{onTop ? 'Pôr atrás' : 'Pôr na frente'}</span>
                </button>
              ) : null}
              {canRemove && (scene || asking !== chosenFigure.value) ? (
                <button
                  type="button"
                  className="sz-cena-btn sz-cena-btn--out"
                  aria-label={
                    scene ? `Tirar o cenário ${scene.label}` : `Tirar ${chosenFigure.label} da cena`
                  }
                  onClick={() => (scene ? removeScene(scene) : askRemove(chosenFigure))}
                >
                  <TrashIcon />
                  <span>Tirar da cena</span>
                </button>
              ) : null}
            </div>
            {!scene && !readOnly && asking === chosenFigure.value && usage ? (
              <fieldset ref={reveal} className="sz-cena-card__ask" aria-label="Tirar da cena">
                <p>
                  {usage.citado
                    ? `${cap(chosenFigure.label)} aparece em outro programa.`
                    : `${cap(chosenFigure.label)} tem ${programs(usage.programas)}.`}
                </p>
                <div className="sz-cena-card__actions">
                  <button
                    type="button"
                    className="sz-cena-btn"
                    onClick={() => showBlocks(chosenFigure)}
                  >
                    <span aria-hidden="true">👀</span>
                    <span>Ver os blocos</span>
                  </button>
                  {!usage.citado ? (
                    <button
                      type="button"
                      className="sz-cena-btn sz-cena-btn--out"
                      onClick={() => remove(chosenFigure)}
                    >
                      <TrashIcon />
                      <span>Tirar tudo</span>
                    </button>
                  ) : null}
                </div>
              </fieldset>
            ) : null}
          </div>
        </div>
      ) : null}
      {gaveta ? (
        <Suspense fallback={null}>
          <CenaTrazer {...gaveta} />
        </Suspense>
      ) : null}
    </section>
  )
}

/** O título da fileira (canvas de 15/12/2026: "Personagens" e "Cenários" escritos, em branco); o
 * toque diz o nome. */
function RowHead({ label }: { label: string }): JSX.Element {
  return (
    <button
      type="button"
      className="sz-cena-row__head"
      aria-label={`Ouvir: ${label}`}
      onClick={() => say(label)}
    >
      {label}
    </button>
  )
}

function Thumb({
  figure,
  pressed,
  words,
  wide = false,
  disabled = false,
  onPress,
}: {
  figure: Figure
  pressed?: boolean
  words: boolean
  wide?: boolean
  disabled?: boolean
  onPress: () => void
}): JSX.Element {
  return (
    <button
      type="button"
      className={cn('sz-cena-thumb', wide && 'sz-cena-thumb--wide')}
      aria-label={figure.label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onPress}
    >
      {figure.src ? <img src={figure.src} alt="" draggable={false} /> : null}
      {words ? <span className="sz-cena-thumb__word">{figure.label}</span> : null}
    </button>
  )
}

function PlusIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true">
      <path
        d="M12 5v14M5 12h14"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

function TrashIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path
        d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function SpeakerIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
      <path
        d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  )
}
