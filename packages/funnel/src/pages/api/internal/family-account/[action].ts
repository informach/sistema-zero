import type { APIRoute } from 'astro'
import { getDb } from '../../../../db/client'
import { getDeps } from '../../../../server/deps'
import { gatewayFamilyAccountAuthority } from '../../../../server/family-order/account-authority.gateway'
import {
  familyAccountActions,
  handleFamilyAccountAction,
} from '../../../../server/family-order/account-http'
import {
  familyAccountCourseCredit,
  familyAccountExtra,
  familyAccountLibrary,
  familyAccountSubscribe,
  familyRecurringRiders,
  familyWorkshopWithdrawals,
} from '../../../../server/family-order/wiring'

export const prerender = false
export const POST: APIRoute = ({ request, params }) => {
  const { gateway, env, log } = getDeps()
  return handleFamilyAccountAction(request, params.action ?? '', {
    internalToken: env.FUNNEL_INTERNAL_TOKEN,
    authority: gatewayFamilyAccountAuthority(gateway),
    actions: familyAccountActions({
      riders: familyRecurringRiders(getDb(), gateway, log),
      courseCredit: familyAccountCourseCredit(getDb(), gateway, log),
      subscribe: familyAccountSubscribe(getDb(), gateway, log, {
        enabled: env.FAMILY_COMMERCE_ENABLED,
      }),
      library: familyAccountLibrary(gateway, { enabled: env.FAMILY_COMMERCE_ENABLED }),
      withdrawals: familyWorkshopWithdrawals(getDb(), gateway, {
        enabled: env.FAMILY_COMMERCE_ENABLED,
      }),
      extra: familyAccountExtra(getDb(), gateway, log, { enabled: env.FAMILY_COMMERCE_ENABLED }),
    }),
  })
}
