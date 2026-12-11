'use client'

import { GuardianFeedback as SharedGuardianFeedback } from '@sistemazero/member-shell/components/family/guardian-ui'
import { SECONDARY_ACTION } from '../_components/parent-actions'

export {
  formatGuardianDate,
  guardianErrorCode,
  guardianErrorMessage,
  PERMISSION_LABELS,
  PermissionList,
} from '@sistemazero/member-shell/components/family/guardian-ui'

/** O aviso de erro da gestão de responsáveis com o botão na pele deste app. */
export function GuardianFeedback(props: { code: string | null; loginHref: string }) {
  return <SharedGuardianFeedback {...props} actionClassName={SECONDARY_ACTION} />
}
