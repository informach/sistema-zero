import { requireParentGateAccountOnly } from '@/server/parent-gate'
import { shell } from '@/server/shell'

export const PATCH = requireParentGateAccountOnly(shell.routes.profileUpdate.PATCH)
export const DELETE = requireParentGateAccountOnly(shell.routes.profileArchive.DELETE)
