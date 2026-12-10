import type { AccessConfig } from '../../domain/access/access-config'
import {
  ChannelNotFoundError,
  ConcurrencyConflictError,
  InstitutionWallManagedError,
  InvalidReorderError,
  SpaceNotFoundError,
} from '../../domain/hub-errors'
import type {
  ChannelFields,
  CommunityAdminRepository,
  ListSpacesAdminFilter,
  SpaceFields,
} from '../../domain/ports/community-admin-repository.port'
import { ValidationError } from '../../domain/shared/errors'
import type { Space } from '../../domain/space/space'
import {
  type ChannelView,
  type SpaceTreeView,
  type SpaceView,
  toChannelView,
  toSpaceTreeView,
  toSpaceView,
} from '../mappers/admin-views'

/** Reordenação só vale se os ids enviados forem EXATAMENTE os filhos atuais. */
function assertSameSet(current: string[], provided: string[]): void {
  if (current.length !== provided.length) {
    throw new InvalidReorderError('A reordenação precisa conter exatamente os itens atuais')
  }
  const set = new Set(current)
  for (const id of provided) {
    if (!set.has(id)) throw new InvalidReorderError('Id desconhecido na reordenação')
  }
}

/**
 * Coerência do accessConfig: `course_gated` exige ≥1 curso; `community_gated` exige
 * ≥1 comunidade; `role_gated` exige ≥1 cargo (senão seria um acesso impossível —
 * ninguém entraria). `public` ignora todos. `null` (canal que herda) é coerente por
 * definição.
 */
function assertAccessCoherent(access: AccessConfig | null): void {
  if (!access) return
  if (access.visibility === 'course_gated' && access.courses.length === 0) {
    throw new ValidationError('Selecione ao menos um curso para o acesso "por curso"')
  }
  if (access.visibility === 'community_gated' && (access.communities ?? []).length === 0) {
    throw new ValidationError('Selecione ao menos uma comunidade para o acesso "por comunidade"')
  }
  if (access.visibility === 'role_gated' && access.roles.length === 0) {
    throw new ValidationError('Selecione ao menos um cargo para o acesso "por cargo"')
  }
}

/**
 * O mural de uma instituição (lote 17) não muda pelo Admin do hub: nome, situação, canais e acesso
 * vêm do `institutions` pela sincronização. Mudar aqui seria desfeito na próxima volta, ou abriria
 * o acesso "ninguém" gravado. → 409 `INSTITUTION_WALL_MANAGED`.
 */
function assertNotInstitutionWall(space: Pick<Space, 'institution' | 'wallKind'>): void {
  if (space.institution || space.wallKind === 'instituicao') throw new InstitutionWallManagedError()
}

// ── Servidores ────────────────────────────────────────────────────────────────
export class SpaceAdminService {
  constructor(private readonly repo: CommunityAdminRepository) {}

  async list(
    filter: ListSpacesAdminFilter,
  ): Promise<{ items: SpaceView[]; total: number; limit: number; offset: number }> {
    const { items, total } = await this.repo.listSpacesAdmin(filter)
    return { items: items.map(toSpaceView), total, limit: filter.limit, offset: filter.offset }
  }

  async create(fields: SpaceFields): Promise<SpaceView> {
    assertAccessCoherent(fields.accessConfig)
    return toSpaceView(await this.repo.createSpace(fields))
  }

  async get(id: string): Promise<SpaceTreeView> {
    const space = await this.repo.findSpaceById(id)
    if (!space) throw new SpaceNotFoundError()
    const channels = await this.repo.listChannelsBySpace(id)
    return toSpaceTreeView(space, channels)
  }

  async update(
    id: string,
    fields: Partial<SpaceFields>,
    expectedVersion: number,
  ): Promise<SpaceView> {
    const existing = await this.repo.findSpaceById(id)
    if (!existing) throw new SpaceNotFoundError()
    assertNotInstitutionWall(existing)
    if (fields.audience !== undefined && fields.audience !== existing.audience)
      throw new ValidationError('O público de um espaço existente é fixo.')
    const merged = { ...existing, ...fields, version: expectedVersion }
    assertAccessCoherent(merged.accessConfig)
    const ok = await this.repo.updateSpace(merged)
    if (!ok) throw new ConcurrencyConflictError()
    const fresh = await this.repo.findSpaceById(id)
    return toSpaceView(fresh ?? merged)
  }

  async remove(id: string): Promise<{ ok: true }> {
    const existing = await this.repo.findSpaceById(id)
    if (!existing) throw new SpaceNotFoundError()
    assertNotInstitutionWall(existing)
    if (!(await this.repo.deleteSpace(id))) throw new SpaceNotFoundError()
    return { ok: true }
  }

  async reorder(audience: SpaceFields['audience'], orderedIds: string[]): Promise<{ ok: true }> {
    assertSameSet(await this.repo.listSpaceIds(audience), orderedIds)
    await this.repo.reorderSpaces(audience, orderedIds)
    return { ok: true }
  }
}

// ── Canais ──────────────────────────────────────────────────────────────────
export class ChannelAdminService {
  constructor(private readonly repo: CommunityAdminRepository) {}

  async create(spaceId: string, fields: ChannelFields): Promise<ChannelView> {
    assertAccessCoherent(fields.accessConfig)
    const space = await this.repo.findSpaceById(spaceId)
    if (!space) throw new SpaceNotFoundError()
    assertNotInstitutionWall(space)
    return toChannelView(await this.repo.createChannel(spaceId, fields))
  }

  /** O servidor do canal não pode ser o mural de uma instituição (lote 17). */
  private async assertChannelEditable(spaceId: string): Promise<void> {
    const space = await this.repo.findSpaceById(spaceId)
    if (space) assertNotInstitutionWall(space)
  }

  async update(
    id: string,
    fields: Partial<ChannelFields>,
    expectedVersion: number,
  ): Promise<ChannelView> {
    const existing = await this.repo.findChannelById(id)
    if (!existing) throw new ChannelNotFoundError()
    await this.assertChannelEditable(existing.spaceId)
    const merged = { ...existing, ...fields, version: expectedVersion }
    assertAccessCoherent(merged.accessConfig)
    const ok = await this.repo.updateChannel(merged)
    if (!ok) throw new ConcurrencyConflictError()
    const fresh = await this.repo.findChannelById(id)
    return toChannelView(fresh ?? merged)
  }

  async remove(id: string): Promise<{ ok: true }> {
    const existing = await this.repo.findChannelById(id)
    if (!existing) throw new ChannelNotFoundError()
    await this.assertChannelEditable(existing.spaceId)
    if (!(await this.repo.deleteChannel(id))) throw new ChannelNotFoundError()
    return { ok: true }
  }

  async reorder(spaceId: string, orderedIds: string[]): Promise<{ ok: true }> {
    const space = await this.repo.findSpaceById(spaceId)
    if (!space) throw new SpaceNotFoundError()
    assertNotInstitutionWall(space)
    assertSameSet(await this.repo.listChannelIds(spaceId), orderedIds)
    await this.repo.reorderChannels(spaceId, orderedIds)
    return { ok: true }
  }
}
