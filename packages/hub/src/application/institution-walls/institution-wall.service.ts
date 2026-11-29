import {
  type InstitutionWallSyncResult,
  institutionWallChannels,
  institutionWallSlug,
  parseInstitutionWallSyncInput,
} from '@sistemazero/core/institutions'
import type { InstitutionWallRepository } from '../../domain/ports/institution-wall-repository.port'
import { ValidationError } from '../../domain/shared/errors'
import type { AccessResolutionService } from '../access/access-resolution.service'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * A sincronização do mural de cada instituição (Famílias e Escolas, lote 17, seções 2.3 e 10.1).
 * O `institutions` é a fonte da verdade e empurra o estado inteiro da instituição; o hub guarda a
 * projeção (as colunas do servidor e `wall_participants`) para decidir o acesso a cada pedido sem
 * chamada externa.
 *
 * - Versão menor ou igual à guardada: `{applied: false}` (o pedido mais novo já chegou).
 * - Sem servidor: nasce com a instituição em uso ou pausada (marca `instituicao`, acesso
 *   "ninguém", pré-moderação, os canais da escola por segmento ou o `parede`); em preparação ou
 *   encerrada, nada nasce (`spaceSlug: null`).
 * - Com servidor: nome, tipo, situação (`encerrada` arquiva), interruptor e a lista inteira de
 *   participantes (só a clínica; nas outras, vazia).
 */
export class InstitutionWallService {
  constructor(
    private readonly repo: InstitutionWallRepository,
    private readonly access: AccessResolutionService,
    private readonly clock: () => Date,
    private readonly newId: () => string,
  ) {}

  async sync(institutionIdRaw: string, body: unknown): Promise<InstitutionWallSyncResult> {
    if (!UUID_PATTERN.test(institutionIdRaw))
      throw new ValidationError('Instituição inválida (uuid).')
    const institutionId = institutionIdRaw.toLowerCase()
    const input = parseInstitutionWallSyncInput(body)
    if (!input) throw new ValidationError('Estado do mural inválido.')
    const now = this.clock()
    const result = await this.repo.inTransaction(institutionId, async (tx) => {
      const current = await tx.findByInstitution(institutionId)
      if (current && input.version <= current.syncVersion)
        return { applied: false, spaceSlug: current.slug, spaceId: current.spaceId }
      if (!current) {
        if (input.status !== 'em_uso' && input.status !== 'pausada')
          return { applied: false, spaceSlug: null, spaceId: null }
        const spaceId = this.newId()
        const slug = institutionWallSlug(institutionId)
        await tx.createWall({
          spaceId,
          slug,
          institutionId,
          kind: input.kind,
          name: input.name,
          status: input.status,
          open: input.muralOn,
          version: input.version,
          channels: institutionWallChannels(input.kind).map((channel) => ({
            id: this.newId(),
            ...channel,
          })),
          now,
        })
        await tx.replaceParticipants(spaceId, input.participants, now)
        return { applied: true, spaceSlug: slug, spaceId }
      }
      // A instituição não volta a `preparando`; se voltasse, o servidor fica como está (o CHECK
      // do hub não guarda essa situação) e o `institutions` marca a versão como sincronizada.
      if (input.status === 'preparando')
        return { applied: false, spaceSlug: current.slug, spaceId: current.spaceId }
      await tx.updateWall({
        spaceId: current.spaceId,
        kind: input.kind,
        name: input.name,
        status: input.status,
        open: input.muralOn,
        version: input.version,
        now,
      })
      await tx.replaceParticipants(current.spaceId, input.participants, now)
      return { applied: true, spaceSlug: current.slug, spaceId: current.spaceId }
    })
    // Depois do commit: o participante que saiu deixa de ver na hora neste processo (os outros
    // seguem o TTL do micro-cache).
    if (result.applied && result.spaceId) this.access.invalidateWall(result.spaceId)
    return { applied: result.applied, spaceSlug: result.spaceSlug }
  }
}
