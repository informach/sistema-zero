import type { Logger } from '@sistemazero/core/logging'
import type {
  SubjectPurgeCommand,
  SubjectPurgeReceipt,
} from '@sistemazero/core/multiplayer/subject-purge'
import type { SponsoredGuestPurgeRepository } from '../../domain/ports/sponsored-play-repository.port'

/** O contrato aceita até 50 pessoas por pedido de exclusão. */
const PURGE_BATCH = 50

/**
 * MP-15 (Passo 2): apaga DE VEZ os convidados gratuitos que o responsável apagou.
 *
 * O apagar do responsável (`SponsoredPlayService.remove`) já derruba a sessão, cancela os códigos
 * e avisa o Multiplayer na hora; a linha fica só como fila desta purga. Aqui, a cada ciclo:
 * 1. o Multiplayer cerca e apaga o que é do convidado lá (lugares, convites, pedidos, denúncias e
 *    a lápide que impede o id de voltar), pela mesma rota da exclusão de contas
 *    (`guest_removal`, sem conta: o convidado não tem conta própria);
 * 2. só com o recibo (ou num ambiente sem Multiplayer: `null`), o Auth tira a linha do convidado,
 *    os códigos e as sessões. Multiplayer fora do ar: nada sai, o próximo ciclo tenta de novo.
 */
export class SponsoredGuestPurgeService {
  constructor(
    private readonly deps: {
      repository: SponsoredGuestPurgeRepository
      purgeInMultiplayer: (command: SubjectPurgeCommand) => Promise<SubjectPurgeReceipt | null>
      logger: Pick<Logger, 'warn' | 'info'>
    },
  ) {}

  /** Um ciclo: até `maxBatches` lotes. Devolve quantos convidados saíram de vez. */
  async run(maxBatches = 10): Promise<number> {
    let erased = 0
    for (let batch = 0; batch < maxBatches; batch++) {
      const doomed = await this.deps.repository.deletedGuests(PURGE_BATCH)
      if (!doomed.length) break
      const ids = doomed.map((guest) => guest.id)
      try {
        await this.deps.purgeInMultiplayer({
          accountId: null,
          profileIds: ids,
          source: 'guest_removal',
        })
      } catch (error) {
        // Sem o recibo do Multiplayer, nada sai daqui: a linha é a fila da exclusão.
        this.deps.logger.warn('sponsored_play.guest_purge_pending', {
          guests: ids.length,
          error: error instanceof Error ? error.name : 'unknown',
        })
        break
      }
      erased += await this.deps.repository.erase(ids)
      if (doomed.length < PURGE_BATCH) break
    }
    if (erased) this.deps.logger.info('sponsored_play.guests_erased', { guests: erased })
    return erased
  }
}
