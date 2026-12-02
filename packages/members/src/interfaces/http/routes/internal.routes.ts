import { Elysia, t } from 'elysia'
import type { AccessCheckService } from '../../../application/access-check/access-check.service'
import type { PurgeUserDataService } from '../../../application/admin/purge-user-data/purge-user-data.service'
import type { GetShowcasePayloadService } from '../../../application/get-showcase-payload/get-showcase-payload.service'
import type { GetProfileAllowanceService } from '../../../application/profile-allowance/get-profile-allowance.service'
import type { ValidateCertificateService } from '../../../application/validate-certificate/validate-certificate.service'
import type { AuthGateway } from '../../../domain/ports/auth-gateway.port'
import { assertInternalCaller } from '../auth'
import {
  AccessCheckBody,
  AccountDeletionFinalizeBody,
  IdParams,
  ProfileAllowanceQuery,
  ShowcaseEligibilityQuery,
} from '../dtos'

export interface InternalRoutesDeps {
  authGateway?: AuthGateway
  accessCheck: AccessCheckService
  /** Teto de perfis (kids) da conta — consumido pelo `auth` ao criar perfil. */
  profileAllowance: GetProfileAllowanceService
  /** Elegibilidade + conteúdo autoritativo do Mural — consumido pelo `hub` ao publicar. */
  showcasePayload: GetShowcasePayloadService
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
        ({ body }) => deps.accessCheck.execute(body.userId, body.courseRefs, body.profileId),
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
      // O hub re-valida a elegibilidade aqui (não confia no corpo da publicação): acesso
      // pela CONTA (`accountId`), entrega pelo PERFIL (`userId`). **`privileged` HONRADO**
      // (07/2026): o hub deriva o papel do header confiável do gateway e o repassa; equipe
      // (superadmin/admin/staff) publica no Mural p/ TESTAR o fluxo inteiro — CONSISTENTE
      // com a rota de aluno `showcase-payload` (que já honra `isPrivilegedActor`) e com a
      // chave-mestra virtual da equipe. Aluno comum NUNCA vem com `privileged=true` (o papel
      // é do gateway); a rota é S2S (x-internal-token), inalcançável por quem forjaria o param.
      .get(
        '/showcase-eligibility',
        ({ query }) =>
          deps.showcasePayload.execute(
            // S2S do hub ainda sem o contexto atestado do aluno: só lê a trava (troca na área E5).
            {
              legacy: { userId: query.userId, accountId: query.accountId },
              privileged: query.privileged === 'true',
            },
            query.userId,
            query.lessonId,
            query.blockId,
            query.privileged === 'true',
            query.accountId,
          ),
        { query: ShowcaseEligibilityQuery },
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
