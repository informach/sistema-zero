import { describe, expect, test } from 'bun:test'
import { LiveHomeCopyRetirementService } from '../../src/application/live/live-home-copy-retirement.service'
import type { LiveHomeCopyRetirementJob } from '../../src/infrastructure/persistence/drizzle/live-home-copy-retirement.repository'

/** Item 10: as cópias do projeto de casa saem do bucket privado quando a vaga sai ou é apagada. */
const enrollmentId = '44444444-aaaa-4444-8444-444444444444'
function setup(jobs: LiveHomeCopyRetirementJob[], failing = false) {
  const done: string[] = [],
    failed: string[] = [],
    deleted: string[] = []
  const service = new LiveHomeCopyRetirementService(
    {
      claim: async () => jobs.shift() ?? null,
      complete: async (job) => {
        done.push(job.enrollmentId)
        return true
      },
      fail: async (job) => {
        failed.push(job.enrollmentId)
        return true
      },
    },
    {
      deletePrefix: async (prefix) => {
        if (failing) throw new Error('R2 fora')
        deleted.push(prefix)
      },
    },
  )
  return { service, done, failed, deleted }
}

describe('retirada das cópias do projeto de casa', () => {
  test('apaga o prefixo da vaga e confirma', async () => {
    const f = setup([{ enrollmentId, prefix: `live-home-copies/v1/${enrollmentId}/`, attempts: 1 }])
    expect(await f.service.drain()).toEqual({ completed: 1, failed: 0 })
    expect(f.deleted).toEqual([`live-home-copies/v1/${enrollmentId}/`])
    expect(f.done).toEqual([enrollmentId])
  })

  test('prefixo fora do formato não é apagado; falha no R2 volta para a fila', async () => {
    const wrong = setup([{ enrollmentId, prefix: 'live-home-copies/v1/', attempts: 1 }])
    expect(await wrong.service.drain()).toEqual({ completed: 0, failed: 1 })
    expect(wrong.deleted).toEqual([])
    expect(wrong.failed).toEqual([enrollmentId])
    const down = setup(
      [{ enrollmentId, prefix: `live-home-copies/v1/${enrollmentId}/`, attempts: 2 }],
      true,
    )
    expect(await down.service.drain()).toEqual({ completed: 0, failed: 1 })
    expect(down.failed).toEqual([enrollmentId])
  })
})
