/** Adaptado de informach-apps/apps/missao-saber algebra/function-family-component.tsx; fonte e26917c48774e10cd3587b060056de831790f597. Interface com componentes e tokens do Sistema Zero. */
'use client'
import { advancedFunctionModes } from '@sistemazero/core/activity-labs/client/algebra/advanced-functions'
import type { LabToolProps } from '@sistemazero/core/activity-labs/types'
import { AdvancedFunctionTool } from './advanced-function-component'
import { FunctionTool } from './function-component'
export function FunctionFamilyTool(props: LabToolProps) {
  if (advancedFunctionModes.includes(props.launch.mode)) return <AdvancedFunctionTool {...props} />
  return <FunctionTool {...props} />
}
