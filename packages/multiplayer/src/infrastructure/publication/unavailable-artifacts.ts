import type { RoomArtifactSource } from '../../domain/ports/room-artifact-source.port'

/**
 * Fonte de regras de produção até a 6.4: recusa tudo. Sem a publicação resolvida de verdade, nenhuma
 * sala abre; o serviço nunca aceita regras do cliente para suprir a falta.
 */
export class UnavailableArtifactSource implements RoomArtifactSource {
  async rules(): Promise<{ ok: false }> {
    return { ok: false }
  }
}
