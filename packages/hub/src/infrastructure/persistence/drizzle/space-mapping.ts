import {
  INSTITUTION_WALL_STATUSES,
  type InstitutionWallStatus,
  isInstitutionKind,
  isWallKind,
  isWallSegment,
} from '@sistemazero/core/institutions'
import type { Channel, Space, SpaceInstitution } from '../../../domain/space/space'
import type { ChannelRow, SpaceRow } from './schema'

function isWallStatus(value: unknown): value is InstitutionWallStatus {
  return (
    typeof value === 'string' && (INSTITUTION_WALL_STATUSES as readonly string[]).includes(value)
  )
}

/**
 * A instituição projetada no servidor (lote 17). Linha incompleta (o CHECK do banco impede) vira
 * `null`, e o servidor cai no `accessConfig` gravado, que é "ninguém": fechado, nunca aberto.
 */
function institutionOf(r: SpaceRow): SpaceInstitution | null {
  if (!r.institutionId) return null
  if (!isInstitutionKind(r.institutionKind) || !isWallStatus(r.institutionStatus)) return null
  if (!r.institutionName) return null
  return {
    id: r.institutionId,
    kind: r.institutionKind,
    name: r.institutionName,
    status: r.institutionStatus,
    open: r.wallOpen,
  }
}

/** Linha → domínio, a mesma régua da leitura do aluno e do admin. */
export function toSpace(r: SpaceRow): Space {
  return {
    id: r.id,
    version: r.version,
    slug: r.slug,
    name: r.name,
    description: r.description,
    iconUrl: r.iconUrl,
    audience: r.audience,
    accessConfig: r.accessConfig,
    requiresApproval: r.requiresApproval,
    teaserWhenLocked: r.teaserWhenLocked,
    sortOrder: r.sortOrder,
    status: r.status,
    wallKind: isWallKind(r.wallKind) ? r.wallKind : null,
    institution: institutionOf(r),
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }
}

export function toChannel(r: ChannelRow): Channel {
  return {
    id: r.id,
    version: r.version,
    spaceId: r.spaceId,
    slug: r.slug,
    name: r.name,
    topic: r.topic,
    accessConfig: r.accessConfig ?? null,
    postingPolicy: r.postingPolicy,
    requiresApproval: r.requiresApproval,
    sortOrder: r.sortOrder,
    status: r.status,
    segment: isWallSegment(r.segment) ? r.segment : null,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }
}
