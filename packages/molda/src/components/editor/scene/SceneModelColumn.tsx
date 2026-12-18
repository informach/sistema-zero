/**
 * Trilho vertical comum: ferramentas nomeadas, formas e detalhes conforme o acesso.
 * A oficina controla a ferramenta; os controles do palco chegam por portais.
 */

import { creatorBandLayout } from '@sistemazero/core/creator-tools'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { useId } from 'react'
import { COPY } from '../../../core/copy'
import { SCENE_SHELL_COPY } from '../../../core/sceneShellCopy'
import { convertSceneNodesToMesh } from '../../../scene/commands'
import { RequiresTool } from '../../toolAccess'
import { ChevronDown, Crosshair, Shapes, Slice } from '../../ui/icons'
import { SceneCreateMenu } from './SceneCreateMenu'
import { SceneSelectionModes } from './SceneSelectionModes'
import { SceneTile, SCENE_TILE_GRID as TILES } from './SceneTile'
import { SceneUpcomingTools } from './SceneUpcomingTools'
import type { useSceneWorkshop } from './useSceneWorkshop'

export function SceneModelColumn({
  workshop,
  toolsSlot,
  areaToolsSlot,
  canConvert,
}: {
  workshop: ReturnType<typeof useSceneWorkshop>
  toolsSlot(element: HTMLDivElement | null): void
  areaToolsSlot(element: HTMLDivElement | null): void
  canConvert: boolean
}) {
  const copy = COPY.scene
  const headingId = useId()
  const { selected, run, components } = workshop
  const presentation = useCreatorPresentation()
  const simple = creatorBandLayout(presentation?.band) !== null
  const complete = presentation?.detail === 'expanded'
  const forms = <SceneCreateMenu run={run} document={workshop.document} selected={selected} />
  const precisionInMain =
    !presentation || complete || workshop.tool === 'pivot' || workshop.tool === 'knife'
  const precisionTools = (
    <>
      {selected.length === 1 && !components.selection && (
        <RequiresTool family="model.pivot">
          <SceneTile
            icon={Crosshair}
            label="Pivô"
            aria-keyshortcuts="P"
            title="Onde gira (P)"
            pressed={workshop.tool === 'pivot'}
            onClick={() => workshop.setTool('pivot')}
          />
        </RequiresTool>
      )}
      <RequiresTool family="model.cut">
        <SceneTile
          icon={Slice}
          label="Cortar"
          aria-keyshortcuts="K"
          title="Cortar (K)"
          pressed={workshop.tool === 'knife'}
          onClick={() => workshop.setTool('knife')}
        />
      </RequiresTool>
    </>
  )
  return (
    // O trilho rola sem deslocar o palco; a edição de componentes termina no painel direito.
    <div className="mld-workshop-rail mld-bar">
      {simple && <div className="shrink-0 border-b border-mld-border pb-3">{forms}</div>}
      <section aria-labelledby={headingId} className="shrink-0 space-y-2">
        <h3 id={headingId} className="mld-kicker">
          {SCENE_SHELL_COPY.tools}
        </h3>
        <div className={TILES}>
          <div ref={toolsSlot} className="contents" />
          {precisionInMain && precisionTools}
        </div>
      </section>
      {!simple && <div className="shrink-0 border-t border-mld-border pt-3">{forms}</div>}
      {/*
       * A oficina completa começa com a caixa, o laço e a malha à vista.
       * As ferramentas básicas permanecem na mesma ordem ao abrir os detalhes.
       */}
      <details className="mld-rail-more shrink-0" open={complete}>
        <summary>
          {simple ? 'Mais opções' : 'Seleção e organização'}
          <ChevronDown aria-hidden="true" />
        </summary>
        {simple && !workshop.rigDraft && (
          <RequiresTool family="model.components">
            <SceneSelectionModes workshop={workshop} />
          </RequiresTool>
        )}
        <div className={TILES}>
          <div ref={areaToolsSlot} className="contents" />
          {!precisionInMain && precisionTools}
          <RequiresTool family="model.cut">
            <SceneTile
              icon={Slice}
              label="Separar peça"
              title="Divide o volume em duas peças fechadas"
              pressed={workshop.tool === 'cut'}
              onClick={() => workshop.setTool('cut')}
            />
          </RequiresTool>
          <RequiresTool family="model.mesh">
            <SceneTile
              icon={Shapes}
              label={copy.convertMesh}
              title={copy.convertMeshHint}
              disabled={!canConvert}
              onClick={() => run((source) => convertSceneNodesToMesh(source, selected))}
            />
          </RequiresTool>
        </div>
        <SceneUpcomingTools tabs={['model', 'files']} />
      </details>
    </div>
  )
}
