import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { gatewayKidsContextFromHeaders, KIDS_IDENTITY_HEADERS } from '@sistemazero/core/security'
import type { SchoolStudent } from '../../application/school-access/school-student.service'
import { resolveUserId } from './auth'

/**
 * E6: o aluno no tablet da escola (sessão do crachá do E5). A borda confere a sessão no Auth a cada
 * pedido (aberta, no prazo, tablet e crachá da escola, perfil de agora) e só deixa esta sessão
 * chegar às rotas `/members/school-student/*`; aqui a régua é a de sempre: só os cabeçalhos de
 * identidade que a borda injeta, com o token interno já conferido pela rota.
 *
 * O contexto `school` é aceito SÓ aqui. Os outros leitores do Members comparam com `student` ou
 * `parent` e continuam recusando a sessão do crachá (área dos pais, compras, Arquipélago, criações
 * e a aula pelo caminho da família).
 */
export function resolveSchoolStudent(headers: Record<string, string | undefined>): SchoolStudent {
  const kids = gatewayKidsContextFromHeaders(headers)
  if (kids?.kind !== 'school') throw new ForbiddenError('Esta parte é do tablet da escola.')
  if (!kids.institutionId) throw new UnauthorizedError('Entre de novo com o crachá.')
  if (headers['x-auth-user-status'] !== 'active') throw new ForbiddenError('Conta inativa.')
  if (
    headers['x-auth-account-id'] !== undefined ||
    headers['x-auth-impersonator-id'] !== undefined ||
    headers['x-auth-impersonation-mode'] !== undefined ||
    headers['x-auth-regular-session-id'] !== undefined
  )
    throw new ForbiddenError('Esta parte é do tablet da escola.')
  if (!IdentityUuidSchema.safeParse(headers[KIDS_IDENTITY_HEADERS.sessionId]).success)
    throw new UnauthorizedError('Entre de novo com o crachá.')
  const profileId = IdentityUuidSchema.safeParse(resolveUserId(headers))
  if (!profileId.success) throw new UnauthorizedError('Entre de novo com o crachá.')
  return { profileId: profileId.data.toLowerCase(), institutionId: kids.institutionId }
}
