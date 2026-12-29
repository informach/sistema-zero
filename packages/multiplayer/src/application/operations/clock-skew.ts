/**
 * Relógio desalinhado (MP-25). O fim do direito (T) é decidido no relógio de parede do processo,
 * e o banco decide a posse e os prazos no relógio dele. Um processo com o relógio fora do banco
 * cortaria o direito cedo ou tarde demais: ele deixa de ficar pronto (sem salas novas nem
 * admissões) até o relógio voltar, e o registro diz quanto estava fora.
 */
export const CLOCK_SKEW_LIMIT_MS = 2_000
/** Ida e volta acima disto não mede nada (o meio da janela não é o instante do banco). */
export const CLOCK_SKEW_MAX_ROUND_TRIP_MS = 1_000
export const CLOCK_SKEW_CHECK_INTERVAL_MS = 30_000

export class ClockSkewWatch {
  #ok = true
  #lastSkewMs: number | null = null

  constructor(
    private readonly deps: {
      /** O instante do banco, em ms (`clock_timestamp()`). */
      databaseNow(): Promise<number>
      wall?: () => number
      limitMs?: number
      log?: (event: string, details?: Record<string, unknown>) => void
    },
  ) {}

  /** O relógio do processo concorda com o do banco (a última medida conclusiva). */
  get ok(): boolean {
    return this.#ok
  }

  get lastSkewMs(): number | null {
    return this.#lastSkewMs
  }

  /** Mede uma vez. Medida inconclusiva (banco fora, ida e volta longa) mantém o estado anterior. */
  async check(): Promise<boolean> {
    const wall = this.deps.wall ?? Date.now
    const limit = this.deps.limitMs ?? CLOCK_SKEW_LIMIT_MS
    const before = wall()
    let database: number
    try {
      database = await this.deps.databaseNow()
    } catch {
      return this.#ok
    }
    const after = wall()
    if (!Number.isFinite(database) || after - before > CLOCK_SKEW_MAX_ROUND_TRIP_MS) return this.#ok
    const skew = Math.round(database - (before + after) / 2)
    this.#lastSkewMs = skew
    const ok = Math.abs(skew) <= limit
    if (ok !== this.#ok)
      this.deps.log?.(ok ? 'clock.skew_recovered' : 'clock.skew_detected', { skewMs: skew })
    this.#ok = ok
    return ok
  }
}
