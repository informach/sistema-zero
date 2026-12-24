import { describe, expect, test } from 'bun:test'
import { containerResources } from '../../src/infrastructure/observability/resources'

describe('MP-54: consumo do contêiner', () => {
  test('no cgroup v2, CPU acumulada e memória de trabalho sem o cache inativo', () => {
    const files: Record<string, string> = {
      '/cg/cpu.stat': 'usage_usec 2500000\nuser_usec 2000000\nsystem_usec 500000\n',
      '/cg/memory.current': '3000000000\n',
      '/cg/memory.stat': 'anon 2000000000\ninactive_file 500000000\nactive_file 100\n',
      '/cg/memory.max': '8000000000\n',
    }
    const reader = containerResources({ root: '/cg', read: (path) => files[path] ?? null })
    expect(reader.sample()).toEqual({
      source: 'cgroup',
      cpuSeconds: 2.5,
      memoryUsedBytes: 2_500_000_000,
      memoryLimitBytes: 8_000_000_000,
    })
  })

  test('sem limite declarado, a memória da máquina; sem cgroup, o próprio processo', () => {
    const files: Record<string, string> = {
      '/cg/cpu.stat': 'usage_usec 1000000\n',
      '/cg/memory.current': '100\n',
      '/cg/memory.max': 'max\n',
    }
    const unlimited = containerResources({ root: '/cg', read: (path) => files[path] ?? null })
    expect(unlimited.sample().memoryLimitBytes).toBeGreaterThan(0)
    const none = containerResources({ root: '/cg', read: () => null }).sample()
    expect(none.source).toBe('process')
    expect(none.memoryUsedBytes).toBeGreaterThan(0)
    expect(none.cpuSeconds).toBeGreaterThanOrEqual(0)
  })
})
