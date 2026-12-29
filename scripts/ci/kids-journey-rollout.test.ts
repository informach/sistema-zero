import { describe, expect, test } from 'bun:test'
import { gitIsAncestor, runKidsJourneyRollout } from './kids-journey-rollout.mjs'

const sha = 'a'.repeat(40)

function fixture(options: { fail?: string } = {}) {
  const calls: string[] = []
  const ports = {
    async preflight() {
      calls.push('preflight')
      if (options.fail === 'preflight') throw new Error('SSH unavailable')
    },
    async deploy(service: string) {
      calls.push(`deploy:${service}`)
      if (options.fail === `deploy:${service}`) throw new Error('Deploy rejected')
      return `${service}-deployment`
    },
    async waitRetired(service: string, id: string) {
      calls.push(`retired:${service}:${id}`)
      if (options.fail === service) throw new Error('Old deployment has not retired')
    },
    async verifyActive(_deadline?: number, expectedId?: string) {
      calls.push(expectedId ? `verify-active:${expectedId}` : 'verify-active')
      if (options.fail === 'verify-active') throw new Error('Members is not versioned')
      if (expectedId && options.fail === 'members-changed') throw new Error('Members mudou')
    },
    now: () => 0,
    log: () => {},
  }
  return { calls, ports }
}

/** Lote FC2 (07/12/2026): a onda Auth/Members sem o bootstrap da Jornada Kids. */
describe('staging Auth/Members deployment barrier', () => {
  test('orders Members retired before the new Auth, and Auth retired before release', async () => {
    const f = fixture()
    expect(await runKidsJourneyRollout({ sha, mode: 'deploy' }, f.ports)).toEqual({
      status: 'deployed',
    })
    expect(f.calls).toEqual([
      'preflight',
      'deploy:members',
      'retired:members:members-deployment',
      'deploy:auth',
      'retired:auth:auth-deployment',
      'verify-active:members-deployment',
    ])
  })

  test('observed Members 24m25 and Auth 56m finish within the shared 140 minutes', async () => {
    const f = fixture()
    let elapsed = 0
    f.ports.now = () => elapsed
    const wait = f.ports.waitRetired
    f.ports.waitRetired = async (service, id) => {
      elapsed += service === 'auth' ? 56 * 60 * 1000 : (24 * 60 + 25) * 1000
      return wait(service, id)
    }
    expect(await runKidsJourneyRollout({ sha, mode: 'deploy' }, f.ports)).toEqual({
      status: 'deployed',
    })
  })

  test('the shared deadline is rechecked after Members retires, before a new Auth deploy', async () => {
    const f = fixture()
    let elapsed = 0
    f.ports.now = () => elapsed
    const wait = f.ports.waitRetired
    f.ports.waitRetired = async (service, id) => {
      if (service === 'members') elapsed = 140 * 60 * 1000
      return wait(service, id)
    }
    await expect(runKidsJourneyRollout({ sha, mode: 'deploy' }, f.ports)).rejects.toThrow('limite')
    expect(f.calls).not.toContain('deploy:auth')
  })

  test('the caller deadline cannot be widened by starting a new backend phase', async () => {
    const f = fixture()
    let elapsed = 0
    f.ports.now = () => elapsed
    const wait = f.ports.waitRetired
    f.ports.waitRetired = async (service, id) => {
      if (service === 'members') elapsed = 60 * 60_000
      return wait(service, id)
    }
    await expect(
      runKidsJourneyRollout({ sha, mode: 'deploy', deadline: 60 * 60_000 }, f.ports),
    ).rejects.toThrow('limite')
    expect(f.calls).not.toContain('deploy:auth')
  })
  test.each([
    NaN,
    Number.POSITIVE_INFINITY,
    'soon',
    null,
  ])('an invalid caller deadline %j is refused before provider preflight', async (deadline) => {
    const f = fixture()
    await expect(
      runKidsJourneyRollout({ sha, mode: 'deploy', deadline }, f.ports),
    ).rejects.toThrow()
    expect(f.calls).toEqual([])
  })
  test('a preflight finishing at the shared deadline does not release apps', async () => {
    const f = fixture()
    let elapsed = 0
    f.ports.now = () => elapsed
    f.ports.preflight = async () => {
      elapsed = 140 * 60 * 1000
    }
    await expect(runKidsJourneyRollout({ sha, mode: 'verify' }, f.ports)).rejects.toThrow('limite')
  })

  test.each([
    'preflight',
    'deploy:members',
    'members',
    'deploy:auth',
    'auth',
  ])('failure at %s never returns a release barrier', async (fail) => {
    const f = fixture({ fail })
    await expect(runKidsJourneyRollout({ sha, mode: 'deploy' }, f.ports)).rejects.toThrow()
    if (fail === 'preflight') expect(f.calls).toEqual(['preflight'])
    if (fail === 'members' || fail === 'deploy:members')
      expect(f.calls).not.toContain('deploy:auth')
  })

  test('a Members deployment that changed while Auth retired blocks the release', async () => {
    const f = fixture({ fail: 'members-changed' })
    await expect(runKidsJourneyRollout({ sha, mode: 'deploy' }, f.ports)).rejects.toThrow(
      'Members mudou',
    )
    expect(f.calls.at(-1)).toBe('verify-active:members-deployment')
  })

  test('app-only mode is readonly and does not redeploy the backend', async () => {
    const f = fixture()
    expect(await runKidsJourneyRollout({ sha, mode: 'verify' }, f.ports)).toEqual({
      status: 'verified',
    })
    expect(f.calls).toEqual(['preflight', 'verify-active'])
    const g = fixture({ fail: 'verify-active' })
    await expect(runKidsJourneyRollout({ sha, mode: 'verify' }, g.ports)).rejects.toThrow(
      'versioned',
    )
  })

  test('preflight mode only proves the readonly SSH identity', async () => {
    const f = fixture()
    expect(await runKidsJourneyRollout({ sha, mode: 'preflight' }, f.ports)).toEqual({
      status: 'preflight',
    })
    expect(f.calls).toEqual(['preflight'])
  })

  test('rejects an invalid sha or mode before touching the provider', async () => {
    const f = fixture()
    await expect(runKidsJourneyRollout({ sha: 'abc', mode: 'deploy' }, f.ports)).rejects.toThrow(
      'inválida',
    )
    await expect(runKidsJourneyRollout({ sha, mode: 'initialize' }, f.ports)).rejects.toThrow(
      'inválida',
    )
    expect(f.calls).toEqual([])
  })
})

describe('gitIsAncestor: a porta da ancestralidade do commit do Members', () => {
  const members = 'b'.repeat(40)
  const failing = (status: number) => () => {
    throw Object.assign(new Error('git'), { status })
  }
  test('pergunta ao git com os dois SHAs e responde pela saída', () => {
    const calls: unknown[][] = []
    expect(
      gitIsAncestor(members, sha, (command: string, args: string[]) => {
        calls.push([command, ...args])
        return ''
      }),
    ).toBe(true)
    expect(calls).toEqual([['git', 'merge-base', '--is-ancestor', members, sha]])
    // Código 1: não é ancestral.
    expect(gitIsAncestor(members, sha, failing(1))).toBe(false)
  })
  test('falha fechada: commit fora do histórico (checkout raso) lança; SHA torto nem chama o git', () => {
    expect(() => gitIsAncestor(members, sha, failing(128))).toThrow('histórico')
    expect(() => gitIsAncestor(members, sha, failing(Number.NaN))).toThrow('histórico')
    for (const [ancestor, descendant] of [
      ['--help', sha],
      [members, 'HEAD'],
      [undefined, sha],
      [members.toUpperCase(), sha],
    ])
      expect(
        gitIsAncestor(ancestor as string, descendant as string, () => {
          throw new Error('git não pode ser chamado')
        }),
      ).toBe(false)
  })
})
