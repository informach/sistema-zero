import { ageOnDay, parseProfileAgesRequest } from '@sistemazero/core/institutions'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { Elysia, t } from 'elysia'
import type { EnsureBuyerService } from '../../../application/ensure-buyer/ensure-buyer.service'
import type { WriteAuditLogService } from '../../../application/internal/write-audit-log/write-audit-log.service'
import type { CreatePasswordTokenService } from '../../../application/password-reset/create-password-token.service'
import type { CreateProfileService } from '../../../application/profiles/create-profile.service'
import type { ProfileRepository } from '../../../domain/ports/profile-repository.port'
import type { UserRepository } from '../../../domain/ports/user-repository.port'
import { UserNotActiveError, UserNotFoundError } from '../../../domain/user/user.errors'
import {
  BatchGetUsersBody,
  CreatePasswordTokenBody,
  EnsureBuyerBody,
  InternalCreateProfileBody,
  WriteAuditBody,
} from '../dtos'
import { requireInternalToken } from '../internal-auth'

export interface InternalRoutesDeps {
  /**
   * O MESMO serviço do `POST /auth/profiles` (teto do members, admissão e consentimento), para o
   * `POST /auth/internal/profiles` do lote 14.
   */
  createProfile: Pick<CreateProfileService, 'execute'>
  createPasswordToken: CreatePasswordTokenService
  /** TTL (min) do token de 1º acesso pós-compra — LONGO (`INVITE_TOKEN_TTL_MINUTES`). */
  inviteTokenTtlMinutes: number
  ensureBuyer: EnsureBuyerService
  /** Registra ações administrativas na trilha de auditoria (emitido pelo gateway). */
  writeAuditLog: WriteAuditLogService
  /** Identidade mínima do responsável + nomes das crianças (report dos pais, S2S members). */
  users: UserRepository
  profiles: ProfileRepository
  /** `AUTH_INTERNAL_TOKEN` — injetado pelo gateway nas rotas internas (defesa em profundidade). */
  internalToken: string | undefined
}

/**
 * Rotas internas S2S (atrás do gateway, consumer HMAC + `x-internal-token`).
 * `POST /auth/internal/password-tokens`: emite o token de DEFINIÇÃO de senha do
 * 1º acesso pós-compra (o funil monta o link e envia o e-mail de boas-vindas).
 * `POST /auth/internal/ensure-buyer`: garante o usuário do comprador (novo OU
 * recorrente) e devolve o `userId` — o que destrava a concessão de acesso ao
 * comprador recorrente. Tudo só trafega S2S — nunca chega ao browser por aqui.
 */
export function internalRoutes(deps: InternalRoutesDeps) {
  return (
    new Elysia({ prefix: '/auth/internal' })
      // Lote 14 (Famílias e Escolas): o serviço `institutions` cria o perfil da criança inscrita
      // pelo código, depois do pagamento. O MESMO `CreateProfileService` do `POST /auth/profiles`:
      // teto do members (sem privilégio de equipe), admissão e consentimento de sempre (perfil
      // público e fala nascem desligados). Idempotente pelo `requestId` (o id da inscrição):
      // repetir devolve o mesmo perfil, 201 também; com outros dados → 409
      // `PROFILE_CREATION_CONFLICT`.
      .post(
        '/profiles',
        async ({ body, headers, set }) => {
          requireInternalToken(headers, deps.internalToken)
          set.headers['cache-control'] = 'private, no-store'
          const [account] = await deps.users.listByIds([body.accountId])
          if (!account) throw new UserNotFoundError()
          // `USER_NOT_ACTIVE` (403): o institutions só trata como definitivo o código conhecido.
          if (account.status !== 'active') {
            throw new UserNotActiveError('A conta não pode mais criar perfis')
          }
          const profile = await deps.createProfile.execute({
            requestId: body.requestId,
            accountUserId: account.id,
            privileged: false,
            name: body.name,
            birthDate: body.birthDate,
            impersonatorId: null,
          })
          set.status = 201
          return { profile: { id: profile.id, name: profile.fullName ?? body.name } }
        },
        { body: InternalCreateProfileBody },
      )
      .post(
        '/staff-directory',
        async ({ body, headers, set }) => {
          requireInternalToken(headers, deps.internalToken)
          set.headers['cache-control'] = 'private, no-store'
          const users =
            'ids' in body
              ? await deps.users.listByIds([...new Set(body.ids)])
              : (
                  await Promise.all(
                    (['staff', 'admin', 'superadmin'] as const).map((role) =>
                      deps.users.list({
                        q: body.query,
                        role,
                        status: 'active',
                        limit: 20,
                        offset: 0,
                      }),
                    ),
                  )
                ).flatMap((page) => page.users)
          return users.map((user) => ({
            id: user.id,
            name: `${user.firstName} ${user.lastName}`.trim(),
            active:
              user.status === 'active' && ['staff', 'admin', 'superadmin'].includes(user.role),
          }))
        },
        {
          body: t.Union([
            t.Object({ ids: t.Array(t.String({ format: 'uuid' }), { maxItems: 100 }) }),
            t.Object({ query: t.String({ minLength: 2, maxLength: 100 }) }),
          ]),
        },
      )
      .post(
        '/profiles/ownership',
        async ({ body, headers, set }) => {
          requireInternalToken(headers, deps.internalToken)
          set.headers['cache-control'] = 'private, no-store'
          const [account] = await deps.users.listByIds([body.accountId])
          if (account?.status !== 'active') return { valid: false }
          if (body.profileId === null) return { valid: true, name: account.firstName }
          const [profile] = await deps.profiles.listActiveByIds([body.profileId])
          if (!profile || profile.accountUserId !== account.id) return { valid: false }
          // `name` segue o nome público (as oficinas); `fullName` é o nome que os pais cadastraram
          // (lote 14: a inscrição pelo código mostra a criança pelo nome na autorização).
          return { valid: true, name: profile.displayName, fullName: profile.name }
        },
        {
          body: t.Object({
            accountId: t.String({ format: 'uuid' }),
            profileId: t.Union([t.String({ format: 'uuid' }), t.Null()]),
          }),
        },
      )
      // Lote 19 (Famílias e Escolas, contrato `lote-19-area.md`, seção 7): a idade em anos de cada
      // perfil, para a área da instituição (as listas e a ficha). Só o consumidor `institutions`
      // alcança na borda. Lê pela PK (`listActiveByIds`, a mesma do `/ownership`); a idade é
      // `ageOnDay` no dia de São Paulo. Perfil arquivado, inexistente ou sem nascimento → `null`.
      // ⚠️ Nunca a data, o nome, a conta ou o apelido: só `profileId` e `age`.
      .post(
        '/profiles/ages',
        async ({ body, headers, set }) => {
          requireInternalToken(headers, deps.internalToken)
          set.headers['cache-control'] = 'private, no-store'
          const request = parseProfileAgesRequest(body)
          if (!request) {
            set.status = 400
            return { error: { code: 'VALIDATION_ERROR', message: 'Peça de 1 a 60 perfis.' } }
          }
          const found = await deps.profiles.listActiveByIds(request.profileIds)
          const today = saoPauloDayKey(new Date())
          const ages = new Map(
            found.map((profile) => [
              profile.id.toLowerCase(),
              profile.birthDate ? ageOnDay(profile.birthDate, today) : null,
            ]),
          )
          return {
            ages: request.profileIds.map((profileId) => ({
              profileId,
              age: ages.get(profileId) ?? null,
            })),
          }
        },
        { body: t.Object({ profileIds: t.Optional(t.Unknown()) }) },
      )
      .get(
        '/teacher-recipients',
        async ({ headers, query }) => {
          requireInternalToken(headers, deps.internalToken)
          const page = await deps.profiles.searchWithAccount({
            q: query.q,
            offset: query.offset ?? 0,
            limit: query.limit ?? 200,
          })
          const identities = new Map(
            (await deps.profiles.listByIds(page.items.map((p) => p.id))).map((p) => [
              p.id,
              p.displayName,
            ]),
          )
          const accounts = await deps.users.listByIds([
            ...new Set(page.items.map((p) => p.accountUserId)),
          ])
          const active = new Set(accounts.filter((a) => a.status === 'active').map((a) => a.id))
          return {
            total: page.total,
            items: page.items.flatMap((p) =>
              p.account && active.has(p.accountUserId)
                ? [
                    {
                      profileId: p.id,
                      accountId: p.accountUserId,
                      name: identities.get(p.id) ?? 'Criador(a)',
                      accountName: `${p.account.firstName} ${p.account.lastName}`.trim(),
                      accountEmail: p.account.email,
                    },
                  ]
                : [],
            ),
          }
        },
        {
          query: t.Object({
            q: t.Optional(t.String({ maxLength: 200 })),
            offset: t.Optional(t.Numeric({ minimum: 0 })),
            limit: t.Optional(t.Numeric({ minimum: 1, maximum: 200 })),
          }),
        },
      )
      .post(
        '/password-tokens',
        async ({ body, headers, set }) => {
          requireInternalToken(headers, deps.internalToken)
          const issued = await deps.createPasswordToken.execute({
            email: body.email,
            ttlMinutes: deps.inviteTokenTtlMinutes,
          })
          // Usuário inexistente/inativo → 404 (S2S; sem risco de enumeração pelo browser).
          if (!issued) throw new UserNotFoundError()
          set.status = 201
          return { token: issued.token, expiresAt: issued.expiresAt.toISOString() }
        },
        { body: CreatePasswordTokenBody },
      )
      .post(
        '/ensure-buyer',
        async ({ body, headers, set }) => {
          requireInternalToken(headers, deps.internalToken)
          const result = await deps.ensureBuyer.execute({
            email: body.email,
            password: body.password,
            firstName: body.firstName,
            lastName: body.lastName,
            phone: body.phone,
            source: body.source,
          })
          // 201 quando criou; 200 quando reaproveitou o usuário existente (recorrente).
          set.status = result.created ? 201 : 200
          return result
        },
        { body: EnsureBuyerBody },
      )
      // Trilha de auditoria: o GATEWAY emite (best-effort) após uma rota admin mutante
      // responder com sucesso. Append-only; S2S por `x-internal-token`.
      .post(
        '/audit',
        async ({ body, headers, set }) => {
          requireInternalToken(headers, deps.internalToken)
          await deps.writeAuditLog.execute({
            actorId: body.actorId,
            actorEmail: body.actorEmail,
            actorRole: body.actorRole,
            impersonatorId: body.impersonatorId,
            action: body.action,
            method: body.method,
            path: body.path,
            targetId: body.targetId,
            status: body.status,
            ip: body.ip,
            userAgent: body.userAgent,
            requestId: body.requestId,
          })
          set.status = 201
          return { recorded: true }
        },
        { body: WriteAuditBody },
      )
      // Report dos pais (S2S do MEMBERS, direto na rede interna — só o token):
      // identidade MÍNIMA do responsável por lote de contas. E-mail + primeiro
      // nome, NADA além (sem hash/role/telefone). Ids ausentes são omitidos.
      .post(
        '/users/emails',
        async ({ body, headers }) => {
          requireInternalToken(headers, deps.internalToken)
          const found = await deps.users.listByIds([...new Set(body.ids)])
          return {
            users: found.map((u) => ({
              id: u.id,
              email: u.email,
              firstName: u.firstName,
              // Criou senha OU já entrou (a senha é opcional desde 15/11/2026).
              activated: u.isActivated(),
            })),
          }
        },
        { body: BatchGetUsersBody },
      )
      // Nomes das CRIANÇAS por lote de perfis (saudação do e-mail semanal + rosto/nome
      // da liga kids). SÓ ativos, SÓ id + nome + flag PÚBLICO (opt-in dos pais) — nunca
      // foto/telefone/nascimento/conta. O `publicProfileEnabled` deixa o consumidor
      // decidir o que é clicável (link p/ o perfil público) sem um 2º round-trip.
      .post(
        '/profiles/certificate-identity',
        async ({ body, headers, set }) => {
          requireInternalToken(headers, deps.internalToken)
          set.headers['cache-control'] = 'private, no-store'
          const [account] = await deps.users.listByIds([body.accountId])
          const profile = await deps.profiles.findById(body.profileId)
          if (
            account?.status !== 'active' ||
            !profile?.isSelectable ||
            !profile.belongsTo(body.accountId)
          ) {
            set.status = 404
            return { error: { code: 'PROFILE_NOT_FOUND', message: 'Perfil não encontrado.' } }
          }
          return {
            fullName: profile.name,
            confirmed: Boolean(profile.identityConfirmedAt && profile.publicNickname),
          }
        },
        {
          body: t.Object({
            accountId: t.String({ format: 'uuid' }),
            profileId: t.String({ format: 'uuid' }),
          }),
        },
      )
      .post(
        '/profiles/batch',
        async ({ body, headers }) => {
          requireInternalToken(headers, deps.internalToken)
          const found = await deps.profiles.listActiveByIds([...new Set(body.ids)])
          return {
            profiles: found.map((p) => ({
              id: p.id,
              name: p.displayName,
              publicNickname: p.publicNickname,
              publicProfileEnabled: p.publicProfileEnabled,
            })),
          }
        },
        { body: BatchGetUsersBody },
      )
  )
}
