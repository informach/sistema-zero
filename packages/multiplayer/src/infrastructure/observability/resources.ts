import { readFileSync } from 'node:fs'
import { totalmem } from 'node:os'

/**
 * O que o contêiner gasta (MP-54): CPU acumulada e memória em uso, as mesmas grandezas que o
 * provedor cobra (vCPU-minuto e GB-minuto). No Linux com cgroup v2 (o Railway) o contêiner inteiro
 * conta: o processo do serviço e os processos do pool de kernels. Fora dele, só este processo
 * (`source: 'process'`), o que o relatório diz.
 */
export interface ResourceSample {
  source: 'cgroup' | 'process'
  /** CPU acumulada desde o começo do contêiner (ou do processo), em segundos. */
  cpuSeconds: number
  /** Memória de trabalho (sem o cache de arquivos que o sistema devolve sob pressão). */
  memoryUsedBytes: number
  /** O limite do contêiner; sem limite declarado, a memória da máquina. */
  memoryLimitBytes: number
}

export interface ResourceReader {
  sample(): ResourceSample
}

type ReadText = (path: string) => string | null

const readText: ReadText = (path) => {
  try {
    return readFileSync(path, 'utf8')
  } catch {
    return null
  }
}

function statField(text: string, field: string): number | null {
  const line = text.split('\n').find((row) => row.startsWith(`${field} `))
  const value = line ? Number(line.slice(field.length + 1)) : Number.NaN
  return Number.isFinite(value) ? value : null
}

/** Lê o cgroup v2 do contêiner; sem ele, o próprio processo. */
export function containerResources(
  options: { root?: string; read?: ReadText } = {},
): ResourceReader {
  const root = options.root ?? '/sys/fs/cgroup'
  const read = options.read ?? readText
  return {
    sample(): ResourceSample {
      const cpu = read(`${root}/cpu.stat`)
      const current = read(`${root}/memory.current`)
      const usageUsec = cpu ? statField(cpu, 'usage_usec') : null
      const currentBytes = current === null ? Number.NaN : Number(current.trim())
      if (usageUsec !== null && Number.isFinite(currentBytes)) {
        const stat = read(`${root}/memory.stat`)
        const inactiveFile = stat ? (statField(stat, 'inactive_file') ?? 0) : 0
        const max = read(`${root}/memory.max`)?.trim()
        const limit = max && max !== 'max' ? Number(max) : Number.NaN
        return {
          source: 'cgroup',
          cpuSeconds: usageUsec / 1e6,
          memoryUsedBytes: Math.max(0, currentBytes - inactiveFile),
          memoryLimitBytes: Number.isFinite(limit) && limit > 0 ? limit : totalmem(),
        }
      }
      const usage = process.cpuUsage()
      return {
        source: 'process',
        cpuSeconds: (usage.user + usage.system) / 1e6,
        memoryUsedBytes: process.memoryUsage().rss,
        memoryLimitBytes: totalmem(),
      }
    },
  }
}
