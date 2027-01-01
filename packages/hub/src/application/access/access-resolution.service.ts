import { type AgeBand, isAgeBand } from '@sistemazero/core/age-bands'
import { CREATOR_SHOWCASE_SLUGS, creatorCommunityAccessRef } from '@sistemazero/core/creations'
import type { FamilyTier } from '@sistemazero/core/family-tier'
import type { HubCommunityTarget } from '@sistemazero/core/hub-access'
import type { InstitutionLinkClaim } from '@sistemazero/core/institutions'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import type { AccessConfig } from '../../domain/access/access-config'
import type { HubActorIdentityContext } from '../../domain/identity/hub-actor-identity'
import {
  HubActorIdentityDeniedError,
  HubActorIdentityUnavailableError,
} from '../../domain/identity/hub-actor-identity'
import { HubInstitutionAuthorityUnavailableError } from '../../domain/identity/hub-general-context'
import type { HubAccessAuthority, HubAccessSource } from '../../domain/ports/hub-access-source.port'
import type { InstitutionWallRepository } from '../../domain/ports/institution-wall-repository.port'
import type { MembersGateway } from '../../domain/ports/members-gateway.port'
import { ValidationError } from '../../domain/shared/errors'
import { NO_WALL_ACCESS, type WallAccess } from '../../domain/space/institution-wall'
import type { Audience, Channel, Space } from '../../domain/space/space'
import type { MicroCache } from '../../infrastructure/cache/micro-cache'

/** Ator resolvido dos headers `X-Auth-User-*` injetados pelo gateway. */
export interface Actor {
  /** Fonte atual privada, nunca recebida do navegador ou persistida como grant. */
  currentIdentity?: HubActorIdentityContext
  currentAccess?: HubAccessAuthority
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
  familyCommunity?: true
  personalBand?: AgeBand | null
  profileSpaces?: ReadonlyMap<
    string,
    { readRefs: ReadonlySet<string>; publishRefs: ReadonlySet<string> }
  >
  liveMural?: 'allowed' | 'denied' | 'unavailable'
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
  familyCommunity?: true
  allocationRequired?: true
  profileSpaceAccess?: { readRefs: ReadonlySet<string>; publishRefs: ReadonlySet<string> }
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
 * a cada leitura). O CANAL faz AND com o SPACE (só estreita, nunca amplia — invariante de
 * segurança); canal sem accessConfig herda o veredito do space.
 */
export class AccessResolutionService {
  constructor(
    readonly _members: MembersGateway,
    /** Participantes do mural da clínica (lote 17). Ausente = ninguém participa (fechado). */
    private readonly walls?: InstitutionWallRepository,
    /** Micro-cache do participante (`wall:<espaço>:<perfil>`), TTL do `accessCacheTtlMs`. */
    private readonly wallCache?: MicroCache<boolean>,
    private readonly qualifiedAccess?: HubAccessSource,
  ) {}
  // A faixa e a permissão da oficina vêm da mesma consulta sem referências.
  // Cada pedido tem sua própria autoridade, inclusive ao trocar de perfil.
  private readonly personalFacts = new WeakMap<
    HubAccessAuthority,
    Promise<Pick<CourseAccess, 'personalBand' | 'liveMural'>>
  >()
  private async personalAccess(actor: Actor) {
    const operation = actor.currentAccess
    if (!operation || !actor.currentIdentity) throw new HubActorIdentityUnavailableError()
    operation.assertCurrent()
    let result = this.personalFacts.get(operation)
    if (!result) {
      result = this.resolveCourseAccess(actor, [], []).then(({ personalBand, liveMural }) => ({
        personalBand,
        liveMural,
      }))
      this.personalFacts.set(operation, result)
    }
    const facts = await result
    actor.currentIdentity.assertCurrent()
    operation.assertCurrent()
    return facts
  }
  private async personalBand(actor: Actor): Promise<AgeBand | null> {
    return (await this.personalAccess(actor)).personalBand ?? null
  }
  isAgeFilteredSpace(space: Space): boolean {
    return space.audience === 'kids' && !space.institution
  }
  async cohortAllows(
    actor: Actor,
    space: Space,
    mode: 'read' | 'publish' = 'read',
  ): Promise<boolean> {
    if (actor.privileged) return !space.institution
    const identity = actor.currentIdentity
    if (!identity) return false
    identity.assertCurrent()
    if (identity.kind === 'adult_account') return space.audience === 'adult'
    if (space.audience !== 'kids' || space.institution) return false
    return this.bandAllows(await this.personalBand(actor), space, mode)
  }
  private bandAllows(band: AgeBand | null, space: Space, mode: 'read' | 'publish') {
    if (band === null) return false
    // A Faísca convive só no Mural: põe o jogo com um adulto e responde com figura. No Clube ela lê.
    return mode === 'read' || band !== 'faisca' || space.slug === MURAL_SLUG
  }
  async actorBand(actor: Actor): Promise<AgeBand | null> {
    const identity = actor.currentIdentity
    if (!identity) throw new HubActorIdentityUnavailableError()
    identity.assertCurrent()
    if (identity.kind === 'adult_account') return null
    const band = await this.personalBand(actor)
    if (!band) throw new HubActorIdentityUnavailableError()
    return band
  }
  async socialBand(actor: Actor, space: Space): Promise<AgeBand | null> {
    return this.isAgeFilteredSpace(space) ? this.actorBand(actor) : null
  }
  /** Additional content boundary; license and content visibility remain mandatory. */
  async threadInAudience(
    actor: Actor,
    space: Space,
    thread: { publishedKidsBand?: AgeBand | null },
  ): Promise<boolean> {
    if (!this.isAgeFilteredSpace(space) || actor.privileged) return true
    return (
      thread.publishedKidsBand != null &&
      thread.publishedKidsBand === (await this.socialBand(actor, space))
    )
  }
  async publicationBand(actor: Actor, space: Space, requested?: AgeBand): Promise<AgeBand | null> {
    if (!this.isAgeFilteredSpace(space)) return null
    if (actor.privileged) {
      if (requested === undefined) return 'realizador'
      if (!isAgeBand(requested)) throw new ValidationError('Escolha a faixa da publicação.')
      return requested
    }
    return this.socialBand(actor, space)
  }
  private async liveMural(actor: Actor): Promise<boolean> {
    try {
      return (await this.personalAccess(actor)).liveMural === 'allowed'
    } catch {
      return false
    }
  }

  /** Só os dois espaços pessoais do Kids, nunca uma cópia com a mesma chave. */
  private familySpace(space: Space, config: AccessConfig): boolean {
    return (
      !space.institution &&
      space.audience === 'kids' &&
      (space.slug === MURAL_SLUG || space.slug === CLUBE_KIDS_SLUG) &&
      space.accessConfig.visibility === 'community_gated' &&
      space.accessConfig.communities?.includes(space.slug) === true &&
      config.visibility === 'community_gated' &&
      config.communities?.includes(space.slug) === true
    )
  }

  private isMural(space: Space) {
    return (
      space.slug === MURAL_SLUG &&
      space.audience === 'kids' &&
      space.accessConfig.visibility === 'community_gated' &&
      Boolean(space.accessConfig.communities?.includes(MURAL_FULL_ACCESS))
    )
  }

  /**
   * O que o ator pode no mural da instituição (a regra pura de `institution-wall.ts`), com o
   * participante lido do banco. Fora de mural de instituição: nada.
   */
  async wallAccess(_actor: Actor, space: Space, _channel?: Channel | null): Promise<WallAccess> {
    if (!space.institution) return NO_WALL_ACCESS
    // F1 não possui produtor atual de autoridade institucional; claims históricas não bastam.
    throw new HubInstitutionAuthorityUnavailableError()
  }

  /** Consulta a fonte qualificada para as referências pedidas dentro da janela atual. */
  async accountCommunityAccess(
    actor: Actor,
    communityRefs: string[],
    space?: Space,
  ): Promise<AccountCommunityAccess> {
    const access = await this.resolveCourseAccess(
      actor,
      [],
      communityRefs,
      undefined,
      space ? this.communityTargets([space], communityRefs) : undefined,
    )
    return this.accountOf(access, communityRefs, space)
  }

  private accountOf(
    access: CourseAccess,
    communityRefs: string[],
    space?: Space,
  ): AccountCommunityAccess {
    return {
      ...(access.familyCommunity &&
      space &&
      communityRefs.includes(space.slug) &&
      this.familySpace(space, space.accessConfig)
        ? { familyCommunity: true as const }
        : {}),
      communities: access.communities,
      hasMasterKids: access.hasMasterKids,
      ...(access.profileSpaces
        ? {
            allocationRequired: true as const,
            ...(space && access.profileSpaces.get(space.id)
              ? { profileSpaceAccess: access.profileSpaces.get(space.id) }
              : {}),
          }
        : {}),
      ...(access.fullPlan === undefined ? {} : { fullPlan: access.fullPlan }),
      ...(access.familyTier === undefined ? {} : { familyTier: access.familyTier }),
    }
  }

  /** Uma prova por pedido da lista de murais ou do detalhe dos Criadores. A faixa e os dois conjuntos de permissões
   * vêm da mesma resposta do Members, sem guardar a licença para outro pedido. */
  async creatorsWallPermissions(actor: Actor, space: Space) {
    if (space.institution || space.audience !== 'kids' || space.slug !== MURAL_SLUG)
      return { read: false, interact: false, account: null }
    if (actor.privileged) return { read: true, interact: true, account: null }
    const config = this.readConfig(space)
    const { courseRefs, communityRefs } = this.collectAccessRefs([config, space.accessConfig])
    const refs = [...new Set([...communityRefs, MURAL_FULL_ACCESS, MURAL_VISITOR_ACCESS])]
    const access = await this.resolveCourseAccess(
      actor,
      courseRefs,
      refs,
      undefined,
      this.communityTargets([space], refs),
    )
    // O detalhe e os canais voltam a conferir a faixa no mesmo pedido.
    // Reaproveitar só os fatos pessoais dessa autoridade, nunca a licença.
    const operation = actor.currentAccess
    if (operation && !this.personalFacts.has(operation)) {
      const { personalBand, liveMural } = access
      this.personalFacts.set(operation, Promise.resolve({ personalBand, liveMural }))
    }
    const account = this.accountOf(access, refs, space)
    const band = access.personalBand ?? null
    if (actor.currentIdentity?.kind !== 'learner_profile' || !this.bandAllows(band, space, 'read'))
      return { read: false, interact: false, account }
    const live = this.isMural(space) && access.liveMural === 'allowed'
    return {
      read: live || this.evaluate(config, actor, space.audience, access, { space, mode: 'read' }),
      interact:
        this.bandAllows(band, space, 'publish') &&
        (live ||
          this.evaluate(space.accessConfig, actor, space.audience, access, {
            space,
            mode: 'publish',
          })),
      account,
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
        actor,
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
  private communityTargets(
    spaces: readonly Space[],
    requested: readonly string[],
  ): HubCommunityTarget[] {
    const refs = new Set(requested),
      targets = new Map<string, HubCommunityTarget>()
    for (const space of spaces) {
      if (space.institution) continue
      const read = this.readConfig(space),
        publish = space.accessConfig
      const filtered = (config: AccessConfig) =>
        config.visibility === 'community_gated'
          ? [...new Set((config.communities ?? []).filter((ref) => refs.has(ref)))].sort()
          : []
      targets.set(space.id, {
        spaceId: space.id,
        readRefs: filtered(read),
        publishRefs: filtered(publish),
      })
    }
    return [...targets.values()].sort((a, b) => a.spaceId.localeCompare(b.spaceId))
  }

  /**
   * O presente de indicação amplia apenas a LEITURA do Mural, nunca a escrita. Kids e adulto têm
   * a mesma regra, cada um com a sua chave de visita; a escrita usa o `accessConfig` persistido.
   */
  private readConfig(space: Space): AccessConfig {
    const config = space.accessConfig
    if (config.visibility !== 'community_gated') return config
    if (
      space.slug === MURAL_SLUG &&
      space.wallKind === 'criadores' &&
      config.communities?.includes(MURAL_FULL_ACCESS)
    )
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
  ): Promise<
    { space: Space; accessible: boolean; canInteract: boolean; cohortAllowed: boolean }[]
  > {
    if (actor.privileged)
      return spaces.map((space) => ({
        space,
        cohortAllowed: !space.institution,
        accessible: !space.institution,
        canInteract: !space.institution,
      }))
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
      ? await this.resolveCourseAccessFailClosed(
          actor,
          courseRefs,
          communityRefs,
          undefined,
          this.communityTargets(plain, communityRefs),
        )
      : NO_COURSE_ACCESS
    const clube = plain.find((s) => this.clubeProfile(actor, s) !== undefined)
    const clubeOff = clube ? await this.clubeClosed(actor, clube) : false
    const liveMural = plain.some((space) => this.isMural(space)) && (await this.liveMural(actor))
    return Promise.all(
      spaces.map(async (space) => {
        if (space.institution) {
          return { space, accessible: false, canInteract: false, cohortAllowed: false }
        }
        const parentOff = this.clubeProfile(actor, space) !== undefined && clubeOff
        const cohortRead = await this.cohortAllows(actor, space).catch(() => false)
        const cohortWrite =
          cohortRead && (await this.cohortAllows(actor, space, 'publish').catch(() => false))
        return {
          space,
          cohortAllowed: cohortRead,
          accessible:
            !parentOff &&
            cohortRead &&
            ((this.isMural(space) && liveMural) ||
              this.evaluate(this.readConfig(space), actor, space.audience, access, {
                space,
                mode: 'read',
              })),
          canInteract:
            !parentOff &&
            cohortWrite &&
            ((this.isMural(space) && liveMural) ||
              this.evaluate(space.accessConfig, actor, space.audience, access, {
                space,
                mode: 'publish',
              })),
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
    if (!(await this.cohortAllows(actor, space))) return false
    if (this.isMural(space) && (await this.liveMural(actor))) return true
    return this.evaluateWithFetch(this.readConfig(space), actor, space)
  }

  async canInteractSpace(actor: Actor, space: Space): Promise<boolean> {
    if (!(await this.cohortAllows(actor, space, 'publish'))) return false
    if (space.institution) return (await this.wallAccess(actor, space)).interact
    if (actor.privileged) return true
    if (this.isMural(space) && (await this.liveMural(actor))) return true
    return this.evaluateWithFetch(space.accessConfig, actor, space, 'publish')
  }

  /**
   * Variante para o DETALHE do servidor: diferencia "sem acesso" de "não consegui
   * verificar". A listagem segue fail-closed para não derrubar espaços públicos.
   */
  async decideSpaceAccess(actor: Actor, space: Space): Promise<SpaceAccessDecision> {
    if (space.institution) {
      return { accessible: false, canInteract: false, unavailable: true }
    }
    if (actor.privileged) return { accessible: true, unavailable: false, canInteract: true }
    try {
      if (!(await this.cohortAllows(actor, space)))
        return { accessible: false, unavailable: false, canInteract: false }
    } catch {
      return { accessible: false, unavailable: true, canInteract: false }
    }
    if (this.isMural(space) && (await this.liveMural(actor)))
      return {
        accessible: true,
        unavailable: false,
        canInteract: await this.cohortAllows(actor, space, 'publish'),
      }
    const readConfig = this.readConfig(space)
    if (readConfig.visibility === 'course_gated' || readConfig.visibility === 'community_gated') {
      try {
        const access = await this.resolveCourseAccess(
          actor,
          readConfig.visibility === 'course_gated' ? readConfig.courses : [],
          readConfig.visibility === 'community_gated' ? (readConfig.communities ?? []) : [],
          this.clubeProfile(actor, space),
          this.communityTargets(
            [space],
            readConfig.visibility === 'community_gated' ? (readConfig.communities ?? []) : [],
          ),
        )
        // A chave dos pais desligada fecha o Clube inteiro (ver e escrever).
        if (this.clubeProfile(actor, space) && access.clube === false)
          return { accessible: false, canInteract: false, unavailable: false, lockReason: 'parent' }
        return {
          accessible: this.evaluate(readConfig, actor, space.audience, access, {
            space,
            mode: 'read',
          }),
          canInteract:
            (await this.cohortAllows(actor, space, 'publish')) &&
            this.evaluate(space.accessConfig, actor, space.audience, access, {
              space,
              mode: 'publish',
            }),
          unavailable: false,
        }
      } catch {
        return { accessible: false, canInteract: false, unavailable: true }
      }
    }
    const accessible = this.evaluate(readConfig, actor, space.audience, NO_COURSE_ACCESS)
    return {
      accessible,
      canInteract: accessible && (await this.cohortAllows(actor, space, 'publish')),
      unavailable: false,
    }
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
      return this.evaluateWithFetch(channel.accessConfig, actor, space, 'publish')
    }
    if (!(await this.canInteractSpace(actor, space))) return false
    if (actor.privileged || !channel.accessConfig) return true
    return this.evaluateWithFetch(channel.accessConfig, actor, space, 'publish')
  }

  /** Filtra os canais de um servidor visível (o space já foi liberado pelo chamador). */
  async filterVisibleChannels(actor: Actor, space: Space, channels: Channel[]): Promise<Channel[]> {
    if (!(await this.cohortAllows(actor, space))) return []
    const candidates = channels
    if (space.institution) return []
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
      ? await this.resolveCourseAccessFailClosed(
          actor,
          courseRefs,
          communityRefs,
          undefined,
          this.communityTargets([space], communityRefs),
        )
      : NO_COURSE_ACCESS
    return candidates.filter(
      (c) =>
        !c.accessConfig ||
        this.evaluate(c.accessConfig, actor, space.audience, access, {
          space,
          mode: 'read',
        }),
    )
  }

  // ── internos ──────────────────────────────────────────────────────────────
  private async evaluateWithFetch(
    access: AccessConfig,
    actor: Actor,
    space: Space,
    mode: 'read' | 'publish' = 'read',
  ): Promise<boolean> {
    if (access.visibility === 'course_gated' || access.visibility === 'community_gated') {
      // Acesso pela CONTA (sessão de perfil → x-auth-account-id); autoria pelo userId.
      // community_gated usa `access.communities` para entitlement `community`.
      const profileId = this.clubeProfile(actor, space)
      const ca = await this.resolveCourseAccessFailClosed(
        actor,
        access.visibility === 'course_gated' ? access.courses : [],
        access.visibility === 'community_gated' ? (access.communities ?? []) : [],
        profileId,
        this.communityTargets(
          [space],
          access.visibility === 'community_gated' ? (access.communities ?? []) : [],
        ),
      )
      // Lote 17: a chave dos pais desligada fecha o Clube Kids (só o `false` explícito).
      if (profileId && ca.clube === false) return false
      return this.evaluate(access, actor, space.audience, ca, { space, mode })
    }
    return this.evaluate(access, actor, space.audience, NO_COURSE_ACCESS)
  }

  /** Avaliação PURA dado o resultado de acesso a cursos já carregado. */
  private evaluate(
    access: AccessConfig,
    actor: Actor,
    audience: Audience,
    courseAccess: CourseAccess,
    target?: { space: Space; mode: 'read' | 'publish' },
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
        if (target && courseAccess.familyCommunity && this.familySpace(target.space, access))
          return target.space.slug !== CLUBE_KIDS_SLUG || courseAccess.clube === true
        if (courseAccess.profileSpaces) {
          const scoped = target ? courseAccess.profileSpaces.get(target.space.id) : undefined
          const refs = target?.mode === 'publish' ? scoped?.publishRefs : scoped?.readRefs
          return (access.communities ?? []).some((ref) => refs?.has(ref) === true)
        }
        // Tem o acesso de ALGUMA das comunidades exigidas (entitlement `community`).
        return (access.communities ?? []).some((c) => courseAccess.communities.has(c))
    }
  }

  private async resolveCourseAccess(
    actor: Actor,
    courseRefs: string[],
    communityRefs: string[],
    _profileId?: string,
    communityTargets?: readonly HubCommunityTarget[],
  ): Promise<CourseAccess> {
    const context = actor.currentIdentity,
      operation = actor.currentAccess
    if (!actor.learningActor || !context || !operation || !this.qualifiedAccess)
      throw new HubActorIdentityUnavailableError()
    context.assertCurrent()
    const lease = await this.qualifiedAccess
      .checkAccessForActor(
        actor.learningActor,
        [...new Set(courseRefs)].sort(),
        [...new Set(communityRefs)].sort(),
        context,
        communityTargets,
      )
      .catch((error: unknown) => {
        if (error instanceof HubActorIdentityDeniedError) operation.deny()
        throw error
      })
    const facts = operation.accept(lease)
    context.assertCurrent()
    return {
      ...(facts.familyCommunity ? { familyCommunity: true as const } : {}),
      liveMural: facts.liveMural,
      personalBand: facts.personalBand,
      granted: new Set(facts.granted),
      hasMaster: facts.hasMaster,
      hasMasterKids: facts.hasMasterKids,
      communities: new Set(facts.communities),
      ...(facts.profileSpaces
        ? {
            profileSpaces: new Map(
              facts.profileSpaces.map((target) => [
                target.spaceId,
                {
                  readRefs: new Set(target.readRefs),
                  publishRefs: new Set(target.publishRefs),
                },
              ]),
            ),
          }
        : {}),
      ...(facts.clube === null ? {} : { clube: facts.clube }),
      ...(facts.fullPlan === null ? {} : { fullPlan: facts.fullPlan }),
      ...(facts.familyTier === null ? {} : { familyTier: facts.familyTier }),
    }
  }
  private async resolveCourseAccessFailClosed(
    actor: Actor,
    courseRefs: string[],
    communityRefs: string[],
    profileId?: string,
    communityTargets?: readonly HubCommunityTarget[],
  ): Promise<CourseAccess> {
    try {
      return await this.resolveCourseAccess(
        actor,
        courseRefs,
        communityRefs,
        profileId,
        communityTargets,
      )
    } catch {
      return NO_COURSE_ACCESS
    }
  }
}
