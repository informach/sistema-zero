/**
 * ⭐ O Molda da Faísca (16/12/2026, prancha 3 do canvas aprovado): a oficina de 5 e 6 anos.
 * Uma coisa por vez, alvos grandes, nada de câmera livre, eixos, números ou arquivos.
 *
 * - Barra (`BarraDoMolda`): a das quatro ferramentas, com os painéis de cada faixa.
 * - Trilho: cinco peças (Bloco, Bola, Tubo, Cone, Telhado). O toque põe a peça EM CIMA da
 *   escolhida, ou no chão livre (`addScenePrimitiveStacked`), e já a escolhe. Um desfazer.
 * - Palco: a mesa presa em quatro paradas (`setTurntableStop`), a bandeirinha num canto, o Zappy
 *   com o balão e o Ouvir, e embaixo as cartas de girar a mesa e de levar a peça (setas relativas
 *   à vista). Tocar escolhe; arrastar a peça escolhida a leva pela mesa de casa em casa.
 * - Coluna da direita: a peça, tamanho, giro, altura, Copiar, Tirar e as nove cores.
 *
 * Usa o MESMO `useSceneWorkshop` da oficina de sempre (um `run` = um desfazer) e o mesmo palco
 * (`useSceneViewport`); só a casca é outra.
 *
 * ⭐ O Explorador (17/12/2026, prancha 3 do canvas do Explorador) usa ESTA oficina com
 * `band="explorador"`, nunca uma cópia: a régua da faixa dele, sete peças (mais
 * Rampa e Anel), Refazer na barra, o Mexer e Olhar no alto do palco (Mesa, Frente, Lado e Cima;
 * no Olhar as peças ficam paradas), o "Ver de 3 jeitos", as casas da mesa e a coluna com
 * Mover | Tamanho | Girar, Copiar, Tirar e oito cores. Cada ação continua sendo UM desfazer. As
 * outras faixas não passam por aqui.
 *
 * ⭐ O Construtor (17/12/2026, prancha 3 do canvas do Construtor) também usa ESTA oficina, com
 * `band="construtor"`: a casca e o palco são os mesmos; a barra ganha Plano, Versões, Conferir e
 * Apoios, o "Pronto!" guarda e volta para a galeria, e o
 * resto (a coluna com Peça escolhida e Partes, os quatro jeitos, o boneco, o Medir, o Prever) mora
 * no `useConstrutorScene` e no `ConstrutorSceneParts`. Sem Pintar nem Animar.
 *
 * ⭐ O Inventor (17/12/2026, prancha 3 do canvas "Pinta e Molda para o Inventor") também usa ESTA
 * oficina, com `band="inventor"`: a barra com Plano, Versões, Registro, Arquivo e Apoios, as
 * tarefas Montar |
 * Pintar | Animar | Conferir no jogo, as vistas embaixo do palco com as "4 vistas", o rodapé com o
 * Zappy e os atalhos. O resto mora no `useInventorScene` e no `InventorSceneParts`.
 *
 * ⭐ O Arquiteto (17/12/2026, prancha 4 do canvas "Pinta e Molda para o Arquiteto") também usa ESTA
 * oficina, com `band="arquiteto"`: o Inventor por baixo
 * (escolha, vistas, Montar, Pintar, Animar, Conferir, painéis e rodapé) e, por cima, as tarefas
 * Prever e Relações, o referencial com os eixos, o "o que esta vista não mostra", as cores com nome,
 * o ponto de giro e a Guardiã ao lado (`useArquitetoScene` e `ArquitetoSceneParts`).
 *
 * ⭐ O Visionário (18/12/2026, canvas "Pinta e Molda para o Visionário") também usa ESTA oficina, com
 * `band="visionario"`: o Arquiteto por
 * baixo (e o Inventor por baixo dele) e, por cima, as tarefas Montar | Escala | Vistas | Pintar |
 * Animar | Testar, os metros, as cotas, o pivô à vista, a Proposta, a Entrega e os Apoios
 * (`useVisionarioScene` e `VisionarioSceneParts`).
 */

import {
  Ajuste,
  Ajustes,
  CoresDaFerramenta,
  Instrumento,
  Instrumentos,
  LadoDaFerramenta,
} from '@sistemazero/ui/kids'
import { ZappyDaFerramenta } from '@sistemazero/ui/kids/galeria'
import {
  type JSX,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useStore } from 'zustand'
import { COPY } from '../../../../core/copy'
import {
  CONSTRUTOR_SCENE_COPY,
  EXPLORADOR_SCENE_COPY,
  FAISCA_SCENE_COPY,
  type FaiscaPieceId,
  INVENTOR_SCENE_COPY,
} from '../../../../core/faiscaSceneCopy'
import { triggerDownload } from '../../../../export/download'
import {
  type ExportForStudioResult,
  exportLoadedSceneForStudio,
  sameSceneStudioContent,
} from '../../../../export/studioLibrary'
import { deleteSceneNodes, transformSceneNodes } from '../../../../scene/commands'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { sceneToJson } from '../../../../scene/documentJson'
import { type AffineMatrix, identityMatrix } from '../../../../scene/matrix'
import { patchScenePieceAppearance } from '../../../../scene/pieceAppearance'
import {
  addScenePrimitiveStacked,
  duplicateSceneNodesSettled,
  SCENE_STACK_STEP,
  scaleSceneNodesOnBase,
  sceneSettleOffset,
  settleSceneNodes,
  stretchSceneNodes,
} from '../../../../scene/placement'
import type { EditorStore } from '../../../../state/editorStore'
import type { SceneRecoveryController } from '../../../../state/sceneRecoveryController'
import type { SceneStorageObserver } from '../../../../state/sceneStorageObserver'
import type {
  SceneTransformActions,
  SceneViewportFactory,
  SceneViewportPort,
} from '../../../../viewport/sceneViewportTypes'
import { type SceneTurntableStop, turntableDirection } from '../../../../viewport/viewportCamera'
import { type MoldaPlatformListen, useOptionalMoldaApp } from '../../../appContext'
import { Button } from '../../../ui/Button'
import { isMoldaDialogOpen } from '../../../ui/Dialog'
import { isTypingTarget } from '../../../ui/interaction'
import { useCarinhas3D } from '../../model/Carinhas3D'
import { type ResyncToStudio, useStudioResync } from '../../useStudioResync'
import { BarraDoMolda } from '../BarraDoMolda'
import { FestaDoModelo, ModeloNoJogo } from '../FestaDoModelo'
import { PecaEscolhida } from '../PecaDoModelo'
import { type SceneExitMode, useSceneExit } from '../SceneExitControl'
import type { RestoreSceneProject } from '../SceneProjectRestore'
import { SceneSaveProtection } from '../SceneSaveProtection'
import { SceneStorageNotice } from '../SceneStorageNotice'
import { adjustScene } from '../sceneAdjustment'
import { type FaixaDaOficina, TelaDoMolda } from '../TelaDoMolda'
import { useSceneWorkshop } from '../useSceneWorkshop'
import { ArquitetoDecisoes, paineisDoArquiteto } from './ArquitetoPaineis'
import { ArquitetoSide, ArquitetoStageLayer, ArquitetoStageTop } from './ArquitetoSceneParts'
import {
  ConstrutorDialogs,
  ConstrutorLookBar,
  ConstrutorMapa2D,
  ConstrutorSide,
  ConstrutorStageLayer,
  paineisDoConstrutor,
} from './ConstrutorSceneParts'
import { CONSTRUTOR_PIECES } from './construtorScene'
import {
  ExploradorLookBar,
  ExploradorPieceColumn,
  ExploradorTresJeitos,
} from './ExploradorSceneParts'
import {
  EXPLORADOR_THICK_STEP,
  type ExploradorJeito,
  type ExploradorView,
  exploradorLengthAxis,
  exploradorLonger,
  exploradorOnde,
  exploradorShorter,
  exploradorThumbnails,
} from './exploradorScene'
import { FaiscaIcon, FaiscaPieceDrawing } from './FaiscaIcons'
import { FaiscaSceneStage } from './FaiscaSceneStage'
import {
  EXPLORADOR_COLORS,
  EXPLORADOR_PIECES,
  FAISCA_COLORS,
  FAISCA_PIECES,
  FAISCA_SCALE_STEP,
  type FaiscaArrow,
  faiscaArrowDelta,
  faiscaColorOf,
  faiscaPieceOf,
  faiscaRgba,
  faiscaSwatchOf,
} from './faiscaScene'
import { useMoldaFaixaPode } from './faixaNaAula'
import {
  InventorDialogs,
  InventorFooter,
  InventorSide,
  InventorStageLayer,
  InventorStageTop,
  InventorViewBar,
  paineisDoInventor,
} from './InventorSceneParts'
import { INVENTOR_PIECES, inventorArquivo } from './inventorScene'
import { useArquitetoScene } from './useArquitetoScene'
import { useConstrutorScene } from './useConstrutorScene'
import { useInventorScene } from './useInventorScene'
import { useVisionarioScene } from './useVisionarioScene'
import { VisionarioPaineis } from './VisionarioPaineis'
import {
  paineisDoVisionario,
  VisionarioFooter,
  VisionarioSide,
  VisionarioStageLayer,
  VisionarioStageTop,
} from './VisionarioSceneParts'

const copy = FAISCA_SCENE_COPY
const xcopy = EXPLORADOR_SCENE_COPY

export function FaiscaSceneWorkshop({
  band = 'faisca',
  editor,
  storage,
  recovery,
  viewportFactory,
  theme = 'light',
  resyncToStudio,
  canResyncToStudio,
  listen,
  onRestore,
  exportGlb,
  onExit: exitProp,
}: {
  /**
   * `explorador` = a tela do Explorador, `construtor` = a do Construtor, `inventor` = a do Inventor,
   * `arquiteto` = a do Arquiteto (17/12/2026) e `visionario` = a do Visionário (18/12/2026); sem
   * ela, a da Faísca de sempre.
   */
  band?: FaixaDaOficina
  editor: EditorStore<MoldaSceneDocument>
  storage?: SceneStorageObserver
  recovery?: SceneRecoveryController
  onExit?: (mode: SceneExitMode) => void
  viewportFactory?: SceneViewportFactory
  theme?: 'light' | 'dark'
  resyncToStudio?: ResyncToStudio
  canResyncToStudio?: (id: string) => Promise<boolean>
  /** O "Ouvir" da plataforma (`MoldaHostAdapter.renderPlatformListen`). */
  listen?: MoldaPlatformListen
  /** "Trazer de volta um arquivo seu" do Arquivo do Inventor (o import de projeto de sempre). */
  onRestore?: RestoreSceneProject
  /** O .glb do Estúdio no Conferir do Inventor (padrão: `exportLoadedSceneForStudio`). */
  exportGlb?: (document: MoldaSceneDocument) => Promise<ExportForStudioResult>
}): JSX.Element {
  const construtor = band === 'construtor'
  const explorador = band === 'explorador'
  // O Arquiteto (17/12/2026) é o Inventor com as partes dele por cima: `inventor` vale para os dois
  // (o `useInventorScene` segue dono da escolha, das vistas e das tarefas comuns).
  // O Visionário (18/12/2026) é o Arquiteto com as partes dele por cima: `arquiteto` vale para os
  // dois (o `useArquitetoScene` segue dono do referencial, do Prever, das relações e das decisões).
  const visionario = band === 'visionario'
  const arquiteto = band === 'arquiteto' || visionario
  const inventor = band === 'inventor' || arquiteto
  const pieces = inventor
    ? INVENTOR_PIECES
    : construtor
      ? CONSTRUTOR_PIECES
      : explorador
        ? EXPLORADOR_PIECES
        : FAISCA_PIECES
  const colors = explorador ? EXPLORADOR_COLORS : FAISCA_COLORS
  // A tela da faixa no bloco de aula (`FAIXA_NA_AULA`, 17/12/2026): sem Voltar e sem "Minhas
  // criações" (o bloco mora na aula), o "Pronto!" envia o bloco e a família trancada SOME.
  const aula = useMoldaFaixaPode()
  const onExit = aula.naAula ? undefined : exitProp
  const workshop = useSceneWorkshop(editor)
  const { document, selected, run, setTool, tool } = workshop
  const [stop, setStop] = useState<SceneTurntableStop>(0)
  const [phrase, setPhrase] = useState<string>(explorador ? xcopy.say.hint : copy.say.hint)
  // O Explorador: Mexer ou Olhar, de onde olhar, o jeito de mexer e a carta dos 3 jeitos.
  const [looking, setLooking] = useState(false)
  const [view, setView] = useState<ExploradorView>('mesa')
  const [jeito, setJeito] = useState<ExploradorJeito>('mover')
  const [three, setThree] = useState(false)
  const locked = (explorador || construtor) && looking
  const [party, setParty] = useState<string | null | false>(false)
  const [doneBusy, setDoneBusy] = useState(false)
  const [viewport, setViewport] = useState<SceneViewportPort | null>(null)
  const savedAsset = useStore(editor, (state) => state.savedAsset)
  const adapter = useOptionalMoldaApp()?.adapter
  const planParts = adapter?.planParts
  const setWorkshopMessage = workshop.setMessage
  const studioSync = useStudioResync({
    savedAsset,
    send: resyncToStudio,
    canSend: canResyncToStudio,
    exportAsset: exportLoadedSceneForStudio,
    // Só a criação já ligada ao Estúdio precisa deste aviso. A mesa vazia
    // continua válida no Molda, mas não deve substituir o último GLB do jogo.
    skipReason:
      band === 'faisca'
        ? (asset) => (asset.nodes.some((node) => node.kind === 'mesh') ? null : copy.say.empty)
        : undefined,
    sameContent: sameSceneStudioContent,
    onFailure: (message) => {
      if (band === 'faisca') {
        if (message === copy.say.empty) return setPhrase(copy.say.empty)
        if (!message || message === COPY.editor.studioSyncFailed) return setPhrase(copy.say.retry)
      }
      setWorkshopMessage(message ?? COPY.editor.studioSyncFailed)
    },
  })
  // Na Faísca a peça está sempre pronta para ser levada: arrastar a escolhida a move pela mesa
  // (as alças ficam desligadas pela mesa presa do palco).
  useEffect(() => {
    if (tool !== 'move') setTool('move')
  }, [tool, setTool])
  // O arrasto na mesa também assenta: ao soltar, a última prévia ganha a subida ou descida até o
  // apoio (ou o chão) e só então vira o commit. Continua UM gesto e UM desfazer.
  // Peças trancadas na aula (`model.pieces`): o arrasto também não começa.
  const live = useRef({ workshop, selected, locked: locked || !aula.pecas })
  live.current = { workshop, selected, locked: locked || !aula.pecas }
  const airborne = useRef(false)
  const lastDelta = useRef<AffineMatrix | null>(null)
  const transform = useMemo<SceneTransformActions>(
    () => ({
      begin: (intent) => {
        lastDelta.current = null
        // No Olhar do Explorador as peças ficam paradas: o arrasto nem começa.
        if (live.current.locked) return false
        airborne.current =
          band === 'faisca' &&
          live.current.selected.length > 0 &&
          sceneSettleOffset(editor.getState().content, live.current.selected) < 0
        return live.current.workshop.transform.begin(intent)
      },
      preview: (delta) => {
        lastDelta.current = delta
        return live.current.workshop.transform.preview(delta)
      },
      end: (commit) => {
        const delta = lastDelta.current
        lastDelta.current = null
        const actions = live.current.workshop.transform
        if (commit && delta) {
          const dy = sceneSettleOffset(editor.getState().content, live.current.selected)
          if (dy && (!airborne.current || dy > 0)) {
            const settled = [...delta] as AffineMatrix
            settled[13] = (settled[13] ?? 0) + dy
            actions.preview(settled)
          }
        }
        actions.end(commit)
      },
    }),
    [editor, band],
  )
  const kit = useConstrutorScene({
    active: construtor,
    editor,
    workshop,
    viewport,
    stop,
    setStop,
    looking,
    setLooking,
    setView,
    backup,
    ...(planParts ? { planParts } : {}),
  })
  const inv = useInventorScene({
    active: inventor,
    guideOwner: arquiteto,
    editor,
    workshop,
    viewport,
    backup,
    ...(planParts ? { planParts } : {}),
    ...(adapter?.pintaSketches ? { pintaSketches: adapter.pintaSketches } : {}),
    ...(exportGlb ? { exportGlb } : {}),
    sendToGame: async () => {
      // "Usar no jogo": guardar e mandar pelo mesmo caminho do reenvio ao Estúdio.
      try {
        await editor.getState().flush()
        const state = editor.getState()
        if (state.saveState !== 'saved' || state.asset !== state.savedAsset) return 'failed'
        if (!resyncToStudio) return 'saved'
        const linked = canResyncToStudio ? await canResyncToStudio(state.savedAsset.id) : true
        if (!linked) return 'saved'
        const pronto = await studioSync.prepareExit(state.savedAsset, { requireSync: true })
        return pronto ? 'sent' : 'failed'
      } catch {
        return 'failed'
      }
    },
  })
  const arq = useArquitetoScene({
    active: arquiteto,
    guideOwner: visionario,
    editor,
    workshop,
    viewport,
    inv,
    ...(adapter?.pintaSketches ? { pintaSketches: adapter.pintaSketches } : {}),
  })
  const vis = useVisionarioScene({
    active: visionario,
    editor,
    workshop,
    viewport,
    inv,
    arq,
  })
  const primary = workshop.primary?.kind === 'mesh' ? workshop.primary : undefined
  const piece: FaiscaPieceId | null = faiscaPieceOf(document, primary?.id, pieces)
  const pieceColor = faiscaColorOf(document, primary?.id, colors)
  const pieceSwatch = faiscaSwatchOf(document, primary?.id)
  const chosen = selected.length > 0
  const onde = useMemo(
    () => (explorador && selected.length ? exploradorOnde(document, selected) : null),
    [explorador, document, selected],
  )
  const thumbs = useMemo(
    () => (explorador && three ? exploradorThumbnails(document) : null),
    [explorador, three, document],
  )

  const say = (next: MoldaSceneDocument | null, text: string) => {
    if (next) setPhrase(text)
  }
  const add = useCallback(
    (index: number) => {
      const entry = pieces[index]!
      const added = run((source) => {
        const next = addScenePrimitiveStacked(source, entry.kind, entry.label, selected)
        return patchScenePieceAppearance(next, next.nodes.at(-1)!.id, {
          baseColor: { kind: 'rgba', value: faiscaRgba(entry.color) },
        })
      }, 'created')
      if (added && band === 'faisca') setPhrase(copy.say.hint)
    },
    [run, selected, pieces, band],
  )
  // No Olhar do Explorador nada muda: as peças estão paradas.
  const editable = chosen && !locked
  // Uma peça apoiada continua encaixando automaticamente. Quando a criança
  // levantou a peça, só corrigimos uma colisão, sem desfazer a altura escolhida.
  const placeAfterEdit = (source: MoldaSceneDocument, next: MoldaSceneDocument) => {
    if (
      band === 'faisca' &&
      sceneSettleOffset(source, selected) < 0 &&
      sceneSettleOffset(next, selected) <= 0
    )
      return next
    return settleSceneNodes(next, selected)
  }
  const move = (arrow: FaiscaArrow) => {
    if (!editable) return
    const delta = identityMatrix()
    const [x, y, z] = faiscaArrowDelta(stop, arrow)
    delta[12] = x
    delta[13] = y
    delta[14] = z
    const before = explorador ? exploradorOnde(editor.getState().content, selected) : null
    // Levar e assentar no MESMO comando: fora do apoio ela desce, em cima de outra ela sobe.
    const next = run((source) =>
      placeAfterEdit(source, transformSceneNodes(source, selected, delta)),
    )
    if (!explorador) {
      say(
        next,
        arrow === 'back' ? copy.say.back : arrow === 'front' ? copy.say.front : copy.say.side,
      )
      return
    }
    const after = next ? exploradorOnde(next, selected) : null
    if (after)
      setPhrase(
        xcopy.say.moved(
          after.casas.de,
          after.apoio,
          before !== null && before.apoio.kind !== 'chao' && after.apoio.kind === 'chao',
        ),
      )
  }
  const turn = (direction: -1 | 1) => {
    workshop.cancelGesture()
    setStop((before) => ((before + direction + 4) % 4) as SceneTurntableStop)
    setPhrase(explorador ? xcopy.say.turned : copy.say.turned)
  }
  const scale = (factor: number) => {
    if (!editable) return
    say(
      run((source) => scaleSceneNodesOnBase(source, selected, factor)),
      explorador
        ? factor > 1
          ? xcopy.say.bigger
          : xcopy.say.smaller
        : factor > 1
          ? copy.say.bigger(piece)
          : copy.say.smaller(piece),
    )
  }
  /** O Tamanho do Explorador numa direção só: comprimento (no chão) ou grossura (a altura). */
  const stretch = (kind: 'longer' | 'shorter' | 'thicker' | 'thinner') => {
    if (!editable) return
    const place = exploradorOnde(editor.getState().content, selected)
    if (!place) return
    const thick = kind === 'thicker' || kind === 'thinner'
    const axis = thick ? 1 : exploradorLengthAxis(place.bounds)
    const size = place.bounds.max[axis] - place.bounds.min[axis]
    const length =
      kind === 'longer'
        ? exploradorLonger(size)
        : kind === 'shorter'
          ? exploradorShorter(size)
          : kind === 'thicker'
            ? size * EXPLORADOR_THICK_STEP
            : size / EXPLORADOR_THICK_STEP
    say(
      // Esticar e assentar no mesmo comando: comprida por cima de outra peça, ela sobe nela.
      run((source) =>
        settleSceneNodes(stretchSceneNodes(source, selected, axis, length), selected),
      ),
      xcopy.say[kind](piece),
    )
  }
  const lift = (direction: 1 | -1) => {
    if (!editable) return
    const step = SCENE_STACK_STEP / 2
    const dy = direction === 1 ? step : Math.max(-step, sceneSettleOffset(document, selected))
    if (dy >= 0 && direction === -1) {
      setPhrase(copy.say.resting)
      return
    }
    say(
      run((source) => adjustScene(source, selected, 'move', [0, dy, 0])),
      direction === 1 ? copy.say.up : copy.say.down,
    )
  }
  const spin = (angles: [number, number, number], text: string) => {
    if (!editable) return
    say(
      run((source) => placeAfterEdit(source, adjustScene(source, selected, 'rotate', angles))),
      text,
    )
  }
  const duplicate = () => {
    if (!editable) return
    const before = new Set(editor.getState().content.nodes.map((node) => node.id))
    const next = run((source) => duplicateSceneNodesSettled(source, selected), 'created')
    if (!explorador || !next) return
    const created = next.nodes.filter(
      (node) => !before.has(node.id) && (node.parentId === null || before.has(node.parentId)),
    )
    const where = exploradorOnde(
      next,
      created.map((node) => node.id),
    )
    if (where) setPhrase(xcopy.say.copied(where.casas.de, where.apoio))
  }
  const remove = () => {
    if (editable)
      say(
        run((source) => deleteSceneNodes(source, selected), 'clear'),
        explorador ? xcopy.say.removed : copy.say.hint,
      )
  }
  const paint = (hex: string) => {
    if (!editable) return
    say(
      run((source) =>
        selected.reduce(
          (next, id) =>
            next.nodes.find((node) => node.id === id)?.kind === 'mesh'
              ? patchScenePieceAppearance(next, id, {
                  baseColor: { kind: 'rgba', value: faiscaRgba(hex) },
                })
              : next,
          source,
        ),
      ),
      explorador ? xcopy.say.painted(piece) : copy.say.painted(piece),
    )
  }
  const undo = () => {
    if (!editor.getState().canUndo) return
    workshop.undo()
    setPhrase(explorador ? xcopy.say.undone : copy.say.undone)
  }
  const redo = () => {
    if (!editor.getState().canRedo) return
    workshop.redo()
    setPhrase(xcopy.say.redone)
  }
  /** Mexer (`false`) volta para a mesa parada com as peças soltas; Olhar (`true`) as prende. */
  const changeMode = (next: boolean) => {
    if (next === looking) return
    workshop.cancelGesture()
    setLooking(next)
    if (!next) setView('mesa')
    setPhrase(next ? xcopy.say.toLook : xcopy.say.toMove)
  }
  const pickView = (next: ExploradorView) => {
    workshop.cancelGesture()
    setView(next)
    setPhrase(xcopy.say.view)
  }
  const pickJeito = (next: ExploradorJeito) => {
    setJeito(next)
    setPhrase(
      next === 'mover'
        ? xcopy.say.move(piece)
        : next === 'tamanho'
          ? xcopy.say.size
          : xcopy.say.turn,
    )
  }
  /** Tocar numa peça (Explorador): o Zappy diz onde ela está, com a casa e o apoio. */
  const pick = (id: string | null, additive: boolean) => {
    workshop.select(id, additive)
    if (!id || additive) return
    const where = exploradorOnde(editor.getState().content, [id])
    if (where) setPhrase(xcopy.say.where(where.piece, where.casas, where.apoio))
  }
  function backup() {
    try {
      workshop.cancelGesture()
      const snapshot = editor.getState().saveSnapshot()
      if (
        !triggerDownload(
          JSON.stringify(sceneToJson(snapshot)),
          `${inventor ? inventorArquivo(snapshot.name) : snapshot.id}.molda.json`,
          'application/json',
        )
      )
        throw new Error('Download unavailable')
      workshop.setMessage(null)
      return true
    } catch {
      workshop.setMessage(COPY.scene.backupError)
      return false
    }
  }
  /** A foto grande das janelas: a mesa como a criança está vendo, ou a miniatura guardada. */
  function fotoDaMesa(): string | null {
    const [x, , z] = turntableDirection(stop)
    return viewport?.captureImage?.(480, Math.atan2(x, z)) ?? editor.getState().asset.thumb ?? null
  }
  async function done() {
    if (doneBusy) return
    setDoneBusy(true)
    workshop.cancelGesture()
    try {
      await editor.getState().flush()
      const state = editor.getState()
      if (state.saveState !== 'saved' || state.asset !== state.savedAsset) {
        workshop.setMessage(state.saveError ?? COPY.scene.exit.failed)
        return
      }
      if (
        band === 'faisca' &&
        !(await studioSync.prepareExit(state.savedAsset, { requireSync: true }))
      )
        return
      if (band === 'faisca') setPhrase(copy.say.hint)
      // Na aula o "Pronto!" envia o bloco; só com o envio feito vem a festa (o bloco mostra o
      // porquê quando não deu).
      if (aula.aoTerminar && !(await aula.aoTerminar())) return
      setParty(fotoDaMesa())
    } catch {
      workshop.setMessage(COPY.scene.exit.failed)
    } finally {
      setDoneBusy(false)
    }
  }
  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.defaultPrevented || isMoldaDialogOpen() || party !== false || inv.usou) return
    // O Visionário fecha primeiro a carta das cotas e os painéis dele.
    if (visionario && vis.onKey(event)) {
      event.preventDefault()
      return
    }
    // O Arquiteto fecha primeiro o painel de decisões e a carta da ferramenta nova.
    if (arquiteto && arq.mais.onKey(event)) {
      event.preventDefault()
      return
    }
    if (inventor && event.key === 'Escape' && inv.onKey(event)) {
      event.preventDefault()
      return
    }
    if (isTypingTarget(event.target)) return
    const key = event.key.toLowerCase()
    if ((event.ctrlKey || event.metaKey) && key === 'z' && !event.shiftKey) {
      event.preventDefault()
      if (inventor) inv.undo()
      else if (construtor) kit.undo()
      else undo()
    } else if (
      (explorador || construtor || inventor) &&
      (event.ctrlKey || event.metaKey) &&
      ((key === 'z' && event.shiftKey) || key === 'y')
    ) {
      event.preventDefault()
      if (inventor) inv.redo()
      else if (construtor) kit.redo()
      else redo()
    } else if (
      (event.key === 'Delete' || event.key === 'Backspace') &&
      editable &&
      // Peças trancadas na aula: o Delete também não tira (o botão Tirar já sumiu).
      aula.pecas
    ) {
      event.preventDefault()
      if (inventor) inv.remove()
      else if (construtor) kit.remove()
      else remove()
    } else if (visionario && vis.onTecla(event)) event.preventDefault()
    else if (inventor && inv.onKey(event)) event.preventDefault()
  }

  const carinhas = useCarinhas3D({
    model: document,
    selected,
    run,
    disabled: locked || !aula.pecas,
  })
  const saida = useSceneExit({
    editor,
    cancelPreview: workshop.cancelGesture,
    backup,
    onExit: onExit ?? (() => undefined),
    beforeExit: () => studioSync.prepareExit(editor.getState().savedAsset),
  })
  const paineis = visionario
    ? paineisDoVisionario(vis, arq, inv)
    : arquiteto
      ? paineisDoArquiteto(arq, inv)
      : inventor
        ? paineisDoInventor(inv)
        : construtor
          ? paineisDoConstrutor(kit)
          : undefined
  // O nome que a criança deu a uma peça só sai na voz do aparelho.
  const zappy = construtor ? (
    <ZappyDaFerramenta texto={kit.phrase.text} daCrianca={kit.phrase.own} />
  ) : (
    <ZappyDaFerramenta texto={phrase} />
  )

  return (
    <TelaDoMolda
      faixa={band}
      nome={document.name}
      tema={theme}
      listen={listen}
      onKeyDown={onKeyDown}
      barra={
        <BarraDoMolda
          faixa={band}
          editor={editor}
          onVoltar={onExit ? () => workshop.requestTransition(saida.leave) : null}
          carinhas={carinhas}
          paineis={paineis}
          desfazer={inventor ? inv.undo : construtor ? kit.undo : undo}
          refazer={inventor ? inv.redo : construtor ? kit.redo : explorador ? redo : undefined}
          pronto={{
            // Do Construtor em diante a festa é da aula: fora dela, o último botão guarda e volta.
            terminar:
              construtor || inventor
                ? aula.aoTerminar || !onExit
                  ? () => void done()
                  : () => workshop.requestTransition(saida.leave)
                : () => void done(),
            ocupado: doneBusy,
          }}
        />
      }
      avisos={
        <>
          <SceneSaveProtection editor={editor} recovery={recovery} backup={backup} />
          {storage && <SceneStorageNotice observer={storage} />}
        </>
      }
      rodape={
        visionario ? (
          <VisionarioFooter vis={vis} inv={inv} />
        ) : inventor ? (
          <InventorFooter kit={inv} />
        ) : null
      }
      janelas={
        <>
          {saida.dialog}
          {carinhas.janela}
          {party !== false ? (
            <FestaDoModelo
              festaCurta={band === 'faisca' && Boolean(onExit)}
              foto={party}
              enviado={Boolean(aula.aoTerminar)}
              aoContinuar={() => setParty(false)}
              aoSair={
                onExit
                  ? () => {
                      setParty(false)
                      onExit('saved')
                    }
                  : undefined
              }
            />
          ) : null}
          {inventor && inv.usou ? (
            <ModeloNoJogo
              foto={fotoDaMesa()}
              foi={inv.usou === 'sent'}
              camera={INVENTOR_SCENE_COPY.cameras.palco[inv.camera]}
              aoFicar={inv.fecharUsou}
              aoAbrirEstudio={
                onExit && adapter?.studioOwned && adapter.onOpenStudio
                  ? () => adapter.onOpenStudio?.()
                  : undefined
              }
            />
          ) : null}
          {studioSync.review && (
            <section
              aria-label={COPY.scene.glbExport.changes}
              className="border-t border-mld-border p-3"
            >
              <p className="font-semibold">{COPY.scene.glbExport.studio.review}</p>
              <ul className="list-disc pl-5 text-sm">
                {studioSync.review.losses.map((loss) => (
                  <li key={loss}>{loss}</li>
                ))}
              </ul>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button onClick={() => void studioSync.approveReview()}>
                  {COPY.scene.glbExport.studio.accept}
                </Button>
                <Button variant="outline" onClick={studioSync.dismissReview}>
                  {COPY.scene.glbExport.studio.keep}
                </Button>
              </div>
            </section>
          )}
        </>
      }
    >
      {/* Peças trancadas na aula: o trilho some (nada de cadeado). */}
      {aula.pecas ? (
        <Instrumentos rotulo={copy.rail}>
          {inventor ? <p className="sr-only">{INVENTOR_SCENE_COPY.railTitle}</p> : null}
          {pieces.map((entry, index) => (
            <Instrumento
              key={entry.id}
              nome={entry.label}
              cor={entry.cor}
              desenho={<FaiscaPieceDrawing piece={entry.id} size={24} />}
              title={inventor ? INVENTOR_SCENE_COPY.railAdd(entry.label) : undefined}
              // No Olhar do Construtor o toque explica por que nada entra (aria-disabled).
              disabled={locked && !construtor}
              aria-disabled={(construtor && locked) || undefined}
              onClick={() => (inventor ? inv.add(index) : construtor ? kit.add(index) : add(index))}
            />
          ))}
        </Instrumentos>
      ) : null}
      <FaiscaSceneStage
        workshop={workshop}
        transform={transform}
        factory={viewportFactory}
        stop={stop}
        fala={band === 'faisca' ? phrase : undefined}
        onViewport={setViewport}
        onTurn={turn}
        onMove={move}
        {...(construtor
          ? {
              band,
              view,
              locked,
              onSelect: kit.pick,
              label: CONSTRUTOR_SCENE_COPY.stage[view],
              top: <ConstrutorLookBar kit={kit} looking={looking} view={view} />,
              overlay: <ConstrutorStageLayer kit={kit} looking={looking} />,
              beside: kit.dois ? (
                <ConstrutorMapa2D
                  kit={kit}
                  document={document}
                  vista={view === 'top' ? 'front' : 'top'}
                  looking={looking}
                />
              ) : null,
            }
          : {})}
        {...(inventor
          ? {
              band,
              // O Arquiteto: a vista de lado no Conferir (critério) e o toque das relações.
              view: arquiteto ? arq.mais.palco.view : inv.palco.view,
              quad: arquiteto ? arq.mais.palco.quad : inv.palco.quad,
              // O Visionário: "Ver só a peça escolhida" (o isolamento de sessão da oficina).
              // e o Corte (só nas Vistas, só na tela).
              ...(visionario
                ? { isolation: vis.isolation, projection: vis.projection, section: vis.section }
                : {}),
              groundLabels: inv.apoios.casas,
              onSelect: arquiteto ? arq.pick : inv.pick,
              label: INVENTOR_SCENE_COPY.stage.label(
                inv.tarefa === 'conferir'
                  ? INVENTOR_SCENE_COPY.cameras.rotulo
                  : INVENTOR_SCENE_COPY.vistas[inv.vista],
                document.name,
              ),
              top: visionario ? (
                <VisionarioStageTop vis={vis} arq={arq} />
              ) : arquiteto ? (
                <ArquitetoStageTop arq={arq} />
              ) : (
                <InventorStageTop kit={inv} />
              ),
              overlay: visionario ? (
                <VisionarioStageLayer vis={vis} arq={arq} inv={inv} name={document.name} />
              ) : arquiteto ? (
                <ArquitetoStageLayer arq={arq} inv={inv} name={document.name} />
              ) : (
                <InventorStageLayer kit={inv} name={document.name} />
              ),
              bottom: <InventorViewBar kit={inv} />,
            }
          : {})}
        {...(explorador
          ? {
              band,
              view,
              locked,
              onSelect: pick,
              label: xcopy.stage[view],
              top: (
                <ExploradorLookBar
                  looking={looking}
                  view={view}
                  three={three}
                  onMode={changeMode}
                  onView={pickView}
                  onTurn={() => turn(1)}
                  onThree={() => setThree((before) => !before)}
                />
              ),
              overlay: thumbs ? <ExploradorTresJeitos thumbs={thumbs} /> : null,
            }
          : {})}
      />
      {visionario ? (
        <VisionarioSide vis={vis} arq={arq} inv={inv} document={document} />
      ) : arquiteto ? (
        <ArquitetoSide arq={arq} inv={inv} document={document} />
      ) : inventor ? (
        <InventorSide kit={inv} document={document} />
      ) : construtor ? (
        <ConstrutorSide kit={kit} looking={looking} document={document}>
          {zappy}
        </ConstrutorSide>
      ) : explorador ? (
        <ExploradorPieceColumn
          region={copy.piece.region}
          title={primary ? copy.pieceTitle(piece) : copy.noPiece}
          swatch={pieceSwatch ?? (primary ? '#C4D5EA' : null)}
          onde={onde ? xcopy.onde(onde.casas, onde.apoio) : null}
          casa={onde?.casas.de ?? null}
          chosen={chosen}
          locked={locked}
          jeito={jeito}
          colors={colors}
          color={pieceColor}
          colorsLabel={copy.colors}
          actions={{
            jeito: pickJeito,
            move,
            bigger: () => scale(FAISCA_SCALE_STEP),
            smaller: () => scale(1 / FAISCA_SCALE_STEP),
            longer: () => stretch('longer'),
            shorter: () => stretch('shorter'),
            thicker: () => stretch('thicker'),
            thinner: () => stretch('thinner'),
            turn: (direction) => spin([0, 90 * direction, 0], xcopy.say.quarter),
            lay: () => spin([90, 0, 0], xcopy.say.laid),
            stand: () => spin([-90, 0, 0], xcopy.say.stood),
            copy: duplicate,
            remove,
            paint,
          }}
        >
          {zappy}
        </ExploradorPieceColumn>
      ) : (
        <LadoDaFerramenta rotulo={copy.piece.region}>
          <PecaEscolhida
            cor={pieceSwatch ?? (primary ? '#C4D5EA' : null)}
            nome={primary ? copy.pieceTitle(piece) : copy.noPiece}
          />
          {aula.pecas ? (
            <Ajustes nome={copy.piece.region} colunas={2}>
              <Ajuste jeito="embaixo" disabled={!chosen} onClick={() => scale(FAISCA_SCALE_STEP)}>
                <FaiscaIcon.bigger />
                {copy.piece.bigger}
              </Ajuste>
              <Ajuste
                jeito="embaixo"
                disabled={!chosen}
                onClick={() => scale(1 / FAISCA_SCALE_STEP)}
              >
                <FaiscaIcon.smaller />
                {copy.piece.smaller}
              </Ajuste>
              <Ajuste
                jeito="embaixo"
                disabled={!chosen}
                onClick={() => spin([0, 45, 0], piece === 'bola' ? copy.say.ball : copy.say.spun)}
              >
                <FaiscaIcon.rotate />
                {copy.piece.rotate}
              </Ajuste>
              <Ajuste
                jeito="embaixo"
                disabled={!chosen}
                onClick={() => spin([90, 0, 0], piece === 'bola' ? copy.say.ball : copy.say.tipped)}
              >
                <FaiscaIcon.tip />
                {copy.piece.tip}
              </Ajuste>
              <Ajuste jeito="embaixo" disabled={!chosen} onClick={() => lift(1)}>
                <FaiscaIcon.up />
                {copy.piece.up}
              </Ajuste>
              <Ajuste jeito="embaixo" disabled={!chosen} onClick={() => lift(-1)}>
                <FaiscaIcon.down />
                {copy.piece.down}
              </Ajuste>
              <Ajuste jeito="embaixo" disabled={!chosen} onClick={duplicate}>
                <FaiscaIcon.copy />
                {copy.piece.copy}
              </Ajuste>
              <Ajuste jeito="embaixo" tirar disabled={!chosen} onClick={remove}>
                <FaiscaIcon.remove />
                {copy.piece.remove}
              </Ajuste>
            </Ajustes>
          ) : null}
          {aula.cor ? (
            <CoresDaFerramenta
              nome={copy.colors}
              cores={FAISCA_COLORS.map((color) => ({
                id: color.hex,
                nome: color.name,
                hex: color.hex,
              }))}
              escolhida={pieceColor}
              parada={!chosen}
              onCor={paint}
            />
          ) : null}
        </LadoDaFerramenta>
      )}
      {construtor ? <ConstrutorDialogs kit={kit} name={document.name} /> : null}
      {inventor ? (
        <>
          <InventorDialogs
            kit={inv}
            document={document}
            voice={adapter?.renderVoiceInput}
            authorNickname={adapter?.authorNickname ?? null}
            onRestore={onRestore}
            viewportFactory={viewportFactory}
          />
          {arquiteto ? <ArquitetoDecisoes arq={arq} document={document} /> : null}
          {visionario ? <VisionarioPaineis vis={vis} inv={inv} document={document} /> : null}
        </>
      ) : null}
    </TelaDoMolda>
  )
}
