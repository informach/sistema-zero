import {
  CREATORS_WALL_SLUG,
  defaultWallSlug,
  type HubWallInfo,
  type InstitutionGrade,
  type MyWallsView,
  type MyWallView,
} from '@sistemazero/core/institutions'
import {
  AccessDeniedError,
  AccessUnavailableError,
  SpaceNotFoundError,
} from '../../domain/hub-errors'
import { HubInstitutionAuthorityUnavailableError } from '../../domain/identity/hub-general-context'
import type { CommunityReadRepository } from '../../domain/ports/community-read-repository.port'
import type { ReadStateRepository } from '../../domain/ports/read-state-repository.port'
import type { ThreadRepository } from '../../domain/ports/thread-repository.port'
import { studentWallLink, studentWallSegment } from '../../domain/space/institution-wall'
import type { Audience, Space } from '../../domain/space/space'
import type { AccessResolutionService, Actor } from '../access/access-resolution.service'
import { requireHubGeneralActor } from '../access/general-actor'
import {
  type ChannelPublicView,
  type SpacePublicView,
  toChannelPublicView,
  toSpacePublicView,
} from '../mappers/views'

/** Não lidos por canal (lote 5): o número mostrado para em 99. */
export const CHANNEL_UNREAD_CAP = 99
/** Sem `lastSeenAt` naquele canal, contam os tópicos dos últimos 7 dias. */
export const CHANNEL_UNREAD_FALLBACK_MS = 7 * 24 * 60 * 60 * 1000

const MURAL_VISITOR_REF = 'mural-dos-criadores-visitante'
const MURAL_FULL_REF = 'mural-dos-criadores'

/**
 * Leitura da estrutura da comunidade pelo aluno, já FILTRADA por acesso. Servidor
 * que o aluno não enxerga: na listagem some; no acesso direto → 404 (não revela a
 * existência) exceto quando existe mas falta acesso → 403. O mural de uma instituição sem
 * acesso responde SEMPRE 404 (lote 17): nem a existência de outro mural se confirma.
 */
export class ReadCommunityService {
  constructor(
    private readonly read: CommunityReadRepository,
    private readonly access: AccessResolutionService,
    private readonly readState: ReadStateRepository,
    private readonly threads: ThreadRepository,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async listSpaces(actor: Actor, audience: Audience): Promise<{ items: SpacePublicView[] }> {
    const context = requireHubGeneralActor(actor),
      result = await this.listSpacesOperation(actor, audience)
    context.assertCurrent()
    return result
  }
  async getSpace(actor: Actor, slug: string): Promise<SpacePublicView> {
    const context = requireHubGeneralActor(actor),
      result = await this.getSpaceOperation(actor, slug)
    context.assertCurrent()
    return result
  }
  async listChannels(actor: Actor, slug: string): Promise<{ items: ChannelPublicView[] }> {
    const context = requireHubGeneralActor(actor),
      result = await this.listChannelsOperation(actor, slug)
    context.assertCurrent()
    return result
  }
  async myWalls(actor: Actor): Promise<MyWallsView> {
    const context = requireHubGeneralActor(actor),
      result = await this.myWallsOperation(actor)
    context.assertCurrent()
    return result
  }
  private async listSpacesOperation(
    actor: Actor,
    audience: Audience,
  ): Promise<{ items: SpacePublicView[] }> {
    const spaces = await this.read.listActiveSpaces(audience)
    const annotated = await this.access.resolveSpaceVisibility(actor, spaces)
    // Inacessível só aparece (como "bloqueado") quando o space opta por teaser; os
    // demais somem (comportamento clássico — zero regressão na vitrine adulta).
    const items = annotated
      .filter((a) => a.accessible || (a.space.teaserWhenLocked && a.cohortAllowed))
      .map((a) => toSpacePublicView(a.space, !a.accessible, a.canInteract))
    return { items }
  }

  private async spaceForViewer(actor: Actor, slug: string) {
    const space = await this.read.findActiveSpaceBySlug(slug)
    if (!space) throw new SpaceNotFoundError()
    let allowed: boolean
    try {
      allowed = await this.access.cohortAllows(actor, space)
    } catch {
      throw new AccessUnavailableError()
    }
    if (!allowed) throw new SpaceNotFoundError()
    return space
  }
  private async getSpaceOperation(actor: Actor, slug: string): Promise<SpacePublicView> {
    const space = await this.spaceForViewer(actor, slug)
    const decision = await this.access.decideSpaceAccess(actor, space)
    if (!decision.accessible) {
      // Mural de instituição sem acesso: 404, nunca 403 nem teaser (seção 3.3).
      if (space.institution) throw new SpaceNotFoundError()
      // A chave dos pais do Clube (lote 17): o teaser com o motivo, sem compra.
      if (decision.lockReason === 'parent')
        return { ...toSpacePublicView(space, true), lockReason: 'parent' }
      if (decision.unavailable && space.teaserWhenLocked) throw new AccessUnavailableError()
      // Sem acesso: teaser → devolve só os metadados com `locked:true`; senão 403.
      if (space.teaserWhenLocked) return toSpacePublicView(space, true)
      throw new AccessDeniedError()
    }
    const band = await this.access.socialBand(actor, space)
    const view = {
      ...toSpacePublicView(space, false, decision.canInteract),
      ...(band ? { audienceBand: band } : {}),
    }
    const wall = await this.wallInfo(actor, space)
    return wall ? { ...view, wall } : view
  }

  private async listChannelsOperation(
    actor: Actor,
    slug: string,
  ): Promise<{ items: ChannelPublicView[] }> {
    const space = await this.spaceForViewer(actor, slug)
    const decision = await this.access.decideSpaceAccess(actor, space)
    if (!decision.accessible) {
      if (space.institution) throw new SpaceNotFoundError()
      if (decision.unavailable && space.teaserWhenLocked) throw new AccessUnavailableError()
      throw new AccessDeniedError()
    }
    const channels = await this.read.listActiveChannels(space.id)
    const visible = await this.access.filterVisibleChannels(actor, space, channels)
    const ids = visible.map((c) => c.id)
    // Badge de novidade: atividade do canal (maior lastActivityAt visível) vs última visita.
    const band = (await this.access.socialBand(actor, space)) ?? undefined
    const [seen, activity] = await Promise.all([
      this.readState.lastSeen(actor.userId, ids, requireHubGeneralActor(actor)),
      this.threads.latestActivityByChannel(ids, requireHubGeneralActor(actor), band),
    ])
    // Não lidos (lote 5): tópicos com atividade depois da última visita àquele canal; sem visita,
    // os dos últimos 7 dias. Uma consulta agrupada para a lista toda, só nos canais com novidade.
    const fallback = new Date(this.clock().getTime() - CHANNEL_UNREAD_FALLBACK_MS)
    const since = new Map<string, Date>()
    for (const id of ids) {
      const act = activity.get(id)
      const after = seen.get(id) ?? fallback
      if (act !== undefined && act > after) since.set(id, after)
    }
    const unread =
      since.size > 0
        ? await this.threads.unreadCountByChannel(
            since,
            CHANNEL_UNREAD_CAP,
            requireHubGeneralActor(actor),
            band,
          )
        : new Map<string, number>()
    return {
      items: visible.map((c) => {
        const act = activity.get(c.id)
        const last = seen.get(c.id)
        const hasUnread = act !== undefined && (last === undefined || act > last)
        return {
          ...toChannelPublicView(space, c, hasUnread),
          unreadCount: unread.get(c.id) ?? 0,
        }
      }),
    }
  }

  /**
   * O que o detalhe do servidor diz de um mural (lote 17): o tipo, a instituição, o segmento da
   * criança (escola), os anos com jogo visível no canal dela e se está pausado.
   */
  private async wallInfo(actor: Actor, space: Space): Promise<HubWallInfo | null> {
    if (!space.wallKind) return null
    const institution = space.institution
    if (space.wallKind !== 'instituicao' || !institution)
      return { kind: space.wallKind, institution: null, segment: null, grades: [], paused: false }
    const link = studentWallLink(space, actor.institutions)
    const segment = institution.kind === 'escola' && link ? studentWallSegment(link) : null
    let grades: InstitutionGrade[] = []
    if (segment) {
      const channel = (await this.read.listActiveChannels(space.id)).find(
        (c) => c.segment === segment,
      )
      if (channel) grades = await this.read.wallGrades(channel.id)
    }
    return {
      kind: 'instituicao',
      institution: { id: institution.id, kind: institution.kind, name: institution.name },
      segment,
      grades,
      paused: institution.status === 'pausada',
    }
  }

  /**
   * Os murais da criança (lote 17, seção 3.4): o que a tela mostra e onde o Compartilhar publica.
   * - `creators`: `open` (lê o Mural dos Criadores), `not-in-plan` (não lê e o degrau da conta é
   *   `instituicao` ou `plano-pelo-codigo`) ou `locked` (o teaser de hoje);
   * - `walls`: o dos Criadores primeiro quando `open` (`canPublish` = a guarda de hoje), depois um
   *   por vínculo `aluno` com o mural aberto ou pausado (e participante, na clínica);
   * - `defaultWall`: o padrão do Compartilhar (regra adotada 63).
   */
  private async myWallsOperation(actor: Actor): Promise<MyWallsView> {
    const walls: MyWallView[] = []
    let creators: MyWallsView['creators'] = 'locked'
    const creatorsSpace = await this.read.findActiveSpaceBySlug(CREATORS_WALL_SLUG)
    if (creatorsSpace?.audience === 'kids') {
      // Em sequência: a leitura e a guarda pedem as MESMAS refs (o pleno e a visita), e a segunda
      // ida sai do micro-cache do acesso (o layout do Kids lê `my-walls` em toda página).
      const reads = await this.access.canAccessSpace(actor, creatorsSpace)
      const plan = await this.creatorsPlan(actor, creatorsSpace)
      if (reads) {
        creators = 'open'
        walls.push({
          slug: creatorsSpace.slug,
          kind: 'criadores',
          institution: null,
          segment: null,
          canPublish: plan.canPublish && (await this.access.canInteractSpace(actor, creatorsSpace)),
          paused: false,
        })
      } else if (plan.notInPlan) creators = 'not-in-plan'
    }
    const studentInstitutions = [
      ...new Set(actor.institutions.filter((l) => l.r === 'aluno').map((l) => l.i)),
    ]
    for (const space of await this.read.listInstitutionWalls(studentInstitutions)) {
      const institution = space.institution
      const link = studentWallLink(space, actor.institutions)
      if (!institution || !link) continue
      const access = await this.access.wallAccess(actor, space).catch((error: unknown) => {
        if (error instanceof HubInstitutionAuthorityUnavailableError) return null
        throw error
      })
      if (!access?.read) continue
      const segment = institution.kind === 'escola' ? studentWallSegment(link) : null
      walls.push({
        slug: space.slug,
        kind: 'instituicao',
        institution: { id: institution.id, kind: institution.kind, name: institution.name },
        segment,
        // Escola sem ano: o mural abre com o recado, sem publicar (regra adotada 60).
        canPublish: access.publish && (institution.kind !== 'escola' || segment !== null),
        paused: institution.status === 'pausada',
      })
    }
    return { creators, walls, defaultWall: defaultWallSlug(walls) }
  }

  /**
   * A guarda do Mural dos Criadores (a mesma `assertNotVisitorOnly` da publicação) e o degrau da
   * conta, pelo micro-cache do acesso. A equipe publica; sem a resposta do members, nada abre e nada
   * vira `not-in-plan`.
   */
  private async creatorsPlan(
    actor: Actor,
    space: Space,
  ): Promise<{ canPublish: boolean; notInPlan: boolean }> {
    if (actor.privileged) return { canPublish: true, notInPlan: false }
    try {
      const access = await this.access.accountCommunityAccess(
        actor,
        [MURAL_FULL_REF, MURAL_VISITOR_REF],
        space,
      )
      if (access.familyCommunity) return { canPublish: true, notInPlan: false }
      if (access.allocationRequired)
        return {
          canPublish: access.profileSpaceAccess?.publishRefs.has(MURAL_FULL_REF) === true,
          notInPlan: false,
        }
      const visitorOnly =
        access.communities.has(MURAL_VISITOR_REF) &&
        !access.communities.has(MURAL_FULL_REF) &&
        !access.hasMasterKids
      const notInPlan =
        access.familyTier !== undefined
          ? access.familyTier === 'instituicao' || access.familyTier === 'plano-pelo-codigo'
          : access.fullPlan === false
      return { canPublish: !visitorOnly && access.fullPlan !== false, notInPlan }
    } catch {
      return { canPublish: false, notInPlan: false }
    }
  }
}
