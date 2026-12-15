import { type JSX, useMemo, useState } from 'react'
import { cn } from '#ui'
import { speak, speechAvailable } from '../../core/deviceSpeech'
import { javaScriptProject } from '../../core/editableProject'
import type { ProjectAsset } from '../../core/projectAssets'
import { useProjectStore } from '../../state/projectStore'
import { useUIStoreApi } from '../../state/uiStore'
import { useStudioConfig } from '../../studio/config'
import { useStudioExecution } from '../../studio/observation'
import { cenaActorUsage, cenaStageOf } from './arrumacao'
import { CENA_READY_ART, cenaReadyArt, cenaReadyArtOfKind, svgDataUrl } from './art'
import { isCenaName } from './catalog'
import { MOLDA_PIECE_ICON } from './icons'
import { CENA_MAX_CAST } from './stage'

/**
 * A arrumação do palco da Cena Viva no ESTÚDIO (L2 da proposta do canvas da Faísca, 15/12/2026),
 * embaixo da prévia: era a fileira de dentro do jogo. Duas fileiras com ícone e voz (A4):
 * Personagens (quem está em cena, o escolhido marcado, e o + que abre a bandeja dos prontos antes
 * do Pinta ou do Molda, F4) e Cenários (só no palco 2D); ao lado, o cartão do escolhido (F3) com o
 * nome, "Ouvir" e "Tirar da cena".
 *
 * Lê o palco do estado salvo dos blocos (`cenaStageOf`) e só ESCREVE por filas que o editor de
 * blocos consome: `cenaStageRequests` (o escolhido e o cenário do começo, os mesmos pedidos do
 * palco) e `cenaArrumacao` (pôr e tirar, só daqui). Assim o Desfazer, o autosave e a Ponte seguem
 * o caminho de sempre, e o player e o site exportado não têm botões de arrumar.
 *
 * Faísca: figura e voz, sem texto para ler (o nome no cartão é para o adulto). Explorador: a
 * palavra ao lado da figura.
 */

interface Figure {
  value: string
  label: string
  src: string
}

function figureOf(value: string, assets: readonly ProjectAsset[]): Figure {
  const ready = cenaReadyArt(value)
  if (ready) return { value, label: ready.label, src: svgDataUrl(ready.svg) }
  const asset = assets.find((item) => item.name === value)
  if (asset?.kind === 'model3d') return { value, label: value, src: MOLDA_PIECE_ICON }
  return { value, label: value, src: asset?.dataUrl ?? '' }
}

/** O que pode entrar em cena pelo +: os prontos, os desenhos do projeto e (na mesa) as peças. */
function candidates(assets: readonly ProjectAsset[], table: boolean): Figure[] {
  return [
    ...cenaReadyArtOfKind('character').map((art) => ({
      value: art.value,
      label: art.label,
      src: svgDataUrl(art.svg),
    })),
    ...assets
      .filter((asset) => asset.kind === 'image' && !asset.scene && isCenaName(asset.name))
      .map((asset) => ({ value: asset.name, label: asset.name, src: asset.dataUrl })),
    ...(table
      ? assets
          .filter((asset) => asset.kind === 'model3d' && isCenaName(asset.name))
          .map((asset) => ({ value: asset.name, label: asset.name, src: MOLDA_PIECE_ICON }))
      : []),
  ]
}

/** Os cenários da fileira: os prontos e os desenhos de cenário do projeto. */
function sceneFigures(assets: readonly ProjectAsset[]): Figure[] {
  return [
    ...CENA_READY_ART.filter((art) => art.kind === 'scene').map((art) => ({
      value: art.value,
      label: art.label,
      src: svgDataUrl(art.svg),
    })),
    ...assets
      .filter((asset) => asset.kind === 'image' && asset.scene && isCenaName(asset.name))
      .map((asset) => ({ value: asset.name, label: asset.name, src: asset.dataUrl })),
  ]
}

const say = (text: string) => {
  if (speechAvailable()) speak(text)
}

const cap = (text: string) => text.charAt(0).toLocaleUpperCase('pt-BR') + text.slice(1)

function programs(count: number): string {
  return count === 1 ? '1 programa' : `${count} programas`
}

export function CenaArrumacao(): JSX.Element | null {
  const project = useProjectStore((s) => javaScriptProject(s.project))
  const ui = useUIStoreApi()
  const config = useStudioConfig()
  const execution = useStudioExecution()
  const [trayOpen, setTrayOpen] = useState(false)
  const [asking, setAsking] = useState<string | null>(null)
  const words = !config.faisca
  const projectId = project?.id ?? null
  const blocksState = project?.blocksState
  const assets = project?.assets ?? []
  const stage = useMemo(() => cenaStageOf(blocksState), [blocksState])
  const chosen = stage?.escolhido ?? stage?.casas[0]?.quem
  const usage = useMemo(
    () => (chosen ? cenaActorUsage(blocksState, chosen) : null),
    [blocksState, chosen],
  )
  if (!projectId || !stage) return null
  const readOnly = execution.editingAccess === 'observer'
  const table = stage.palco === '3d'
  const cast = stage.casas.map((member) => figureOf(member.quem, assets))
  const offstage = candidates(assets, table).filter(
    (figure) => !stage.casas.some((member) => member.quem === figure.value),
  )
  const full = stage.casas.length >= CENA_MAX_CAST
  const chosenFigure = chosen ? figureOf(chosen, assets) : null

  const pushStage = (request: unknown) =>
    ui.setState((state) => ({
      cenaStageRequests: [...state.cenaStageRequests, { projectId, request }],
    }))
  const pushArrumacao = (request: unknown) =>
    ui.setState((state) => ({ cenaArrumacao: [...state.cenaArrumacao, { projectId, request }] }))

  const choose = (figure: Figure) => {
    say(figure.label)
    setAsking(null)
    if (!readOnly && figure.value !== chosen) pushStage({ acao: 'escolhido', quem: figure.value })
  }
  const place = (figure: Figure) => {
    say(`${figure.label} entrou na cena`)
    setTrayOpen(false)
    setAsking(null)
    pushArrumacao({ acao: 'colocar', quem: figure.value })
  }
  const remove = (figure: Figure) => {
    setAsking(null)
    say(`${figure.label} saiu da cena. Para voltar, toque em Desfazer.`)
    pushArrumacao({ acao: 'tirar', quem: figure.value })
  }
  const askRemove = (figure: Figure) => {
    if (!usage || readOnly) return
    if (!usage.citado && usage.programas === 0) {
      remove(figure)
      return
    }
    setAsking(figure.value)
    say(
      usage.citado
        ? `${figure.label} aparece em outro programa. Veja os blocos antes de tirar.`
        : `${figure.label} tem ${programs(usage.programas)}. Tirar tudo?`,
    )
  }
  const bringArt = () => {
    setTrayOpen(false)
    ui.setState(
      table
        ? { showAssets: true, assetsTab: 'models3d', libraryImportPending: 'molda' }
        : { showAssets: true, assetsTab: 'images', libraryImportPending: 'pinta' },
    )
  }

  return (
    <section className="sz-cena-arrumacao" aria-label="Arrumar o palco" data-sz-cena-arrumacao="">
      <div className="sz-cena-arrumacao__rows">
        <div className="sz-cena-row">
          <RowHead label="Personagens" icon={PEOPLE_ICON} words={words} />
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
                onClick={() => {
                  say(trayOpen ? 'Fechar' : 'Quem vai entrar?')
                  setTrayOpen((open) => !open)
                }}
              >
                <svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true">
                  <path
                    d="M12 5v14M5 12h14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            ) : null}
          </div>
        </div>
        {trayOpen && !readOnly ? (
          <fieldset className="sz-cena-tray" aria-label="Quem vai entrar">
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
              aria-label={table ? 'Trazer do Molda' : 'Desenhar no Pinta'}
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
          <div className="sz-cena-row">
            <RowHead label="Cenários" icon={SCENE_ICON} words={words} />
            <div className="sz-cena-row__items">
              {sceneFigures(assets).map((figure) => (
                <Thumb
                  key={figure.value}
                  figure={figure}
                  pressed={figure.value === stage.inicio}
                  words={words}
                  wide
                  disabled={readOnly}
                  onPress={() => {
                    say(figure.label)
                    if (figure.value !== stage.inicio)
                      pushStage({ acao: 'inicio', cena: figure.value })
                  }}
                />
              ))}
            </div>
          </div>
        ) : null}
      </div>
      {chosenFigure ? (
        <div className="sz-cena-card" data-sz-cena-escolhido={chosenFigure.value}>
          <div className="sz-cena-card__figure">
            {chosenFigure.src ? <img src={chosenFigure.src} alt="" /> : null}
          </div>
          <div className="sz-cena-card__body">
            <p className="sz-cena-card__name">{chosenFigure.label}</p>
            <div className="sz-cena-card__actions">
              {speechAvailable() ? (
                <button
                  type="button"
                  className="sz-cena-btn"
                  aria-label={`Ouvir: ${chosenFigure.label}`}
                  onClick={() => speak(chosenFigure.label)}
                >
                  <span aria-hidden="true">🔊</span>
                  {words ? <span>Ouvir</span> : null}
                </button>
              ) : null}
              {!readOnly && asking !== chosenFigure.value ? (
                <button
                  type="button"
                  className="sz-cena-btn sz-cena-btn--out"
                  aria-label={`Tirar ${chosenFigure.label} da cena`}
                  onClick={() => askRemove(chosenFigure)}
                >
                  <OutIcon />
                  <span>Tirar da cena</span>
                </button>
              ) : null}
            </div>
            {!readOnly && asking === chosenFigure.value && usage ? (
              <fieldset className="sz-cena-card__ask" aria-label="Tirar da cena">
                <p>
                  {usage.citado
                    ? `${cap(chosenFigure.label)} aparece em outro programa.`
                    : `${cap(chosenFigure.label)} tem ${programs(usage.programas)}.`}
                </p>
                <div className="sz-cena-card__actions">
                  <button
                    type="button"
                    className="sz-cena-btn"
                    onClick={() => {
                      setAsking(null)
                      say('Estes são os blocos')
                      ui.setState({
                        cenaVerBlocos: { projectId, quem: chosenFigure.value, at: Date.now() },
                      })
                    }}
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
                      <OutIcon />
                      <span>Tirar tudo</span>
                    </button>
                  ) : null}
                </div>
              </fieldset>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  )
}

function RowHead({
  label,
  icon,
  words,
}: {
  label: string
  icon: JSX.Element
  words: boolean
}): JSX.Element {
  return (
    <button
      type="button"
      className="sz-cena-row__head"
      aria-label={`Ouvir: ${label}`}
      onClick={() => say(label)}
    >
      {icon}
      {words ? <span>{label}</span> : null}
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

function OutIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        d="M9 5H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3M15 8l4 4-4 4M19 12H9"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

const PEOPLE_ICON = (
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
    <circle cx="9" cy="8" r="3.2" fill="currentColor" />
    <circle cx="17" cy="9" r="2.6" fill="currentColor" opacity="0.7" />
    <path d="M3 20c0-3.6 2.7-6 6-6s6 2.4 6 6z" fill="currentColor" />
    <path
      d="M15 20c0-2.4-.7-4.1-1.8-5.2 3.3-.6 6.8 1.4 6.8 5.2z"
      fill="currentColor"
      opacity="0.7"
    />
  </svg>
)

const SCENE_ICON = (
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
    <rect
      x="3"
      y="4"
      width="18"
      height="16"
      rx="3"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    />
    <circle cx="16" cy="9" r="2" fill="currentColor" />
    <path
      d="M3 17l5-5 4 4 3-3 6 5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  </svg>
)
