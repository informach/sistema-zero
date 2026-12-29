/**
 * O relógio do tick da sala: um disparo por ponto de uma grade fixa (início + k × período), sem
 * atraso acumulado e sem recuperar ticks perdidos.
 *
 * O `setInterval` conta cada período a partir do disparo anterior: o atraso de cada disparo no laço
 * de eventos soma ao período. Na staging (25/12/2026, depois da MP-58), com ~4 ms de atraso por
 * disparo (`mp_event_loop_lag_ms`), o tick de 33,3 ms virava ~36 ms e a sala andava a 27,8 Hz em vez
 * de 30 (`docs/qa/multiplayer/RITMO-E-TRAVA-20261225.md`). Aqui cada disparo mira o próximo ponto da
 * grade: o atraso de um disparo encurta a espera do seguinte, e o ritmo médio fica no período.
 *
 * Atrasado um período inteiro ou mais (o processo parou), a grade pula para o próximo ponto que
 * ainda está no futuro: os ticks perdidos não voltam em rajada (um disparo, um tick).
 */
export interface TickerTimers {
  now(): number
  setTimeout(run: () => void, ms: number): unknown
  clearTimeout(handle: unknown): void
}

const REAL_TIMERS: TickerTimers = {
  now: () => performance.now(),
  setTimeout: (run, ms) => setTimeout(run, ms),
  clearTimeout: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
}

export interface FixedRateTicker {
  stop(): void
}

export function startFixedRateTicker(
  periodMs: number,
  onTick: () => void | Promise<void>,
  timers: TickerTimers = REAL_TIMERS,
): FixedRateTicker {
  if (!(periodMs > 0)) throw new RangeError('O período do tick precisa ser positivo.')
  let next = timers.now() + periodMs
  let handle: unknown = null
  let stopped = false
  const schedule = () => {
    handle = timers.setTimeout(fire, Math.max(0, next - timers.now()))
  }
  const fire = async () => {
    handle = null
    if (stopped) return
    const at = timers.now()
    // Um período inteiro ou mais de atraso: os pontos perdidos da grade ficam para trás.
    const behind = at - next
    if (behind >= periodMs) next += Math.floor(behind / periodMs) * periodMs
    next += periodMs
    try {
      // Se o kernel ainda está calculando, disparar agora desperdiçaria o
      // próximo ponto na guarda de passo em curso. Manter só um timer e usar
      // a mesma grade ao voltar, sem formar fila durante uma parada longa.
      const step = onTick()
      if (step) await step
    } finally {
      if (!stopped) schedule()
    }
  }
  schedule()
  return {
    stop() {
      stopped = true
      if (handle !== null) timers.clearTimeout(handle)
      handle = null
    },
  }
}
