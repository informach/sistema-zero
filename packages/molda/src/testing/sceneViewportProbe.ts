import type { MoldaSceneDocument } from '../scene/document'
import type { SceneSection } from '../viewport/planoDoCorte'
import type { SceneReferenceGuideState } from '../viewport/SceneReferenceGuide'
import type { SceneViewportCallbacks, SceneViewportFactory } from '../viewport/sceneViewportTypes'
import type { CameraView } from '../viewport/types'
import type { SceneTurntableStop } from '../viewport/viewportCamera'

/** Complete non-GPU port. Integration tests observe document/lifecycle output, not pixels. */
export function sceneViewportProbe() {
  const ports: Array<{
    callbacks: SceneViewportCallbacks
    document: MoldaSceneDocument | null
    disposed: number
    /** Cada parada pedida pela mesa da Faísca, em ordem. */
    turntable: Array<SceneTurntableStop | null>
    /** O último passo de mover pedido (`setMovementStep`). */
    movementStep: number | null
    transformTool: string | null
    /** Cada vista pedida (`setView`), em ordem: o Olhar do Explorador. */
    views: CameraView[]
    /** O último pedido das casas da mesa (`setGroundLabels`); `null` = nunca pedido. */
    groundLabels: boolean | null
    /** Cada enquadramento pedido (`frame(selectionOnly)`), em ordem. */
    frames: Array<boolean | undefined>
    /** O último boneco/Medir pedido (`setReferenceGuide`); `null` = nada. */
    referenceGuide: SceneReferenceGuideState | null
    /** Cada foto pedida (`captureImage`): tamanho e ângulo. */
    captures: Array<{ size: number; angle: number }>
    /** Cada pedido das "4 vistas" do Inventor (`setQuadView`), em ordem. */
    quadView: boolean[]
    /** O último isolamento pedido (`setIsolation`); `null` = o modelo inteiro. */
    isolation: readonly string[] | null
    /** Cada projeção pedida (`setProjection`, a Cônica do Visionário), em ordem. */
    projection: Array<'perspective' | 'orthographic'>
    /** Cada Corte pedido (`setSection`, o do Visionário), em ordem; `null` = sem corte. */
    section: Array<SceneSection | null>
  }> = []
  const factory: SceneViewportFactory = (_canvas, callbacks) => {
    const state: (typeof ports)[number] = {
      callbacks,
      document: null,
      disposed: 0,
      turntable: [],
      movementStep: null,
      transformTool: null,
      views: [],
      groundLabels: null,
      frames: [],
      referenceGuide: null,
      captures: [],
      quadView: [],
      isolation: null,
      projection: [],
      section: [],
    }
    ports.push(state)
    return {
      setDocument: (document) => {
        state.document = document
        return []
      },
      setSelection: () => {},
      setIsolation: (ids) => {
        state.isolation = ids ? [...ids] : null
      },
      setView: (view) => {
        state.views.push(view)
      },
      setGroundLabels: (visible) => {
        state.groundLabels = visible
      },
      frame: (selectionOnly) => {
        state.frames.push(selectionOnly)
      },
      setTurntableStop: (stop) => {
        state.turntable.push(stop)
      },
      setQuadView: (on) => {
        state.quadView.push(on)
      },
      setProjection: (projection) => {
        state.projection.push(projection)
      },
      setSection: (corte) => {
        state.section.push(corte ? { ...corte } : null)
      },
      setMovementStep: (step) => {
        state.movementStep = step
      },
      setTransformTool: (tool) => {
        state.transformTool = tool
      },
      setAreaTool: () => {},
      setComponentSelection: () => {},
      setPaintTarget: () => {},
      setImageFrame: () => {},
      setPose: () => {},
      setAnimationEditing: () => {},
      setSupportGuides: () => {},
      setSkinWeightTarget: () => {},
      setSkinPaintEnabled: () => {},
      setSkinPaintPreview: () => {},
      cancelGesture: () => {},
      setReferenceGuide: (guide) => {
        state.referenceGuide = guide
      },
      captureImage: (size, angle) => {
        state.captures.push({ size, angle })
        return 'data:image/png;base64,iVBORw0KGgo='
      },
      renderThumb: () => null,
      dispose: () => {
        state.disposed++
      },
    }
  }
  return { factory, ports }
}
