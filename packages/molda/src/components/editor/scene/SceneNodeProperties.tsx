import {
  creatorBandDeProjeto,
  creatorBandIsInventor,
  creatorBandLayout,
} from '@sistemazero/core/creator-tools'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import type { CSSProperties } from 'react'
import { COPY } from '../../../core/copy'
import { SCENE_SHELL_COPY } from '../../../core/sceneShellCopy'
import type { SceneBooleanOperation } from '../../../scene/booleanSolids'
import {
  deleteSceneNodes,
  resizeScenePrimitive,
  setScenePrimitiveDetail,
} from '../../../scene/commands'
import { SCENE_COORDINATE_STEP } from '../../../scene/measurementStep'
import { editScenePath } from '../../../scene/pathCommands'
import { duplicateSceneNodesNearby } from '../../../scene/placement'
import { primitiveDetail } from '../../../scene/primitiveDetail'
import type { SceneViewportPort } from '../../../viewport/sceneViewportTypes'
import { RequiresTool, useMoldaToolAccess } from '../../toolAccess'
import { Copy, Trash2 } from '../../ui/icons'
import { focusWorkshopStage } from './focusStage'
import { SceneAdjustmentForm } from './SceneAdjustmentForm'
import { SceneArrangeTools } from './SceneArrangeTools'
import { SceneBooleanPanel, type SceneBooleanPreview } from './SceneBooleanPanel'
import { SceneCurveDetails } from './SceneCurveDetails'
import { SceneFlipControls } from './SceneFlipControls'
import { SceneHelpButton } from './SceneHelpButton'
import { SceneInventorVistas } from './SceneInventorVistas'
import { SceneMirrors } from './SceneMirrors'
import { ScenePivotChoices } from './SceneModelGuideControls'
import { SceneOndeEsta } from './SceneOndeEsta'
import { ScenePathProperties } from './ScenePathProperties'
import { ScenePieceCoordinates } from './ScenePieceCoordinates'
import { SceneSurfaceStrip } from './SceneSurfaceStrip'
import { SceneTransformCoordinates } from './SceneTransformCoordinates'
import { QUARTOS_E_OITAVOS, SceneTransformSteps } from './SceneTransformSteps'
import { SceneVectorForm } from './SceneVectorForm'
import { adjustScene } from './sceneAdjustment'
import type { useSceneWorkshop } from './useSceneWorkshop'

/** O `<details>` do painel: uma linha com a seta (`.mld-disclosure`), o resumo com 44px de alvo. */
const DISCLOSURE = 'mld-disclosure'

/**
 * Cartão contextual da peça: apenas o ajuste da ferramenta ativa, seguido da aparência.
 * A organização das peças fica na árvore; operações avançadas respeitam seus acessos.
 */
export function SceneNodeProperties({
  workshop,
  booleanTools,
  viewport = null,
}: {
  workshop: ReturnType<typeof useSceneWorkshop>
  /** A vista do palco: o Inventor fotografa nela frente, lado e cima (prancha F7). */
  viewport?: SceneViewportPort | null
  booleanTools?: {
    preview: SceneBooleanPreview | null
    busy: boolean
    prepare(operation: SceneBooleanOperation): void
    confirm(): void
    cancel(): void
  }
}) {
  const copy = COPY.scene
  // A Faísca e o Explorador (propostas visuais de 11/12/2026, pranchas F4): sem números de posição,
  // tamanho e giro (o guia do Explorador: sem coordenadas formais nem graus); Tamanho, Mover e
  // Girar em passos por toque, cada um no seu grupo.
  const band = useCreatorPresentation()?.band
  const faisca = creatorBandLayout(band) !== null
  const explorador = creatorBandLayout(band) === 'explorador'
  // O Construtor (prancha F3): a casa da peça na mesa à vista e os números exatos recolhidos.
  const construtor = creatorBandDeProjeto(band)
  // O Inventor (prancha F7): as três vistas juntas e o tamanho comparado com outra peça.
  const inventor = creatorBandIsInventor(band)
  const chosenMode = workshop.tool
  // O portão: mover, girar e mudar tamanho são `model.pieces`; o ponto de giro e as medidas,
  // `model.precise`. Trancado não aparece.
  const { can } = useMoldaToolAccess()
  const modes = (['move', 'rotate', 'scale', 'pivot'] as const).filter((name) =>
    can(name === 'pivot' ? 'model.pivot' : 'model.pieces'),
  )
  const mode = modes.find((mode) => mode === chosenMode)
  const precise = can('model.precise')
  const { primary, selected, run, document, index } = workshop
  const geometry = primary?.kind === 'mesh' ? index.geometries.get(primary.geometryId) : undefined
  if (!selected.length)
    return (
      <p className="rounded-xl border border-dashed border-mld-border p-3 text-center text-sm text-mld-muted">
        {copy.choose}
      </p>
    )
  // O selo do tipo ao lado do nome ("Caixa", "Grupo"), na cor da forma, como nos prints.
  const kind =
    geometry && geometry.kind in COPY.shapes
      ? (geometry.kind as keyof typeof COPY.shapes)
      : undefined
  const kindLabel =
    geometry?.kind === 'torus'
      ? copy.torus
      : kind
        ? COPY.shapes[kind]
        : primary
          ? copy.nodeKind[primary.kind]
          : null
  const kindInk =
    geometry?.kind === 'torus'
      ? 'var(--mld-shape-torus)'
      : kind && kind !== 'mesh'
        ? `var(--mld-shape-${kind})`
        : primary?.kind === 'group'
          ? 'var(--mld-shape-cylinder)'
          : 'var(--mld-shape-special)'
  return (
    <div className="space-y-4">
      <div className="mld-piece-heading">
        <div className="flex w-full min-w-0 items-center gap-2">
          <p className="mld-display min-w-0 flex-1 truncate text-[1.0625rem] text-mld-text">
            {primary?.name ?? copy.selection(selected.length)}
          </p>
          {kindLabel && (
            <span className="mld-kind-chip" style={{ '--mld-chip': kindInk } as CSSProperties}>
              {kindLabel}
            </span>
          )}
        </div>
        <RequiresTool family="model.pieces">
          <div className="flex flex-wrap justify-end gap-1.5">
            <button
              type="button"
              className="mld-chip-btn"
              aria-label={copy.duplicate}
              title={SCENE_SHELL_COPY.duplicateHint}
              onClick={() =>
                run((source) => duplicateSceneNodesNearby(source, selected), 'created')
              }
            >
              <Copy aria-hidden="true" />
              {copy.duplicate}
            </button>
            <button
              type="button"
              className="mld-chip-btn"
              data-danger=""
              aria-label={copy.remove}
              title={`${copy.remove} (Delete)`}
              onClick={(event) => {
                const from = event.currentTarget
                if (run((source) => deleteSceneNodes(source, selected), 'clear'))
                  focusWorkshopStage(from)
              }}
            >
              <Trash2 aria-hidden="true" />
              {SCENE_SHELL_COPY.removeShort}
            </button>
          </div>
        </RequiresTool>
      </div>
      {geometry?.kind === 'mesh' && (
        <p className="text-sm text-mld-muted">
          {copy.meshCounts(
            Object.keys(geometry.vertices).length,
            Object.keys(geometry.faces).length,
          )}
        </p>
      )}
      {precise &&
        primary &&
        (geometry?.kind === 'cylinder' ||
          geometry?.kind === 'cone' ||
          geometry?.kind === 'sphere' ||
          geometry?.kind === 'torus') && (
          <section
            aria-label={copy.curveDetail}
            className="rounded-xl border border-mld-border bg-mld-surface p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="mld-kicker">{copy.curveDetail}</h3>
              <SceneHelpButton title="Como ajustar os lados da curva">
                <p>{copy.curveDetailHint}</p>
                <p>Mais lados deixam a curva mais redonda. Cada espelho desenha outra cópia.</p>
              </SceneHelpButton>
            </div>
            <SceneCurveDetails
              key={`${primary.id}-${geometry.id}-${JSON.stringify(primitiveDetail(geometry))}`}
              className="mt-3 space-y-3"
              geometry={geometry}
              onApply={(detail) =>
                run((source) => setScenePrimitiveDetail(source, primary.id, detail))
              }
            />
          </section>
        )}
      {primary && construtor && mode !== 'pivot' && can('model.pieces') && (
        <SceneOndeEsta workshop={workshop} />
      )}
      {primary && inventor && mode !== 'pivot' && (
        <SceneInventorVistas workshop={workshop} viewport={viewport} />
      )}
      {primary &&
        mode !== 'pivot' &&
        !faisca &&
        (can('model.coordinates') || can('model.pivot')) &&
        (construtor ? (
          <details className={DISCLOSURE}>
            <summary>Medidas exatas</summary>
            <ScenePieceCoordinates workshop={workshop} />
          </details>
        ) : (
          <ScenePieceCoordinates workshop={workshop} />
        ))}
      {primary && faisca && mode !== 'pivot' && can('model.pieces') && (
        // A peça na Faísca (proposta visual de 11/12/2026, prancha F4): sem números de posição,
        // tamanho e giro; os passos por toque à vista, um grupo por transformação.
        <div className="space-y-4">
          {(['scale', 'move', 'rotate'] as const).map((fixed) => (
            <section key={fixed} className="space-y-2">
              <h3 className="mld-kicker">
                {{ scale: 'Tamanho', move: 'Mover', rotate: 'Girar' }[fixed]}
              </h3>
              <SceneTransformSteps
                workshop={workshop}
                toolOverride={fixed}
                simples
                rotulo={{ scale: 'Tamanho', move: 'Mover', rotate: 'Girar' }[fixed]}
              />
            </section>
          ))}
        </div>
      )}
      {primary && explorador && mode !== 'pivot' && (
        // Explorador (prancha F4): a casa do chão em frase, sem coordenadas nem números de eixo.
        <SceneOndeEsta workshop={workshop} variante="explorador" />
      )}
      {primary && mode === 'pivot' && <ScenePivotChoices workshop={workshop} />}
      {primary && mode !== 'pivot' && !faisca && can('model.pieces') && (
        <details className={DISCLOSURE}>
          <summary>Ajustar por cliques</summary>
          {/* O Construtor gira também em oitavos de volta (prancha F5: ↺ ¼, ↻ ¼, ↺ ⅛, ↻ ⅛). */}
          <SceneTransformSteps
            workshop={workshop}
            {...(construtor ? { rotateSteps: QUARTOS_E_OITAVOS } : {})}
          />
        </details>
      )}
      <RequiresTool family="model.pieces">
        <SceneFlipControls workshop={workshop} />
      </RequiresTool>
      {mode && !primary && (
        <div className="space-y-3">
          <h3 className="mld-kicker">
            {mode === 'pivot' ? 'Pivô — onde gira' : mode === 'scale' ? 'Tamanho' : copy[mode]}
          </h3>
          {mode === 'pivot' ? (
            <>
              <ScenePivotChoices workshop={workshop} />
              <details className={DISCLOSURE}>
                <summary>Valores do pivô</summary>
                <SceneAdjustmentForm
                  mode="pivot"
                  disabled={selected.length !== 1}
                  onApply={(values) =>
                    run((source) => adjustScene(source, selected, 'pivot', values))
                  }
                />
              </details>
            </>
          ) : (
            <>
              <SceneTransformSteps
                workshop={workshop}
                {...(construtor ? { rotateSteps: QUARTOS_E_OITAVOS } : {})}
              />
              {precise && (
                <details className={DISCLOSURE}>
                  <summary>Medidas e valores</summary>
                  <SceneTransformCoordinates workshop={workshop} />
                </details>
              )}
            </>
          )}
        </div>
      )}
      <SceneSurfaceStrip workshop={workshop} />
      {selected.length === 1 &&
        !workshop.components.selection &&
        can('model.mesh') &&
        booleanTools &&
        primary?.kind === 'mesh' && (
          <section
            aria-label="Combinar volumes"
            className="rounded-xl border border-mld-border bg-mld-surface p-3"
          >
            <h3 className="mld-kicker">Combinar volumes</h3>
            <p className="mt-2 text-sm text-mld-muted">
              Selecione mais uma peça com Shift para usar União, Interseção ou Diferença, ou juntar
              as duas com Unir peças na lista.
            </p>
          </section>
        )}
      {selected.length === 2 &&
        !workshop.components.selection &&
        can('model.mesh') &&
        booleanTools && (
          <SceneBooleanPanel
            names={selected.map((id) => index.scene.nodes.get(id)?.name ?? id) as [string, string]}
            {...booleanTools}
          />
        )}
      {precise && selected.length > 1 && <SceneArrangeTools workshop={workshop} />}
      {/* As medidas em números também ficam fora na Faísca e no Explorador. */}
      {precise &&
        !faisca &&
        primary &&
        geometry &&
        geometry.kind !== 'mesh' &&
        geometry.kind !== 'path' && (
          <details className={DISCLOSURE}>
            <summary>{copy.dimensions}</summary>
            <SceneVectorForm
              key={`${primary.id}-${document.updatedAt}-dimensions`}
              label={copy.dimensions}
              hint={copy.dimensionsHint}
              values={[
                geometry.to[0] - geometry.from[0],
                geometry.to[1] - geometry.from[1],
                geometry.to[2] - geometry.from[2],
              ]}
              min={SCENE_COORDINATE_STEP}
              step={SCENE_COORDINATE_STEP}
              twoDecimals
              onApply={(values) =>
                run((source) => resizeScenePrimitive(source, primary.id, values))
              }
            />
          </details>
        )}
      {primary && geometry?.kind === 'path' && (
        <ScenePathProperties
          key={primary.id}
          geometry={geometry}
          onSettings={(settings) => run((source) => editScenePath(source, primary.id, settings))}
          onPoint={(point, position) =>
            run((source) => editScenePath(source, primary.id, { point, position }))
          }
        />
      )}
      {/* O espelho pede escolher X, Y ou Z e um número: fica fora na Faísca e no Explorador. */}
      {faisca ? null : <SceneMirrors workshop={workshop} />}
    </div>
  )
}
