/**
 * ⭐ O Molda da Faísca (16/12/2026, prancha 3 do canvas aprovado): a oficina de 5 e 6 anos.
 * Uma coisa por vez, alvos grandes, nada de câmera livre, eixos, números ou arquivos.
 *
 * - Barra (`FaiscaSceneBar`): Voltar, nome e "Guardado", Desfazer, Apoios, "Me ajuda", "Pronto!".
 * - Trilho: cinco peças (Bloco, Bola, Tubo, Cone, Telhado). O toque põe a peça EM CIMA da
 *   escolhida, ou no chão livre (`addScenePrimitiveStacked`), e já a escolhe. Um desfazer.
 * - Palco: a mesa presa em quatro paradas (`setTurntableStop`), a bandeirinha num canto, o Zappy
 *   com o balão e o Ouvir, e embaixo as cartas de girar a mesa e de levar a peça (setas relativas
 *   à vista). Tocar escolhe; arrastar a peça escolhida a leva pela mesa de casa em casa.
 * - Coluna da direita: a peça, Maior/Menor/Girar/Copiar, Tirar e as nove cores.
 *
 * Usa o MESMO `useSceneWorkshop` da oficina de sempre (um `run` = um desfazer) e o mesmo palco
 * (`useSceneViewport`); só a casca é outra. O Explorador e as outras faixas não passam por aqui.
 */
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
import { FAISCA_SCENE_COPY, type FaiscaPieceId } from '../../../../core/faiscaSceneCopy'
import { triggerDownload } from '../../../../export/download'
import {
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
  scaleSceneNodesOnBase,
  sceneSettleOffset,
  settleSceneNodes,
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
import type { MoldaPlatformListen } from '../../../appContext'
import { Button } from '../../../ui/Button'
import { isMoldaDialogOpen } from '../../../ui/Dialog'
import { isTypingTarget } from '../../../ui/interaction'
import { type ResyncToStudio, useStudioResync } from '../../useStudioResync'
import type { SceneExitMode } from '../SceneExitControl'
import { SceneSaveProtection } from '../SceneSaveProtection'
import { SceneStorageNotice } from '../SceneStorageNotice'
import { adjustScene } from '../sceneAdjustment'
import { useSceneWorkshop } from '../useSceneWorkshop'
import { FaiscaFesta } from './FaiscaFesta'
import { FaiscaIcon, FaiscaPieceDrawing } from './FaiscaIcons'
import { FaiscaSceneBar } from './FaiscaSceneBar'
import { FaiscaSceneStage } from './FaiscaSceneStage'
import {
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

const copy = FAISCA_SCENE_COPY

export function FaiscaSceneWorkshop({
  editor,
  storage,
  recovery,
  onExit,
  viewportFactory,
  theme = 'light',
  resyncToStudio,
  canResyncToStudio,
  listen,
}: {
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
}): JSX.Element {
  const workshop = useSceneWorkshop(editor)
  const { document, selected, run, setTool, tool } = workshop
  const [stop, setStop] = useState<SceneTurntableStop>(0)
  const [phrase, setPhrase] = useState<string>(copy.say.hint)
  const [party, setParty] = useState<string | null | false>(false)
  const [doneBusy, setDoneBusy] = useState(false)
  const [viewport, setViewport] = useState<SceneViewportPort | null>(null)
  const savedAsset = useStore(editor, (state) => state.savedAsset)
  const setWorkshopMessage = workshop.setMessage
  const studioSync = useStudioResync({
    savedAsset,
    send: resyncToStudio,
    canSend: canResyncToStudio,
    exportAsset: exportLoadedSceneForStudio,
    sameContent: sameSceneStudioContent,
    onFailure: (message) => setWorkshopMessage(message ?? COPY.editor.studioSyncFailed),
  })
  // Na Faísca a peça está sempre pronta para ser levada: arrastar a escolhida a move pela mesa
  // (as alças ficam desligadas pela mesa presa do palco).
  useEffect(() => {
    if (tool !== 'move') setTool('move')
  }, [tool, setTool])
  // O arrasto na mesa também assenta: ao soltar, a última prévia ganha a subida ou descida até o
  // apoio (ou o chão) e só então vira o commit. Continua UM gesto e UM desfazer.
  const live = useRef({ workshop, selected })
  live.current = { workshop, selected }
  const lastDelta = useRef<AffineMatrix | null>(null)
  const transform = useMemo<SceneTransformActions>(
    () => ({
      begin: (intent) => {
        lastDelta.current = null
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
          if (dy) {
            const settled = [...delta] as AffineMatrix
            settled[13] = (settled[13] ?? 0) + dy
            actions.preview(settled)
          }
        }
        actions.end(commit)
      },
    }),
    [editor],
  )
  const primary = workshop.primary?.kind === 'mesh' ? workshop.primary : undefined
  const piece: FaiscaPieceId | null = faiscaPieceOf(document, primary?.id)
  const pieceColor = faiscaColorOf(document, primary?.id)
  const pieceSwatch = faiscaSwatchOf(document, primary?.id)
  const chosen = selected.length > 0

  const say = (next: MoldaSceneDocument | null, text: string) => {
    if (next) setPhrase(text)
  }
  const add = useCallback(
    (index: number) => {
      const entry = FAISCA_PIECES[index]!
      run((source) => {
        const next = addScenePrimitiveStacked(source, entry.kind, entry.label, selected)
        return patchScenePieceAppearance(next, next.nodes.at(-1)!.id, {
          baseColor: { kind: 'rgba', value: faiscaRgba(entry.color) },
        })
      }, 'created')
    },
    [run, selected],
  )
  const move = (arrow: FaiscaArrow) => {
    if (!chosen) return
    const delta = identityMatrix()
    const [x, y, z] = faiscaArrowDelta(stop, arrow)
    delta[12] = x
    delta[13] = y
    delta[14] = z
    say(
      // Levar e assentar no MESMO comando: fora do apoio ela desce, em cima de outra ela sobe.
      run((source) => settleSceneNodes(transformSceneNodes(source, selected, delta), selected)),
      arrow === 'back' ? copy.say.back : arrow === 'front' ? copy.say.front : copy.say.side,
    )
  }
  const turn = (direction: -1 | 1) => {
    workshop.cancelGesture()
    setStop((before) => ((before + direction + 4) % 4) as SceneTurntableStop)
    setPhrase(copy.say.turned)
  }
  const scale = (factor: number) => {
    if (!chosen) return
    say(
      run((source) => scaleSceneNodesOnBase(source, selected, factor)),
      factor > 1 ? copy.say.bigger(piece) : copy.say.smaller(piece),
    )
  }
  const rotate = () => {
    if (chosen) run((source) => adjustScene(source, selected, 'rotate', [0, 90, 0]))
  }
  const duplicate = () => {
    if (chosen) run((source) => duplicateSceneNodesSettled(source, selected), 'created')
  }
  const remove = () => {
    if (chosen)
      say(
        run((source) => deleteSceneNodes(source, selected), 'clear'),
        copy.say.hint,
      )
  }
  const paint = (hex: string) => {
    if (!chosen) return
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
      copy.say.painted(piece),
    )
  }
  const undo = () => {
    if (!editor.getState().canUndo) return
    workshop.undo()
    setPhrase(copy.say.undone)
  }
  function backup() {
    try {
      workshop.cancelGesture()
      const snapshot = editor.getState().saveSnapshot()
      if (
        !triggerDownload(
          JSON.stringify(sceneToJson(snapshot)),
          `${snapshot.id}.molda.json`,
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
      // A foto grande da festa: a mesa como a criança está vendo, ou a miniatura guardada.
      const [x, , z] = turntableDirection(stop)
      setParty(viewport?.captureImage?.(480, Math.atan2(x, z)) ?? state.asset.thumb ?? null)
    } catch {
      workshop.setMessage(COPY.scene.exit.failed)
    } finally {
      setDoneBusy(false)
    }
  }
  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.defaultPrevented || isMoldaDialogOpen() || party !== false) return
    if (isTypingTarget(event.target)) return
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !event.shiftKey) {
      event.preventDefault()
      undo()
    } else if ((event.key === 'Delete' || event.key === 'Backspace') && chosen) {
      event.preventDefault()
      remove()
    }
  }

  return (
    <section
      aria-label={document.name}
      data-molda-theme={theme}
      data-mld-faisca=""
      onKeyDown={onKeyDown}
      className="mld-fx"
    >
      <FaiscaSceneBar
        editor={editor}
        name={document.name}
        onExit={onExit}
        beforeExit={() => studioSync.prepareExit(editor.getState().savedAsset)}
        backup={backup}
        cancelPreview={workshop.cancelGesture}
        requestTransition={workshop.requestTransition}
        onUndo={undo}
        onDone={() => void done()}
        doneBusy={doneBusy}
      />
      <SceneSaveProtection editor={editor} recovery={recovery} backup={backup} />
      {storage && <SceneStorageNotice observer={storage} />}
      <div className="mld-fx-body">
        <nav aria-label={copy.rail} className="mld-fx-rail">
          {FAISCA_PIECES.map((entry, index) => (
            <button key={entry.id} type="button" className="mld-fx-inst" onClick={() => add(index)}>
              <span className="mld-fx-lad" style={{ background: entry.tile }}>
                <FaiscaPieceDrawing piece={entry.id} />
              </span>
              {entry.label}
            </button>
          ))}
        </nav>
        <FaiscaSceneStage
          workshop={workshop}
          transform={transform}
          factory={viewportFactory}
          stop={stop}
          phrase={phrase}
          listen={listen}
          onViewport={setViewport}
          onTurn={turn}
          onMove={move}
        />
        <aside aria-label={copy.piece.region} className="mld-fx-side">
          <div className="mld-fx-piece">
            <span className="mld-fx-piece__tile" aria-hidden="true">
              <span
                className="mld-fx-piece__swatch"
                style={{ background: pieceSwatch ?? (primary ? '#C4D5EA' : 'transparent') }}
              />
            </span>
            <h2 className="mld-fx-piece__name">
              {primary ? copy.pieceTitle(piece) : copy.noPiece}
            </h2>
          </div>
          <div className="mld-fx-actions">
            <button
              type="button"
              className="mld-fx-acao"
              disabled={!chosen}
              onClick={() => scale(FAISCA_SCALE_STEP)}
            >
              <FaiscaIcon.bigger />
              {copy.piece.bigger}
            </button>
            <button
              type="button"
              className="mld-fx-acao"
              disabled={!chosen}
              onClick={() => scale(1 / FAISCA_SCALE_STEP)}
            >
              <FaiscaIcon.smaller />
              {copy.piece.smaller}
            </button>
            <button type="button" className="mld-fx-acao" disabled={!chosen} onClick={rotate}>
              <FaiscaIcon.rotate />
              {copy.piece.rotate}
            </button>
            <button type="button" className="mld-fx-acao" disabled={!chosen} onClick={duplicate}>
              <FaiscaIcon.copy />
              {copy.piece.copy}
            </button>
          </div>
          <button
            type="button"
            className="mld-fx-acao mld-fx-acao--tirar"
            disabled={!chosen}
            onClick={remove}
          >
            <FaiscaIcon.remove />
            {copy.piece.remove}
          </button>
          <fieldset aria-label={copy.colors} className="mld-fx-cores">
            {FAISCA_COLORS.map((color) => (
              <button
                key={color.hex}
                type="button"
                aria-label={color.name}
                aria-pressed={pieceColor === color.hex}
                disabled={!chosen}
                className="mld-fx-cor"
                style={{ background: color.hex }}
                onClick={() => paint(color.hex)}
              />
            ))}
          </fieldset>
        </aside>
      </div>
      {party !== false ? (
        <FaiscaFesta
          picture={party}
          listen={listen}
          onContinue={() => setParty(false)}
          onGallery={
            onExit
              ? () => {
                  setParty(false)
                  onExit('saved')
                }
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
    </section>
  )
}
