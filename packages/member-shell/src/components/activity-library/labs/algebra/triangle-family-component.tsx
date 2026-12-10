/** Adaptado de informach-apps/apps/missao-saber algebra/triangle-family-component.tsx; fonte e26917c48774e10cd3587b060056de831790f597. Interface com componentes e tokens do Sistema Zero. */
'use client'
import { advancedTriangleModes } from '@sistemazero/core/activity-labs/client/algebra/advanced-triangles'
import { planeModes } from '@sistemazero/core/activity-labs/client/algebra/plane'
import type { LabToolProps } from '@sistemazero/core/activity-labs/types'
import { AdvancedTriangleTool } from './advanced-triangle-component'
import { PlaneTool } from './plane-component'
import { TriangleTool } from './triangle-component'
export function TriangleFamilyTool(props: LabToolProps) {
  if (advancedTriangleModes.includes(props.launch.mode)) return <AdvancedTriangleTool {...props} />
  if (planeModes.includes(props.launch.mode)) return <PlaneTool {...props} />
  return <TriangleTool {...props} />
}
