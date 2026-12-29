import type { UserDataPurgePreflightRepository } from '../../../domain/ports/user-data-purge-repository.port'
import type { PurgeUserDataCommand } from './purge-user-data.service'

/**
 * Virada, lote V3b ("exclusão sem trava"): antes de o Admin bloquear a conta no Auth e apagar os
 * arquivos, confere se a purga do Members recusaria. Os mesmos alvos da purga (a conta e os perfis
 * pedidos, sem repetição) e as mesmas recusas, só lendo. Resolve quando a purga pode seguir.
 */
export class PreflightUserDataPurgeService {
  constructor(private readonly repo: UserDataPurgePreflightRepository) {}

  async execute({ userId, profileIds }: PurgeUserDataCommand): Promise<void> {
    await this.repo.preflightForUser({
      userIds: [...new Set([userId, ...profileIds])],
      accountId: userId,
    })
  }
}
