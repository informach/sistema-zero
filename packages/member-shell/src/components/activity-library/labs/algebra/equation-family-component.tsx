/** Adaptado de informach-apps/apps/missao-saber algebra/equation-family-component.tsx; fonte e26917c48774e10cd3587b060056de831790f597. Interface com componentes e tokens do Sistema Zero. */
'use client'
import { advancedEquationModes } from '@sistemazero/core/activity-labs/client/algebra/advanced-equations'
import type { LabToolProps } from '@sistemazero/core/activity-labs/types'
import { AdvancedEquationTool } from './advanced-equation-component'
import { EquationTool } from './equation-component'
export function EquationFamilyTool(props: LabToolProps) {
  if (advancedEquationModes.includes(props.launch.mode)) return <AdvancedEquationTool {...props} />
  return <EquationTool {...props} />
}
