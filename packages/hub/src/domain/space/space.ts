import type {
  InstitutionKind,
  InstitutionWallStatus,
  WallKind,
  WallSegment,
} from '@sistemazero/core/institutions'
import type { AccessConfig } from '../access/access-config'

export type Audience = 'adult' | 'kids'
export type SpaceStatus = 'active' | 'archived'
export type PostingPolicy = 'members' | 'staff_only'

/**
 * A projeção da instituição dona do mural (Famílias e Escolas, lote 17). O `institutions` é a fonte
 * da verdade e empurra o estado inteiro (`PUT /hub/internal/institution-walls/:id`).
 */
export interface SpaceInstitution {
  id: string
  kind: InstitutionKind
  name: string
  status: InstitutionWallStatus
  /** `wall_open`: a clínica desligada fecha para os alunos (escola e parceira, sempre ligadas). */
  open: boolean
}

/** Servidor da comunidade (agrupa canais). */
export interface Space {
  id: string
  version: number
  slug: string
  name: string
  description: string | null
  iconUrl: string | null
  audience: Audience
  accessConfig: AccessConfig
  requiresApproval: boolean
  /**
   * Aparece BLOQUEADO no menu quando o aluno não tem acesso (em vez de sumir): a
   * listagem mostra nome/ícone/descrição com `locked:true`, mas o CONTEÚDO
   * (canais/tópicos) segue gated (`canAccessSpace`/`canAccessChannel` não mudam).
   * Default `false` = comportamento clássico (some quando sem acesso).
   */
  teaserWhenLocked: boolean
  sortOrder: number
  status: SpaceStatus
  /** O espaço É um mural (lote 17): o Mural dos Criadores ou o de uma instituição. */
  wallKind: WallKind | null
  /**
   * Com instituição, quem decide o acesso é o vínculo (`institutionWallAccess`), nunca o
   * `accessConfig` (gravado "ninguém": um caminho que esquecesse a regra cairia fechado).
   */
  institution: SpaceInstitution | null
  createdAt: Date
  updatedAt: Date
}

/** Canal (fórum) dentro de um servidor. */
export interface Channel {
  id: string
  version: number
  spaceId: string
  slug: string
  name: string
  topic: string | null
  /** `null` = HERDA o accessConfig do space (e faz AND quando definido). */
  accessConfig: AccessConfig | null
  postingPolicy: PostingPolicy
  /** `null` = HERDA o requiresApproval do space. */
  requiresApproval: boolean | null
  sortOrder: number
  status: SpaceStatus
  /** O segmento do canal no mural da escola (lote 17); `null` nos demais. */
  segment: WallSegment | null
  createdAt: Date
  updatedAt: Date
}

/** Pré-moderação efetiva do canal (cai no do space quando o canal não define). */
export function effectiveRequiresApproval(space: Space, channel: Channel): boolean {
  return space.audience === 'kids' || (channel.requiresApproval ?? space.requiresApproval)
}
