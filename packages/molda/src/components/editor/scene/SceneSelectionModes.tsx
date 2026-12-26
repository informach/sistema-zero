import { Ajuste, Ajustes, usePecasDoKids } from '@sistemazero/ui/kids'
import { COPY } from '../../../core/copy'
import { Box, Circle, Minus, Square } from '../../ui/icons'
import type { useSceneWorkshop } from './useSceneWorkshop'

const MODES = [
  { mode: 'whole', label: 'Peça inteira', icon: Box },
  { mode: 'vertex', label: COPY.scene.componentModes.vertex, icon: Circle },
  { mode: 'edge', label: COPY.scene.componentModes.edge, icon: Minus },
  { mode: 'face', label: COPY.scene.componentModes.face, icon: Square },
] as const

export function SceneSelectionModes({
  workshop,
}: {
  workshop: ReturnType<typeof useSceneWorkshop>
}) {
  const mode = workshop.components.selection?.mode ?? 'whole'
  const parado = (next: (typeof MODES)[number]['mode']) =>
    next !== 'whole' && (!workshop.components.canEdit || workshop.components.blocked)
  const choose = (next: (typeof MODES)[number]['mode']) =>
    workshop.requestTransition(() => {
      workshop.setTool('select')
      if (next === 'whole') workshop.components.close()
      else if (workshop.components.selection) workshop.components.setMode(next)
      else workshop.components.open(next)
    })
  if (usePecasDoKids())
    return (
      <Ajustes nome="Escolher" colunas="linha" className="mld-escolher">
        {MODES.map(({ mode: next, label, icon: Icon }) => (
          <Ajuste
            key={next}
            nome={label}
            desenho={<Icon aria-hidden />}
            escolhido={mode === next}
            disabled={parado(next)}
            onClick={() => choose(next)}
          />
        ))}
      </Ajustes>
    )
  return (
    <fieldset className="mld-float mld-selection-modes" aria-label="Escolher">
      <span className="hidden text-xs font-semibold text-mld-muted sm:block">Escolher:</span>
      {MODES.map(({ mode: next, label, icon: Icon }) => (
        <button
          type="button"
          key={next}
          aria-pressed={mode === next}
          disabled={parado(next)}
          onClick={() => choose(next)}
        >
          <Icon aria-hidden="true" className="max-sm:hidden" />
          {label}
        </button>
      ))}
    </fieldset>
  )
}
