import type { HubWallInfo } from '@sistemazero/core/institutions'
import type { Audience } from '../../domain/space/space'
import {
  type Channel,
  effectiveRequiresApproval,
  type PostingPolicy,
  type Space,
} from '../../domain/space/space'

/** Servidor visto pelo aluno (sem accessConfig/version — detalhe interno). */
export interface SpacePublicView {
  audienceBand?: import('@sistemazero/core/age-bands').AgeBand
  id: string
  slug: string
  name: string
  description: string | null
  iconUrl: string | null
  audience: Audience
  /**
   * O aluno NÃO tem acesso mas o servidor aparece como "bloqueado" (teaser). A UI
   * mostra um recado gentil; o CONTEÚDO (canais) não é carregado quando `locked`.
   */
  locked: boolean
  /** Acesso completo permite publicar/comentar/reagir; visitante só lê e joga. */
  canInteract: boolean
  /** O espaço é um mural (lote 17): o Mural dos Criadores ou o de uma instituição. */
  wall?: HubWallInfo
  /** O Clube fechado pela chave dos pais (lote 17, regra adotada 71); vem com `locked: true`. */
  lockReason?: 'parent'
}

/** Canal visto pelo aluno. `requiresApproval` é o efetivo (canal ?? space). */
export interface ChannelPublicView {
  id: string
  spaceId: string
  slug: string
  name: string
  topic: string | null
  postingPolicy: PostingPolicy
  requiresApproval: boolean
  /** Há tópicos com atividade depois da última visita do aluno (badge de novidade). */
  hasUnread: boolean
  /**
   * Lote 5: quantos tópicos tiveram atividade depois da última visita àquele canal (sem visita, os
   * dos últimos 7 dias), até 99. Só na listagem de canais do aluno.
   */
  unreadCount?: number
}

export function toSpacePublicView(
  s: Space,
  locked = false,
  canInteract = !locked,
): SpacePublicView {
  return {
    id: s.id,
    slug: s.slug,
    name: s.name,
    description: s.description,
    iconUrl: s.iconUrl,
    audience: s.audience,
    locked,
    canInteract,
  }
}

export function toChannelPublicView(
  space: Space,
  c: Channel,
  hasUnread = false,
): ChannelPublicView {
  return {
    id: c.id,
    spaceId: c.spaceId,
    slug: c.slug,
    name: c.name,
    topic: c.topic,
    postingPolicy: c.postingPolicy,
    requiresApproval: effectiveRequiresApproval(space, c),
    hasUnread,
  }
}
