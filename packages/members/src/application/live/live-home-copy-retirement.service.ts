import type {
  DrizzleLiveHomeCopyRetirementRepository,
  LiveHomeCopyRetirementJob,
} from '../../infrastructure/persistence/drizzle/live-home-copy-retirement.repository'

const PREFIX = /^live-home-copies\/v1\/[0-9a-f-]{36}\/$/

/**
 * Item 10: apaga no bucket privado as cópias do projeto de casa das vagas que saíram ou foram
 * apagadas. Prefixo fora do formato nunca é apagado. Até 25 vagas por volta.
 */
export class LiveHomeCopyRetirementService {
  constructor(
    private readonly queue: Pick<
      DrizzleLiveHomeCopyRetirementRepository,
      'claim' | 'complete' | 'fail'
    >,
    private readonly storage: { deletePrefix(prefix: string): Promise<void> },
  ) {}

  async drain(limit = 25) {
    let completed = 0,
      failed = 0
    for (let index = 0; index < limit; index++) {
      const job: LiveHomeCopyRetirementJob | null = await this.queue.claim()
      if (!job) break
      try {
        if (!PREFIX.test(job.prefix) || !job.prefix.includes(job.enrollmentId))
          throw new Error('Prefixo inválido.')
        await this.storage.deletePrefix(job.prefix)
        if (await this.queue.complete(job)) completed++
      } catch {
        failed++
        await this.queue.fail(job)
      }
    }
    return { completed, failed }
  }
}
