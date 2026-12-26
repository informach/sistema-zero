import { useCallback, useEffect, useMemo, useState } from 'react'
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
import { isCenaName } from './catalog'
import { CENA_MAX_CAST, cenaLayers } from './stage'
import type { CenaTrazerFiltro, CenaTrazerProps } from './useTrazer'

/**
 * O que a arrumação do palco faz, sem o desenho: `CenaArrumacao.tsx` desenha a da Faísca e das
 * faixas sem jeito, e `ArrumacaoExplorador.tsx` a do Explorador, com as peças do design system.
 *
 * Lê o palco do estado salvo dos blocos (`cenaStageOf`) e só ESCREVE por filas que o editor de
 * blocos consome: `cenaStageRequests` (o escolhido e o cenário do começo, os mesmos pedidos do
 * palco) e `cenaArrumacao` (pôr e tirar, só daqui). Assim o Desfazer, o autosave e a Ponte seguem
 * o caminho de sempre, e o player e o site exportado não têm botões de arrumar.
 */

export interface Figure {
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
export function cenariosDoProjeto(assets: readonly ProjectAsset[]): Figure[] {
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
export const say = (text: string, who?: string) => {
  if (speechAvailable()) speak(text, { fixa: who === undefined || isCenaPlatformName(who) })
}

export const cap = (text: string) => text.charAt(0).toLocaleUpperCase('pt-BR') + text.slice(1)

/** O nome do desenho do jeito da criança: o hífen do nome guardado vira espaço. */
export const nomeFalado = (nome: string) => nome.replace(/-+/g, ' ').trim()

export function programs(count: number): string {
  return count === 1 ? '1 programa' : `${count} programas`
}

// Só a bandeja rola. scrollIntoView também deslocaria a página da aula.
export function mostrarNaBandeja(el: HTMLElement | null) {
  const panel = el?.closest<HTMLElement>('.sz-cena-arrumacao-slot')
  if (!panel || !el) return
  const area = panel.getBoundingClientRect()
  const box = el.getBoundingClientRect()
  if (box.top < area.top || box.height > area.height) panel.scrollTop += box.top - area.top
  else if (box.bottom > area.bottom) panel.scrollTop += box.bottom - area.bottom
}

/** `aoEscolher`: quem desenha o cartão do escolhido fora da vista leva a rolagem até ele. */
export function useArrumacao(aoEscolher?: () => void) {
  const project = useProjectStore((s) => javaScriptProject(s.project))
  const ui = useUIStoreApi()
  const config = useStudioConfig()
  const execution = useStudioExecution()
  // A miniatura de uma peça do Molda fica pronta depois (desenhada pelo three.js): redesenha.
  const [, setThumbTick] = useState(0)
  useEffect(() => onActorPictureReady(() => setThumbTick((tick) => tick + 1)), [])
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
  const sceneValues = cenariosDoProjeto(assets)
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
  const layers = stage && chosen && !sceneSelected ? cenaLayers(stage, chosen) : []
  const onTop = layers.at(-1)?.quem === chosen
  if (!projectId || !stage) return null
  const readOnly = execution.editingAccess === 'observer'
  const table = stage.palco === '3d'
  const cast = stage.casas.map((member) => figureOf(member.quem, assets))
  const offstage = candidates(assets, table).filter(
    (figure) => !stage.casas.some((member) => member.quem === figure.value),
  )
  const full = stage.casas.length >= CENA_MAX_CAST
  const jeito: CenaTrazerProps['jeito'] | null = config.faisca
    ? 'faisca'
    : config.explorador
      ? 'explorador'
      : null
  const comGaveta = jeito !== null && (table ? molda !== null : pinta !== null)
  // Os cenários tirados da fileira (17/12/2026) saem dela e voltam pela bandeja do +.
  const fora = stage.fora ?? []
  const scenes = cenariosDoProjeto(assets)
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
    aoEscolher?.()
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
  /** Abre e fecha a bandeja de quem pode entrar. */
  const toggleTray = () => {
    say(trayOpen ? 'Fechar' : 'Quem vai entrar?')
    setSceneTrayOpen(false)
    setTrayOpen((open) => !open)
  }
  /** O + dos cenários: a bandeja dos tirados, se houver; senão, direto ao Pinta. */
  const toggleSceneTray = () => {
    if (hiddenScenes.length === 0) {
      bringScene()
      return
    }
    say(sceneTrayOpen ? 'Fechar' : 'Qual cenário?')
    setTrayOpen(false)
    setSceneTrayOpen((open) => !open)
  }
  const chooseScene = (figure: Figure) => {
    aoEscolher?.()
    setSceneSelected(true)
    setAsking(null)
    say(figure.label, figure.value)
    if (figure.value !== stage.inicio) pushStage({ acao: 'inicio', cena: figure.value })
  }
  /** Troca o escolhido de camada: quem está por cima vai para trás, e o contrário. */
  const changeLayer = (figure: Figure) => {
    pushArrumacao({ acao: 'camada', quem: figure.value, destino: onTop ? 'tras' : 'frente' })
    say(`${figure.label} ${onTop ? 'foi para trás' : 'veio para a frente'}`, figure.value)
  }
  const showBlocks = (figure: Figure) => {
    setAsking(null)
    say('Estes são os blocos')
    ui.setState({ cenaVerBlocos: { projectId, quem: figure.value, at: Date.now() } })
  }
  return {
    jeito,
    readOnly,
    /** O palco é a mesa 3D: os desenhos vêm do Molda, e não há cenário nem camada. */
    table,
    inicio: stage.inicio,
    cast,
    chosen,
    chosenFigure,
    offstage,
    full,
    visibleScenes,
    hiddenScenes,
    scene,
    sceneSelected,
    canRemove,
    canLayer: !readOnly && layers.length > 1,
    layerCount: layers.length,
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
    /** As propriedades da gaveta do Pinta ou do Molda, quando ela está aberta. */
    gaveta:
      gaveta && jeito && comGaveta && !readOnly
        ? {
            jeito,
            palco: table ? ('3d' as const) : ('2d' as const),
            inicial: gaveta,
            elenco: stage.casas.map((member) => member.quem),
            inicio: stage.inicio,
            cheia: full,
            host: palcoHost,
            onPlace: (quem: string) => {
              setSceneSelected(false)
              pushArrumacao({ acao: 'colocar', quem })
            },
            onScene: (cena: string) => {
              setSceneSelected(true)
              setAsking(null)
              pushStage({ acao: 'inicio', cena })
            },
            onClose: fecharGaveta,
          }
        : null,
  }
}

export type Arrumacao = NonNullable<ReturnType<typeof useArrumacao>>
