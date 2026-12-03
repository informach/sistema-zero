import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import { CREATOR_SHOWCASE_SLUGS, creatorCommunityAccessRef } from '@sistemazero/core/creations'
import type { FamilyTier } from '@sistemazero/core/family-tier'
import type { InstitutionLinkClaim } from '@sistemazero/core/institutions'
import type { AccessConfig } from '../../domain/access/access-config'
import type { InstitutionWallRepository } from '../../domain/ports/institution-wall-repository.port'
import type { MembersGateway } from '../../domain/ports/members-gateway.port'
import {
  institutionWallAccess,
  NO_WALL_ACCESS,
  studentWallLink,
  type WallAccess,
} from '../../domain/space/institution-wall'
import type { Audience, Channel, Space } from '../../domain/space/space'
import type { MicroCache } from '../../infrastructure/cache/micro-cache'

/** Ator resolvido dos headers `X-Auth-User-*` injetados pelo gateway. */
export interface Actor {
  /** Claims originais verificadas na borda; Members revalida a sessão antes de usar. */
  learningActor?: LearningDeliveryActor
  /** Trusted Kids context; absent on adult account sessions. */
  kidsContext?: boolean
  /** Identidade de DADOS: autor de tópicos/comentários, reações, "novidades". Em
   *  sessão de perfil (estilo Netflix) é o PERFIL de criança (x-auth-user-id). */
  userId: string
  /** Conta do responsável para resolver o ACESSO (matrícula). Em sessão de perfil é
   *  o `x-auth-account-id`; fora dela cai no próprio `userId` (a conta É o id). */
  accountId: string
  /** Primeiro nome do AUTOR (perfil de criança) — do header confiável `x-auth-profile-name`
   *  (injetado pelo gateway da claim `pfl.name`), cai no nome da conta. Usado na vitrine
   *  (Mural) como `authorDisplayName` — NUNCA vindo do corpo da requisição. */
  displayName: string
  /** Perfil do autor é PÚBLICO (opt-in dos pais — header `x-auth-profile-public`). Snapshot
   *  no create do tópico/comentário p/ a UI decidir se o nome vira link p/ o perfil público. */
  profilePublic: boolean
  role: string | undefined
  status: string | undefined
  /** Equipe interna (superadmin/admin/staff): bypass total de acesso. */
  privileged: boolean
  /**
   * Os vínculos com instituições (lote 17), do cabeçalho `x-auth-institutions` que a borda escreve
   * a partir do token (o que o navegador manda com esse nome é removido). Na sessão de perfil são
   * os da criança (`aluno`); na da conta, os de quem trabalha na instituição; no suporte, nenhum.
   * O espaço vem do vínculo, nunca do navegador (regra 14.1).
   */
  institutions: readonly InstitutionLinkClaim[]
}

interface CourseAccess {
  granted: Set<string>
  hasMaster: boolean
  hasMasterKids: boolean
  /** Chaves de comunidade ativas do ator (entitlement `community`). */
  communities: Set<string>
  /** A chave dos pais do Clube (lote 17), só quando o access-check foi com o perfil. */
  clube?: boolean
  /** O degrau da conta (lote 12; lido pelo `GET /hub/my-walls`, lote 17). Ausente = members antigo. */
  fullPlan?: boolean
  familyTier?: FamilyTier
}

/** O que a conta tem nas refs de comunidade pedidas (`accountCommunityAccess`). */
export interface AccountCommunityAccess {
  communities: ReadonlySet<string>
  hasMasterKids: boolean
  fullPlan?: boolean
  familyTier?: FamilyTier
}

export interface SpaceAccessDecision {
  accessible: boolean
  unavailable: boolean
  canInteract: boolean
  /** O Clube fechado pela chave dos pais (lote 17, regra adotada 71): o detalhe vira o teaser. */
  lockReason?: 'parent'
}

const MURAL_SLUG = 'mural-dos-criadores'
const MURAL_FULL_ACCESS = 'mural-dos-criadores'
const MURAL_VISITOR_ACCESS = 'mural-dos-criadores-visitante'
/**
 * Mural ADULTO (20/10/2026): mesma política de visita do Kids, com as chaves adultas
 * (`adult-mural-dos-criadores` pleno, `adult-mural-dos-criadores-visitante` só leitura) sobre a
 * Mostra `mural-dos-criadores-adulto`. A visita nunca vale no Mural do outro público.
 */
const ADULT_MURAL_SLUG = CREATOR_SHOWCASE_SLUGS.adult
const ADULT_MURAL_FULL_ACCESS = creatorCommunityAccessRef(MURAL_FULL_ACCESS, 'adult')
const ADULT_MURAL_VISITOR_ACCESS = creatorCommunityAccessRef(MURAL_VISITOR_ACCESS, 'adult')
/** O Clube dos Criadores Kids: o servidor que a chave dos pais fecha (lote 17). */
export const CLUBE_KIDS_SLUG = 'clube-dos-criadores'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type AccessRefs = {
  courseRefs: string[]
  communityRefs: string[]
}

/** Acesso "vazio" (nenhum espaço gated pra resolver). */
const NO_COURSE_ACCESS: CourseAccess = {
  granted: new Set<string>(),
  hasMaster: false,
  hasMasterKids: false,
  communities: new Set<string>(),
}

/**
 * Decide se um ator enxerga um servidor/canal. Ordem: mural de instituição (a regra do vínculo,
 * lote 17, ANTES de tudo) → staff bypass → public → role_gated → course_gated (S2S no members,
 * com micro-cache). O CANAL faz AND com o SPACE (só estreita, nunca amplia — invariante de
 * segurança); canal sem accessConfig herda o veredito do space.
 */
export class AccessResolutionService {
  constructor(
    private readonly members: MembersGateway,
    private readonly cache: MicroCache<CourseAccess>,
    /** Participantes do mural da clínica (lote 17). Ausente = ninguém participa (fechado). */
    private readonly walls?: InstitutionWallRepository,
    /** Micro-cache do participante (`wall:<espaço>:<perfil>`), TTL do `accessCacheTtlMs`. */
    private readonly wallCache?: MicroCache<boolean>,
  ) {}
  private async liveMural(actor: Actor): Promise<boolean> {
    try {
      return await this.members.getLiveMuralAccess(actor.userId, actor.accountId)
    } catch {
      return false
    }
  }
  private isMural(space: Space) {
    return (
      space.slug === MURAL_SLUG &&
      space.audience === 'kids' &&
      space.accessConfig.visibility === 'community_gated' &&
      Boolean(space.accessConfig.communities?.includes(MURAL_FULL_ACCESS))
    )
  }

  // ── O mural de cada instituição (lote 17) ─────────────────────────────────

  /**
   * Na clínica, o perfil está em `wall_participants` daquele servidor? Só pergunta ao banco quem
   * tem o vínculo de aluno daquela instituição. Falha na leitura = fechado (não participa).
   */
  private async wallParticipant(actor: Actor, space: Space): Promise<boolean> {
    if (space.institution?.kind !== 'clinica' || !this.walls) return false
    if (!studentWallLink(space, actor.institutions) || !UUID_PATTERN.test(actor.userId))
      return false
    const key = `wall:${space.id}:${actor.userId}`
    const cached = this.wallCache?.get(key)
    if (cached !== undefined) return cached
    try {
      const value = await this.walls.isParticipant(space.id, actor.userId)
      this.wallCache?.set(key, value)
      return value
    } catch {
      return false
    }
  }

  /**
   * O que o ator pode no mural da instituição (a regra pura de `institution-wall.ts`), com o
   * participante lido do banco. Fora de mural de instituição: nada.
   */
  async wallAccess(actor: Actor, space: Space, channel?: Channel | null): Promise<WallAccess> {
    if (!space.institution) return NO_WALL_ACCESS
    return institutionWallAccess({
      space,
      channel: channel ?? null,
      links: actor.institutions,
      participant: await this.wallParticipant(actor, space),
      privileged: actor.privileged,
    })
  }

  /**
   * O access-check da CONTA nas refs de comunidade pedidas, pelo MESMO micro-cache da leitura (lote
   * 17: a guarda do Mural dos Criadores e o degrau em `GET /hub/my-walls`, que o Kids lê em toda
   * página). Lança se o members falhar: quem chama decide (fechado).
   */
  async accountCommunityAccess(
    actor: Actor,
    communityRefs: string[],
  ): Promise<AccountCommunityAccess> {
    const access = await this.resolveCourseAccess(actor.accountId, [], communityRefs)
    return {
      communities: access.communities,
      hasMasterKids: access.hasMasterKids,
      ...(access.fullPlan === undefined ? {} : { fullPlan: access.fullPlan }),
      ...(access.familyTier === undefined ? {} : { familyTier: access.familyTier }),
    }
  }

  /** Apaga o micro-cache dos participantes do servidor (o processo que recebeu a sincronização). */
  invalidateWall(spaceId: string): void {
    this.wallCache?.invalidatePrefix(`wall:${spaceId}:`)
  }

  /**
   * Clínica: os posts e os comentários só de quem participa AGORA (regra adotada 61). Devolve o
   * servidor a filtrar, ou `null` quando não há filtro (outro mural, ou a equipe).
   */
  participantsFilter(actor: Actor, space: Space): string | null {
    return space.institution?.kind === 'clinica' && !actor.privileged ? space.id : null
  }

  /**
   * O autor de um conteúdo aparece para o ator? Na clínica, só o participante de agora; nos
   * outros espaços, sempre. A equipe vê tudo.
   */
  async isAuthorVisible(actor: Actor, space: Space, authorId: string): Promise<boolean> {
    if (this.participantsFilter(actor, space) === null) return true
    if (!this.walls || !UUID_PATTERN.test(authorId)) return false
    const key = `wall:${space.id}:${authorId}`
    const cached = this.wallCache?.get(key)
    if (cached !== undefined) return cached
    try {
      const value = await this.walls.isParticipant(space.id, authorId)
      this.wallCache?.set(key, value)
      return value
    } catch {
      return false
    }
  }

  // ── A chave dos pais do Clube (lote 17, regra adotada 71) ─────────────────

  /** O perfil a conferir: só no Clube Kids, na sessão de perfil Kids e fora da equipe. */
  private clubeProfile(actor: Actor, space: Space): string | undefined {
    return space.slug === CLUBE_KIDS_SLUG &&
      space.audience === 'kids' &&
      actor.kidsContext === true &&
      !actor.privileged
      ? actor.userId
      : undefined
  }

  /**
   * A chave do Clube está desligada para esta criança? Uma ida SÓ do Clube (as refs dele com o
   * perfil), para a lista de espaços e o sino (`GET /hub/my-threads`): sem a resposta do members,
   * fecha o Clube (nunca um tópico a mais) e nada além dele.
   */
  async clubeClosed(actor: Actor, space: Space): Promise<boolean> {
    const profileId = this.clubeProfile(actor, space)
    if (!profileId) return false
    try {
      const access = await this.resolveCourseAccess(
        actor.accountId,
        [],
        space.accessConfig.communities ?? [],
        profileId,
      )
      return access.clube === false
    } catch {
      return true
    }
  }

  private collectAccessRefs(
    items: Array<Pick<AccessConfig, 'visibility' | 'courses' | 'communities'>>,
  ): AccessRefs {
    const courseRefs = new Set<string>()
    const communityRefs = new Set<string>()
    for (const item of items) {
      if (item.visibility === 'course_gated') {
        for (const course of item.courses) courseRefs.add(course)
      }
      if (item.visibility === 'community_gated') {
        for (const community of item.communities ?? []) communityRefs.add(community)
      }
    }
    return { courseRefs: [...courseRefs], communityRefs: [...communityRefs] }
  }

  /**
   * O presente de indicação amplia apenas a LEITURA do Mural, nunca a escrita. Kids e adulto têm
   * a mesma regra, cada um com a sua chave de visita; a escrita usa o `accessConfig` persistido.
   */
  private readConfig(space: Space): AccessConfig {
    const config = space.accessConfig
    if (config.visibility !== 'community_gated') return config
    if (space.slug === MURAL_SLUG && config.communities?.includes(MURAL_FULL_ACCESS))
      return { ...config, communities: [...config.communities, MURAL_VISITOR_ACCESS] }
    if (
      space.slug === ADULT_MURAL_SLUG &&
      space.audience === 'adult' &&
      config.communities?.includes(ADULT_MURAL_FULL_ACCESS)
    )
      return { ...config, communities: [...config.communities, ADULT_MURAL_VISITOR_ACCESS] }
    return config
  }

  /**
   * Anota cada servidor com `accessible` numa só ida ao members (batch dos
   * courseRefs) — SEM filtrar. A listagem decide se mostra um inacessível como
   * "bloqueado" (teaser) ou se o esconde.
   */
  async resolveSpaceVisibility(
    actor: Actor,
    spaces: Space[],
  ): Promise<{ space: Space; accessible: boolean; canInteract: boolean }[]> {
    if (actor.privileged)
      return spaces.map((space) => ({ space, accessible: true, canInteract: true }))
    // O mural de instituição decide pelo vínculo (lote 17); os outros, pelo `accessConfig`.
    const plain = spaces.filter((s) => !s.institution)
    const { courseRefs, communityRefs } = this.collectAccessRefs(
      plain.map((s) => this.readConfig(s)),
    )
    // Espaços community_gated também precisam do access-check (ele devolve as
    // `communities` do ator; `courseRefs` pode ficar vazio nesse caso).
    const needsAccess = plain.some(
      (s) =>
        s.accessConfig.visibility === 'course_gated' ||
        s.accessConfig.visibility === 'community_gated',
    )
    // O lote de sempre, SEM o perfil: a chave dos pais do Clube vai numa ida à parte (abaixo), e
    // a falha ao ler as chaves só fecha o Clube, nunca os outros espaços da lista.
    const access = needsAccess
      ? await this.resolveCourseAccessFailClosed(actor.accountId, courseRefs, communityRefs)
      : NO_COURSE_ACCESS
    const clube = plain.find((s) => this.clubeProfile(actor, s) !== undefined)
    const clubeOff = clube ? await this.clubeClosed(actor, clube) : false
    const liveMural = plain.some((space) => this.isMural(space)) && (await this.liveMural(actor))
    return Promise.all(
      spaces.map(async (space) => {
        if (space.institution) {
          const wall = await this.wallAccess(actor, space)
          return { space, accessible: wall.read, canInteract: wall.interact }
        }
        const parentOff = this.clubeProfile(actor, space) !== undefined && clubeOff
        return {
          space,
          accessible:
            !parentOff &&
            ((this.isMural(space) && liveMural) ||
              this.evaluate(this.readConfig(space), actor, space.audience, access)),
          canInteract:
            !parentOff &&
            ((this.isMural(space) && liveMural) ||
              this.evaluate(space.accessConfig, actor, space.audience, access)),
        }
      }),
    )
  }

  /** Filtra uma LISTA de servidores numa só ida ao members (batch dos courseRefs). */
  async filterVisibleSpaces(actor: Actor, spaces: Space[]): Promise<Space[]> {
    const annotated = await this.resolveSpaceVisibility(actor, spaces)
    return annotated.filter((a) => a.accessible).map((a) => a.space)
  }

  async canAccessSpace(actor: Actor, space: Space): Promise<boolean> {
    if (space.institution) return (await this.wallAccess(actor, space)).read
    if (actor.privileged) return true
    if (this.isMural(space) && (await this.liveMural(actor))) return true
    return this.evaluateWithFetch(this.readConfig(space), actor, space)
  }

  async canInteractSpace(actor: Actor, space: Space): Promise<boolean> {
    if (space.institution) return (await this.wallAccess(actor, space)).interact
    if (actor.privileged) return true
    if (this.isMural(space) && (await this.liveMural(actor))) return true
    return this.evaluateWithFetch(space.accessConfig, actor, space)
  }

  /**
   * Variante para o DETALHE do servidor: diferencia "sem acesso" de "não consegui
   * verificar". A listagem segue fail-closed para não derrubar espaços públicos.
   */
  async decideSpaceAccess(actor: Actor, space: Space): Promise<SpaceAccessDecision> {
    if (space.institution) {
      const wall = await this.wallAccess(actor, space)
      return { accessible: wall.read, canInteract: wall.interact, unavailable: false }
    }
    if (actor.privileged) return { accessible: true, unavailable: false, canInteract: true }
    if (this.isMural(space) && (await this.liveMural(actor)))
      return { accessible: true, unavailable: false, canInteract: true }
    const readConfig = this.readConfig(space)
    if (readConfig.visibility === 'course_gated' || readConfig.visibility === 'community_gated') {
      try {
        const access = await this.resolveCourseAccess(
          actor.accountId,
          readConfig.visibility === 'course_gated' ? readConfig.courses : [],
          readConfig.visibility === 'community_gated' ? (readConfig.communities ?? []) : [],
          this.clubeProfile(actor, space),
        )
        // A chave dos pais desligada fecha o Clube inteiro (ver e escrever).
        if (this.clubeProfile(actor, space) && access.clube === false)
          return { accessible: false, canInteract: false, unavailable: false, lockReason: 'parent' }
        return {
          accessible: this.evaluate(readConfig, actor, space.audience, access),
          canInteract: this.evaluate(space.accessConfig, actor, space.audience, access),
          unavailable: false,
        }
      } catch {
        return { accessible: false, canInteract: false, unavailable: true }
      }
    }
    const accessible = this.evaluate(readConfig, actor, space.audience, NO_COURSE_ACCESS)
    return { accessible, canInteract: accessible, unavailable: false }
  }

  async canAccessChannel(actor: Actor, space: Space, channel: Channel): Promise<boolean> {
    if (space.institution) {
      // A regra do vínculo decide o canal (o segmento na escola); o `accessConfig` do canal, se
      // houver, ainda só estreita.
      if (!(await this.wallAccess(actor, space, channel)).read) return false
      if (actor.privileged || !channel.accessConfig) return true
      return this.evaluateWithFetch(channel.accessConfig, actor, space)
    }
    if (!(await this.canAccessSpace(actor, space))) return false
    if (actor.privileged) return true
    // Canal sem accessConfig herda o space (já aprovado acima).
    if (!channel.accessConfig) return true
    return this.evaluateWithFetch(channel.accessConfig, actor, space)
  }

  async canInteractChannel(actor: Actor, space: Space, channel: Channel): Promise<boolean> {
    if (space.institution) {
      if (!(await this.wallAccess(actor, space, channel)).interact) return false
      if (actor.privileged || !channel.accessConfig) return true
      return this.evaluateWithFetch(channel.accessConfig, actor, space)
    }
    if (!(await this.canInteractSpace(actor, space))) return false
    if (actor.privileged || !channel.accessConfig) return true
    return this.evaluateWithFetch(channel.accessConfig, actor, space)
  }

  /** Filtra os canais de um servidor visível (o space já foi liberado pelo chamador). */
  async filterVisibleChannels(actor: Actor, space: Space, channels: Channel[]): Promise<Channel[]> {
    let candidates = channels
    if (space.institution) {
      // Escola: só o canal do segmento do ano do vínculo (sem ano, nenhum). Uma leitura só do
      // participante (a clínica) vale para todos os canais.
      const participant = await this.wallParticipant(actor, space)
      candidates = channels.filter(
        (channel) =>
          institutionWallAccess({
            space,
            channel,
            links: actor.institutions,
            participant,
            privileged: actor.privileged,
          }).read,
      )
    }
    if (actor.privileged) return candidates
    const gated = candidates.filter(
      (c) =>
        c.accessConfig?.visibility === 'course_gated' ||
        c.accessConfig?.visibility === 'community_gated',
    )
    const needsAccess = gated.length > 0
    const { courseRefs, communityRefs } = this.collectAccessRefs(
      gated
        .map((c) => c.accessConfig)
        .filter((c): c is AccessConfig => c !== null && c !== undefined),
    )
    const access = needsAccess
      ? await this.resolveCourseAccessFailClosed(actor.accountId, courseRefs, communityRefs)
      : NO_COURSE_ACCESS
    return candidates.filter(
      (c) => !c.accessConfig || this.evaluate(c.accessConfig, actor, space.audience, access),
    )
  }

  // ── internos ──────────────────────────────────────────────────────────────
  private async evaluateWithFetch(
    access: AccessConfig,
    actor: Actor,
    space: Space,
  ): Promise<boolean> {
    if (access.visibility === 'course_gated' || access.visibility === 'community_gated') {
      // Acesso pela CONTA (sessão de perfil → x-auth-account-id); autoria pelo userId.
      // community_gated usa `access.communities` para entitlement `community`.
      const profileId = this.clubeProfile(actor, space)
      const ca = await this.resolveCourseAccessFailClosed(
        actor.accountId,
        access.visibility === 'course_gated' ? access.courses : [],
        access.visibility === 'community_gated' ? (access.communities ?? []) : [],
        profileId,
      )
      // Lote 17: a chave dos pais desligada fecha o Clube Kids (só o `false` explícito).
      if (profileId && ca.clube === false) return false
      return this.evaluate(access, actor, space.audience, ca)
    }
    return this.evaluate(access, actor, space.audience, NO_COURSE_ACCESS)
  }

  /** Avaliação PURA dado o resultado de acesso a cursos já carregado. */
  private evaluate(
    access: AccessConfig,
    actor: Actor,
    audience: Audience,
    courseAccess: CourseAccess,
  ): boolean {
    switch (access.visibility) {
      case 'public':
        return true
      case 'role_gated':
        return actor.role !== undefined && access.roles.includes(actor.role)
      case 'course_gated':
        return (
          access.courses.some((c) => courseAccess.granted.has(c)) ||
          // Cada chave-mestra cobre só a SUA vitrine (regra do members):
          // `all_courses` na adult, `all_kids_courses` na kids.
          (courseAccess.hasMaster && audience === 'adult') ||
          (courseAccess.hasMasterKids && audience === 'kids')
        )
      case 'community_gated':
        // Tem o acesso de ALGUMA das comunidades exigidas (entitlement `community`).
        return (access.communities ?? []).some((c) => courseAccess.communities.has(c))
    }
  }

  private async resolveCourseAccess(
    userId: string,
    courseRefs: string[],
    communityRefs: string[],
    /** Lote 17: o perfil da criança (a chave dos pais do Clube), na chave do micro-cache. */
    profileId?: string,
  ): Promise<CourseAccess> {
    const orderedCourses = [...new Set(courseRefs)].sort()
    const orderedCommunities = [...new Set(communityRefs)].sort()
    const key = `${userId}|p=${profileId ?? ''}|c=${orderedCourses.join(',')}|m=${orderedCommunities.join(',')}`
    const cached = this.cache.get(key)
    if (cached) return cached
    const res = await this.members.checkAccess(
      userId,
      orderedCourses,
      orderedCommunities,
      profileId,
    )
    const value: CourseAccess = {
      granted: new Set(res.granted),
      hasMaster: res.hasMaster,
      hasMasterKids: res.hasMasterKids,
      communities: new Set(res.communities),
      ...(typeof res.clube === 'boolean' ? { clube: res.clube } : {}),
      ...(typeof res.fullPlan === 'boolean' ? { fullPlan: res.fullPlan } : {}),
      ...(res.familyTier ? { familyTier: res.familyTier } : {}),
    }
    this.cache.set(key, value)
    return value
  }

  private async resolveCourseAccessFailClosed(
    userId: string,
    courseRefs: string[],
    communityRefs: string[],
    profileId?: string,
  ): Promise<CourseAccess> {
    try {
      return await this.resolveCourseAccess(userId, courseRefs, communityRefs, profileId)
    } catch {
      // Fail-closed: uma falha transitória no members não libera conteúdo gated,
      // mas também não derruba espaços públicos/role_gated na mesma resposta.
      return NO_COURSE_ACCESS
    }
  }

  /** Invalida o cache de um usuário (webhook de grant). */
  invalidate(userId: string): void {
    this.cache.invalidateUser(userId)
  }
}
