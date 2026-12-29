import { creativeToolAccessRef } from '@sistemazero/core/creations'
import { UnauthorizedError } from '@sistemazero/core/http'
import {
  type LearningDeliveryActor,
  LearningShowcaseRequestSchema,
  type LearningShowcaseSource,
} from '@sistemazero/core/learning-identity'
import { Elysia, t } from 'elysia'
import type { AccessCheckService } from '../../../application/access-check/access-check.service'
import type { PurgeUserDataService } from '../../../application/admin/purge-user-data/purge-user-data.service'
import type { GetProfileAllowanceService } from '../../../application/profile-allowance/get-profile-allowance.service'
import type { ValidateCertificateService } from '../../../application/validate-certificate/validate-certificate.service'
import type { AuthGateway } from '../../../domain/ports/auth-gateway.port'
import { assertInternalCaller } from '../auth'
import {
  AccessCheckBody,
  AccountDeletionFinalizeBody,
  IdParams,
  ProfileAllowanceQuery,
} from '../dtos'

export interface InternalRoutesDeps {
  authGateway?: AuthGateway
  accessCheck: AccessCheckService
  /** Teto de perfis (kids) da conta — consumido pelo `auth` ao criar perfil. */
  profileAllowance: GetProfileAllowanceService
  /** Elegibilidade + conteúdo autoritativo do Mural — consumido pelo `hub` ao publicar. */
  showcase: {
    execute(
      actor: LearningDeliveryActor,
      lessonId: string,
      blockId: string,
    ): Promise<LearningShowcaseSource>
  }
  /** Validação PÚBLICA de certificado (consumida pelo BFF da página `/validar/:id`). */
  validateCertificate: ValidateCertificateService
  /** Segunda purga pós-TTL, consumida pelo worker durável do member-shell. */
  purgeUserData: PurgeUserDataService
  /** Token interno (= INTERNAL_API_TOKEN). Exigido SEMPRE que setado (S2S, não passa pelo gateway). */
  internalToken?: string
}

/**
 * Rotas S2S internas (NÃO expostas no gateway). Consumidas direto na rede interna
 * com o `x-internal-token` (= `INTERNAL_API_TOKEN` do members): o `access-check` e o
 * `showcase-eligibility` pela comunidade (`@sistemazero/hub`) e o `profile-allowance`
 * pelo `auth` (limite de perfis kids). Prefixo `/members/internal`.
 */
export function internalRoutes(deps: InternalRoutesDeps) {
  return (
    new Elysia({ prefix: '/members/internal' })
      .onTransform(({ headers }) =>
        assertInternalCaller(headers['x-internal-token'], deps.internalToken),
      )
      .post(
        '/public-profile-identities',
        async ({ body, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!deps.authGateway) {
            set.status = 503
            return { error: { code: 'PROFILE_IDENTITY_UNAVAILABLE' } }
          }
          const identities = await deps.authGateway.getProfileIdentities(body.ids)
          // An active profile wins even when its UUID equals a staff account's UUID.
          const unresolved = body.ids.filter((id) => !identities.has(id))
          const staff = await deps.authGateway.getPublicStaffNames?.(unresolved)
          return {
            profiles: [
              ...[...identities].map(([id, identity]) => ({
                id,
                publicNickname: identity.firstName,
                publicProfileEnabled: identity.public,
              })),
              ...[...(staff ?? [])].map(([id, name]) => ({
                id,
                publicNickname: name,
                publicProfileEnabled: false,
              })),
            ],
          }
        },
        { body: t.Object({ ids: t.Array(t.String({ format: 'uuid' }), { maxItems: 200 }) }) },
      )
      .post(
        '/access-check',
        ({ body }) =>
          deps.accessCheck.execute(body.userId, body.courseRefs, body.profileId, {
            // O Hub consulta o Estúdio ao publicar. Reutiliza a prova de plano do editor
            // adulto, sem estender o pacote ao Clube, a cursos ou ao perfil Kids.
            adultTools:
              body.profileId === undefined &&
              body.courseRefs.includes(creativeToolAccessRef('estudio-completo', 'adult')),
          }),
        { body: AccessCheckBody },
      )
      // Só para conta com a cerca de exclusão (409 sem ela, nada apagado): o worker
      // reaproveitado também limpa PLANOS do Pensa, e um worker antigo confundiria os dois.
      .post(
        '/account-deletion/finalize',
        async ({ body }) => {
          await deps.purgeUserData.finalize({
            userId: body.accountId,
            profileIds: body.userIds.filter((id) => id !== body.accountId),
          })
          return { finalized: true }
        },
        { body: AccountDeletionFinalizeBody },
      )
      .get('/profile-allowance', ({ query }) => deps.profileAllowance.execute(query.accountId), {
        query: ProfileAllowanceQuery,
      })
      // O ator original é somente uma referência privada. Auth revalida sua sessão;
      // o leitor nativo confere licença e namespace sem inferir autoridade pelo pagador.
      .post(
        '/showcase-eligibility',
        ({ headers, body, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (
            !deps.internalToken?.trim() ||
            headers.authorization !== undefined ||
            Object.keys(headers).some((key) => key.startsWith('x-auth-'))
          )
            throw new UnauthorizedError('Use somente a origem privada da publicação.')
          return deps.showcase.execute(body.actor, body.lessonId, body.blockId)
        },
        {
          body: LearningShowcaseRequestSchema,
        },
      )
      // Validação PÚBLICA do certificado pelo id (lido do QR). Exposta no gateway como
      // rota `public` (o gateway injeta o `x-internal-token`); só dados não-sensíveis.
      .get(
        '/certificates/:id/validate',
        ({ params }) => deps.validateCertificate.execute(params.id),
        {
          params: IdParams,
        },
      )
  )
}
