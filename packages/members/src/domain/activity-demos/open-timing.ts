import type { CurrentActivityGuardian } from '../activity-attempts/activity-guardian-context'

type Step = 'auth' | 'pool' | 'timeout' | 'work' | 'commit' | 'app'
const observations = new WeakMap<CurrentActivityGuardian, DemoOpenTiming>()

/** Diagnóstico em staging. Só tempos e contadores locais, sem dados da conta ou texto SQL. */
export class DemoOpenTiming {
  private readonly started = performance.now()
  private since = this.started
  private step: Step = 'auth'
  private readonly ms = { auth: 0, pool: 0, timeout: 0, work: 0, commit: 0, app: 0 }
  commitWait?: string
  private transaction = 0
  private commands = 0
  private peak = { step: 'auth' as Step, transaction: 0, command: 0, ms: 0 }

  constructor(guardian: CurrentActivityGuardian) {
    observations.set(guardian, this)
  }

  static of(guardian: CurrentActivityGuardian) {
    return observations.get(guardian)
  }

  mark(next: Step) {
    const now = performance.now()
    const duration = now - this.since
    this.ms[this.step] += duration
    if (duration > this.peak.ms)
      this.peak = {
        step: this.step,
        transaction: this.transaction,
        command: this.commands,
        ms: duration,
      }
    if (next === 'pool') this.transaction++
    if (next === 'timeout') this.commands++
    this.since = now
    this.step = next
  }

  result() {
    this.mark('app')
    return {
      totalMs: Math.round(this.since - this.started),
      ...Object.fromEntries(
        Object.entries(this.ms).map(([step, duration]) => [`${step}Ms`, Math.round(duration)]),
      ),
      commands: this.commands,
      commitWait: this.commitWait,
      peakStep: this.peak.step,
      peakTransaction: this.peak.transaction,
      peakCommand: this.peak.command,
      peakMs: Math.round(this.peak.ms),
    }
  }
}
