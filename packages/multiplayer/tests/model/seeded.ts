/**
 * MP-56: o sorteio reproduzível das provas de modelo. Cada caso nasce de uma semente derivada da
 * semente base e do número do caso; a falha diz as duas e o comando que repete só aquele caso.
 *
 * - `MP56_SEED` (decimal ou `0x…`): troca a semente base de toda a execução.
 * - `MP56_CASE`: roda só o caso de número indicado (com a mesma semente base).
 */
export const MP56_DEFAULT_SEED = 0x5620_2612

function parseSeed(raw: string | undefined): number | null {
  if (raw === undefined || raw.trim() === '') return null
  const value = raw.trim().startsWith('0x') ? Number.parseInt(raw.trim(), 16) : Number(raw)
  if (!Number.isSafeInteger(value) || value < 0 || value > 0xffff_ffff)
    throw new Error(`MP56_SEED inválida: ${raw}`)
  return value
}

export const MP56_BASE_SEED = parseSeed(process.env.MP56_SEED) ?? MP56_DEFAULT_SEED
const onlyCase = parseSeed(process.env.MP56_CASE)

/** A semente de um caso: mistura a base e o número (sem repetir entre casos próximos). */
export function caseSeed(base: number, index: number): number {
  let h = (base ^ Math.imul(index + 1, 0x9e37_79b1)) >>> 0
  h = Math.imul(h ^ (h >>> 16), 0x85eb_ca6b) >>> 0
  h = Math.imul(h ^ (h >>> 13), 0xc2b2_ae35) >>> 0
  return (h ^ (h >>> 16)) >>> 0
}

/** Gerador pequeno e determinístico (mulberry32). Nunca usa `Math.random`. */
export class Rng {
  private state: number
  constructor(seed: number) {
    this.state = seed >>> 0
  }
  next(): number {
    this.state = (this.state + 0x6d2b_79f5) >>> 0
    let t = this.state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
  }
  /** Inteiro de `min` a `max`, os dois inclusos. */
  int(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1))
  }
  chance(probability: number): boolean {
    return this.next() < probability
  }
  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new Error('Sorteio sem opções.')
    return items[this.int(0, items.length - 1)]!
  }
  shuffle<T>(items: readonly T[]): T[] {
    const copy = [...items]
    for (let i = copy.length - 1; i > 0; i--) {
      const j = this.int(0, i)
      ;[copy[i], copy[j]] = [copy[j]!, copy[i]!]
    }
    return copy
  }
}

/** A falha de um caso, com o que repete exatamente aquele caso. */
export class SeededCaseFailure extends Error {
  constructor(
    readonly suite: string,
    readonly index: number,
    readonly seed: number,
    cause: unknown,
  ) {
    super(
      `[${suite}] caso ${index} reprovou (semente base ${MP56_BASE_SEED}, semente do caso ${seed}). ` +
        `Repetir: MP56_SEED=${MP56_BASE_SEED} MP56_CASE=${index}. Causa: ${
          cause instanceof Error ? cause.message : String(cause)
        }`,
      { cause },
    )
  }
}

/** Os números dos casos desta execução (todos, ou só o de `MP56_CASE`). */
export function caseIndexes(count: number): number[] {
  if (onlyCase !== null) return onlyCase < count ? [onlyCase] : []
  return Array.from({ length: count }, (_, index) => index)
}

/** Roda cada caso com a sua semente; a primeira falha sai com a semente e o comando. */
export function forEachSeededCase(
  suite: string,
  count: number,
  run: (rng: Rng, index: number) => void,
): number {
  let ran = 0
  for (const index of caseIndexes(count)) {
    const seed = caseSeed(MP56_BASE_SEED, index)
    try {
      run(new Rng(seed), index)
    } catch (error) {
      throw new SeededCaseFailure(suite, index, seed, error)
    }
    ran++
  }
  return ran
}
