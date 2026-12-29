import type { InstitutionGrade } from '@sistemazero/core/institutions'
import type { Audience, Channel, Space } from '../space/space'

/**
 * Leitura STUDENT-facing da estrutura (só `status='active'`). Distinta da
 * `CommunityAdminRepository` (que enxerga tudo). O FILTRO DE ACESSO (matrícula/
 * cargo) é aplicado pela `AccessResolutionService` sobre o que isto devolve.
 */
export interface CommunityReadRepository {
  /**
   * Servidores ativos de uma vitrine (ordenados). Os murais de instituição ficam de fora (lote 17,
   * regra adotada 67): a lista geral nunca mostra o mural de uma escola, nem o nome dela.
   */
  listActiveSpaces(audience: Audience): Promise<Space[]>
  findActiveSpaceById(id: string): Promise<Space | null>
  findActiveSpaceBySlug(slug: string): Promise<Space | null>
  /** Canais ativos de um servidor (ordenados). */
  listActiveChannels(spaceId: string): Promise<Channel[]>
  findActiveChannelById(id: string): Promise<Channel | null>
  /**
   * O servidor dono de um canal, em QUALQUER situação (lote 17): o post de um mural encerrado
   * (arquivado) ainda diz de que mural é, e a criança pode tirá-lo de lá.
   */
  findSpaceByChannelId(channelId: string): Promise<Space | null>
  /** Os murais ATIVOS destas instituições (`GET /hub/my-walls`). */
  listInstitutionWalls(institutionIds: readonly string[]): Promise<Space[]>
  /** Os anos (`author_grade`) com jogo VISÍVEL no canal, na ordem do vocabulário. */
  wallGrades(channelId: string): Promise<InstitutionGrade[]>
}
