import { ValidationError } from '@sistemazero/core/errors'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { Elysia, t } from 'elysia'
import type { ArchiveProfileService } from '../../../application/profiles/archive-profile.service'
import type { CreateProfileService } from '../../../application/profiles/create-profile.service'
import type { ExitProfileSessionService } from '../../../application/profiles/exit-profile-session.service'
import type { GetPublicProfileService } from '../../../application/profiles/get-public-profile.service'
import type { ListProfilesService } from '../../../application/profiles/list-profiles.service'
import type { ListSiblingsService } from '../../../application/profiles/list-siblings.service'
import type { SelectProfileService } from '../../../application/profiles/select-profile.service'
import type { UpdateProfileDetailsService } from '../../../application/profiles/update-profile.service'
import { VOICE_INPUT_PARENT_ONLY_MESSAGE } from '../../../application/profiles/voice-input.policy'
import { SchoolSessionProfileError } from '../../../domain/session/session-app.errors'
import { KidsContextForbiddenError } from '../../../domain/study-access/errors'
import {
  type AuthContext,
  isPrivilegedRole,
  resolveClientIp,
  resolveGatewayActor,
  resolveGatewayGuardianAuthRecent,
  resolveGatewayKidsContext,
} from '../auth'
import {
  CreateProfileBody,
  ExitProfileSessionBody,
  ProfileIdParams,
  SelectProfileSessionBody,
  UpdateProfileBody,
} from '../dtos'
import { requireInternalToken } from '../internal-auth'

export interface ProfilesRoutesDeps {
  listProfiles: ListProfilesService
  /** Os irmãos na sessão de perfil (só id e nome; o jogo põe o nome nos recordes e visitas). */
  listSiblings: ListSiblingsService
  createProfile: CreateProfileService
  updateProfile: UpdateProfileDetailsService
  archiveProfile: ArchiveProfileService
  selectProfile: SelectProfileService
  exitProfileSession: ExitProfileSessionService
  getPublicProfile: GetPublicProfileService
  trustProxy: boolean
  trustedProxyHops: number
  /**
   * `AUTH_INTERNAL_TOKEN` — o gateway o injeta (prova de origem). Sem ele os
   * `X-Auth-User-*`/`x-auth-account-id` seriam forjáveis por quem alcançasse o
   * serviço direto na rede interna.
   */
  internalToken: string | undefined
}

/**
 * Perfis (estilo Netflix) + ciclo da SESSÃO de perfil. Duas posturas de guarda:
 * - **Gestão** (criar/editar/arquivar): exige sessão da CONTA — RECUSA sessão de
 *   perfil (a criança não mexe na grade). Detecta a sessão de perfil pela presença
 *   do `x-auth-account-id` (o gateway só o injeta quando o token tem a claim `pfl`).
 * - **Entrar/trocar de perfil e listar**: aceita AMBAS as sessões (um clique, sem
 *   PIN). O `accountUserId` é o `x-auth-account-id` (sessão de perfil) OU o
 *   `x-auth-user-id` (sessão da conta).
 * - **Sair do perfil** (`/profile-session/exit`): volta à conta, gateado pela senha.
 */
export function profilesRoutes(deps: ProfilesRoutesDeps) {
  const clientIp = (ctx: AuthContext): string =>
    resolveClientIp(ctx, deps.trustProxy, deps.trustedProxyHops)

  // Prova de origem (gateway) + ator ativo. Devolve a identidade efetiva do token. A sessão do
  // crachá da escola (E5) não tem conta: o `x-auth-user-id` dela é o perfil do aluno, nunca a dona
  // dos perfis. Nenhuma rota de perfil a aceita.
  const ensureOrigin = (headers: Record<string, string | undefined>) => {
    requireInternalToken(headers, deps.internalToken)
    if (resolveGatewayKidsContext(headers)?.kind === 'school') throw new KidsContextForbiddenError()
    const actor = resolveGatewayActor(headers)
    if (!actor) throw new UnauthorizedError('Identidade do gateway ausente')
    if (actor.status !== 'active') throw new ForbiddenError('Conta sem acesso (status)')
    return actor
  }

  // Conta dona, aceitando AMBAS as sessões (perfil → x-auth-account-id; conta → id).
  const accountContext = (headers: Record<string, string | undefined>): string => {
    ensureOrigin(headers)
    const account = headers['x-auth-account-id']?.trim()
    return account && account.length > 0 ? account : (headers['x-auth-user-id'] as string).trim()
  }

  // Gestão: exige sessão da CONTA (sem `pfl`). Sessão de perfil → 403 (área dos pais).
  // Devolve o ATOR (id + role) — o role decide o teto de perfis (equipe = ilimitado).
  const requireAccountSession = (headers: Record<string, string | undefined>) => {
    const actor = ensureOrigin(headers)
    if (headers['x-auth-account-id']?.trim()) {
      throw new ForbiddenError('Gerencie os perfis na área dos pais (saia do perfil primeiro)')
    }
    return actor
  }

  // Edição de UM perfil: a CONTA edita qualquer perfil dela; a sessão de PERFIL edita
  // SÓ o próprio (auto-serviço da criança — nome/foto/telefone). O alvo precisa ser o
  // perfil ATIVO (`x-auth-user-id` = sub); editar o perfil de um IRMÃO → 403. Criar/
  // arquivar seguem só da conta (`requireAccountSession`). Devolve o accountUserId dono
  // (o serviço ainda confere `belongsTo`). Espelha o `accountContext`, mas com o trava
  // do "só o próprio" na sessão de perfil.
  const ownProfileEditContext = (
    headers: Record<string, string | undefined>,
    targetProfileId: string,
  ): string => {
    const actor = ensureOrigin(headers)
    const accountId = headers['x-auth-account-id']?.trim()
    if (accountId) {
      if (targetProfileId !== actor.id) {
        throw new ForbiddenError('Você só pode editar o seu próprio perfil')
      }
      return accountId
    }
    return actor.id
  }

  // Sessão do RESPONSÁVEL (a regular própria do adulto, o portador único de
  // `resolveGatewayGuardianSession`): a autenticação tem até 15 min? A
  // hora vem de `x-auth-session-auth-time`; ausente ou ilegível vale como login antigo e a
  // pessoa confirma a identidade em `POST /auth/session/step-up`. `undefined` só onde não há
  // responsável declarado: sessão de perfil (a criança edita o próprio perfil), suporte,
  // desktop e chamada sem SID regular, que seguem sem a exigência. Arquivar, mudar nascimento
  // ou perfil público e LIGAR a fala pedem o MESMO "entre de novo" (`PARENT_REAUTH_REQUIRED`)
  // das ações de aparelho.
  const parentAuthRecent = (headers: Record<string, string | undefined>) =>
    resolveGatewayGuardianAuthRecent(headers)
  // Qualquer header `x-auth-kids-*` vale como contexto Kids (também o `parent` antigo, que o Core
  // não lê mais): a seleção e a saída de perfil antigas falham fechadas.
  const kidsContext = (headers: Record<string, string | undefined>) =>
    resolveGatewayKidsContext(headers)?.kind ??
    (Object.keys(headers).some((key) => key.toLowerCase().startsWith('x-auth-kids-'))
      ? 'unknown'
      : null)
  // Sessão de SUPORTE: o gateway injeta o ATOR (claim `act.sub`) em `x-auth-impersonator-id`.
  // A equipe pode desligar a fala da criança, nunca ligar (consentimento é dos pais); o id
  // do ator real assina a mudança na trilha do consentimento. `null` = os responsáveis.
  const impersonatorId = (headers: Record<string, string | undefined>) =>
    headers['x-auth-impersonator-id']?.trim() || null

  return (
    new Elysia({ prefix: '/auth' })
      .get('/profiles', ({ headers }) =>
        deps.listProfiles.execute(accountContext(headers), {
          includePending: !headers['x-auth-account-id']?.trim(),
        }),
      )
      .post(
        '/profiles',
        async ({ headers, body, set }) => {
          const actor = requireAccountSession(headers)
          const profile = await deps.createProfile.execute({
            requestId: body.requestId,
            accountUserId: actor.id,
            // Equipe interna (superadmin/admin/staff) cria perfis ILIMITADOS p/ testar.
            privileged: isPrivilegedRole(actor.role),
            name: body.name,
            publicNickname: body.publicNickname,
            avatarUrl: body.avatarUrl,
            whatsapp: body.whatsapp,
            // Data de nascimento só entra na CRIAÇÃO pela conta (rota já é parent-only).
            birthDate: body.birthDate,
            // Idem: o opt-in de perfil público na criação é parent-only por construção.
            publicProfileEnabled: body.publicProfileEnabled,
            // Fala ligada já na criação: login recente do responsável e nunca pelo suporte.
            voiceInputEnabled: body.voiceInputEnabled,
            impersonatorId: impersonatorId(headers),
            parentAuthRecent: parentAuthRecent(headers),
          })
          set.status = 201
          return { profile }
        },
        { body: CreateProfileBody },
      )
      .patch(
        '/profiles/:id',
        async ({ headers, params, body }) => {
          // A criança edita o PRÓPRIO perfil (sessão de perfil: apelido e telefone); a conta
          // edita qualquer um. O nome completo (privado, vai no certificado) é só dos pais.
          const accountUserId = ownProfileEditContext(headers, params.id)
          if (body.name !== undefined && headers['x-auth-account-id']?.trim())
            throw new ForbiddenError('O nome completo só pode ser alterado pelo responsável')
          // Data de nascimento é EDITÁVEL SÓ PELOS PAIS (sessão da conta). Numa sessão
          // de perfil (a criança) o gateway injeta `x-auth-account-id` → recusa a alteração.
          if (body.birthDate !== undefined && headers['x-auth-account-id']?.trim()) {
            throw new ForbiddenError('A data de nascimento só pode ser editada pelos responsáveis')
          }
          // Visibilidade pública: idem (segurança infantil — opt-in só dos pais).
          if (body.publicProfileEnabled !== undefined && headers['x-auth-account-id']?.trim()) {
            throw new ForbiddenError(
              'A visibilidade do perfil só pode ser alterada pelos responsáveis',
            )
          }
          // Fala da criança: idem (consentimento dos pais; a criança não liga nem desliga).
          if (body.voiceInputEnabled !== undefined && headers['x-auth-account-id']?.trim()) {
            throw new ForbiddenError(VOICE_INPUT_PARENT_ONLY_MESSAGE)
          }
          const profile = await deps.updateProfile.execute({
            profileSession: Boolean(headers['x-auth-account-id']?.trim()),
            accountUserId,
            profileId: params.id,
            name: body.name,
            publicNickname: body.publicNickname,
            avatarUrl: body.avatarUrl,
            whatsapp: body.whatsapp,
            birthDate: body.birthDate,
            publicProfileEnabled: body.publicProfileEnabled,
            voiceInputEnabled: body.voiceInputEnabled,
            impersonatorId: impersonatorId(headers),
            parentAuthRecent: parentAuthRecent(headers),
          })
          return { profile }
        },
        { body: UpdateProfileBody, params: ProfileIdParams },
      )
      .delete(
        '/profiles/:id',
        async ({ headers, params }) => {
          const accountUserId = requireAccountSession(headers).id
          await deps.archiveProfile.execute({
            accountUserId,
            profileId: params.id,
            parentAuthRecent: parentAuthRecent(headers),
          })
          return { archived: true }
        },
        { params: ProfileIdParams },
      )
      // Entrar/trocar de perfil (um clique, sem PIN) — aceita conta OU outra sessão de
      // perfil (trocar de irmão direto). Emite a sessão de perfil (o BFF troca cookies).
      .post(
        '/profiles/:id/select',
        async ({ headers, params, body, request, server }) => {
          const accountUserId = accountContext(headers)
          // Jornada única (J4b): a sessão do Escola não entra no perfil de uma criança (sair do
          // perfil abriria uma sessão do Família no lugar). O app vem do gateway (`x-auth-app`).
          if (headers['x-auth-app'] === 'escola') throw new SchoolSessionProfileError()
          return deps.selectProfile.execute({
            accountUserId,
            profileId: params.id,
            userAgent: headers['user-agent'] ?? null,
            ip: clientIp({ request, server, headers }),
            // Sessão de impersonação: o gateway injeta o ATOR (claim `act.sub`) como
            // `x-auth-impersonator-id` — propaga o vínculo p/ a sessão de perfil.
            impersonatorUserId: headers['x-auth-impersonator-id']?.trim() || null,
            refreshToken: body?.refreshToken ?? null,
            kidsContext: kidsContext(headers),
          })
        },
        { body: t.Optional(SelectProfileSessionBody), params: ProfileIdParams },
      )
      // Os irmãos da criança (Arquipélago, fase3-12): na sessão de perfil antiga (os outros perfis
      // prontos da mesma conta) ou na sessão de estudo (os da mesma família). Só id e nome; fora
      // da sessão da criança, 403.
      .get('/profile-session/siblings', ({ headers }) => {
        const actor = ensureOrigin(headers)
        // O suporte na área da criança vê só a criança autorizada, nunca os irmãos.
        if (resolveGatewayKidsContext(headers)?.kind === 'support')
          throw new ForbiddenError('Os irmãos só aparecem na sessão da criança')
        const accountUserId = headers['x-auth-account-id']?.trim()
        if (accountUserId) return deps.listSiblings.execute(accountUserId, actor.id)
        // A sessão de estudo da criança (o código do Família): os irmãos da mesma família.
        if (resolveGatewayKidsContext(headers)?.kind === 'student')
          return deps.listSiblings.executeForStudent(actor.id)
        throw new ForbiddenError('Os irmãos só aparecem na sessão da criança')
      })
      // Sair do perfil para a área dos pais — gateado pela SENHA do responsável.
      .post(
        '/profile-session/exit',
        async ({ headers, body, request, server }) => {
          ensureOrigin(headers)
          const accountUserId = headers['x-auth-account-id']?.trim()
          if (!accountUserId) throw new ValidationError('Não está em uma sessão de perfil')
          return deps.exitProfileSession.execute({
            accountUserId,
            password: body.password,
            userAgent: headers['user-agent'] ?? null,
            ip: clientIp({ request, server, headers }),
            impersonatorUserId: headers['x-auth-impersonator-id']?.trim() || null,
            refreshToken: body.refreshToken ?? null,
            kidsContext: kidsContext(headers),
          })
        },
        { body: ExitProfileSessionBody },
      )
      // Identidade PÚBLICA de um perfil (S2S — só `x-internal-token`): nome + flag de
      // visibilidade, p/ o BFF do perfil público kids. NUNCA e-mail/telefone/nascimento/
      // conta. Perfil inexistente/arquivado/privado → 404.
      .get(
        '/internal/profiles/:id/public',
        ({ headers, params }) => {
          requireInternalToken(headers, deps.internalToken)
          const actor = ensureOrigin(headers)
          const context = resolveGatewayKidsContext(headers)
          return deps.getPublicProfile.execute(
            params.id,
            context
              ? { profileId: actor.id }
              : { accountId: actor.id, privileged: isPrivilegedRole(actor.role) },
          )
        },
        { params: ProfileIdParams },
      )
  )
}
