import { requireParentGateAccountOnly } from '@/server/parent-gate'
import { shell } from '@/server/shell'

export const GET = requireParentGateAccountOnly(shell.routes.institutionEnrollments.GET)
export const POST = requireParentGateAccountOnly(shell.routes.institutionEnrollments.POST)
