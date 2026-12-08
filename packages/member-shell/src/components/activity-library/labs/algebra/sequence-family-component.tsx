/** Adaptado de informach-apps/apps/missao-saber algebra/sequence-family-component.tsx; fonte e26917c48774e10cd3587b060056de831790f597. Interface com componentes e tokens do Sistema Zero. */
'use client'
import { advancedSequenceModes } from '@sistemazero/core/activity-labs/client/algebra/advanced-sequences'
import type { LabToolProps } from '@sistemazero/core/activity-labs/types'
import { AdvancedSequenceTool } from './advanced-sequence-component'
import { SequenceTool } from './sequence-component'
export function SequenceFamilyTool(props: LabToolProps) {
  if (advancedSequenceModes.includes(props.launch.mode)) return <AdvancedSequenceTool {...props} />
  return <SequenceTool {...props} />
}
