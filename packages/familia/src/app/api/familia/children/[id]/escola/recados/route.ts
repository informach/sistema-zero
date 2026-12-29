import { requireParentGateAccountOnly } from '@/server/parent-gate'
import { childSchoolRoutes } from '@/server/school-routes'

// Os recados da escola do filho com a professora (lote F, aba Escola): só leitura.
export const GET = requireParentGateAccountOnly(childSchoolRoutes.messages.GET)
