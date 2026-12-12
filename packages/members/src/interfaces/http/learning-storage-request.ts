import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type AccountSessionLearningStorageContext,
  AccountSessionLearningStorageContextSchema,
  LearnerStorageScopeRequestSchema,
  OWNED_LEARNING_PROFILE_HEADER,
} from '@sistemazero/core/learning-identity'
import type { LearningStorageProvider } from '../../application/learning/learning-storage-provider'
import type { ResolveLearnerExecutionService } from '../../application/learning/resolve-learner-execution.service'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import { learningStoragePrincipalKey } from '../../domain/learning/learning-storage-principal'
import { assertInternalCaller, resolveAccountId, resolveUserId } from './auth'

/** Per-request memoization of fresh proof, with fixed actor and storage provenance. No global cache. */
export function createLearningStorageRequest(options: {
  headers: Record<string, string | undefined>
  internalToken: string | undefined
  learner: Pick<ResolveLearnerExecutionService, 'resolve'>
  clock?: () => Date
  /** Mensagem própria da recusa a sessões de suporte (as aulas usam a frase decidida pela dona). */
  supportRefusal?: string
}): LearningStorageProvider {
  const headers = { ...options.headers },
    token = options.internalToken,
    learner = options.learner,
    clock = options.clock ?? (() => new Date())
  let pending: Promise<AccountSessionLearningStorageContext> | null = null,
    cached: AccountSessionLearningStorageContext | null = null,
    identityKey: string | null = null,
    lastTime: number | null = null,
    failed = false,
    failure: unknown

  function time() {
    const at = clock().getTime()
    if (!Number.isFinite(at) || (lastTime !== null && at < lastTime))
      throw new LearningIdentityUnavailableError()
    lastTime = at
    return at
  }
  async function read(): Promise<AccountSessionLearningStorageContext> {
    if (!token?.trim()) throw new UnauthorizedError('Origem interna não configurada.')
    assertInternalCaller(headers['x-internal-token'], token)
    // This JWT/header protocol supports the original account and Kids authorities only.
    // The owned profile requires its explicit native actor and current ownership producer.
    if (headers[OWNED_LEARNING_PROFILE_HEADER] !== undefined)
      throw new ForbiddenError('Reabra o acesso próprio deste perfil na área Família.')
    if (headers['x-auth-user-status'] !== 'active') throw new ForbiddenError('Conta inativa.')
    const kind = headers['x-auth-kids-context']
    // Suporte na área da criança (08/12/2026): a única sessão de suporte aceita é a `kids.support`,
    // sempre em leitura. Ela só chega por GET (o Gateway barra o resto) e o Auth só a autoriza a
    // LER; o escopo devolvido precisa trazer o caso de suporte igual à própria sessão.
    const supportView = kind === 'support'
    if (
      (headers['x-auth-impersonator-id'] !== undefined ||
        headers['x-auth-impersonation-mode'] !== undefined) &&
      !(
        supportView &&
        headers['x-auth-impersonator-id']?.trim() &&
        headers['x-auth-impersonation-mode'] !== 'write'
      )
    )
      throw new ForbiddenError(
        options.supportRefusal ?? 'Esta sessão de suporte não permite esta ação.',
      )
    if (supportView && !headers['x-auth-impersonator-id']?.trim())
      throw new UnauthorizedError('Entre novamente para continuar.')
    let result: AccountSessionLearningStorageContext
    if (kind === 'student' || supportView) {
      if (!headers['x-auth-account-id']?.trim())
        throw new UnauthorizedError('Sessão de estudo incompleta. Entre novamente.')
      const sid = IdentityUuidSchema.safeParse(headers['x-auth-kids-session-id'])
      if (!sid.success) throw new UnauthorizedError('Sessão de estudo ausente.')
      const actor = LearnerStorageScopeRequestSchema.parse({
        userId: resolveAccountId(headers),
        profileId: resolveUserId(headers),
        sessionId: sid.data,
      })
      const scope = await learner.resolve(actor)
      if (
        scope.actor.userId !== actor.userId ||
        scope.actor.profileId !== actor.profileId ||
        scope.actor.sessionId !== actor.sessionId ||
        (scope.state === 'resolved' &&
          (scope.verifiedActor.supportCaseId === actor.sessionId) !== supportView)
      )
        throw new LearningIdentityUnavailableError()
      result = AccountSessionLearningStorageContextSchema.parse({ kind: 'learner_profile', scope })
    } else {
      // The adult's own native settings belong to the account. This never makes them a learner.
      if (
        kind !== undefined ||
        headers['x-auth-account-id'] !== undefined ||
        headers['x-auth-profile-name'] !== undefined ||
        headers['x-auth-profile-public'] !== undefined
      )
        throw new UnauthorizedError('Entre novamente para continuar.')
      result = AccountSessionLearningStorageContextSchema.parse({
        kind: 'adult_account',
        accountId: resolveUserId(headers),
      })
    }
    const completed = time()
    if (
      result.kind === 'learner_profile' &&
      (Date.parse(result.scope.checkedAt) > completed ||
        Date.parse(result.scope.validUntil) <= completed)
    )
      throw new LearningIdentityUnavailableError()
    const nextKey = learningStoragePrincipalKey(result)
    if (identityKey !== null && nextKey !== identityKey)
      throw new LearningIdentityUnavailableError()
    identityKey = nextKey
    cached = result
    return result
  }
  return {
    resolve() {
      if (failed) return Promise.reject(failure)
      let at: number
      try {
        at = time()
      } catch (cause) {
        failed = true
        failure = cause
        return Promise.reject(cause)
      }
      if (pending) return pending
      if (
        cached &&
        (cached.kind === 'adult_account' ||
          (Date.parse(cached.scope.checkedAt) <= at && Date.parse(cached.scope.validUntil) > at))
      )
        return Promise.resolve(cached)
      pending = read()
        .catch((cause) => {
          failed = true
          failure = cause
          throw cause
        })
        .finally(() => {
          pending = null
        })
      return pending
    },
  }
}
