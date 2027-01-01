import type { Ator } from '../../../domain/cenarios/cenarios'
import { isPrivilegedActor, resolveAccountId, resolveUserId } from '../auth'

/** Identidade já verificada pelo gateway, compartilhada pelas rotas da oficina. */
export function atorDosCenarios(headers: Record<string, string | undefined>): Ator {
  return {
    usuarioId: resolveUserId(headers),
    contaId: resolveAccountId(headers),
    equipe: isPrivilegedActor(headers),
    administrador:
      isPrivilegedActor(headers) &&
      ['admin', 'superadmin'].includes(headers['x-auth-user-role'] ?? '') &&
      headers['x-auth-impersonation-mode'] === undefined &&
      headers['x-auth-impersonator-id'] === undefined &&
      headers['x-auth-account-id'] === undefined,
    suporte: Boolean(headers['x-auth-impersonator-id']?.trim()),
    // O gateway só injeta a conta numa sessão de perfil (o Kids).
    perfil: Boolean(headers['x-auth-account-id']?.trim()),
  }
}
