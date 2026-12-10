import { requireParentGateAccountOnly } from '@/server/parent-gate'
import { childSchoolRoutes } from '@/server/school-routes'

// A escola do filho (lote F, aba Escola): a própria conta do responsável; o serviço das escolas
// confere no Auth que o perfil é da conta. Só leitura.
export const GET = requireParentGateAccountOnly(childSchoolRoutes.school.GET)
