import {
  type JSX,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { cn } from '#ui'
import { onActorPictureReady } from '../../blockly/fields/actorPictures'
import { speak, speechAvailable } from '../../core/deviceSpeech'
import { javaScriptProject } from '../../core/editableProject'
import type { ProjectAsset } from '../../core/projectAssets'
import { useProjectStore } from '../../state/projectStore'
import { useUIStore, useUIStoreApi } from '../../state/uiStore'
import { useStudioConfig } from '../../studio/config'
import { useStudioMoldaLibrary } from '../../studio/molda-library'
import { useStudioExecution } from '../../studio/observation'
import { useStudioPintaLibrary } from '../../studio/pinta-library'
import { cenaActorUsage, cenaStageOf } from './arrumacao'
import { CENA_READY_ART, cenaReadyArt, cenaReadyArtOfKind, svgDataUrl } from './art'
import { cenaAssetPicture, isCenaPlatformName, isCenaSceneAsset } from './assetPicture'
import type { CenaTrazerFiltro } from './CenaTrazer'
import { isCenaName } from './catalog'
import { CENA_MAX_CAST, cenaLayers } from './stage'

// A gaveta do Pinta e do Molda (Faísca e Explorador) só baixa quando a criança a abre.
const CenaTrazer = lazy(() => import('./CenaTrazer').then((m) => ({ default: m.CenaTrazer })))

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
  return { value, label: value, src: asset ? cenaAssetPicture(asset) : '' }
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
      .filter(
        (asset) => asset.kind === 'image' && !isCenaSceneAsset(asset) && isCenaName(asset.name),
      )
      .map((asset) => ({ value: asset.name, label: asset.name, src: cenaAssetPicture(asset) })),
    ...(table
      ? assets
          .filter((asset) => asset.kind === 'model3d' && isCenaName(asset.name))
          .map((asset) => ({ value: asset.name, label: asset.name, src: cenaAssetPicture(asset) }))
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
      .filter((asset) => isCenaSceneAsset(asset) && isCenaName(asset.name))
      .map((asset) => ({ value: asset.name, label: asset.name, src: asset.dataUrl })),
  ]
}

/**
 * Diz o texto. Sem `who`, a fala é toda do código e vai à voz do Zappy (quando o host a liga);
 * com `who`, só se o nome for da plataforma: o nome de um desenho do projeto foi a criança que
 * escreveu e fica na voz do aparelho, com a frase inteira.
 */
const say = (text: string, who?: string) => {
  if (speechAvailable()) speak(text, { fixa: who === undefined || isCenaPlatformName(who) })
}

const cap = (text: string) => text.charAt(0).toLocaleUpperCase('pt-BR') + text.slice(1)

function programs(count: number): string {
  return count === 1 ? '1 programa' : `${count} programas`
}

// Só a bandeja rola. scrollIntoView também deslocaria a página da aula.
function mostrarNaBandeja(el: HTMLElement | null) {
  const panel = el?.closest<HTMLElement>('.sz-cena-arrumacao-slot')
  if (!panel || !el) return
  const area = panel.getBoundingClientRect()
  const box = el.getBoundingClientRect()
  if (box.top < area.top || box.height > area.height) panel.scrollTop += box.top - area.top
  else if (box.bottom > area.bottom) panel.scrollTop += box.bottom - area.bottom
}

export function CenaArrumacao(): JSX.Element | null {
  const project = useProjectStore((s) => javaScriptProject(s.project))
  const ui = useUIStoreApi()
  const config = useStudioConfig()
  const execution = useStudioExecution()
  // A miniatura de uma peça do Molda fica pronta depois (desenhada pelo three.js): redesenha.
  const [, setThumbTick] = useState(0)
  useEffect(() => onActorPictureReady(() => setThumbTick((tick) => tick + 1)), [])
  const card = useRef<HTMLDivElement>(null)
  const reveal = config.faisca || config.explorador ? mostrarNaBandeja : undefined
  const [trayOpen, setTrayOpen] = useState(false)
  // O + dos Cenários com algum cenário tirado (17/12/2026): a bandeja dos tirados e o trazer.
  const [sceneTrayOpen, setSceneTrayOpen] = useState(false)
  const [sceneSelected, setSceneSelected] = useState(false)
  const [asking, setAsking] = useState<string | null>(null)
  // O + dos Cenários: os cenários de antes de abrir o Pinta. O que aparecer de novo vira o cenário
  // do começo; fechar a janela sem trazer nada desiste (`opened`: a janela já abriu uma vez).
  const [waitingScene, setWaitingScene] = useState<{
    projectId: string
    before: readonly string[]
    opened: boolean
  } | null>(null)
  const showAssets = useUIStore((s) => s.showAssets)
  const words = !config.faisca
  const pinta = useStudioPintaLibrary()
  const molda = useStudioMoldaLibrary()
  // A gaveta (16/12/2026): Faísca e Explorador com a galeria do host. As outras faixas, e o host
  // sem a galeria, seguem pela janela dos materiais.
  const [gaveta, setGaveta] = useState<CenaTrazerFiltro | null>(null)
  const [palcoHost, setPalcoHost] = useState<Element | null>(null)
  const ancorar = useCallback(
    (el: HTMLElement | null) => setPalcoHost(el?.closest('.sz-pro-stage') ?? null),
    [],
  )
  const fecharGaveta = useCallback(() => setGaveta(null), [])
  const projectId = project?.id ?? null
  const blocksState = project?.blocksState
  const assets = project?.assets ?? []
  const stage = useMemo(() => cenaStageOf(blocksState), [blocksState])
  const chosen = stage?.escolhido ?? stage?.casas[0]?.quem
  const usage = useMemo(
    () => (chosen ? cenaActorUsage(blocksState, chosen) : null),
    [blocksState, chosen],
  )
  const sceneValues = sceneFigures(assets)
    .map((figure) => figure.value)
    .join('\n')
  useEffect(() => {
    if (!waitingScene) return
    if (waitingScene.projectId !== projectId) {
      setWaitingScene(null)
      return
    }
    const fresh = sceneValues.split('\n').find((value) => !waitingScene.before.includes(value))
    if (fresh) {
      setWaitingScene(null)
      say(fresh, fresh)
      const request = { acao: 'inicio', cena: fresh }
      ui.setState((state) => ({
        cenaStageRequests: [...state.cenaStageRequests, { projectId, request }],
      }))
    } else if (showAssets && !waitingScene.opened)
      setWaitingScene({ ...waitingScene, opened: true })
    else if (!showAssets && waitingScene.opened) setWaitingScene(null)
  }, [waitingScene, projectId, sceneValues, showAssets, ui])
  // O cartão pode mudar de altura ao trocar de camada ou trazer um cenário.
  const layers = stage && chosen && !sceneSelected ? cenaLayers(stage, chosen) : []
  const onTop = layers.at(-1)?.quem === chosen
  useLayoutEffect(() => {
    if (
      layers.length > 1 ||
      (sceneSelected && card.current?.dataset.szCenaEscolhido === stage?.inicio)
    ) {
      reveal?.(card.current)
    }
  }, [layers.length, sceneSelected, stage?.inicio, reveal])
  if (!projectId || !stage) return null
  const readOnly = execution.editingAccess === 'observer'
  const table = stage.palco === '3d'
  const cast = stage.casas.map((member) => figureOf(member.quem, assets))
  const offstage = candidates(assets, table).filter(
    (figure) => !stage.casas.some((member) => member.quem === figure.value),
  )
  const full = stage.casas.length >= CENA_MAX_CAST
  const jeito = config.faisca ? 'faisca' : config.explorador ? 'explorador' : null
  const comGaveta = jeito !== null && (table ? molda !== null : pinta !== null)
  // Os cenários tirados da fileira (17/12/2026) saem dela e voltam pela bandeja do +.
  const fora = stage.fora ?? []
  const scenes = sceneFigures(assets)
  const visibleScenes = scenes.filter((figure) => !fora.includes(figure.value))
  const hiddenScenes = scenes.filter((figure) => fora.includes(figure.value))

  // A escolha do cenário muda só o cartão. Os blocos continuam no personagem.
  const scene =
    jeito && sceneSelected && !table
      ? visibleScenes.find((figure) => figure.value === stage.inicio)
      : null
  const chosenFigure = scene ?? (chosen ? figureOf(chosen, assets) : null)
  const canRemove = !readOnly && (!scene || visibleScenes.length > 1)

  const pushStage = (request: unknown) =>
    ui.setState((state) => ({
      cenaStageRequests: [...state.cenaStageRequests, { projectId, request }],
    }))
  const pushArrumacao = (request: unknown) =>
    ui.setState((state) => ({ cenaArrumacao: [...state.cenaArrumacao, { projectId, request }] }))

  const choose = (figure: Figure) => {
    reveal?.(card.current)
    setSceneSelected(false)
    say(figure.label, figure.value)
    setAsking(null)
    if (!readOnly && figure.value !== chosen) pushStage({ acao: 'escolhido', quem: figure.value })
  }
  const place = (figure: Figure) => {
    setSceneSelected(false)
    say(`${figure.label} entrou na cena`, figure.value)
    setTrayOpen(false)
    setAsking(null)
    pushArrumacao({ acao: 'colocar', quem: figure.value })
  }
  const remove = (figure: Figure) => {
    setAsking(null)
    say(`${figure.label} saiu da cena. Para voltar, toque em Desfazer.`, figure.value)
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
      figure.value,
    )
  }
  const bringArt = () => {
    setTrayOpen(false)
    if (comGaveta) {
      setGaveta('personagens')
      return
    }
    ui.setState(
      table
        ? { showAssets: true, assetsTab: 'models3d', libraryImportPending: 'molda' }
        : { showAssets: true, assetsTab: 'images', libraryImportPending: 'pinta' },
    )
  }
  /** Tira o cenário da fileira; o do começo passa ao primeiro que sobrou. Nunca o último. */
  const removeScene = (figure: Figure) => {
    setSceneSelected(false)
    const next = visibleScenes.find((other) => other.value !== figure.value)
    if (readOnly || !next) return
    say(`${figure.label} saiu dos cenários. Para voltar, toque em Desfazer.`, figure.value)
    pushArrumacao({
      acao: 'tirarCenario',
      cena: figure.value,
      ...(figure.value === stage.inicio ? { inicio: next.value } : {}),
    })
  }
  const restoreScene = (figure: Figure) => {
    setSceneSelected(true)
    setSceneTrayOpen(false)
    say(figure.label, figure.value)
    pushArrumacao({ acao: 'porCenario', cena: figure.value })
  }
  const bringScene = () => {
    setSceneTrayOpen(false)
    if (comGaveta) {
      setGaveta('cenarios')
      return
    }
    say('Qual cenário?')
    setWaitingScene({ projectId, before: sceneValues.split('\n'), opened: false })
    ui.setState({ showAssets: true, assetsTab: 'images', libraryImportPending: 'pinta-cenario' })
  }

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
                onClick={() => {
                  say(trayOpen ? 'Fechar' : 'Quem vai entrar?')
                  setSceneTrayOpen(false)
                  setTrayOpen((open) => !open)
                }}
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
                    pressed={figure.value === stage.inicio}
                    words={words}
                    wide
                    disabled={readOnly}
                    onPress={() => {
                      reveal?.(card.current)
                      setSceneSelected(true)
                      setAsking(null)
                      say(figure.label, figure.value)
                      if (figure.value !== stage.inicio)
                        pushStage({ acao: 'inicio', cena: figure.value })
                    }}
                  />
                  {!jeito &&
                  !readOnly &&
                  figure.value === stage.inicio &&
                  visibleScenes.length > 1 ? (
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
                  onClick={() => {
                    if (hiddenScenes.length === 0) {
                      bringScene()
                      return
                    }
                    say(sceneTrayOpen ? 'Fechar' : 'Qual cenário?')
                    setTrayOpen(false)
                    setSceneTrayOpen((open) => !open)
                  }}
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
              {!readOnly && layers.length > 1 ? (
                <button
                  type="button"
                  className="sz-cena-btn sz-cena-btn--camada"
                  aria-label={
                    onTop
                      ? `Pôr ${chosenFigure.label} atrás`
                      : `Pôr ${chosenFigure.label} na frente`
                  }
                  onClick={() => {
                    pushArrumacao({
                      acao: 'camada',
                      quem: chosenFigure.value,
                      destino: onTop ? 'tras' : 'frente',
                    })
                    say(
                      `${chosenFigure.label} ${onTop ? 'foi para trás' : 'veio para a frente'}`,
                      chosenFigure.value,
                    )
                  }}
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
      {gaveta && jeito && comGaveta && !readOnly ? (
        <Suspense fallback={null}>
          <CenaTrazer
            jeito={jeito}
            palco={table ? '3d' : '2d'}
            inicial={gaveta}
            elenco={stage.casas.map((member) => member.quem)}
            inicio={stage.inicio}
            cheia={full}
            host={palcoHost}
            onPlace={(quem) => {
              setSceneSelected(false)
              pushArrumacao({ acao: 'colocar', quem })
            }}
            onScene={(cena) => {
              setSceneSelected(true)
              setAsking(null)
              pushStage({ acao: 'inicio', cena })
            }}
            onClose={fecharGaveta}
          />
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
